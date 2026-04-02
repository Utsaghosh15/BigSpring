from __future__ import annotations

import asyncio
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException

ROOT = Path(__file__).resolve().parent.parent.parent
load_dotenv(ROOT / ".env")

from models import HistoryRequest, HistoryResponse, SubmissionChunk
from searcher import search_history

app = FastAPI(title="BigSpring History Service")


@app.get("/health")
async def health():
    return {"status": "ok", "service": "history"}


@app.post("/history", response_model=HistoryResponse)
async def history(request: HistoryRequest):
    try:
        chunks = await asyncio.to_thread(
            search_history,
            request.query,
            request.user_id,
            request.company_id,
            request.top_k,
        )
        return HistoryResponse(chunks=[SubmissionChunk(**c) for c in chunks])
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) from e
