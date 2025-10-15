# Bodo Path Manager

A Vue 3 + Vite prototype for teachers to draft, organise, and sync learning paths with the Django backend.

## Features

- JWT authentication flow with login/logout and profile caching.
- Dashboard with RxDB-backed local cache, offline-friendly create/update/delete, and manual sync controls.
- Full learning-path editor supporting step ordering, collapsible sections, and block-level editing for text and image content.
- DaisyUI + Tailwind styling with lucide icons for a lean, consistent UI.
- ESLint (flat config) with TypeScript + Vue support to keep the codebase tidy.

## Getting Started

```bash
npm install
npm run dev        # start the Vite dev server
npm run lint       # run ESLint
npm run build      # type-check + production build
```

Set `VITE_API_BASE_URL` in a `.env` if your backend is not served at `/api`.

## Project Structure

- `src/pages` – routed views (`Login`, `Dashboard`, `PathEditor`)
- `src/stores` – Pinia stores for auth and learning paths
- `src/services` – API + RxDB orchestration
- `src/composables` – local editor state machine
- `src/components/path` – step/block editor building blocks

## Sync Notes

- Learning paths persist in RxDB (`dexie` storage) for offline access.
- Local edits mark paths as `pendingSync`; use the dashboard or editor sync button to push updates to the backend.
- Deleting a path removes it locally and attempts a remote delete (errors are logged without blocking the UI).
