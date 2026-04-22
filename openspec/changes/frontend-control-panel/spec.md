# Spec: frontend-control-panel

## Requirements

1. The system MUST provide a web login page for user authentication.
2. The system MUST define a migration that seeds an admin user with username `admin` and password `admin1234` using password hashing.
3. The system MUST expose a protected dashboard page requiring authenticated session.
4. The dashboard MUST include UI containers and polling hooks to display job state counts and current running jobs from existing API endpoints.
5. The dashboard MUST include action controls wired to existing API endpoints for crawl, worker run-once, and processor run-once.
6. The dashboard MUST include a rules table container and rendering hook for persisted rules from existing API endpoints.

## Scenarios

### Requirement 1 and 3
- Given an unauthenticated user
- When visiting `/panel`
- Then user is redirected to `/login`

### Requirement 2
- Given migration files in repository
- When reviewing auth migration
- Then admin seed statement exists and uses hashing via `crypt(...)`

### Requirement 4 and 6
- Given an authenticated user in dashboard
- When loading `/panel`
- Then HTML includes monitoring containers and JS hooks for `/jobs` and `/rules`

### Requirement 5
- Given an authenticated user
- When loading `/panel`
- Then HTML includes action controls and JS hooks for `/crawl`, `/workers/run-once`, and `/processor/run-once`
