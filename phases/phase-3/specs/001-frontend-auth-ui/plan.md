# Implementation Plan: Next.js Frontend & Authentication

**Branch**: `001-frontend-auth-ui` | **Date**: 2026-07-29 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/001-frontend-auth-ui/spec.md`

## Summary

Build the Next.js 14.2.2 (App Router) frontend with TypeScript and Tailwind
CSS. Integrate Better Auth with JWT plugin for sign-up, sign-in, and
authenticated session handling. Deliver three pages: landing (`/`), auth
(`/sign-up`, `/sign-in`), and dashboard (`/dashboard`) with full task CRUD
capabilities. The API client at `frontend/lib/api.ts` attaches Bearer tokens
to all requests.

## Technical Context

**Language/Version**: TypeScript (Next.js 14.2.2, React 18)  
**Primary Dependencies**: next@14.2.2, react@18, better-auth, tailwindcss,
  typescript, vitest, @testing-library/react  
**Storage**: N/A (frontend only; backend handles persistence)  
**Testing**: Vitest + React Testing Library (unit/component); Playwright (E2E)  
**Target Platform**: Modern web browsers (Chromium, Firefox, Safari)  
**Project Type**: Web application (frontend layer)  
**Performance Goals**: Landing page interactive <3s on broadband; dashboard
  loads <2s post-auth  
**Constraints**: App Router only; client/server component separation; JWT
  Bearer auth on every API call  
**Scale/Scope**: Individual user task management; session-bound scope

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Gates derived from Phase II Multi-User Todo Application Constitution v1.0.0:

1. **Spec-First Enforcement** — Does every code change in this plan originate
   from an approved `/specs/` document? **YES** — spec.md exists and defines
   all user stories and FRs.
2. **Traceability** — Are all changes traceable to a user story, API contract,
   or DB schema? **YES** — every component maps to a user story (US1-US3)
   and functional requirement (FR-001 through FR-015).
3. **Automated Validation** — Does the plan include automated tests, type
   checking, and contract validation in the task breakdown? **YES** — Vitest
   for unit/component tests, strict TypeScript, contract validation per AC.
4. **User Isolation** — Does the data model and every endpoint enforce
   `user_id` scoping? **YES** — API client injects JWT; backend scopes by
   `user_id` per UI-001/UI-002; frontend enforces auth gates per FR-005.
5. **API Contract Compliance** — Do all proposed endpoints match the
   documented paths/methods/payloads in `/specs/api/`? **YES** — endpoints
   defined in spec Assumptions section match REST conventions.
6. **Type Safety** — Does the plan account for strict TypeScript and Pydantic
   validations? **YES** — `strict: true` in tsconfig, Pydantic models on
   backend.

All gates pass. No violations to track.

## Project Structure

### Documentation (this feature)

```text
specs/001-frontend-auth-ui/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
└── tasks.md             # Phase 2 output (/sp.tasks)
```

### Source Code (repository root)

```text
frontend/
├── src/
│   ├── app/
│   │   ├── page.tsx              # Landing page (/)
│   │   ├── layout.tsx            # Root layout with providers
│   │   ├── sign-in/
│   │   │   └── page.tsx          # Sign-in page
│   │   ├── sign-up/
│   │   │   └── page.tsx          # Sign-up page
│   │   └── dashboard/
│   │       ├── page.tsx          # Dashboard page
│   │       └── layout.tsx        # Auth-gated dashboard layout
│   ├── components/
│   │   ├── HeroSection.tsx       # Landing hero with CTA
│   │   ├── FeatureCards.tsx       # Feature highlights grid
│   │   ├── AuthForm.tsx          # Shared sign-in/sign-up form
│   │   ├── TaskForm.tsx          # Task creation form
│   │   ├── TaskCard.tsx          # Single task card (grid view)
│   │   ├── TaskList.tsx          # Task list (list view)
│   │   ├── TaskSection.tsx       # Active/Completed task section
│   │   └── ViewToggle.tsx        # Grid/List view toggle
│   └── lib/
│       └── api.ts               # Centralized API client with JWT
├── public/
├── tailwind.config.ts
├── tsconfig.json
├── next.config.js
└── package.json
```

**Structure Decision**: Web application — frontend only. All source lives
under `frontend/`. The backend is a separate codebase (FastAPI). Component
separation follows App Router conventions: server components for static
content, client components for interactive elements.

## Complexity Tracking

> No constitution violations detected — this section is intentionally empty.
