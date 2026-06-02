# D1 + KV Rate-Limited API on Cloudflare Workers

A minimal JSON API built on Cloudflare Workers that uses:

- **D1** as the primary SQL database
- **KV** for rate limiting and lightweight metadata
- **Cache API** for aggressive edge caching of read endpoints

This is a "realistic but small" template that shows how multiple storage primitives and caching interact in a single Worker, and how the **Deploy to Cloudflare** button can auto-provision these resources from `wrangler.toml`.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/saurabh-oss/cf-workers-d1-kv-rate-limit-api)

---

## What this API does

- `GET /api/todos` – list the most recent todos from D1, rate-limited per IP, edge-cached for 30s.
- `POST /api/todos` – create a new todo row in D1.

Rate limiting uses a KV namespace (token-bucket style, per IP per 60s window). Edge caching uses the Workers Cache API with a 30-second TTL. Both bindings are declared in `wrangler.toml` so Cloudflare can infer and provision them automatically when someone clicks the Deploy button.

---

## Tech stack

| Layer | Technology |
|---|---|
| Runtime | Cloudflare Workers |
| Database | Cloudflare D1 (SQLite at the edge) |
| Rate limiting | Workers KV |
| Edge cache | Workers Cache API |
| Config | `wrangler.toml` (`[[d1_databases]]` + `[[kv_namespaces]]`) |

---

## Quick start (local)

```bash
npm install

# Create and migrate the local D1 database
npm run migrate:local

# Run locally (Miniflare emulates D1 + KV)
npm run dev
```

```bash
# List todos
curl http://127.0.0.1:8787/api/todos

# Create a todo
curl -X POST http://127.0.0.1:8787/api/todos \
  -H "Content-Type: application/json" \
  -d '{"title": "Test edge caching"}'
```

---

## Deploy manually

1. Create a D1 database and a KV namespace in the Cloudflare dashboard (or via `wrangler d1 create` / `wrangler kv namespace create`).
2. Update `wrangler.toml` with `database_id` and the KV `id`.
3. Run migrations: `npm run migrate:remote`
4. Deploy: `npm run deploy`

The Deploy to Cloudflare button above automates steps 1–2–4 for anyone cloning this repo into their own account.

---

## Why this template is interesting

This repo is a concrete test case for a **"Deploy + AI Co-Pilot"** UX concept:

> Instead of "deploy this repo", the goal is "make this a rate-limited API that stores data in D1 and caches aggressively at the edge."

An AI co-pilot could:
- Auto-generate D1 + KV bindings from a one-line goal.
- Suggest rate-limit middleware and cache key strategies.
- Surface an "Edge Readiness Score" (cold-start estimate, cost projection, cache hit ratio) before final deploy.

This template stresses how well the current button surfaces "what got created" (DB name, KV namespace, binding wiring) to a first-time deployer.

---

## About the author

Built by **Saurabh Srivastava** — Chief Architect working on AI, distributed systems, and edge platforms.

- [GitHub](https://github.com/saurabh-oss) — open source & infra experiments
- [LinkedIn](https://www.linkedin.com/in/saurabh-tcs) — architecture & executive perspectives
- [X / Twitter](https://x.com/sauvast) — Cloudflare, AI & OSS threads
