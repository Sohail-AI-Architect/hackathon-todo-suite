from datetime import datetime, timedelta, timezone
from typing import Optional

# Monthly is approximated as 30 days (documented in research.md §7).
INTERVAL_SECONDS = {
    "daily": 24 * 3600,
    "weekly": 7 * 24 * 3600,
    "monthly": 30 * 24 * 3600,
}


def normalize_recurrence(recurrence: Optional[str]) -> Optional[str]:
    """Return the normalized recurrence key if supported, else None."""
    if not recurrence:
        return None
    value = recurrence.strip().lower()
    return value if value in INTERVAL_SECONDS else None


def compute_next_run(recurrence: str, base_iso: Optional[str] = None) -> Optional[str]:
    """Compute the next run timestamp (ISO-8601, UTC) for a recurrence interval."""
    interval = normalize_recurrence(recurrence)
    if not interval:
        return None
    if base_iso:
        base = datetime.fromisoformat(base_iso)
        if base.tzinfo is None:
            base = base.replace(tzinfo=timezone.utc)
    else:
        base = datetime.now(timezone.utc)
    return (base + timedelta(seconds=INTERVAL_SECONDS[interval])).isoformat()


def advance_iso(date_iso: Optional[str], recurrence: str) -> Optional[str]:
    """Advance an ISO date by one recurrence interval (for the next task due_date)."""
    if not date_iso:
        return None
    return compute_next_run(recurrence, date_iso)
