# Bodo Path Manager

A Vue 3 + Vite prototype for teachers to draft, organise, and sync learning paths with the Django backend.

## Features

- JWT authentication flow with login/logout and profile caching.
- Dashboard backed by the Django API with manual refresh controls.
- Full learning-path editor supporting step ordering, collapsible sections, and block-level editing for text and image content.
- DaisyUI + Tailwind styling with lucide icons for a lean, consistent UI.
- Pinia handles client-side state while the backend remains the source of truth.
- ESLint (flat config) with TypeScript + Vue support to keep the codebase tidy.

## Getting Started

```bash
npm install
npm run dev        # start the Vite dev server
npm run lint       # run ESLint
npm run build      # type-check + production build
```

### Backend connection

`VITE_API_BASE_URL` is required. Point it at the Django API root (including the `/api` prefix):

```bash
# .env.local
VITE_API_BASE_URL=http://localhost:8000/api
```

The app will refuse to start if the variable is missing, making misconfigurations obvious during development.

## Project Structure

- `src/pages` – routed views (`Login`, `Dashboard`, `PathEditor`)
- `src/stores` – Pinia stores for auth and learning paths
- `src/services` – API integration helpers
- `src/composables` – local editor state machine
- `src/components/path` – step/block editor building blocks
