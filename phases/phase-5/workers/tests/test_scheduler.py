from datetime import datetime, timedelta, timezone

from recurring_worker.scheduler import advance_iso, compute_next_run, normalize_recurrence


def test_normalize_recurrence():
    assert normalize_recurrence("Daily") == "daily"
    assert normalize_recurrence("weekly") == "weekly"
    assert normalize_recurrence("MONTHLY") == "monthly"
    assert normalize_recurrence("yearly") is None
    assert normalize_recurrence(None) is None


def test_compute_next_run_daily():
    base = datetime(2026, 8, 3, 12, 0, 0, tzinfo=timezone.utc)
    nxt = compute_next_run("daily", base.isoformat())
    assert datetime.fromisoformat(nxt) == base + timedelta(days=1)


def test_compute_next_run_weekly_and_monthly():
    base = datetime(2026, 8, 3, 12, 0, 0, tzinfo=timezone.utc)
    assert datetime.fromisoformat(compute_next_run("weekly", base.isoformat())) == base + timedelta(days=7)
    assert datetime.fromisoformat(compute_next_run("monthly", base.isoformat())) == base + timedelta(days=30)


def test_compute_next_run_from_now():
    before = datetime.now(timezone.utc)
    nxt = datetime.fromisoformat(compute_next_run("daily"))
    after = datetime.now(timezone.utc)
    assert before < nxt <= after + timedelta(days=1)


def test_advance_iso():
    assert advance_iso(None, "daily") is None
    assert advance_iso("2026-08-03T12:00:00+00:00", "daily") == "2026-08-04T12:00:00+00:00"
