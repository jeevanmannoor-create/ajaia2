# Ajaia Docs

A lightweight collaborative document editor built with React, TipTap, Django REST Framework, and SQLite/PostgreSQL. It supports account registration/login, rich-text documents, debounced autosave, `.txt` / `.md` import, and owner-managed viewer/editor sharing.

## Features

- Create, rename, edit, save, reopen, and delete documents.
- TipTap JSON persistence for headings, bold, italic, underline, lists, and blockquotes.
- Autosave status with a flush before leaving the editor; failed changes remain queued for a retry.
- Import UTF-8 `.txt` and `.md` files up to 2 MB. Markdown is imported as plain paragraphs, not converted into formatted Markdown blocks.
- Token-based registration and login.
- Owner, viewer, and editor access enforced by the API. Only owners can manage sharing or delete a document.
- Nine API tests covering document persistence, access rules, sharing lifecycle, and file validation.

## Requirements

- Python 3.10+
- Node.js 18+
- npm

## Local setup

### Backend

```bash
cd ajaia_docs_backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\\Scripts\\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

The API runs at `http://127.0.0.1:8000/api/`.

### Frontend

In a second terminal:

```bash
cd ajaia_docs_backend/frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. The frontend uses `VITE_API_URL` from `.env`; the default points to the local API. Restart Vite after changing it.

## Authentication and sharing demo

Register two accounts from the sign-up screen, for example:

- `jeevan-demo` (owner)
- `alex-demo` (recipient)

Use separate browser profiles or an incognito window to sign in as each account. Share a document from the owner account by entering the recipient's username. The recipient sees it in **Shared with me**. Choose Viewer to test read-only access or Editor to test editing. No fixed demo passwords are committed to the repository; create your own accounts locally.

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/register/` | Register and receive token |
| POST | `/auth/login/` | Login and receive token |
| GET | `/auth/me/` | Current user |
| GET/POST | `/documents/` | List/create documents |
| GET/PATCH/DELETE | `/documents/{id}/` | Read/update/delete (delete owner only) |
| GET/POST/DELETE | `/documents/{id}/shares/` | Owner manages shares |
| POST | `/import/` | Import `.txt` or `.md` |

Send `Authorization: Token <token>` on authenticated requests. Share body: `{"username":"alex-demo","permission":"viewer"}` where permission is `viewer` or `editor`.

## Tests

```bash
python manage.py test
```

The tests cover owner create/reopen with content persistence, viewer read-only behavior, editor updates, private-document isolation, editor delete denial, share/revoke, share-list privacy, valid TXT import, and unsupported file rejection.

## Deployment

A Render blueprint is included in `render.yaml` as a starting point for a web service plus PostgreSQL. Before deploying:

1. Create the service from the blueprint and confirm the PostgreSQL database is attached.
2. Set `CORS_ALLOWED_ORIGINS` to the exact deployed frontend origin (no trailing slash).
3. Set `DJANGO_ALLOWED_HOSTS` to the backend hostname.
4. Set `VITE_API_URL` in the frontend host to `https://<backend-host>/api` and redeploy the frontend.
5. Verify registration, create/edit/reopen, import, sharing, and permissions on the public URLs.

Production mode requires `DJANGO_SECRET_KEY`; `DJANGO_DEBUG=False` is configured in the Render blueprint. The application uses PostgreSQL when `DATABASE_URL` is set and SQLite locally. Do not use ephemeral SQLite storage for a public deployment because the database may be lost on redeploy/restart. Use a persistent managed database. The included blueprint is configuration, not proof that a deployment has been created or tested.

For a manual deployment, configure these environment variables:

- `DJANGO_DEBUG=False`
- `DJANGO_SECRET_KEY=<long-random-secret>`
- `DJANGO_ALLOWED_HOSTS=<backend-hostname>`
- `CORS_ALLOWED_ORIGINS=https://<frontend-hostname>`
- `DATABASE_URL=<PostgreSQL connection URL>`

## Scope and limitations

- No real-time simultaneous editing or conflict-resolution protocol.
- No DOCX/PDF import, comments, version history, or password-reset email flow.
- Markdown imports as plain paragraph text.
- Token authentication is intentionally lightweight; add token rotation/revocation and account recovery before production use.
- Autosave protects pending edits when using the editor's Back or Sign out controls. A browser crash, forced tab close, or network loss during an in-flight request can still lose the most recent keystrokes.

See [ARCHITECTURE.md](ARCHITECTURE.md) and [AI_WORKFLOW.md](AI_WORKFLOW.md) for design and workflow notes.

The Render blueprint intentionally expects an externally provisioned PostgreSQL `DATABASE_URL` (for example, a persistent managed PostgreSQL service you select). This avoids relying on an ephemeral SQLite file or an expiring platform-provided database. Confirm the database provider's free-tier persistence/limits before using it for reviewer data.
# ajaia
# ajaia-
# ajaia-
