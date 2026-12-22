# Feature Specification: Advanced Event-Driven Architecture & Dapr Microservices Deployment

**Feature Branch**: `004-dapr-event-driven-deployment`  
**Created**: 2026-08-03  
**Status**: Draft  
**Input**: User description: "Phase 5 (Advanced Event-Driven Architecture & Kubernetes Dapr Microservices Deployment) based on the Phase 4 foundation. Integrate Dapr sidecars across all microservices: backend, frontend, ws-sync, audit-worker, notification-worker, and recurring-worker, maintaining a pub/sub event stream between the backend (publisher) and the workers (subscribers). Provide strict v1alpha1 Dapr components: pubsub (Redpanda/Kafka/Redis/In-Memory as configured), statestore (PostgreSQL using state.postgresql, no invalid spec.auth blocks), secretstores (Kubernetes secret store), and job-scheduler (Dapr Jobs API) for recurring tasks. Enforce the Kubernetes annotations standard: backend declares app-port 8000, ws-sync declares app-port 8080, and background workers (audit-worker, notification-worker, recurring-worker) declare enabled + app-id only, never app-port unless they expose a health-check/callback HTTP listener. Helm chart at ./helm/todo-app with Chart.yaml and values-dev.yaml; Dapr components templated under ./dapr/components and ./helm/todo-app/templates/dapr-components.yaml. Functional verification: all deployments scale to 2 replicas (frontend 1), reach 2/2 Ready with zero crash loops, and kubectl get components.dapr.io -n todo-app lists all 4 components as Active."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Supporting work happens automatically after a task changes (Priority: P1)

When a user creates, updates, completes, or deletes a task, the system must perform all the supporting background work on its own: keeping an audit trail, generating notifications, and pushing real-time updates to connected user sessions. The main application announces the change once; each interested background service picks it up on its own schedule without the main application calling any of them directly.

**Why this priority**: This is the core value of the phase. It decouples the main application from the helper services so new helpers can be added, scaled, or replaced without touching the main application, while all existing user-visible behavior stays consistent.

**Independent Test**: Can be fully tested by creating, updating, and completing a task in a deployed environment and verifying, without configuring any direct integrations, that an audit record is produced, a notification is generated where appropriate, and connected user sessions receive the real-time update.

**Acceptance Scenarios**:

1. **Given** the full system is deployed and healthy, **When** a user creates a task, **Then** an audit record for the creation is produced and a real-time update is delivered to the connected sessions of the task's owner.
2. **Given** a user updates an existing task, **When** the change is saved, **Then** a notification about the change is generated and delivered without the main application contacting the notification service directly.
3. **Given** the change event has been announced, **When** a background service is temporarily unavailable, **Then** the event is retained and processed once the service recovers, with no change permanently lost.

---

### User Story 2 - The whole event-driven system deploys and stays healthy with one command (Priority: P2)

A developer or operator installs the complete six-service system into the cluster with a single command. Every service starts together with its attached messaging sidecar, every deployment reaches its intended ready state (two instances for the workers and backend, one for the user interface), there are no crash loops, and all four messaging infrastructure components report active.

**Why this priority**: Without a reliable, repeatable deployment none of the event-driven value is usable, but the deployment is only meaningful once event processing already works, so it ranks after User Story 1.

**Independent Test**: Can be fully tested by running the documented install command on a clean cluster and verifying ready states, the absence of crash loops, and the health of all messaging infrastructure components.

**Acceptance Scenarios**:

1. **Given** a clean local cluster, **When** the operator runs the documented install command, **Then** all six services install and every deployment reaches its intended ready state (2/2 for the backend and workers, 1/1 for the user interface) with zero crash loops.
2. **Given** the system is installed and healthy, **When** the operator checks the messaging infrastructure component list, **Then** all four components report Active.
3. **Given** a background service that does not expose an HTTP listener, **When** it is deployed, **Then** it still reaches fully ready state with its sidecar attached; the deployment does not stall waiting for a listener.
4. **Given** a deployment runs two instances of a service, **When** one instance is terminated, **Then** it is replaced automatically and the service remains available.

---

### User Story 3 - Recurring tasks run on schedule without human intervention (Priority: P3)

Tasks marked as recurring are rescheduled automatically on their configured cadence by a dedicated background service, so users never have to recreate repeating tasks by hand.

**Why this priority**: This delivers clear product value on top of the architecture, but the architecture is fully usable without it, so it ranks third.

**Independent Test**: Can be fully tested by creating a task with a recurrence rule and observing that a new instance is created automatically at each scheduled time.

**Acceptance Scenarios**:

1. **Given** a task configured to repeat on a cadence, **When** the scheduled time arrives, **Then** a new instance of the task is created automatically without any user action.
2. **Given** the scheduling component is briefly unavailable at the scheduled time, **When** it recovers, **Then** the missed run is processed or clearly marked as retriable; it is never silently lost.

---

### Edge Cases

- **Background service advertises a port it does not serve**: The sidecar cannot initialize and the deployment never reaches ready; the system must fail fast with a clear log message rather than hang indefinitely.
- **Event broker unavailable at publish time**: The event is retained and delivered once the broker is reachable again (at-least-once behavior).
- **Duplicate event delivery**: Background services must handle a delivered event more than once without producing duplicate audit records, notifications, or task instances.
- **Subscriber crashes mid-processing**: The event is redelivered and processed; it is never permanently lost.
- **Missing or invalid secret values**: The affected service fails fast with a message identifying exactly which value is missing; it does not start in a broken-but-running state.
- **Two replicas race on the same scheduled run**: Only one replica acts; no duplicate task instance is created.
- **Rolling update of a service with a sidecar**: New instances become ready before old ones are removed; there is no user-visible downtime.
- **User interface sidecar**: Like background workers, the user interface service does not advertise a listening port unless it actually exposes one to the sidecar.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST run six independently managed services: the main application, the user interface, real-time sync, audit, notifications, and recurring processing.
- **FR-002**: When the main application completes a task lifecycle change (create, update, complete/delete), it MUST announce the change once, and every interested background service MUST receive and process it without being invoked directly by the main application.
- **FR-003**: The audit service MUST produce a durable audit record for every task lifecycle event it receives.
- **FR-004**: The notification service MUST generate a user notification for the lifecycle events that require one.
- **FR-005**: The real-time sync service MUST push task updates to connected user sessions promptly after receiving a change event.
- **FR-006**: The recurring service MUST create a new task instance on the configured cadence for every task marked as recurring.
- **FR-007**: Every service MUST run with an attached messaging sidecar that shares its stable application identity, and the sidecar MUST reach a ready state for every service.
- **FR-008**: A service MUST advertise a listening port only if it actually exposes the HTTP listener used by its messaging sidecar; background services that do not expose such a listener MUST NOT advertise one and MUST still reach fully ready state.
- **FR-009**: The complete system, including all messaging infrastructure components, MUST be installable with a single documented command and MUST install repeatedly with identical results.
- **FR-010**: Durable state used by the messaging layer (scheduled jobs and shared state) MUST survive service restarts.
- **FR-011**: All messaging infrastructure components MUST load and report as Active when the system is healthy.
- **FR-012**: Sensitive configuration consumed by the messaging layer and services MUST come from secure storage and MUST NOT appear in plain text in source control or logs.
- **FR-013**: The system MUST tolerate the temporary unavailability of a background service or the event broker without permanently losing events.
- **FR-014**: Background services MUST process duplicate deliveries without producing duplicate side effects (audit records, notifications, task instances).

### Key Entities

- **Task Change Event**: A single announcement of a task lifecycle change, carrying the change type, the affected task, the acting user, and a timestamp.
- **Event Topic**: A logical grouping of events that background services subscribe to.
- **Audit Record**: A durable log entry describing who did what to which task and when.
- **Notification**: A user-facing message generated in response to a change event.
- **Recurring Task Rule**: The definition of a task's repetition cadence.
- **Scheduled Job**: A scheduled unit of work representing the next recurrence of a recurring task.
- **Sync Message**: A real-time payload pushed to the connected sessions of the affected task's owner.

### User Isolation Requirements *(mandatory for multi-user features)*

- **UI-001**: Every event, notification, and sync message MUST be associated with the user who owns the affected task, and audit records MUST capture the acting user.
- **UI-002**: A notification or sync message MUST be delivered only to sessions of the user who owns the affected task; there MUST be no cross-user delivery.
- **UI-003**: Test scenarios MUST include a cross-user isolation check (activity on User A's task never produces notifications or sync messages visible to User B).

### API Contract Validation *(mandatory if feature exposes REST endpoints)*

- **AC-001**: The delivery contract between the event broker and each subscriber MUST be stable and versioned before any service depends on it, and the event payload schema MUST be documented.
- **AC-002**: The real-time sync service MUST expose a documented connection/health contract used by the messaging layer, and the corresponding endpoint paths and payloads MUST be validated.
- **AC-003**: Event payloads MUST be validated on publish and on receipt; invalid payloads MUST be rejected or quarantined with a clear error and MUST NOT be silently dropped.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A developer can install the full system with one documented command and all six services reach their intended ready state within 5 minutes.
- **SC-002**: 100% of task lifecycle events published during steady-state operation are received and processed by every subscribed background service (zero permanent loss).
- **SC-003**: A task change is reflected to connected user sessions within 2 seconds of the change being saved.
- **SC-004**: A recurring task creates its next instance within 1 minute of its scheduled time.
- **SC-005**: All four messaging infrastructure components report Active when the system is healthy.
- **SC-006**: No service enters a crash loop; every deployment shows zero unintended restarts after reaching steady state.
- **SC-007**: Simulated unavailability of a background service or the event broker recovers automatically with no permanently lost or duplicated side effects.

## Assumptions

- **Messaging runtime**: A current stable release of the Dapr runtime is installed in the target cluster; this phase wires the application to it via sidecars and components. The feature name uses "Dapr" per the user description; functional requirements are expressed as observable behaviors.
- **Event broker**: The event broker is configurable; local development uses a lightweight in-process default, and shared deployments use a persistent message broker (Redpanda, Kafka, or Redis), selected purely by configuration.
- **State store**: Durable state used by the messaging layer is persisted to the same database already used by the application, through the state store component.
- **Job scheduling**: The recurring service is the only one that requires the job scheduler; the audit and notification services are purely subscription-driven.
- **User interface sidecar**: The user interface service gets a messaging sidecar but, like the background workers, does not advertise a listening port unless it exposes one to the sidecar.
- **No new user-facing features**: Existing user-visible capabilities (task CRUD, chat assistant, authentication) MUST keep working unchanged; this phase introduces no new end-user product features.
- **Verification environment**: Verification is performed against a local single-node cluster, consistent with the previous phase.
