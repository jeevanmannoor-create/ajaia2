# Architecture and scope decisions

## Overview

React + Vite renders the dashboard and TipTap editor. It communicates with Django REST Framework through a JSON API. Django's built-in user model handles accounts; DRF token authentication protects the API. SQLite is the local default, while `DATABASE_URL` enables PostgreSQL for hosted environments.

## Data model

- `User`: Django's built-in user model.
- `Document`: owner, title, TipTap-compatible JSON body, created/updated timestamps.
- `DocumentShare`: unique document/user pair with `viewer` or `editor` permission.

The initial schema is committed in `documents/migrations/0001_initial.py` so a fresh checkout can run `python manage.py migrate`.

## Request and access flow

1. A user registers or logs in and receives a DRF token.
2. The frontend sends `Authorization: Token <token>` on protected requests.
3. The document queryset returns only documents owned by or explicitly shared with the current user.
4. Object permissions allow owners full access, viewers read-only access, and editors read/update access. Shared users cannot delete documents. Only owners can list, grant, update, or revoke shares.
5. Document bodies are stored as TipTap JSON in a JSON column, retaining formatting structure on reopen.

Authorization is enforced in the backend, not only by hiding frontend controls.

## Autosave behavior

Content and title changes are debounced. The editor flushes pending changes before its Back and Sign out actions. Save requests are serialized to avoid overlapping writes; failed payloads are retained for retry, and the browser warns before closing while a save is pending or failed. A forced browser termination or network interruption during an in-flight request can still interrupt the latest save; this MVP does not implement an offline queue or server-side revision conflict resolution.

## File import

The API accepts UTF-8 `.txt` and `.md` files up to 2 MB, checks the extension and decoding, and creates a document. Markdown is currently retained as plain paragraph text rather than parsed into formatted blocks.

## Configuration and deployment

- Local defaults: `DEBUG=True`, SQLite, localhost CORS origins.
- Production: set `DJANGO_DEBUG=False`, a unique `DJANGO_SECRET_KEY`, exact `DJANGO_ALLOWED_HOSTS`, and exact `CORS_ALLOWED_ORIGINS`.
- Set `DATABASE_URL` to a managed PostgreSQL URL for persistent hosted data. Do not rely on an ephemeral deployment filesystem for SQLite.
- HTTPS-only cookies, HSTS, secure redirect, host validation, and basic DRF throttling are enabled in production mode.
- `render.yaml` and `Procfile` are deployment starting points, not evidence of an already deployed service.

## Priorities

1. Reliable document create/edit/reopen with formatting preservation.
2. Backend-enforced access control.
3. Small and understandable sharing model.
4. File import with clear validation and scope.
5. Local reproducibility and a practical production configuration path.

## Deliberate cuts

- No real-time co-editing, presence, or conflict-resolution protocol.
- No comments, suggestion mode, version history, or offline editing.
- No DOCX/PDF import; `.txt` and `.md` only.
- No full Markdown parsing.
- No password reset, email verification, token rotation UI, or audit trail.

## Next improvements

Add browser-level end-to-end tests, retry/backoff and offline draft recovery, optimistic concurrency/version checks, Markdown conversion, password recovery, and deployment smoke tests.
