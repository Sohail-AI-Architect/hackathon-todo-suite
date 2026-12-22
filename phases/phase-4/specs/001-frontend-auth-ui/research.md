# Research: Next.js Frontend & Authentication

## Technology Decisions

### Next.js 14.2.2 (App Router)

- **Decision**: Use Next.js 14.2.2 with App Router for all routing.
- **Rationale**: App Router is the recommended pattern in Next.js 14. It
  provides server components by default, nested layouts, streaming SSR, and
  route groups — all required for this feature.
- **Alternatives considered**: Pages Router (deprecated in Next.js 14),
  Remix (different ecosystem), Vite + React Router (lacks SSR).

### Better Auth with JWT Plugin

- **Decision**: Better Auth client library with JWT plugin for authentication.
- **Rationale**: Better Auth is the mandated auth solution per the
  constitution. Its JWT plugin handles token issuance, validation, and refresh
  out of the box.
- **Alternatives considered**: NextAuth.js (different provider model),
  Supabase Auth (external dependency).

### Tailwind CSS with Dark Theme

- **Decision**: Tailwind CSS for all styling, custom dark/neon glow theme.
- **Rationale**: Constitution mandates Tailwind. Dark theme aligns with the
  product aesthetic requirement (FR-015).
- **Alternatives considered**: CSS Modules, styled-components (not permitted).

### Testing Stack

- **Decision**: Vitest + React Testing Library for component tests; Playwright
  for E2E tests.
- **Rationale**: Vitest is the fastest-growing test runner with first-class
  TypeScript support. React Testing Library encourages testing user behavior
  over implementation. Playwright enables cross-browser E2E coverage for auth
  flows.
- **Alternatives considered**: Jest (slower, more config needed for ESM),
  Cypress (heavier, different programming model).

### API Client Pattern

- **Decision**: Single `frontend/lib/api.ts` module that wraps `fetch()` with
  automatic JWT header injection and 401 interception.
- **Rationale**: Centralizes auth header logic, simplifies every component's
  data fetching, and provides a single point for error handling (token expiry
  detection → redirect to sign-in).
- **Alternatives considered**: Axios interceptors (extra dependency), per-component
  fetch calls (duplication, error-prone).
