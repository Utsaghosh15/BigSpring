from langchain_core.prompts import ChatPromptTemplate

from config import streaming_llm
from state import AgentState

ANSWER_SYSTEM = """You are a helpful AI assistant for a sales training platform.
Answer the question based ONLY on the provided context.
Do not hallucinate. Do not add information not in the context.
If context is insufficient, say so clearly.
Keep answers concise and direct."""

answer_prompt = ChatPromptTemplate.from_messages(
    [
        ("system", ANSWER_SYSTEM),
        (
            "human",
            "Conversation history:\n{history}\n\nContext:\n{context}\n\nQuestion: {query}",
        ),
    ]
)


async def answer_generator_node(state: AgentState) -> AgentState:
    chunks = state.get("chunks", [])
    submissions = state.get("submissions", [])
    parts = []
    for c in chunks[:10]:
        parts.append(f"[Training content]\n{c.get('display_text', '')}")
    for s in submissions[:10]:
        parts.append(f"[Your submission]\n{s.get('display_text', '')}")
    context = "\n\n---\n\n".join(parts) if parts else "No relevant content found."
    history_text = ""
    for msg in state.get("history", [])[-6:]:
        role = "User" if msg.get("role") == "user" else "Assistant"
        history_text += f"{role}: {msg.get('content', '')}\n"
    chain = answer_prompt | streaming_llm
    full_answer = ""
    token_events = []
    try:
        async for chunk in chain.astream(
            {
                "history": history_text,
                "context": context,
                "query": state["query"],
            }
        ):
            raw = getattr(chunk, "content", None)
            if raw is None:
                continue
            if isinstance(raw, list):
                parts: list[str] = []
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
                token_events.append({"type": "TOKEN", "data": content})
    except Exception as exc:
        fallback = (
            f"Answer generation failed: {exc}. "
            "Check OPENAI_API_KEY and network; retrieval context was still applied."
        )
        full_answer = fallback
        token_events.append({"type": "TOKEN", "data": fallback})
    ev = list(state.get("trace_events", []))
    ev.extend(token_events)
    return {
        **state,
        "generated_answer": full_answer,
        "trace_events": ev,
    }
