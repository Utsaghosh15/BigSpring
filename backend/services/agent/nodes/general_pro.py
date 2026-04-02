"""GENERAL_PRO: short general-professional reply without company KB (skips planner/generator edges)."""

from langchain_core.prompts import ChatPromptTemplate

from config import streaming_llm
from state import AgentState

_PROMPT = ChatPromptTemplate.from_messages(
    [
        (
            "system",
            "You are a concise professional assistant for sales reps. "
            "Give a brief, helpful reply. Do not invent company-specific facts.",
        ),
        ("human", "{query}"),
    ]
)


async def general_pro_node(state: AgentState) -> AgentState:
    ev = list(state.get("trace_events", []))
    chain = _PROMPT | streaming_llm
    full_answer = ""
    try:
        async for chunk in chain.astream({"query": state.get("query") or ""}):
            raw = getattr(chunk, "content", None)
            if raw is None:
                continue
            if isinstance(raw, list):
                parts = []
                for p in raw:
                    if isinstance(p, dict) and "text" in p:
                        parts.append(str(p["text"]))
                    else:
                        parts.append(str(getattr(p, "text", p)))
                content = "".join(parts)
            else:
                content = str(raw)
            if content:
                full_answer += content
                ev.append({"type": "TOKEN", "data": content})
    except Exception as exc:
        full_answer = f"I couldn't complete that reply ({exc})."
        ev.append({"type": "TOKEN", "data": full_answer})

    return {
        **state,
        "chunks": [],
        "submissions": [],
        "generated_answer": full_answer,
        "citations": [],
        "trace_events": ev,
    }
