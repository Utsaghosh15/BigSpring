import os

import httpx

from config import RETRIEVAL_URL
from state import AgentState


def _retrieval_debug() -> bool:
    return os.getenv("RETRIEVAL_DEBUG", "").strip().lower() in ("1", "true", "yes")


def _log_agent_retrieval_scope(
    company_id: str,
    allowed_play_ids: list,
    selected_play_id,
    chunk_count: int,
) -> None:
    allowed = list(allowed_play_ids or [])
    plays_preview = allowed[:12]
    extra = len(allowed) - len(plays_preview)
    tail = f" (+{extra} more)" if extra > 0 else ""
    print(
        f"[agent-retrieval] company_id={company_id!r} selected_play_id={selected_play_id!r} "
        f"allowed_play_ids[{len(allowed)}]={plays_preview!r}{tail} chunks={chunk_count}",
        flush=True,
    )
    if chunk_count == 0:
        print(
            "[agent-retrieval] WARN: zero chunks — check retrieval service logs "
            "(Qdrant filters, ingest, compressor).",
            flush=True,
        )


async def retrieval_node(state: AgentState) -> AgentState:
    permission = state["permission_context"]
    ev = list(state.get("trace_events", []))
    chunks: list = []
    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            resp = await client.post(
                f"{RETRIEVAL_URL}/retrieve",
                json={
                    "query": state["query"],
                    "company_id": permission["company_id"],
                    "allowed_play_ids": permission["allowed_play_ids"],
                    "selected_play_id": state.get("selected_play_id"),
                    "top_k": 10,
                },
            )
            resp.raise_for_status()
            data = resp.json()
            chunks = data.get("chunks", []) or []
            _log_agent_retrieval_scope(
                permission["company_id"],
                permission["allowed_play_ids"],
                state.get("selected_play_id"),
                len(chunks),
            )
            if _retrieval_debug():
                q = (state["query"] or "")[:300]
                print(
                    f"[retrieval-debug] agent received {len(chunks)} chunks for query={q!r}",
                    flush=True,
                )
                for i, c in enumerate(chunks):
                    meta = c.get("metadata") or {}
                    prev = (c.get("display_text") or "").replace("\n", " ")[:220]
                    print(
                        f"  [agent {i}] play_id={meta.get('play_id')} source={meta.get('source')} "
                        f"asset_id={meta.get('asset_id')} | {prev}",
                        flush=True,
                    )
    except Exception as exc:
        ev.append(
            {
                "type": "TRACE",
                "data": f"Retrieval failed (no knowledge chunks): {exc}",
            },
        )
        return {**state, "chunks": [], "trace_events": ev}
    ev.append(
        {"type": "TRACE", "data": f"Found {len(chunks)} knowledge chunks"},
    )
    return {**state, "chunks": chunks, "trace_events": ev}
