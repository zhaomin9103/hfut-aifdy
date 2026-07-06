# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

「合工大 AI 辅导员」后台管理系统 — a Vue 3 + Element Plus SPA for operating an AI counselor platform (agent management, categories, quick questions, user feedback, psychological risk warnings, risk interception, user management). Currently runs on front-end mock data; delivered to connect against a real backend.

UI conventions: primary color `#3748FF`; fonts Outfit + JetBrains Mono. Demo accounts: `admin / admin123`; other users default password `hfut123456`.

## Commands

```bash
npm install          # install deps
npm run dev          # dev server on :3000 (auto-opens), mock ON via vite-plugin-mock middleware
npm run build        # PRODUCTION build — mock OFF, hits real backend (loads .env.production)
npm run build:demo   # demo build for Netlify — mock ON, bundles browser-side fake data (loads .env.demo)
npm run preview      # preview a build
```

There is no test runner, linter, or formatter configured. Do not assume `npm test`/`npm run lint` exist.

## Environment & build modes

Three Vite env files select behavior via two variables (`VITE_USE_MOCK`, `VITE_API_BASE_URL`):

| Command | Env file | Mock | Notes |
|---|---|---|---|
| `npm run dev` | `.env.development` | on | `vite-plugin-mock` intercepts `/api` as dev-server middleware |
| `npm run build` | `.env.production` | **off** | real backend; **production bundle contains NO mock code** |
| `npm run build:demo` | `.env.demo` | on | browser-side XHR mock (mockjs), in-memory, resets on refresh |

To connect a real backend: set `VITE_API_BASE_URL` in `.env.production` to the backend URL, or keep `/api` and reverse-proxy it. In dev with mock off, `vite.config.js` proxies `/api` → `http://localhost:8080`.

Never hardcode backend addresses — always go through `.env.*` + `import.meta.env`.

## Architecture

Data flow: `views/*.vue` → `api/*.js` → shared `api/request.js` (axios) → HTTP `/api/*` → [mock or proxied backend] → response interceptor unwraps → view receives `data`.

**Response contract & auto-unwrapping (`src/api/request.js`)** — the single most important pattern:
- Backend returns `{ code, message, data }`; `code === 0` is success.
- The response interceptor returns `data` directly on success, so **business code receives `data` itself — never write `res.data.data`**.
- On business error (`code !== 0`) or HTTP error, the interceptor already calls `ElMessage.error(...)` and rejects. Page-level `catch` should only reset UI state, **not** show another error toast.
- 401 clears auth (localStorage) and redirects to `/login`; the request interceptor injects `Authorization: Bearer <token>`.
- Paginated endpoints take `{ page, size, ...filters }` and return `{ list, total, page, size }`.

**Auth (`src/utils/auth.js`)** — token + currentUser in `localStorage` (keys `token`, `currentUser`). Demo tokens are `mock-token-<id>`; real backend should use JWT. `router.js` `beforeEach` guard redirects unauthenticated access to `/login` (routes with `meta.public: true` are exempt).

**Routing & menu (`src/router.js` + `src/constants/menus.js`)** — routes define pages; `src/constants/menus.js` (`MENU_ITEMS`) is the single source for the sidebar (key/title/path/icon), consumed by three places: `Layout.vue` sidebar rendering, the router guard, and the user-management permission checkboxes. Add a page by (1) adding a lazy-loaded (`() => import(...)`) child route with `meta.title` + `meta.menuKey`, and (2) adding a matching entry to `MENU_ITEMS`. Current routes: `/agents`, `/categories`, `/quick-questions`, `/feedback`, `/psychological-warnings`, `/risk-interception`, `/user-management` (`/` redirects to `/agents`). Uses `createWebHistory`, so deployments must fall back unknown paths to `index.html` (see `public/_redirects`, `netlify.toml`).

**Menu permissions (`src/utils/auth.js` + `src/constants/menus.js`)** — each user carries a `menuKeys` array (subset of `MENU_ITEMS` keys) returned at login and stored in `currentUser`. `admin` (`isAdmin: true`) bypasses all checks and sees every menu; regular users see only their `menuKeys`. Enforcement is **hidden + intercepted**: `getAccessibleMenus()` filters the sidebar, and the `router.beforeEach` guard redirects no-access routes (via `meta.menuKey`) to the user's first accessible menu (`getFirstAccessiblePath()`), falling back to `/login` if none. Semantics are **fail-closed** — missing/empty `menuKeys` = no access. Front-end hiding is not a security boundary; the real backend must re-check permissions per endpoint. `admin` menu-key edits are rejected client- and server-side.

**Shared UI layer (`src/components/` + `src/composables/`)** — most list pages are built by composing three pieces rather than hand-rolling tables/dialogs:
- `components/business/CrudTable.vue` — list + toolbar + pagination shell. Slots: `#search` (filters) and `#toolbar-actions` (toolbar buttons, no row context) are distinct from `#actions` (per-row operations, receives `{ row, $index }`). **Do not reuse `#actions` for toolbar buttons** — the toolbar renders without a row, so accessing `row.*` there crashes the page.
- `composables/useCrudList({ getList })` — provides `loading`, `tableData`, `pageInfo`, `loadData(filters)`, `deleteItem(id, apiFn)`, `resetPage()`. `deleteItem` does not auto-reload; the page calls `loadData` after (so it can pass current filters).
- `composables/useDialog(() => initialForm)` — provides `visible`, `isEdit`, `form`, `formRef`, `submitting`, `open(row?)`, `submit(createFn, updateFn, onSuccess)`. `open(row)` fills only keys already present in the initial form object; `submit` validates then dispatches create/update by `isEdit`.
- `components/base/` — lower-level `AppDialog`, `AppTable`, `AppToolbar`, `AppPagination`, `StatCard`. Import via the barrels `components/base` and `components/business`.

## Conventions

- **One business module = one PascalCase view (`views/AgentManagement.vue`) + one camelCase API file (`api/agent.js`)**, names corresponding.
- API functions named verb+resource (`getAgents`, `createAgent`, `updateAgent`, `deleteAgent`), each with JSDoc for params/return. All requests reuse the `api/request.js` instance — never `new axios` elsewhere.
- Chinese comments explain "why"; English identifiers name "what".
- Immutable-first: build new objects rather than mutating shared state.
- `mock/*.js` files mirror the backend contract field-for-field and serve as the interface reference, but are excluded from production builds.

## Mock system (zero impact on production delivery)

- **dev**: `vite-plugin-mock` server middleware intercepts `/api`.
- **demo**: `src/mock-prod.js` patches browser XHR via mockjs. Note: this is a **custom reimplementation** of `createProdMockServer` because the upstream `vite-plugin-mock` prod client drops the `url` param when wrapping responses, breaking any mock route that parses an ID from the URL. The fix injects `{ url, query, body, headers }` into each handler so dev and demo handlers share one signature. Mock handlers that need URL params (e.g. `/users/:id`) rely on this.
- **production**: `main.js` gates mock loading behind `import.meta.env.PROD && VITE_USE_MOCK === 'true'`; in `npm run build` this is statically false and tree-shaken away (no mockjs in the bundle).
- To fully remove demo capability: delete `src/mock-prod.js`, `mock/`, `.env.demo`, `netlify.toml`, `public/_redirects` — production build is unaffected.

## Documentation

- `docs/PRD-*.md` — per-module product requirements (7 modules, one file each), describing feature logic and the backend contract each module expects. The primary reference for what a module *should* do. Written as delivery specs for the backend team.
- `knowledge-base/` — a curated long-term project knowledge store (architecture, conventions, pitfalls, module docs), separate from one-off task workspaces. Useful for context, but **verify against code before relying on it** — it can lag behind (e.g. route counts). Code is the source of truth. Changes there are expected to be logged in `knowledge-base/log.md`.
