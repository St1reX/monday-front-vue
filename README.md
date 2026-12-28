# Monday frontend

The current web client uses Vue 3, TypeScript, Vite, Vue Router, Pinia, PrimeVue,
Axios and Socket.IO. It connects to `../monday-back-ts`. The older application in
`../monday-legacy` has a separate architecture and API.

## Requirements and setup

Use Node.js 24 LTS (24.15.0 or later within 24.x) and run `npm ci`.
See the [Node 24 release notes and deployment guide](../monday-back-ts/docs/NODE24.md).
Create a local `.env` with these settings.

```dotenv
VITE_ENVIRONMENT=development
VITE_DEV_API_URL=http://localhost:3000
VITE_DEV_SOCKET_URL=http://localhost:3000
```

These addresses match the backend's `.env.example`. Change them if the backend
uses another host or port. Vite does not configure an API proxy in this project,
so the frontend must point at the backend explicitly during local development.
The backend permits `http://localhost:5173` in `src/config/cors.ts`; if the
frontend runs on another origin, update that backend configuration as well.

## Configuration

API and socket URLs are resolved in `src/config/app.config.ts`.

| Variable | Behavior |
| --- | --- |
| `VITE_ENVIRONMENT` | Defaults to `development`; `prod` or `production` selects production URLs |
| `VITE_API_BASE_URL` | Overrides the API URL in every environment |
| `VITE_DEV_API_URL` | Development API URL; defaults to `/api` |
| `VITE_PROD_API_URL` | Production API URL; defaults to `/api` |
| `VITE_DEV_SOCKET_URL` | Development Socket.IO origin; defaults to the current origin |
| `VITE_PROD_SOCKET_URL` | Production Socket.IO origin; defaults to the current origin |
| `VITE_MAPTILER_API_KEY` | Public browser key for the transport map |
| `VITE_MAPTILER_STYLE_ID` | MapTiler style used by the transport map |
| `VITE_PRIMEVUE_LICENSE_KEY` | PrimeVue license configuration, if used |

Vite exposes `VITE_*` values in the browser bundle. Backend credentials, including
`BASELINKER_RETAIL_TOKEN`, belong only in the backend `.env`.
Restart the development server after changing environment variables; production
values must be supplied when building the frontend.

The backend has no built-in `/api` prefix. For a direct connection, use its origin
as in the example above. The `/api` default requires infrastructure that forwards
that prefix appropriately. Socket.IO uses the configured origin with the path
`/socket.io/`; an API path prefix does not automatically apply to sockets.

Vite's `BASE_URL` determines the Vue Router history base. Hosting must serve
`index.html` for frontend history routes and route backend/socket requests to the
backend separately.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run type-check` | Check Vue and TypeScript types |
| `npm run build` | Run type checking and build the production frontend |
| `npm run build-only` | Build without type checking |
| `npm run preview` | Preview an existing production build locally |
| `npm run format` | Format source files with Prettier |

## Structure and backend communication

- `src/pages` contains feature pages and their local components/composables.
- `src/components`, `src/composables` and `src/utils` contain shared UI and helpers.
- `src/api` contains API clients; `src/api/http.ts` configures shared Axios clients.
- `src/types` contains request, response and UI types.
- `src/router` defines routes, metadata and navigation guards.
- `src/stores` contains Pinia state, including authentication.
- `src/sockets` manages Socket.IO and presence; `src/app/plugins` installs plugins.
- `src/theme` and `src/assets/styles` define the shared visual theme.

HTTP and Socket.IO send session cookies with credentials enabled. The backend
session cookie is `monday.sid`. The HTTP client adds `X-Client-Id` and normally
redirects to `/login` on `401`; module clients can override error-toast and
unauthorized-redirect behavior through request options.

The backend API documentation is in
[`../monday-back-ts/docs/API.md`](../monday-back-ts/docs/API.md), with Swagger UI
at the backend's `/docs` route. OpenAPI is partial; its scope and the modules
still outside the contract are listed there.
