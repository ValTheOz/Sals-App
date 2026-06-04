"""
Supabase database helper for SAL'S Detailed Shine.
Uses psycopg2 with connection pooling for fast queries.
"""
import os
import json
import subprocess
import psycopg2
from psycopg2.extras import RealDictCursor
from psycopg2 import pool
from contextlib import contextmanager


def _get_db_url():
    # 1. Explicit override
    url = os.environ.get("SAS_DATABASE_URL") or os.environ.get("OZ_DB_URL")
    if url:
        return url
    # 2. Read the pooler_string straight from the shared creds file (same source
    #    the `db` CLI uses). Don't `source` the db script — when sourced with no
    #    SQL arg it hits `exit 1` before $CONN is echoed, and scraping the literal
    #    CONN= line yields an unexpanded "${POOLER_BASE}" → invalid DSN.
    creds = os.environ.get(
        "OZ_DB_CREDS_FILE", os.path.expanduser("~/.claude/credentials/databases.json")
    )
    try:
        with open(creds) as f:
            data = json.load(f)
        ps = data["supabase_projects"]["modelai"]["postgres"]["pooler_string"]
        if ps:
            return ps
    except Exception:
        pass
    # 3. Last resort: ask the db CLI to resolve+print the conn string
    try:
        result = subprocess.run(
            ["bash", "-c", 'CREDS_FILE="${OZ_DB_CREDS_FILE:-$HOME/.claude/credentials/databases.json}"; '
             'jq -r ".supabase_projects.modelai.postgres.pooler_string // empty" "$CREDS_FILE"'],
            capture_output=True, text=True
        )
        if result.stdout.strip():
            return result.stdout.strip()
    except Exception:
        pass
    return ""


DATABASE_URL = _get_db_url()
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

# Connection pool — keeps 2 connections open, max 5
_pool = pool.ThreadedConnectionPool(2, 5, DATABASE_URL)


@contextmanager
def get_conn():
    conn = _pool.getconn()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        _pool.putconn(conn)


def query(sql, params=None):
    """Execute a SELECT and return list of dicts."""
    with get_conn() as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(sql, params or ())
            return [dict(row) for row in cur.fetchall()]


def query_many(queries):
    """Execute multiple SELECTs on a SINGLE connection. Returns list of results."""
    results = []
    with get_conn() as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            for sql, params in queries:
                cur.execute(sql, params or ())
                results.append([dict(row) for row in cur.fetchall()])
    return results


def execute(sql, params=None):
    """Execute an INSERT/UPDATE/DELETE. Returns row count."""
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params or ())
            return cur.rowcount


def query_one(sql, params=None):
    """Execute a SELECT and return a single dict or None."""
    rows = query(sql, params)
    return rows[0] if rows else None


def insert_returning(sql, params=None):
    """Execute an INSERT ... RETURNING and return the result dict."""
    with get_conn() as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(sql, params or ())
            return dict(cur.fetchone())
