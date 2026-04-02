import asyncio

from nodes.history import history_node
from nodes.retrieval import retrieval_node
from state import AgentState


async def parallel_node(state: AgentState) -> AgentState:
    base_traces = list(state.get("trace_events", []))
    base: AgentState = {**state, "trace_events": base_traces}
    r_st, h_st = await asyncio.gather(
        retrieval_node(base),
        history_node(base),
    )
    rt = r_st.get("trace_events", [])
    ht = h_st.get("trace_events", [])
    b_len = len(base_traces)
    merged_traces = base_traces + rt[b_len:] + ht[b_len:]
    merged_traces.append(
        {"type": "TRACE", "data": "Searched knowledge + submissions simultaneously"},
    )
    return {
        **state,
        "chunks": r_st.get("chunks", []),
        "submissions": h_st.get("submissions", []),
        "trace_events": merged_traces,
    }
