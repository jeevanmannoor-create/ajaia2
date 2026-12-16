# AI workflow note

## Tools used for this revision

- ChatGPT was used to inspect the supplied project archive, identify implementation and delivery gaps, propose code changes, and draft the accompanying engineering notes.

## Where AI materially helped

- Reviewed the existing Django models, serializers, permission class, API views, tests, React editor flow, and settings.
- Prepared the initial Django migration matching the existing `Document` and `DocumentShare` models.
- Proposed environment-driven production settings, PostgreSQL URL support, deployment configuration, and additional API test cases.
- Identified a data-loss risk when navigating away during the debounced autosave window and revised the save flow to flush pending changes and retain failed saves for retry.

## Changes made after reviewing generated suggestions

- Kept the existing React + TipTap + Django architecture instead of replacing the stack.
- Preserved the deliberately small viewer/editor permission model and enforced it in the API rather than relying on frontend visibility.
- Kept TXT/MD import scope and the 2 MB limit; did not claim full Markdown rendering or DOCX support.
- Kept SQLite as the local default and made PostgreSQL configurable for deployment.
- Did not claim that a live deployment or video exists; those remain submission tasks.

## Verification status

The source archive was inspected and the changes were applied. The runtime used for this code revision did not have Django installed, and package installation could not reach the package index. Therefore `python manage.py test`, Django system checks, migrations against a real database, and a frontend production build have **not** been executed in this environment. Run the commands in the README on a machine with network/package access and record the actual output here before submission. Also manually test the browser flows using two accounts.

## Remaining limitations

- No real-time collaboration or conflict resolution.
- Markdown source imports as plain text paragraphs.
- No live deployment or walkthrough video is included in this archive.
- A forced browser close or network interruption can still interrupt an in-flight autosave request.
