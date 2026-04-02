#!/usr/bin/env python3
"""
Wipe PostgreSQL app data (including evaluations), re-seed from CSV/JSON,
recreate Qdrant collections and re-ingest vectors.

Requires: backend/.env with POSTGRES_* (and DATABASE_URL for agent parity),
QDRANT_* , OPENAI_API_KEY for embeddings. Optional: REDIS_* — clears permission:* keys.

Usage (from repo):
  cd backend && python ingestion/reset_and_restore.py
"""
from __future__ import annotations

import os
import shutil
import subprocess
import sys
from pathlib import Path

import psycopg2
from dotenv import load_dotenv

BACKEND_ROOT = Path(__file__).resolve().parent.parent


def connect():
    return psycopg2.connect(
        host=os.getenv("POSTGRES_HOST", "localhost"),
        port=int(os.getenv("POSTGRES_PORT", "5432")),
        dbname=os.getenv("POSTGRES_DB", "bigspring"),
        user=os.getenv("POSTGRES_USER", "postgres"),
        password=os.getenv("POSTGRES_PASSWORD", "postgres"),
    )


def truncate_postgres(conn) -> None:
    with conn.cursor() as cur:
        cur.execute(
            """
            TRUNCATE TABLE
                evaluation_metrics,
                evaluations,
                feedback,
                submissions,
                play_assignments,
                reps,
                assets,
                plays,
                users,
                companies
            RESTART IDENTITY;
            """
        )
    conn.commit()
    print("PostgreSQL: truncated all app tables (incl. evaluations).", flush=True)


def clear_redis_permission_keys() -> None:
    if not shutil.which("redis-cli"):
        print(
            "Redis: redis-cli not in PATH; skip permission cache clear.",
            flush=True,
        )
        return
    host = os.getenv("REDIS_HOST", "localhost")
    port = os.getenv("REDIS_PORT", "6379")
    base = ["redis-cli", "-h", host, "-p", port]
    try:
        out = subprocess.run(
            [*base, "--scan", "--pattern", "permission:*"],
            capture_output=True,
            text=True,
            timeout=60,
            check=False,
        )
        keys = [k.strip() for k in (out.stdout or "").splitlines() if k.strip()]
        for k in keys:
            subprocess.run([*base, "DEL", k], capture_output=True, timeout=10, check=False)
        print(f"Redis: deleted {len(keys)} permission:* key(s).", flush=True)
    except OSError as e:
        print(f"Redis: skip ({e}).", flush=True)


def main() -> int:
    load_dotenv(BACKEND_ROOT / ".env")

    print("--- Reset PostgreSQL ---", flush=True)
    conn = connect()
    try:
        truncate_postgres(conn)
    finally:
        conn.close()

    print("--- Seed PostgreSQL ---", flush=True)
    r = subprocess.run(
        [sys.executable, str(BACKEND_ROOT / "ingestion" / "seed_postgres.py")],
        cwd=str(BACKEND_ROOT),
    )
    if r.returncode != 0:
        return r.returncode

    print("--- Qdrant: recreate collections + ingest ---", flush=True)
    r = subprocess.run(
        [sys.executable, str(BACKEND_ROOT / "ingestion" / "ingest_qdrant.py")],
        cwd=str(BACKEND_ROOT),
    )
    if r.returncode != 0:
        return r.returncode

    clear_redis_permission_keys()
    print("Done.", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
