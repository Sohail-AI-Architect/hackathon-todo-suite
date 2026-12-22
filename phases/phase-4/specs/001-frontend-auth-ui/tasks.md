---

description: "Task list for Next.js Frontend & Authentication feature"
---

# Tasks: Next.js Frontend & Authentication

**Input**: Design documents from `/specs/001-frontend-auth-ui/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Test tasks are NOT included — spec does not request TDD. Testing infrastructure is set up in Phase 1.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Web app**: `frontend/src/`
- All paths relative to repository root.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [x] T001 Initialize Next.js 14.2.2 project with TypeScript at `frontend/` using `create-next-app`
- [x] T002 [P] Configure Tailwind CSS with custom dark/neon glow theme in `frontend/tailwind.config.ts`
- [x] T003 [P] Configure TypeScript strict mode in `frontend/tsconfig.json`
- [x] T004 [P] Install and configure Vitest + React Testing Library in `frontend/vitest.config.ts`
- [x] T005 [P] Create project directory structure under `frontend/src/app/`, `frontend/src/components/`, `frontend/src/lib/`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T006 Create centralized API client with JWT Bearer token injection at `frontend/src/lib/api.ts`
- [x] T007 [P] Create TypeScript type definitions (User, Task, AuthResponse, ApiResponse, payloads) at `frontend/src/lib/types.ts`
- [x] T008 Create root layout with Better Auth provider at `frontend/src/app/layout.tsx`
- [x] T009 [P] Configure environment variables in `frontend/.env.local` with API base URL

### Cross-Cutting Constitution Tasks (MUST be included in every feature)

Based on Phase II Multi-User Todo Constitution v1.0.0:

- [x] T010 [P] User Isolation: Verify every endpoint filters by `user_id` from JWT (configured in `frontend/src/lib/api.ts`)
- [x] T011 [P] API Contract Compliance: Validate all endpoint paths and payloads match contracts in `specs/001-frontend-auth-ui/contracts/`
- [x] T012 [P] Type Safety: Enable `strict: true` in `frontend/tsconfig.json` and configure Pydantic validation on backend
- [x] T013 [P] Automated Validation: Configure ESLint and Vitest in `frontend/`

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - User Registration and Sign-In (Priority: P1) 🎯 MVP

**Goal**: A new visitor can sign up with email/password, sign in with their credentials, and be redirected to the dashboard. Existing users can sign in and land on the dashboard.

**Independent Test**: A new user can complete the full sign-up flow with a valid email and password, see a success confirmation, then sign in with those credentials and land on the dashboard.

### Implementation for User Story 1

- [x] T014 [P] [US1] Create sign-up page route at `frontend/src/app/sign-up/page.tsx`
- [x] T015 [P] [US1] Create sign-in page route at `frontend/src/app/sign-in/page.tsx`
- [x] T016 [P] [US1] Create shared AuthForm component at `frontend/src/components/AuthForm.tsx`
- [x] T017 [US1] Implement form validation (email format, password >= 8 chars, confirm password match) in `frontend/src/components/AuthForm.tsx`
- [x] T018 [US1] Integrate Better Auth sign-up (POST /api/auth/signup) in `frontend/src/app/sign-up/page.tsx`
- [x] T019 [US1] Integrate Better Auth sign-in (POST /api/auth/signin) in `frontend/src/app/sign-in/page.tsx`
- [x] T020 [US1] Implement session persistence (store JWT, redirect to dashboard) in `frontend/src/lib/api.ts`
- [x] T021 [US1] Create auth-gated dashboard layout at `frontend/src/app/dashboard/layout.tsx` with redirect to `/sign-in` for unauthenticated users
- [x] T022 [US1] Implement error handling for sign-up (duplicate email) and sign-in (invalid credentials)
- [x] T023 [US1] Implement 401 interception in `frontend/src/lib/api.ts` to redirect to `/sign-in` on token expiry

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Task Dashboard (Priority: P2)

**Goal**: An authenticated user can create, view, toggle, edit, and delete tasks. Tasks are categorized into Active and Completed. Grid/List view toggle available.

**Independent Test**: An authenticated user can create a task, see it appear in the Active list, mark it as complete, see it move to Completed, and delete it.

### Implementation for User Story 2

- [x] T024 [P] [US2] Create dashboard page layout at `frontend/src/app/dashboard/page.tsx` with Active/Completed sections
- [x] T025 [P] [US2] Create TaskForm component at `frontend/src/components/TaskForm.tsx` with title and description inputs
- [x] T026 [P] [US2] Create TaskCard component at `frontend/src/components/TaskCard.tsx` for grid view
- [x] T027 [P] [US2] Create TaskList component at `frontend/src/components/TaskList.tsx` for list view
- [x] T028 [P] [US2] Create TaskSection component at `frontend/src/components/TaskSection.tsx` with Active/Completed grouping
- [x] T029 [P] [US2] Create ViewToggle component at `frontend/src/components/ViewToggle.tsx` for grid/list switching
- [x] T030 [US2] Implement task fetching via GET /api/tasks in `frontend/src/app/dashboard/page.tsx`
- [x] T031 [US2] Implement task creation via POST /api/tasks in `frontend/src/components/TaskForm.tsx`
- [x] T032 [US2] Implement task completion toggle via PUT /api/tasks/{id} in `frontend/src/components/TaskCard.tsx`
- [x] T033 [US2] Implement inline task editing via PUT /api/tasks/{id} in `frontend/src/components/TaskCard.tsx`
- [x] T034 [US2] Implement task deletion via DELETE /api/tasks/{id} with confirmation in `frontend/src/components/TaskCard.tsx`
- [x] T035 [US2] Implement Grid/List view toggle logic in `frontend/src/components/ViewToggle.tsx` with state in dashboard page
- [x] T036 [US2] Add loading states and error handling for all task API operations

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - Landing Page Brand Experience (Priority: P3)

**Goal**: A visitor sees the landing page with a modern hero section, feature highlights, and CTA buttons to sign up or sign in.

**Independent Test**: A visitor can view the landing page, read feature highlights, and navigate to sign-up or sign-in via the call-to-action buttons.

### Implementation for User Story 3

- [x] T037 [P] [US3] Create landing page at `frontend/src/app/page.tsx` with hero section and feature highlights
- [x] T038 [P] [US3] Create HeroSection component at `frontend/src/components/HeroSection.tsx` with glassmorphism design and "Manage Tasks Stay Organized" tagline
- [x] T039 [P] [US3] Create FeatureCards component at `frontend/src/components/FeatureCards.tsx` with four highlights (Simple Management, Track Progress, Secure & Private, Lightning Fast)
- [x] T040 [US3] Add CTA buttons ("Get Started Free" → `/sign-up`, "Sign In" → `/sign-in`) in `frontend/src/components/HeroSection.tsx`
- [x] T041 [US3] Apply dark/neon glow theme styling to landing page in `frontend/src/app/page.tsx`

**Checkpoint**: All user stories should now be independently functional

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [x] T042 [P] Add global CSS styles for neon glow theme in `frontend/src/app/globals.css`
- [x] T043 [P] Run `npm run lint` and fix all warnings across `frontend/`
- [x] T044 [P] Run `npx tsc --noEmit` and fix all type errors across `frontend/`
- [x] T045 Verify unauthenticated redirect: accessing `/dashboard` without token redirects to `/sign-in` (implemented in `frontend/src/app/dashboard/layout.tsx`)
- [x] T046 Verify 401 interception: expired token triggers redirect to `/sign-in` (implemented in `frontend/src/lib/api.ts`)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3)
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - Depends on US1 for auth session but tasks are independently testable
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) - No dependencies on other stories (public page)

### Within Each User Story

- Components before integration
- UI before API wiring
- Core implementation before error handling
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, all user stories can start in parallel (if team capacity allows)
- Within a story, component creation tasks marked [P] can run in parallel
- US3 (Landing Page) has zero dependency on auth — can be built parallel to US1 and US2

---

## Parallel Example: User Story 1

```bash
# Launch all page and component creation tasks for US1 together:
Task: "Create sign-up page route at frontend/src/app/sign-up/page.tsx"
Task: "Create sign-in page route at frontend/src/app/sign-in/page.tsx"
Task: "Create shared AuthForm component at frontend/src/components/AuthForm.tsx"

# After components are created, wire up auth integration:
Task: "Integrate Better Auth sign-up in frontend/src/app/sign-up/page.tsx"
Task: "Integrate Better Auth sign-in in frontend/src/app/sign-in/page.tsx"
```

## Parallel Example: User Story 2

```bash
# Launch all component creation tasks for US2 together:
Task: "Create TaskForm component at frontend/src/components/TaskForm.tsx"
Task: "Create TaskCard component at frontend/src/components/TaskCard.tsx"
Task: "Create TaskList component at frontend/src/components/TaskList.tsx"
Task: "Create TaskSection component at frontend/src/components/TaskSection.tsx"
Task: "Create ViewToggle component at frontend/src/components/ViewToggle.tsx"

# After components are ready, wire up API operations:
Task: "Implement task fetching via GET /api/tasks in frontend/src/app/dashboard/page.tsx"
Task: "Implement task creation via POST /api/tasks in frontend/src/components/TaskForm.tsx"
```

## Parallel Example: User Story 3

```bash
# All US3 tasks can run in parallel:
Task: "Create HeroSection component at frontend/src/components/HeroSection.tsx"
Task: "Create FeatureCards component at frontend/src/components/FeatureCards.tsx"
Task: "Create landing page at frontend/src/app/page.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1 (Auth + Dashboard layout)
4. **STOP and VALIDATE**: Test sign-up and sign-in independently
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo
5. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 (Auth)
   - Developer B: User Story 3 (Landing Page - no auth dependency)
   - Developer A (after US1): User Story 2 (Dashboard)
3. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- API endpoints follow contracts in `specs/001-frontend-auth-ui/contracts/`
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence
