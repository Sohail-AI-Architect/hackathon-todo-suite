# Research: Console Todo App (Phase I)

## Overview

No unknowns requiring resolution. All technical context was explicitly provided
in the `/sp.plan` user input. This document records the confirmed decisions.

## Resolved Decisions

### Language & Runtime

- **Decision**: Python 3.13+
- **Rationale**: Explicit requirement — provides latest type hinting features,
  improved error messages, and UV compatibility.
- **Alternatives**: Not considered (explicit requirement).

### Dependency Management

- **Decision**: UV
- **Rationale**: Explicit requirement — faster than pip/poetry, pyproject.toml
  based, native lockfile support.
- **Alternatives**: pip + venv (slower), Poetry (heavier), PDM (less ecosystem).

### Testing Framework

- **Decision**: pytest 8.x
- **Rationale**: Industry standard for Python. Zero-config discovery, rich
  assertion introspection, parametrize support for all 5 CRUD test scenarios.
- **Alternatives**: unittest (more boilerplate), doctest (limited scope).

### Storage Strategy

- **Decision**: In-memory Python dict keyed by auto-incrementing int ID
- **Rationale**: O(1) lookups by ID, straightforward serialization if Phase II
  adds persistence, dict comprehension makes list filtering trivial.
- **Alternatives**: list (O(n) lookups), SQLite (forbidden by Phase I constraint).

### Project Structure

- **Decision**: Three flat source modules under `src/`
- **Rationale**: MVP-scale app doesn't warrant subdirectories. Separation of
  concerns achieved via module boundaries (models / manager / cli).
- **Alternatives**: Single monolithic file (violates modularity principle),
  layered subdirectories (premature — YAGNI for 3 files).

### Task ID Strategy

- **Decision**: Auto-incrementing integer starting at 1
- **Rationale**: Simple, user-friendly (short IDs for typing), deterministic,
  matches spec requirement. Python `int` is unbounded.
- **Alternatives**: UUID (verbose for CLI typing), random int (collision risk).

### Menu Design

- **Decision**: Numbered menu (1-6) via `input()` within a `while True` loop
- **Rationale**: Lowest cognitive load for CLI users. Self-explanatory per SC-004.
- **Alternatives**: argparse/click (too heavy for interactive loop), curses/TUI
  (out of scope for Phase I — adds unnecessary complexity).
