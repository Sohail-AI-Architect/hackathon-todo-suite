import os

import psycopg2
from psycopg2.extras import RealDictCursor


def get_connection():
    """Return a psycopg2 connection to the application database.

    Prefers DATABASE_URL, falls back to NEON_DB_URL (both supplied by the
    Kubernetes Secret in deployments).
    """
    url = os.getenv("DATABASE_URL") or os.getenv("NEON_DB_URL")
    if not url:
        raise RuntimeError("DATABASE_URL or NEON_DB_URL must be set")
    return psycopg2.connect(url, cursor_factory=RealDictCursor)
