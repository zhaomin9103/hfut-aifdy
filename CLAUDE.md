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

**Routing = menu (`src/router.js`)** — the router is the single source of truth for pages AND the sidebar. `Layout.vue` is the shell (sidebar + content); each child route's `meta.title` is also its sidebar label. Add a page by adding a lazy-loaded (`() => import(...)`) child route. Current routes: `/agents`, `/categories`, `/quick-questions`, `/feedback`, `/psychological-warnings`, `/risk-interception`, `/user-management` (`/` redirects to `/agents`). Uses `createWebHistory`, so deployments must fall back unknown paths to `index.html` (see `public/_redirects`, `netlify.toml`).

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

## knowledge-base/

`knowledge-base/` is a curated long-term project knowledge store (architecture, conventions, pitfalls, module docs), separate from one-off task workspaces. Useful for context, but **verify against code before relying on it** — e.g. its route table currently lists 5 routes while `router.js` has 7. Code is the source of truth. Changes there are expected to be logged in `knowledge-base/log.md`.
