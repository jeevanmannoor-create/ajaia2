# Fixes applied to this revision

- Added the initial Django migration for `Document` and `DocumentShare`.
- Replaced wildcard hosts and the hard-coded-only settings with environment-driven secret, debug, host, CORS, and production HTTPS settings.
- Added PostgreSQL URL support, WhiteNoise static-file handling, basic DRF throttling, and a Render/Procfile deployment starting point.
- Hardened registration with Django password validators.
- Improved autosave: content/title saves are serialized, pending changes are flushed before Back/Sign out/new-document actions, failed changes are retained for retry, and the browser warns before leaving during a pending/failed save.
- Added five tests, bringing the suite to nine tests, including share/revoke, editor delete denial, share-list privacy, TXT import, and invalid file type rejection.
- Updated README, architecture, AI workflow, submission inventory, and URL placeholder files.

## Verification limitation

Python source syntax, JavaScript/JSX syntax, `package.json`, and `render.yaml` were statically parsed. Full Django tests/migrations and the Vite production build were not run because this environment could not access the Python/npm package registries to install the project's dependencies. The archive is not deployed; replace the URL placeholders and perform the documented runtime checks before submission.
