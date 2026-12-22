import os
from sqlmodel import create_engine, Session
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("NEON_DB_URL")
if not DATABASE_URL:
    raise ValueError("NEON_DB_URL environment variable is not set")

engine = create_engine(DATABASE_URL, echo=False)


def run_migrations():
    from sqlalchemy import text

    statements = [
        'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS category VARCHAR(100)',
        'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS priority VARCHAR(20)',
        'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS due_date TIMESTAMPTZ',
        'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS recurrence VARCHAR(20)',
        'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS tags VARCHAR(500)',
        'CREATE TABLE IF NOT EXISTS audit_events ('
        '  id BIGSERIAL PRIMARY KEY,'
        '  task_id BIGINT,'
        '  user_id TEXT NOT NULL,'
        '  action TEXT NOT NULL,'
        '  payload JSONB,'
        '  created_at TIMESTAMPTZ DEFAULT NOW())',
        'CREATE TABLE IF NOT EXISTS notifications ('
        '  id BIGSERIAL PRIMARY KEY,'
        '  user_id TEXT NOT NULL,'
        '  task_id BIGINT NOT NULL,'
        '  message TEXT NOT NULL,'
        '  action TEXT NOT NULL,'
        '  read BOOLEAN DEFAULT FALSE,'
        '  created_at TIMESTAMPTZ DEFAULT NOW(),'
        '  UNIQUE (task_id, action))',
    ]
    with engine.begin() as conn:
        for statement in statements:
            conn.execute(text(statement))


def get_session():
    with Session(engine) as session:
        yield session
