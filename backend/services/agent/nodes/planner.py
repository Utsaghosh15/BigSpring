import json
from typing import Optional

from state import AgentState


def _table_data_from_chunk(chunk: dict) -> Optional[dict]:
    text = (chunk.get("display_text") or "").strip()
    if not text:
        return None
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    if len(lines) < 2:
        return None
    if "|" not in lines[0]:
        return None

    def split_row(row: str) -> list[str]:
        return [c.strip() for c in row.split("|") if c.strip()]

    headers = split_row(lines[0])
    if len(headers) < 2:
        return None
    rows: list[list[str]] = []
    for row in lines[1:6]:
        cells = split_row(row)
        if len(cells) >= 2:
            rows.append(cells)
    if not rows:
        return None
    return {"headers": headers, "rows": rows}


async def response_planner_node(state: AgentState) -> AgentState:
    chunks = state.get("chunks", [])
    submissions = state.get("submissions", [])
    all_content = list(chunks) + list(submissions)
    blocks = [{"type": "TEXT"}]
    table_chunk = next(
        (c for c in all_content if c.get("metadata", {}).get("source") == "pdf_table"),
        None,
    )
    if not table_chunk:
        table_chunk = next((c for c in all_content if "|" in (c.get("display_text") or "")), None)
    table_data = _table_data_from_chunk(table_chunk) if table_chunk else None
    if table_data:
        blocks.append({"type": "TABLE", "data": table_data})
    elif table_chunk:
        blocks.append({"type": "TABLE"})
    if any(
        c.get("metadata", {}).get("source") == "transcript"
        and c.get("metadata", {}).get("timestamp_start")
        for c in chunks
    ):
        blocks.append({"type": "VIDEO_CLIP"})
    citations = []
    for chunk in all_content[:10]:
        meta = chunk.get("metadata", {})
        display = (chunk.get("display_text") or "").strip()
        snippet = (display[:240] + "…") if len(display) > 240 else display
        citations.append(
            {
                "asset_id": meta.get("asset_id", "") or "",
                "source": meta.get("source", "") or "",
                "page": meta.get("page"),
                "timestamp_start": meta.get("timestamp_start"),
                "timestamp_end": meta.get("timestamp_end"),
                "heading": meta.get("heading", "") or "",
                "snippet": snippet,
            }
        )
    envelope = {
        "type": "ENVELOPE",
        "data": json.dumps({"blocks": blocks, "citations": citations}),
    }
    ev = list(state.get("trace_events", []))
    ev.append(envelope)
    return {
        **state,
        "blocks": blocks,
        "citations": citations,
        "trace_events": ev,
    }
