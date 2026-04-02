from langgraph.graph import END, StateGraph

from nodes.general_pro import general_pro_node
from nodes.generator import answer_generator_node
from nodes.guardrail import guardrail_node
from nodes.history import history_node
from nodes.intent import intent_classifier_node
from nodes.parallel import parallel_node
from nodes.planner import response_planner_node
from nodes.recommendation import recommendation_node
from nodes.retrieval import retrieval_node
from state import AgentState


def route_intent(state: AgentState) -> str:
    intent = state.get("intent") or "KNOWLEDGE"
    return {
        "KNOWLEDGE": "retrieval",
        "HISTORY": "history",
        "BOTH": "parallel",
        "GENERAL_PRO": "general_pro",
        "OUT_OF_SCOPE": "guardrail",
    }.get(intent, "retrieval")


def build_graph():
    g = StateGraph(AgentState)
    g.add_node("intent_classifier", intent_classifier_node)
    g.add_node("retrieval", retrieval_node)
    g.add_node("history", history_node)
    g.add_node("parallel", parallel_node)
    g.add_node("guardrail", guardrail_node)
    g.add_node("general_pro", general_pro_node)
    g.add_node("response_planner", response_planner_node)
    g.add_node("answer_generator", answer_generator_node)
    g.add_node("recommendation", recommendation_node)

    g.set_entry_point("intent_classifier")
    g.add_conditional_edges(
        "intent_classifier",
        route_intent,
        {
            "retrieval": "retrieval",
            "history": "history",
            "parallel": "parallel",
            "general_pro": "general_pro",
            "guardrail": "guardrail",
        },
    )
    for node in ("retrieval", "history", "parallel"):
        g.add_edge(node, "response_planner")
    g.add_edge("response_planner", "answer_generator")
    g.add_edge("answer_generator", "recommendation")
    g.add_edge("recommendation", END)
    g.add_edge("general_pro", "recommendation")
    g.add_edge("guardrail", END)
    return g.compile()


pipeline = build_graph()
