import asyncio
import json
import logging
from pathlib import Path
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parent.parent.parent
load_dotenv(ROOT / ".env")

from evaluation.runner import run_evaluation
from graph import pipeline

logger = logging.getLogger(__name__)


class SearchRequest(BaseModel):
    query: str
    user_id: str
    history: List[dict] = Field(default_factory=list)
    permission_context: dict
    selected_play_id: Optional[str] = None


app = FastAPI(title="BigSpring Agent Service")


@app.get("/health")
async def health():
    return {"status": "ok", "service": "agent"}


def _base_state(req: SearchRequest) -> Dict[str, Any]:
    return {
        "query": req.query,
        "user_id": req.user_id,
        "history": req.history,
        "permission_context": req.permission_context,
        "selected_play_id": req.selected_play_id,
        "intent": None,
        "chunks": [],
        "submissions": [],
        "blocks": [],
        "citations": [],
        "recs": [],
        "generated_answer": "",
        "trace_events": [],
    }


@app.post("/agent/search")
async def agent_search(request: SearchRequest):
    async def event_stream():
        initial = _base_state(request)
        prev = 0
        final_state: Optional[Dict[str, Any]] = None
        try:
            async for state in pipeline.astream(initial, stream_mode="values"):
                final_state = dict(state)
                events = final_state.get("trace_events") or []
                for ev in events[prev:]:
                    yield json.dumps(ev, ensure_ascii=False) + "\n"
                prev = len(events)
        except Exception as e:
            logger.exception("Agent pipeline failed")
            err = json.dumps({"message": str(e)})
            yield json.dumps({"type": "ERROR", "data": err}, ensure_ascii=False) + "\n"
        finally:
            if final_state:
                asyncio.create_task(run_evaluation(final_state))

    return StreamingResponse(event_stream(), media_type="application/x-ndjson")
