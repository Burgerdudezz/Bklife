# Bklife

Bklife is a desktop-first **personal life operating system** built with Electron + React + TypeScript.
It combines calendar planning, budget tracking, calorie tracking, and a unified dashboard in one local-first app.

## Vision

Bklife helps you operate daily life from a single system:

- Calendar as the primary planning surface
- Budget visibility for monthly control
- Calorie tracking for health consistency
- Dashboard summaries and quick actions

## Tech Stack

- Electron (main/preload/renderer separation)
- React + TypeScript + Vite
- React Router
- SQLite (`better-sqlite3`)
- Zustand state stores
- Day.js
- Zod validation

## Setup

```bash
npm install
```

## Run in Development

```bash
npm run dev
```

This starts:

- Vite renderer dev server
- Electron main/preload TypeScript watcher
- Electron app with secure preload bridge

## Build

```bash
npm run build
```

Build outputs:

- `dist/` renderer bundle
- `dist-electron/` Electron main/preload bundle

## Package Desktop Binaries

```bash
npm run package
```

Electron Builder is configured for Linux AppImage, macOS DMG, and Windows NSIS installer outputs.

## Module Routes

- `/` Dashboard
- `/calendar` Calendar
- `/budget` Budget
- `/calories` Calories
- `/settings` Settings + Google integration state

## Architecture

### Feature-first renderer

```txt
src/
  app/
  modules/
    calendar/
    budget/
    calories/
    dashboard/
    settings/
  shared/
```

Each module owns pages, services, store, and types.

### Electron IPC architecture

- Renderer cannot access Node APIs directly
- `electron/preload.ts` exposes a typed `window.bklife` bridge
- Main process registers IPC handlers by module:
  - `calendar.ipc.ts`
  - `budget.ipc.ts`
  - `calories.ipc.ts`
  - `system.ipc.ts`
- IPC payloads are validated with Zod schemas (`electron/ipc/contracts.ts`)

### Database

SQLite schema and migrations:

- `electron/db/schema.sql`
- `electron/db/migrations/001_init.sql`

Core tables:

- `users`
- `calendar_events`
- `calendar_sync_queue`
- `budget_transactions`
- `budget_categories`
- `budget_goals`
- `calorie_entries`
- `calorie_goals`
- `app_settings`
- `connected_accounts`

Date-heavy indexes are included for calendar, budget, and calorie queries.

## Security Notes

- `contextIsolation: true`
- `sandbox: true`
- `nodeIntegration: false`
- DB and integration operations only via IPC handlers
- Renderer only receives minimal API surface via preload bridge
- No hardcoded secrets in renderer or source

## Google Calendar Integration (Scaffold)

Scaffolded files:

- `electron/services/googleOAuth.ts`
- `electron/services/googleCalendar.ts`

Current behavior:

- Connect/disconnect/sync IPC endpoints exist
- Placeholder responses are returned until OAuth credentials are configured

Environment TODOs (do not hardcode secrets):

- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REDIRECT_URI`

## BKalendar Migration Notes

Reference project: https://github.com/bkalendar/bkalendar.github.io (MIT)

Migration checklist:

- [x] Calendar service boundary separated from UI
- [x] Calendar IPC contract centralized and typed
- [x] Local event CRUD implemented in SQLite
- [x] Sync queue table added for Google sync retry flow
- [ ] Port BKalendar month/week/day rendering components
- [ ] Port BKalendar event editing UX components
- [ ] Port/align recurrence and advanced reminder logic
- [ ] Replace scaffolded Google sync with full two-way sync engine

## Development Workflow

```bash
npm run lint
npm run test
npm run build
```

## Attribution and Licensing

- This project is MIT licensed (`LICENSE`)
- BKalendar attribution details are tracked in `THIRD_PARTY_NOTICES.md`

## Roadmap

### MVP

- [x] Electron + React + TypeScript desktop baseline
- [x] SQLite persistence and migrations
- [x] Calendar, budget, and calorie local CRUD
- [x] Unified dashboard
- [x] Settings and Google integration scaffolding

### Future Features

- Habits module
- Goals module
- Reminders module
- Full Google Calendar OAuth + two-way sync conflict resolution
- Rich charts and analytics
