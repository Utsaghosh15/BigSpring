"""Hybrid dense + BM25 + LLM filter for company_assets."""

import hashlib
import json
import os
import sys
import uuid
from pathlib import Path
from typing import Dict, List, Optional

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))
load_dotenv(ROOT / ".env")

from shared.config.langsmith_env import apply_langsmith_env

apply_langsmith_env()

from langchain.retrievers import ContextualCompressionRetriever, EnsembleRetriever
from langchain_community.retrievers import BM25Retriever
from langchain_openai import ChatOpenAI, OpenAIEmbeddings
from langchain_qdrant import QdrantVectorStore
from qdrant_client import QdrantClient
from qdrant_client.models import FieldCondition, Filter, MatchAny, MatchValue

QDRANT_HOST = os.getenv("QDRANT_HOST", "localhost")
QDRANT_PORT = int(os.getenv("QDRANT_PORT", "6333"))

embeddings = OpenAIEmbeddings(model="text-embedding-3-small", dimensions=512)
reranker_llm = ChatOpenAI(model="gpt-4o-mini", temperature=0)


def _retrieval_debug() -> bool:
    return os.getenv("RETRIEVAL_DEBUG", "").strip().lower() in ("1", "true", "yes")


def _log_doc_stage(stage: str, query: str, docs: list, preview_len: int = 220) -> None:
    """Stdout so lines always show under uvicorn (app loggers are often not configured)."""
    q = (query or "")[:300]
    print(f"[retrieval-debug] {stage} | query={q!r} | count={len(docs)}", flush=True)
    for i, d in enumerate(docs):
        body_text, meta = _normalize_doc(d)
        body = body_text.replace("\n", " ")[:preview_len]
        print(
            f"  [{i}] play_id={meta.get('play_id')} source={meta.get('source')} "
            f"asset_id={meta.get('asset_id')} chunk_index={meta.get('chunk_index')} | {body}",
            flush=True,
        )


def get_qdrant_client() -> QdrantClient:
    return QdrantClient(host=QDRANT_HOST, port=QDRANT_PORT)


def _log_scope(
    company_id: str,
    allowed_play_ids: List[str],
    selected_play_id: Optional[str],
    *,
    note: str = "",
) -> None:
    if not _retrieval_debug():
        return
    plays_preview = allowed_play_ids[:12]
    extra = len(allowed_play_ids) - len(plays_preview)
    tail = f" (+{extra} more)" if extra > 0 else ""
    print(
        f"[retrieval-debug] scope | company_id={company_id!r} "
        f"selected_play_id={selected_play_id!r} "
        f"allowed_play_ids[{len(allowed_play_ids)}]={plays_preview!r}{tail} {note}",
        flush=True,
    )


def build_filter(
    company_id: str,
    allowed_play_ids: List[str],
    selected_play_id: Optional[str],
) -> Filter:
    if selected_play_id and selected_play_id not in allowed_play_ids:
        selected_play_id = None
    if not allowed_play_ids and not selected_play_id:
        raise ValueError("allowed_play_ids must be non-empty for scoped search")
    play_condition = (
        FieldCondition(key="play_id", match=MatchValue(value=selected_play_id))
        if selected_play_id
        else FieldCondition(key="play_id", match=MatchAny(any=allowed_play_ids))
    )
    return Filter(
        must=[
            FieldCondition(key="company_id", match=MatchValue(value=company_id)),
            play_condition,
        ]
    )


def _chunk_id_from_meta(meta: dict) -> str:
    aid = meta.get("asset_id") or meta.get("submission_id") or "na"
    idx = meta.get("chunk_index", 0)
    src = meta.get("source", "")
    h = hashlib.sha256(f"{aid}|{idx}|{src}".encode()).hexdigest()
    return str(uuid.UUID(h[:32]))



def _normalize_doc(doc) -> tuple[str, dict]:
    meta = dict(doc.metadata) if doc.metadata else {}
    text = doc.page_content or ""
    if isinstance(text, str):
        s = text.strip()
        if s.startswith("{") and s.endswith("}"):
            try:
                parsed = json.loads(s)
                if isinstance(parsed, dict):
                    if not meta:
                        for k, v in parsed.items():
                            if k not in ("full_text", "display_text", "page_content"):
                                meta[k] = v
                    text = (
                        parsed.get("display_text")
                        or parsed.get("full_text")
                        or parsed.get("page_content")
                        or text
                    )
            except Exception:
                pass
    return str(text), meta

def _warn_empty(
    company_id: str,
    allowed_play_ids: List[str],
    selected_play_id: Optional[str],
    stage: str,
) -> None:
    print(
        f"[retrieval] WARN: 0 chunks at {stage} — check Qdrant ingest (play_id/company_id "
        f"payloads), seed data, and that selected play matches indexed assets. "
        f"company_id={company_id!r} selected_play_id={selected_play_id!r} "
        f"allowed_plays={len(allowed_play_ids)}",
        flush=True,
    )


def hybrid_search(
    query: str,
    company_id: str,
    allowed_play_ids: List[str],
    selected_play_id: Optional[str],
    top_k: int = 10,
) -> List[Dict]:
    eff_selected = selected_play_id
    if eff_selected and eff_selected not in allowed_play_ids:
        eff_selected = None
    _log_scope(company_id, allowed_play_ids, eff_selected, note="(selected reset if not allowed)")
    q_filter = build_filter(company_id, allowed_play_ids, selected_play_id)
    client = get_qdrant_client()
    store = QdrantVectorStore(
        client=client,
        collection_name="company_assets",
        embedding=embeddings,
        content_payload_key="page_content",
    )
    dense_retriever = store.as_retriever(
        search_kwargs={"k": 20, "filter": q_filter},
    )
    candidate_docs = dense_retriever.invoke(query)
    dbg = _retrieval_debug()
    if not candidate_docs:
        if dbg:
            print(
                f"[retrieval-debug] dense_candidates | query={(query or '')[:300]!r} | count=0",
                flush=True,
            )
        _warn_empty(company_id, allowed_play_ids, eff_selected, "dense_vector_search")
        return []

    if dbg:
        _log_doc_stage("dense_candidates", query, candidate_docs)

    bm25 = BM25Retriever.from_documents(candidate_docs)
    bm25.k = min(20, len(candidate_docs))

    ensemble = EnsembleRetriever(
        retrievers=[dense_retriever, bm25],
        weights=[0.6, 0.4],
    )

    if dbg:
        pre_filtered = ensemble.invoke(query)
        _log_doc_stage("ensemble_pre_llm_filter", query, pre_filtered)

    try:
        from langchain.retrievers.document_compressors import LLMChainFilter

        compressor = LLMChainFilter.from_llm(reranker_llm)
        compression_retriever = ContextualCompressionRetriever(
            base_compressor=compressor,
            base_retriever=ensemble,
        )
        docs = compression_retriever.invoke(query)
    except Exception:
        docs = ensemble.invoke(query)

    if dbg:
        _log_doc_stage("after_llm_chain_filter", query, docs)

    if not docs:
        _warn_empty(company_id, allowed_play_ids, eff_selected, "after_ensemble_or_compressor")

    results: List[Dict] = []
    for doc in docs[:top_k]:
        text, meta = _normalize_doc(doc)
        results.append(
            {
                "chunk_id": _chunk_id_from_meta(meta),
                "display_text": text,
                "metadata": meta,
                "score": float(meta.get("score", 0.0) or 0.0),
            }
        )
    return results
