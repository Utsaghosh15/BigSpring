from __future__ import annotations

import asyncio
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException

ROOT = Path(__file__).resolve().parent.parent.parent
load_dotenv(ROOT / ".env")

from models import ChunkResult, RetrieveRequest, RetrieveResponse
from retriever import hybrid_search

app = FastAPI(title="BigSpring Retrieval Service")


@app.get("/health")
async def health():
    return {"status": "ok", "service": "retrieval"}


@app.post("/retrieve", response_model=RetrieveResponse)
async def retrieve(request: RetrieveRequest):
    if not request.allowed_play_ids:
        print(
            f"[retrieval] WARN: /retrieve with empty allowed_play_ids | "
            f"company_id={request.company_id!r}",
            flush=True,
        )
        return RetrieveResponse(chunks=[])
    try:
        chunks = await asyncio.to_thread(
            hybrid_search,
            request.query,
            request.company_id,
            request.allowed_play_ids,
            request.selected_play_id,
            request.top_k,
        )
        print(
            f"[retrieval] /retrieve | company_id={request.company_id!r} "
            f"selected_play_id={request.selected_play_id!r} "
            f"chunks={len(chunks)} query={(request.query or '')[:120]!r}",
            flush=True,
        )
        return RetrieveResponse(chunks=[ChunkResult(**c) for c in chunks])
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) from e
