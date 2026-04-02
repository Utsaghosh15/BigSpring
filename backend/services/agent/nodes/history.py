import httpx

from config import HISTORY_URL
from state import AgentState


async def history_node(state: AgentState) -> AgentState:
    permission = state["permission_context"]
    ev = list(state.get("trace_events", []))
    subs: list = []
    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            resp = await client.post(
                f"{HISTORY_URL}/history",
                json={
                    "query": state["query"],
                    "user_id": state["user_id"],
                    "company_id": permission["company_id"],
                    "top_k": 10,
                },
            )
            resp.raise_for_status()
            data = resp.json()
            subs = data.get("chunks", []) or []
    except Exception as exc:
        ev.append(
            {
                "type": "TRACE",
                "data": f"History search failed (no submissions): {exc}",
            },
        )
        return {**state, "submissions": [], "trace_events": ev}
    ev.append(
        {"type": "TRACE", "data": f"Found {len(subs)} submission chunks"},
    )
    return {**state, "submissions": subs, "trace_events": ev}
