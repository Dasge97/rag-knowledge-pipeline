# Design: frontend-control-panel

## Modules

- `auth/session.ts`: session middleware and guard.
- `db/usersRepository.ts`: credential verification against PostgreSQL.
- `web/routes.ts`: login/logout/panel routes.
- `web/templates.ts`: Bootstrap HTML templates and client-side polling/actions.

## Security Decisions

- Session cookie httpOnly + sameSite=lax.
- Password verification delegated to PostgreSQL `crypt()`.
- Protected dashboard route via middleware guard.

## UX Decisions

- Single-page Bootstrap control panel.
- Polling every 5s for jobs/rules snapshot.
- Action buttons for worker/processor one-shot execution.
