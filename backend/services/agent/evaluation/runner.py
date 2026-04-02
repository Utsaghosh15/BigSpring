from __future__ import annotations

import asyncio
import json
import logging
import os
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any, Optional

import psycopg2
from psycopg2.extras import Json

from config import DATABASE_URL

logger = logging.getLogger(__name__)

THRESHOLD = 0.7

_AGENT_ROOT = Path(__file__).resolve().parent.parent


def _default_deepeval_python() -> Optional[str]:
    if sys.platform == "win32":
        candidate = _AGENT_ROOT / ".venv" / "Scripts" / "python.exe"
    else:
        candidate = _AGENT_ROOT / ".venv" / "bin" / "python"
    return str(candidate) if candidate.is_file() else None


def _resolve_deepeval_python() -> Optional[str]:
    env = os.environ.get("DEEPEVAL_PYTHON", "").strip()
    if env:
        return env
    return _default_deepeval_python()


def _minimal_eval_state(state: dict) -> dict:
    return {
        "query": state.get("query"),
        "user_id": state.get("user_id"),
        "permission_context": state.get("permission_context") or {},
        "chunks": state.get("chunks") or [],
        "submissions": state.get("submissions") or [],
        "intent": state.get("intent"),
        "generated_answer": state.get("generated_answer"),
    }


def _run_eval_subprocess(state: dict, python_exe: str) -> None:
    fd, path = tempfile.mkstemp(suffix=".json", text=True)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(state, f, ensure_ascii=False)
        proc = subprocess.run(
            [python_exe, "-m", "evaluation.subprocess_runner", path],
            cwd=str(_AGENT_ROOT),
            capture_output=True,
            text=True,
            timeout=600,
        )
        if proc.returncode != 0:
            logger.warning(
                "Evaluation subprocess failed (exit %s). stdout=%r stderr=%r",
                proc.returncode,
                proc.stdout or "",
                proc.stderr or "",
            )
    except subprocess.TimeoutExpired:
        logger.warning("Evaluation subprocess timed out")
    except OSError as e:
        logger.warning("Evaluation subprocess could not start: %s", e)
    finally:
        try:
            os.unlink(path)
        except OSError:
            pass


def _metric_row_name(md: Any) -> str:
    """Stable DB key from DeepEval's display name (e.g. Faithfulness -> faithfulness)."""
    name = getattr(md, "name", None) or "metric"
    return str(name).strip().lower().replace(" ", "_")


def _store_results(state: dict, metrics_data: list) -> None:
    """Persist DeepEval scores to Postgres (`evaluations`, `evaluation_metrics`).

    Pass ``metrics_data`` from ``evaluate(...)`` → ``test_results[0].metrics_data``.
    Do not pass the original ``metrics`` list: DeepEval evaluates on *copies*, so
    the originals keep ``score``/``success`` unset.
    """
    permission = state.get("permission_context", {})
    chunks = state.get("chunks", []) or []
    play_id = None
    if chunks:
        play_id = chunks[0].get("metadata", {}).get("play_id")
    chunk_ids = [c.get("chunk_id", "") for c in chunks]
    rows = list(metrics_data or [])
    overall_pass = bool(rows) and all(
        getattr(r, "success", False) and not getattr(r, "error", None)
        for r in rows
    )
    conn = psycopg2.connect(DATABASE_URL)
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO evaluations
        (user_id, company_id, play_id, query, intent,
         retrieved_chunks, generated_answer, overall_pass, eval_model)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)
        RETURNING id
        """,
        (
            state.get("user_id"),
            permission.get("company_id"),
            play_id,
            state.get("query"),
            state.get("intent"),
            Json(chunk_ids),
            state.get("generated_answer"),
            overall_pass,
            "llama-3.3-70b-versatile",
        ),
    )
    eval_id = cur.fetchone()[0]
    for md in rows:
        raw_score = getattr(md, "score", None)
        score = float(raw_score if raw_score is not None else 0.0)
        err = getattr(md, "error", None)
        passed = bool(getattr(md, "success", False)) if err is None else False
        thresh = float(getattr(md, "threshold", THRESHOLD))
        cur.execute(
            """
            INSERT INTO evaluation_metrics
            (evaluation_id, metric_name, score, threshold, passed, reason)
            VALUES (%s,%s,%s,%s,%s,%s)
            """,
            (
                eval_id,
                _metric_row_name(md),
                score,
                thresh,
                passed,
                str(getattr(md, "reason", "") or ""),
            ),
        )
    conn.commit()
    cur.close()
    conn.close()


def _execute_evaluation(state: dict) -> None:
    chunks = state.get("chunks", []) or []
    subs = state.get("submissions", []) or []
    all_chunks = chunks + subs
    answer = (state.get("generated_answer") or "").strip()
    try:
        from deepeval import evaluate
        from deepeval.metrics import AnswerRelevancyMetric, FaithfulnessMetric
        from deepeval.test_case import LLMTestCase

        from evaluation.judge import GroqJudge

        judge = GroqJudge()
        test_case = LLMTestCase(
            input=state["query"],
            actual_output=answer,
            retrieval_context=[c.get("display_text", "") for c in all_chunks],
        )
        # ContextualPrecisionMetric needs a reference expected_output; we don't have
        # ground-truth answers in the live RAG path, so omit it.
        metrics = [
            FaithfulnessMetric(threshold=THRESHOLD, model=judge),
            AnswerRelevancyMetric(threshold=THRESHOLD, model=judge),
        ]
        eval_result = evaluate([test_case], metrics)
        if not eval_result.test_results:
            return
        md = eval_result.test_results[0].metrics_data
        if not md:
            return
        _store_results(state, md)
    except Exception as e:
        logger.warning("Evaluation skipped or failed (non-critical): %s", e)


def _run_eval_sync(state: dict) -> None:
    if os.getenv("SKIP_DEEPEVAL", "").strip().lower() in ("1", "true", "yes"):
        return
    intent = state.get("intent")
    if intent in ("OUT_OF_SCOPE", "GENERAL_PRO"):
        return
    chunks = state.get("chunks", []) or []
    subs = state.get("submissions", []) or []
    all_chunks = chunks + subs
    answer = (state.get("generated_answer") or "").strip()
    if not all_chunks or not answer:
        return

    if sys.version_info >= (3, 10):
        _execute_evaluation(state)
        return

    py = _resolve_deepeval_python()
    if not py:
        logger.warning(
            "Evaluation skipped: this process is Python %s (< 3.10, required by DeepEval). "
            "Create backend/services/agent/.venv with Python 3.10+ "
            "or set DEEPEVAL_PYTHON to a compatible interpreter.",
            ".".join(map(str, sys.version_info[:3])),
        )
        return

    logger.info("Running DeepEval in subprocess: %s", py)
    _run_eval_subprocess(_minimal_eval_state(state), py)


async def run_evaluation(state: dict) -> None:
    await asyncio.to_thread(_run_eval_sync, state)
