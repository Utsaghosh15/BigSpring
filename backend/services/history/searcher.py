from __future__ import annotations

import hashlib
import os
import sys
import uuid
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))
load_dotenv(ROOT / ".env")

from shared.config.langsmith_env import apply_langsmith_env

apply_langsmith_env()

from langchain.retrievers import EnsembleRetriever
from langchain_community.retrievers import BM25Retriever
from langchain_openai import OpenAIEmbeddings
from langchain_qdrant import QdrantVectorStore
from qdrant_client import QdrantClient
from qdrant_client.models import FieldCondition, Filter, MatchValue

QDRANT_HOST = os.getenv("QDRANT_HOST", "localhost")
QDRANT_PORT = int(os.getenv("QDRANT_PORT", "6333"))

embeddings = OpenAIEmbeddings(model="text-embedding-3-small", dimensions=512)


def _chunk_id(meta: dict) -> str:
    aid = meta.get("submission_id") or meta.get("asset_id") or meta.get("feedback_id", "na")
    idx = meta.get("chunk_index", 0)
    h = hashlib.sha256(f"{aid}|{idx}|{meta.get('source','')}".encode()).hexdigest()
    return str(uuid.UUID(h[:32]))


def search_history(
    query: str,
    user_id: str,
    company_id: str,
    top_k: int = 10,
) -> list[dict]:
    user_filter = Filter(
        must=[
            FieldCondition(key="user_id", match=MatchValue(value=user_id)),
            FieldCondition(key="company_id", match=MatchValue(value=company_id)),
        ]
    )
    client = QdrantClient(host=QDRANT_HOST, port=QDRANT_PORT)
    store = QdrantVectorStore(
        client=client,
        collection_name="user_submissions",
        embedding=embeddings,
        content_payload_key="page_content",
    )
    dense = store.as_retriever(search_kwargs={"k": 20, "filter": user_filter})
    candidate_docs = dense.invoke(query)
    if not candidate_docs:
        return []
    bm25 = BM25Retriever.from_documents(candidate_docs)
    bm25.k = min(20, len(candidate_docs))
    ensemble = EnsembleRetriever(
        retrievers=[dense, bm25],
        weights=[0.6, 0.4],
    )
    docs = ensemble.invoke(query)
    results: list[dict] = []
    for doc in docs[:top_k]:
        meta = dict(doc.metadata) if doc.metadata else {}
        results.append(
            {
                "chunk_id": _chunk_id(meta),
                "display_text": doc.page_content,
                "metadata": meta,
                "score": float(meta.get("score", 0.0) or 0.0),
                "source": meta.get("source", "user_submission"),
            }
        )
    return results
