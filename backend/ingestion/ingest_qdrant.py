#!/usr/bin/env python3
"""
Chunk asset JSON from backend/assets, embed with text-embedding-3-small @ 512d,
upsert into Qdrant collections company_assets and user_submissions.
"""
from __future__ import annotations

import hashlib
import json
import os
import sys
import uuid
from pathlib import Path
from typing import Any

import psycopg2
import psycopg2.extras
from dotenv import load_dotenv
from langchain_openai import OpenAIEmbeddings
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, HnswConfigDiff, PointStruct, VectorParams

BACKEND_ROOT = Path(__file__).resolve().parent.parent


def db_connect():
    url = os.getenv("DATABASE_URL")
    if url:
        return psycopg2.connect(url)
    return psycopg2.connect(
        host=os.getenv("POSTGRES_HOST", "localhost"),
        port=int(os.getenv("POSTGRES_PORT", "5432")),
        dbname=os.getenv("POSTGRES_DB", "bigspring"),
        user=os.getenv("POSTGRES_USER", "postgres"),
        password=os.getenv("POSTGRES_PASSWORD", "postgres"),
    )


def create_collections(client: QdrantClient) -> None:
    common = VectorParams(
        size=512,
        distance=Distance.COSINE,
        hnsw_config=HnswConfigDiff(m=16, ef_construct=100),
    )
    client.recreate_collection(collection_name="company_assets", vectors_config=common)
    client.recreate_collection(collection_name="user_submissions", vectors_config=common)


def parse_seconds(time_str: str) -> float:
    parts = time_str.strip().split(":")
    if len(parts) == 2:
        return int(parts[0]) * 60 + float(parts[1])
    if len(parts) == 3:
        return int(parts[0]) * 3600 + int(parts[1]) * 60 + float(parts[2])
    return 0.0


def detect_asset_type(data: Any, has_submission: bool) -> str:
    """Classify JSON. Training videos may include speaker diarization — use has_submission."""
    if isinstance(data, dict):
        if (
            has_submission
            and "full_transcript" in data
            and "segments" in data
        ):
            segs = data.get("segments") or []
            if segs and "speaker" in segs[0]:
                return "user_submission"
        if "segments" in data:
            segs = data.get("segments") or []
            if segs and "start" in segs[0]:
                return "transcript"
        if "ocr_text" in data or "visual_elements" in data:
            return "image_meta"
    if isinstance(data, list) and len(data) > 0 and isinstance(data[0], dict):
        if "sections" in data[0] and "tables" in data[0]:
            return "pdf"
    return "unknown"


def chunk_pdf(
    pages: list,
    asset_id: str,
    company_id: str,
    play_id: str | None,
    play_title: str,
) -> list[dict]:
    chunks: list[dict] = []
    chunk_index = 0
    for page in pages:
        page_num = page.get("page", 1)
        for section in page.get("sections", []):
            embed_text = (
                f"Play: {play_title}\n"
                f"Section: {section['heading']}\n"
                f"{section['content']}"
            )
            chunks.append(
                {
                    "embed_text": embed_text,
                    "display_text": section["content"],
                    "metadata": {
                        "source": "pdf_section",
                        "asset_id": asset_id,
                        "company_id": company_id,
                        "play_id": play_id,
                        "page": page_num,
                        "section_id": section.get("id", ""),
                        "heading": section.get("heading", ""),
                        "chunk_index": chunk_index,
                    },
                }
            )
            chunk_index += 1
        for table in page.get("tables", []):
            headers = " | ".join(str(h) for h in table.get("headers", []))
            rows = "\n".join(
                " | ".join(str(cell) for cell in row)
                for row in table.get("rows", [])
            )
            table_text = f"{headers}\n{rows}"
            embed_text = (
                f"Play: {play_title}\n"
                f"Table: {table.get('title', '')}\n"
                f"{table_text}"
            )
            chunks.append(
                {
                    "embed_text": embed_text,
                    "display_text": table_text,
                    "metadata": {
                        "source": "pdf_table",
                        "asset_id": asset_id,
                        "company_id": company_id,
                        "play_id": play_id,
                        "page": page_num,
                        "table_id": table.get("id", ""),
                        "heading": table.get("title", ""),
                        "chunk_index": chunk_index,
                    },
                }
            )
            chunk_index += 1
    return chunks


def chunk_transcript(
    data: dict,
    asset_id: str,
    company_id: str,
    play_id: str | None,
    play_title: str,
    window_sec: float = 30,
    overlap_sec: float = 10,
) -> list[dict]:
    segments = data.get("segments", [])
    chunks: list[dict] = []
    chunk_index = 0
    i = 0
    while i < len(segments):
        window_segs: list[dict] = []
        window_start = parse_seconds(segments[i]["start"])
        j = i
        while j < len(segments):
            seg_end = parse_seconds(segments[j]["end"])
            if seg_end - window_start <= window_sec:
                window_segs.append(segments[j])
                j += 1
            else:
                break
        if not window_segs:
            i += 1
            continue
        text = " ".join(s["text"] for s in window_segs)
        ts_start = window_segs[0]["start"]
        ts_end = window_segs[-1]["end"]
        embed_text = (
            f"Play: {play_title}\n"
            f"Transcript {ts_start}-{ts_end}:\n"
            f"{text}"
        )
        chunks.append(
            {
                "embed_text": embed_text,
                "display_text": text,
                "metadata": {
                    "source": "transcript",
                    "asset_id": asset_id,
                    "company_id": company_id,
                    "play_id": play_id,
                    "timestamp_start": ts_start,
                    "timestamp_end": ts_end,
                    "chunk_index": chunk_index,
                },
            }
        )
        chunk_index += 1
        advance = window_sec - overlap_sec
        new_start = window_start + advance
        while i < len(segments) and parse_seconds(segments[i]["start"]) < new_start:
            i += 1
    return chunks


def chunk_user_submission(
    data: dict,
    asset_id: str,
    submission_id: str,
    user_id: str,
    company_id: str,
    play_id: str | None,
    rep_id: str,
    rep_title: str,
    play_title: str,
) -> list[dict]:
    segments = data.get("segments", [])
    full_transcript = data.get("full_transcript", "")
    total_duration = 0.0
    if segments:
        total_duration = parse_seconds(segments[-1]["end"])
    base_meta: dict = {
        "source": "user_submission",
        "asset_id": asset_id,
        "submission_id": submission_id,
        "user_id": user_id,
        "company_id": company_id,
        "play_id": play_id,
        "rep_id": rep_id,
    }
    if total_duration < 60 or not segments:
        embed_text = (
            f"Sales rep pitch for: {rep_title}\n"
            f"Play: {play_title}\n"
            f"{full_transcript}"
        )
        ts_end = segments[-1]["end"] if segments else "00:00"
        return [
            {
                "embed_text": embed_text,
                "display_text": full_transcript,
                "metadata": {
                    **base_meta,
                    "timestamp_start": "00:00",
                    "timestamp_end": ts_end,
                    "chunk_index": 0,
                },
            }
        ]
    chunks: list[dict] = []
    chunk_index = 0
    i = 0
    while i < len(segments):
        window_segs: list[dict] = []
        window_start = parse_seconds(segments[i]["start"])
        j = i
        while j < len(segments):
            seg_end = parse_seconds(segments[j]["end"])
            if seg_end - window_start <= 45:
                window_segs.append(segments[j])
                j += 1
            else:
                break
        if not window_segs:
            i += 1
            continue
        text = " ".join(s["text"] for s in window_segs)
        ts_start = window_segs[0]["start"]
        ts_end = window_segs[-1]["end"]
        embed_text = (
            f"Sales rep pitch for: {rep_title}\n"
            f"Play: {play_title}\n"
            f"Timestamp {ts_start}-{ts_end}:\n"
            f"{text}"
        )
        chunks.append(
            {
                "embed_text": embed_text,
                "display_text": text,
                "metadata": {
                    **base_meta,
                    "timestamp_start": ts_start,
                    "timestamp_end": ts_end,
                    "chunk_index": chunk_index,
                },
            }
        )
        chunk_index += 1
        new_start = window_start + 30
        while i < len(segments) and parse_seconds(segments[i]["start"]) < new_start:
            i += 1
    return chunks


def chunk_image_meta(
    data: dict,
    asset_id: str,
    company_id: str,
    play_id: str | None,
    play_title: str,
) -> list[dict]:
    parts = [data.get("alt_text", ""), data.get("ocr_text", "")]
    for ve in data.get("visual_elements", []) or []:
        parts.append(f"{ve.get('label', '')}: {ve.get('description', '')}")
    body = "\n".join(p for p in parts if p).strip() or json.dumps(data)[:8000]
    embed_text = f"Play: {play_title}\nVisual asset:\n{body}"
    return [
        {
            "embed_text": embed_text,
            "display_text": body,
            "metadata": {
                "source": "image_meta",
                "asset_id": asset_id,
                "company_id": company_id,
                "play_id": play_id,
                "chunk_index": 0,
            },
        }
    ]


def chunk_feedback(fb: dict, rep_title: str) -> dict:
    text = fb["text"]
    score = fb["score"]
    submission_id = fb["submission_id"]
    embed_text = f"AI coach feedback for: {rep_title}\nScore: {score}/10\n{text}"
    return {
        "embed_text": embed_text,
        "display_text": text,
        "metadata": {
            "source": "feedback",
            "feedback_id": fb["id"],
            "submission_id": submission_id,
            "user_id": fb["user_id"],
            "company_id": fb["company_id"],
            "score": int(score),
            "chunk_index": 0,
        },
    }


def stable_point_id(collection: str, *parts: str | int | None) -> str:
    raw = "|".join(str(p) for p in parts if p is not None)
    h = hashlib.sha256(f"{collection}:{raw}".encode()).hexdigest()
    return str(uuid.UUID(h[:32]))


def upsert_chunks(
    client: QdrantClient,
    collection: str,
    chunks: list[dict],
    embeddings_model: OpenAIEmbeddings,
) -> int:
    if not chunks:
        return 0
    texts = [c["embed_text"] for c in chunks]
    vectors = embeddings_model.embed_documents(texts)
    points: list[PointStruct] = []
    for chunk, vector in zip(chunks, vectors):
        meta = chunk["metadata"]
        aid = meta.get("asset_id") or meta.get("submission_id") or "na"
        cid = meta.get("chunk_index", 0)
        pid = stable_point_id(collection, str(aid), str(cid), meta.get("source"))
        payload = {
            "page_content": chunk["display_text"],
            "display_text": chunk["display_text"],
            **meta,
        }
        points.append(PointStruct(id=pid, vector=vector, payload=payload))
    batch = 100
    for i in range(0, len(points), batch):
        client.upsert(collection_name=collection, points=points[i : i + batch])
    print(f"  Upserted {len(points)} chunks into {collection}")
    return len(points)


def main() -> int:
    load_dotenv(BACKEND_ROOT / ".env")
    host = os.getenv("QDRANT_HOST", "localhost")
    port = int(os.getenv("QDRANT_PORT", "6333"))
    client = QdrantClient(host=host, port=port)
    create_collections(client)
    emb = OpenAIEmbeddings(model="text-embedding-3-small", dimensions=512)
    pg = db_connect()
    cur = pg.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
    cur.execute("SELECT id, title FROM plays")
    play_titles = {r["id"]: r["title"] for r in cur.fetchall()}
    cur.execute("SELECT asset_id, play_id FROM reps WHERE asset_id IS NOT NULL")
    asset_to_play = {r["asset_id"]: r["play_id"] for r in cur.fetchall()}
    cur.execute(
        """
        SELECT f.id, f.submission_id, f.company_id, f.score, f.text,
               s.user_id, r.prompt_title AS rep_title
        FROM feedback f
        JOIN submissions s ON s.id = f.submission_id
        JOIN reps r ON r.id = s.rep_id
        """
    )
    feedback_rows = cur.fetchall()
    assets_dir = BACKEND_ROOT / "assets"
    cur.execute(
        "SELECT id, file_name, type, company_id FROM assets ORDER BY id"
    )
    asset_rows = cur.fetchall()
    total_company = 0
    total_sub = 0
    for asset_row in asset_rows:
        file_name = asset_row["file_name"]
        asset_id = asset_row["id"]
        company_id = asset_row["company_id"]
        path = assets_dir / file_name
        if not path.exists():
            print(f"  Skipping missing file: {file_name}")
            continue
        with path.open(encoding="utf-8") as f:
            data = json.load(f)
        cur.execute(
            "SELECT id, user_id, rep_id FROM submissions WHERE asset_id = %s LIMIT 1",
            (asset_id,),
        )
        sub_row = cur.fetchone()
        has_submission = sub_row is not None
        asset_type = detect_asset_type(data, has_submission)
        play_id = asset_to_play.get(asset_id)
        rep_id = str(sub_row["rep_id"]) if sub_row else ""
        if sub_row and not play_id:
            cur.execute("SELECT play_id FROM reps WHERE id = %s", (sub_row["rep_id"],))
            pr = cur.fetchone()
            play_id = pr["play_id"] if pr else None
        play_title = play_titles.get(play_id, "Unknown Play") if play_id else "Unknown Play"
        print(f"Processing {file_name} as {asset_type} ...")
        chunks: list[dict] = []
        if asset_type == "pdf":
            chunks = chunk_pdf(data, asset_id, company_id, play_id, play_title)
            total_company += upsert_chunks(client, "company_assets", chunks, emb)
        elif asset_type == "transcript":
            chunks = chunk_transcript(
                data, asset_id, company_id, play_id, play_title
            )
            total_company += upsert_chunks(client, "company_assets", chunks, emb)
        elif asset_type == "user_submission" and sub_row:
            cur.execute(
                "SELECT prompt_title FROM reps WHERE id = %s", (sub_row["rep_id"],)
            )
            rr = cur.fetchone()
            rep_title = rr["prompt_title"] if rr else "Practice Rep"
            chunks = chunk_user_submission(
                data,
                asset_id,
                sub_row["id"],
                sub_row["user_id"],
                company_id,
                play_id,
                str(sub_row["rep_id"]),
                rep_title,
                play_title,
            )
            total_sub += upsert_chunks(client, "user_submissions", chunks, emb)
        elif asset_type == "image_meta":
            chunks = chunk_image_meta(data, asset_id, company_id, play_id, play_title)
            total_company += upsert_chunks(client, "company_assets", chunks, emb)
        else:
            body = json.dumps(data)[:12000] if not isinstance(data, str) else data
            chunks = [
                {
                    "embed_text": f"Play: {play_title}\nContent:\n{body}",
                    "display_text": body,
                    "metadata": {
                        "source": "generic",
                        "asset_id": asset_id,
                        "company_id": company_id,
                        "play_id": play_id,
                        "chunk_index": 0,
                    },
                }
            ]
            total_company += upsert_chunks(client, "company_assets", chunks, emb)
    print("Processing feedback records ...")
    feedback_chunks = [chunk_feedback(dict(fb), fb["rep_title"]) for fb in feedback_rows]
    total_sub += upsert_chunks(
        client, "user_submissions", feedback_chunks, emb
    )
    cur.close()
    pg.close()
    print("\nIngestion complete!")
    print(f"  company_assets:   {total_company} new/updated points (upsert)")
    print(f"  user_submissions: {total_sub}")
    print(f"\nVerify at http://localhost:{port}/dashboard")
    return 0


if __name__ == "__main__":
    sys.exit(main())
