"""Handles OUT_OF_SCOPE queries — ends the graph without retrieval or generation."""

import json

from state import AgentState

_REFUSAL = (
    "I can only help with questions that fit your training content and assigned plays. "
    "Try asking about a product, play, or scenario from your materials."
)


async def guardrail_node(state: AgentState) -> AgentState:
    ev = list(state.get("trace_events", []))
    ev.append({"type": "TOKEN", "data": _REFUSAL})
    done = {
        "type": "DONE",
        "data": json.dumps({"recs": [], "citations": []}),
    }
    ev.append(done)
    return {
        **state,
        "chunks": [],
        "submissions": [],
        "generated_answer": _REFUSAL,
        "citations": [],
        "recs": [],
        "trace_events": ev,
    }
