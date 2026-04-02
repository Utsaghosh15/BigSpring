"""Intent routing: KNOWLEDGE vs HISTORY vs BOTH vs GENERAL_PRO vs OUT_OF_SCOPE."""

from state import AgentState


async def intent_classifier_node(state: AgentState) -> AgentState:
    q = (state.get("query") or "").strip()
    ev = list(state.get("trace_events", []))

    if not q:
        intent = "OUT_OF_SCOPE"
    else:
        # Default: retrieval-backed answer. Extend with an LLM classifier if needed.
        intent = "KNOWLEDGE"

    ev.append({"type": "TRACE", "data": f"Intent classified: {intent}"})
    return {**state, "intent": intent, "trace_events": ev}
