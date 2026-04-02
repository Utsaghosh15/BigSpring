import json

import psycopg2
import psycopg2.extras

from config import DATABASE_URL
from state import AgentState


async def recommendation_node(state: AgentState) -> AgentState:
    ev = list(state.get("trace_events", []))
    if any(e.get("type") == "DONE" for e in ev):
        return state
    all_chunks = state.get("chunks", []) + state.get("submissions", [])
    play_ids = list(
        {
            c.get("metadata", {}).get("play_id")
            for c in all_chunks
            if c.get("metadata", {}).get("play_id")
        }
    )
    recs: list[dict] = []
    if play_ids:
        try:
            conn = psycopg2.connect(DATABASE_URL)
            cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
            ph = ",".join(["%s"] * len(play_ids))
            cur.execute(
                f"""
                SELECT id, prompt_title, prompt_text, play_id
                FROM reps
                WHERE play_id IN ({ph})
                  AND prompt_type = 'practice'
                LIMIT 3
                """,
                play_ids,
            )
            for r in cur.fetchall():
                recs.append(
                    {
                        "rep_id": r["id"],
                        "title": r["prompt_title"],
                        "prompt": r["prompt_text"],
                        "play_id": r["play_id"],
                    }
                )
            cur.close()
            conn.close()
        except Exception:
            pass
    citations = state.get("citations") or []
    done = {
        "type": "DONE",
        "data": json.dumps({"recs": recs, "citations": citations}),
    }
    ev.append(done)
    return {**state, "recs": recs, "trace_events": ev}
