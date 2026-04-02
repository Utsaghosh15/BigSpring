from typing import Any, List, Optional, TypedDict


class AgentState(TypedDict, total=False):
    query: str
    user_id: str
    history: List[dict]
    permission_context: dict
    selected_play_id: Optional[str]

    intent: Optional[str]
    chunks: List[dict]
    submissions: List[dict]

    blocks: List[dict]
    citations: List[dict]
    recs: List[dict]
    generated_answer: str

    trace_events: List[dict]
