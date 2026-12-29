# ProdMaxx

A personal planner that runs on your own Cloudflare account, at `prodmaxx.superakash.workers.dev`.

- `app/` is what runs in the browser. `store.js` saves and syncs, `sw.js` makes it open offline.
- `src/` is the Worker. It serves the app and the `/api/items` address that reads and writes the D1 database.
- `migrations/` is the database layout.

## Sign-in

Cloudflare Access asks for a sign-in before the Worker runs. The Worker checks `ctx.access` and serves nothing without it, so if Access is off the planner is locked, not public. Each email address sees only its own items.

The app's files are bundled into the Worker on purpose. A Worker that uses Cloudflare's static assets does not get `ctx.access`.

## First setup

1. The D1 database `prodmaxx` exists, has the layout from `migrations/`, and its id is in `wrangler.jsonc`.
2. In Cloudflare, open Workers & Pages, `prodmaxx`, Access, and require sign-in for production and previews, allowing only your email address. For emailed codes, add One-time PIN under Zero Trust, Integrations, Identity providers.
3. In the same Worker, open Settings, Builds, and connect this repository with `main` as the production branch. Every change to `main` then goes live by itself.
4. In the old planner, download a backup in Setup. Restore it in Setup here.

A new file in `migrations/` has to be applied before the code that needs it goes live: `npx wrangler d1 migrations apply DB --remote`.

## Working on it

`npm install`, then `npm run dev` for a local copy with a pretend sign-in and its own database, and `npm test` for the tests.
