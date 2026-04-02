"""LangSmith / LangChain tracing env — run after load_dotenv(), before LangChain imports."""

from __future__ import annotations

import os


def apply_langsmith_env() -> None:
    """Sync tracing API key and project names across env vars LangChain reads."""
    key = (
        os.getenv("LANGSMITH_API_KEY") or os.getenv("LANGCHAIN_API_KEY") or ""
    ).strip()
    if key:
        os.environ.setdefault("LANGCHAIN_API_KEY", key)
        os.environ.setdefault("LANGSMITH_API_KEY", key)

    tracing = (
        os.getenv("LANGSMITH_TRACING") or os.getenv("LANGCHAIN_TRACING_V2") or ""
    ).lower()
    if tracing in ("true", "1", "yes"):
        os.environ.setdefault("LANGCHAIN_TRACING_V2", "true")
        os.environ.setdefault("LANGSMITH_TRACING", "true")

    project = os.getenv("LANGSMITH_PROJECT") or os.getenv("LANGCHAIN_PROJECT")
    if project:
        os.environ.setdefault("LANGCHAIN_PROJECT", project)
        os.environ.setdefault("LANGSMITH_PROJECT", project)

    endpoint = (
        os.getenv("LANGSMITH_ENDPOINT") or os.getenv("LANGCHAIN_ENDPOINT") or ""
    ).strip()
    if endpoint:
        os.environ.setdefault("LANGCHAIN_ENDPOINT", endpoint)
        os.environ.setdefault("LANGSMITH_ENDPOINT", endpoint)
