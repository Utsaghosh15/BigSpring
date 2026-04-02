#!/usr/bin/env python3
"""
Load BigSpring take-home CSV/JSON into PostgreSQL.
Idempotent: INSERT ... ON CONFLICT DO NOTHING on primary keys.

Default data directory: <repo>/database (override with DATA_DIR).
"""
from __future__ import annotations

import csv
import json
import os
import sys
from datetime import datetime
from pathlib import Path

import psycopg2
from dotenv import load_dotenv


def repo_root() -> Path:
    return Path(__file__).resolve().parent.parent


def data_dir() -> Path:
    override = os.getenv("DATA_DIR")
    if override:
        return Path(override).expanduser().resolve()
    return repo_root() / "database"


def parse_bool(value: str | None) -> bool | None:
    if value is None or str(value).strip() == "":
        return None
    v = str(value).strip().upper()
    if v == "TRUE":
        return True
    if v == "FALSE":
        return False
    return None


def parse_ts(value: str | None) -> datetime | None:
    if value is None or str(value).strip() == "":
        return None
    s = str(value).strip()
    if s.endswith("Z"):
        s = s[:-1] + "+00:00"
    return datetime.fromisoformat(s)


def connect():
    return psycopg2.connect(
        host=os.getenv("POSTGRES_HOST", "localhost"),
        port=int(os.getenv("POSTGRES_PORT", "5432")),
        dbname=os.getenv("POSTGRES_DB", "bigspring"),
        user=os.getenv("POSTGRES_USER", "postgres"),
        password=os.getenv("POSTGRES_PASSWORD", "postgres"),
    )


def read_csv_rows(path: Path) -> list[dict[str, str]]:
    with path.open(newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def seed_companies(cur, root: Path) -> None:
    path = root / "BigSpring_takehome_data - comapny.json"
    if not path.exists():
        raise FileNotFoundError(f"Missing companies file: {path}")
    with path.open(encoding="utf-8") as f:
        payload = json.load(f)
    companies = payload.get("companies", [])
    for c in companies:
        cur.execute(
            """
            INSERT INTO companies (id, name, description, created_at)
            VALUES (%s, %s, %s, NOW())
            ON CONFLICT (id) DO NOTHING
            """,
            (c["id"], c["name"], c.get("description")),
        )


def seed_users(cur, root: Path) -> None:
    path = root / "BigSpring_takehome_data - users.csv"
    rows = read_csv_rows(path)
    for row in rows:
        cur.execute(
            """
            INSERT INTO users (
                id, username, display_name, role, segment, company_id,
                is_active, created_at
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (id) DO NOTHING
            """,
            (
                row["id"],
                row["username"],
                row.get("display_name") or None,
                row.get("role") or None,
                row.get("segment") or None,
                row["company_id"],
                parse_bool(row["is_active"]),
                parse_ts(row.get("created_at")),
            ),
        )


def seed_plays(cur, root: Path) -> None:
    path = root / "BigSpring_takehome_data - play.csv"
    rows = read_csv_rows(path)
    for row in rows:
        cur.execute(
            """
            INSERT INTO plays (
                id, company_id, title, description, is_active, created_at
            )
            VALUES (%s, %s, %s, %s, %s, %s)
            ON CONFLICT (id) DO NOTHING
            """,
            (
                row["id"],
                row["company_id"],
                row["title"],
                row.get("description") or None,
                parse_bool(row["is_active"]),
                parse_ts(row.get("created_at")),
            ),
        )


def seed_assets(cur, root: Path) -> None:
    path = root / "BigSpring_takehome_data - asset.csv"
    rows = read_csv_rows(path)
    for row in rows:
        cur.execute(
            """
            INSERT INTO assets (id, type, file_name, company_id, created_at)
            VALUES (%s, %s, %s, %s, %s)
            ON CONFLICT (id) DO NOTHING
            """,
            (
                row["id"],
                row.get("type") or None,
                row.get("file_name") or None,
                row["company_id"],
                parse_ts(row.get("created_at")),
            ),
        )


def seed_reps(cur, root: Path) -> None:
    path = root / "BigSpring_takehome_data - rep.csv"
    rows = read_csv_rows(path)
    for row in rows:
        aid = row.get("asset_id")
        asset_id = (aid or "").strip() or None
        cur.execute(
            """
            INSERT INTO reps (
                id, play_id, company_id, prompt_title, prompt_text,
                prompt_type, asset_id, created_at
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (id) DO NOTHING
            """,
            (
                row["id"],
                row["play_id"],
                row["company_id"],
                row.get("prompt_title") or None,
                row.get("prompt_text") or None,
                row.get("prompt_type") or None,
                asset_id,
                parse_ts(row.get("created_at")),
            ),
        )


def _id_set(cur, sql: str) -> set[str]:
    cur.execute(sql)
    return {r[0] for r in cur.fetchall()}


def _verbose() -> bool:
    return os.getenv("VERBOSE", "").strip() in ("1", "true", "yes")


def seed_play_assignments(cur, root: Path) -> int:
    """Returns count of skipped rows (CSV references missing users/plays)."""
    path = root / "BigSpring_takehome_data - play_assignment.csv"
    rows = read_csv_rows(path)
    users = _id_set(cur, "SELECT id FROM users")
    plays = _id_set(cur, "SELECT id FROM plays")
    skipped = 0
    for row in rows:
        uid, pid = row["user_id"], row["play_id"]
        if uid not in users or pid not in plays:
            if _verbose():
                print(
                    f"WARN: skip play_assignment {row.get('id')}: "
                    f"user_id={uid!r} in users={uid in users}, "
                    f"play_id={pid!r} in plays={pid in plays}",
                    file=sys.stderr,
                )
            skipped += 1
            continue
        cur.execute(
            """
            INSERT INTO play_assignments (
                id, user_id, play_id, assigned_date, status, completed_at
            )
            VALUES (%s, %s, %s, %s, %s, %s)
            ON CONFLICT (id) DO NOTHING
            """,
            (
                row["id"],
                uid,
                pid,
                parse_ts(row.get("assigned_date")),
                row.get("status") or None,
                parse_ts(row.get("completed_at")),
            ),
        )
    return skipped


def seed_submissions(cur, root: Path) -> int:
    """Returns count of skipped rows."""
    path = root / "BigSpring_takehome_data - submission.csv"
    rows = read_csv_rows(path)
    users = _id_set(cur, "SELECT id FROM users")
    reps = _id_set(cur, "SELECT id FROM reps")
    assets = _id_set(cur, "SELECT id FROM assets")
    skipped = 0
    for row in rows:
        uid, rid, aid = row["user_id"], row["rep_id"], row["asset_id"]
        if uid not in users or rid not in reps or aid not in assets:
            if _verbose():
                print(
                    f"WARN: skip submission {row.get('id')}: "
                    f"user={uid in users}, rep={rid in reps}, asset={aid in assets}",
                    file=sys.stderr,
                )
            skipped += 1
            continue
        cur.execute(
            """
            INSERT INTO submissions (
                id, user_id, rep_id, company_id, asset_id,
                submission_type, submitted_at
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (id) DO NOTHING
            """,
            (
                row["id"],
                uid,
                rid,
                row["company_id"],
                aid,
                row.get("submission_type") or None,
                parse_ts(row.get("submitted_at")),
            ),
        )
    return skipped


def seed_feedback(cur, root: Path) -> int:
    """Returns count of skipped rows."""
    path = root / "BigSpring_takehome_data - feedback.csv"
    rows = read_csv_rows(path)
    subs = _id_set(cur, "SELECT id FROM submissions")
    skipped = 0
    for row in rows:
        sid = row["submission_id"]
        if sid not in subs:
            if _verbose():
                print(
                    f"WARN: skip feedback {row.get('id')}: submission_id={sid!r} not in submissions",
                    file=sys.stderr,
                )
            skipped += 1
            continue
        cur.execute(
            """
            INSERT INTO feedback (
                id, submission_id, company_id, score, text, created_at
            )
            VALUES (%s, %s, %s, %s, %s, %s)
            ON CONFLICT (id) DO NOTHING
            """,
            (
                row["id"],
                sid,
                row["company_id"],
                int(row["score"]) if row.get("score") not in (None, "") else None,
                row.get("text") or None,
                parse_ts(row.get("created_at")),
            ),
        )
    return skipped


def main() -> int:
    load_dotenv(repo_root() / ".env")
    root = data_dir()
    if not root.is_dir():
        print(f"ERROR: DATA_DIR is not a directory: {root}", file=sys.stderr)
        return 1

    print(f"Using data directory: {root}")

    conn = connect()
    conn.autocommit = False
    try:
        with conn.cursor() as cur:
            seed_companies(cur, root)
            seed_users(cur, root)
            seed_plays(cur, root)
            seed_assets(cur, root)
            seed_reps(cur, root)
            skip_pa = seed_play_assignments(cur, root)
            skip_sub = seed_submissions(cur, root)
            skip_fb = seed_feedback(cur, root)
        conn.commit()
        print("Seed completed successfully.")
        if skip_pa or skip_sub or skip_fb:
            print(
                f"Note: skipped rows — play_assignments={skip_pa}, "
                f"submissions={skip_sub}, feedback={skip_fb} (orphan CSV references)."
            )
    except Exception as e:
        conn.rollback()
        print(f"ERROR: {e}", file=sys.stderr)
        raise
    finally:
        conn.close()

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
