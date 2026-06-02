export interface Env {
  DB: D1Database;
  RATE_LIMIT: KVNamespace;
}

const RATE_LIMIT_WINDOW_SECONDS = 60;
const RATE_LIMIT_MAX_REQUESTS = 10;

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/todos" && request.method === "GET") {
      return handleGetTodos(request, env, ctx);
    }

    if (url.pathname === "/api/todos" && request.method === "POST") {
      return handleCreateTodo(request, env, ctx);
    }

    return new Response("Not found", { status: 404 });
  },
};

async function handleGetTodos(request: Request, env: Env, ctx: ExecutionContext) {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const now = Math.floor(Date.now() / 1000);
  const bucketKey = `rate:${ip}:${Math.floor(now / RATE_LIMIT_WINDOW_SECONDS)}`;
  const current = Number((await env.RATE_LIMIT.get(bucketKey)) ?? "0");

  if (current >= RATE_LIMIT_MAX_REQUESTS) {
    return new Response(JSON.stringify({ error: "Rate limit exceeded" }), {
      status: 429,
      headers: { "Content-Type": "application/json" },
    });
  }

  ctx.waitUntil(
    env.RATE_LIMIT.put(bucketKey, String(current + 1), {
      expirationTtl: RATE_LIMIT_WINDOW_SECONDS,
    })
  );

  const cache = caches.default;
  const cacheKey = new Request(request.url, { method: "GET" });
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  const { results } = await env.DB.prepare(
    "SELECT id, title, completed, created_at FROM todos ORDER BY created_at DESC LIMIT 100"
  ).all();

  const resp = new Response(JSON.stringify(results), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=30",
    },
  });

  ctx.waitUntil(cache.put(cacheKey, resp.clone()));
  return resp;
}

async function handleCreateTodo(request: Request, env: Env, _ctx: ExecutionContext) {
  const body = await request.json().catch(() => null) as { title?: string } | null;

  if (!body || typeof body.title !== "string") {
    return new Response(JSON.stringify({ error: "Invalid payload" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  await env.DB.prepare(
    "INSERT INTO todos (title, completed) VALUES (?1, 0)"
  ).bind(body.title).run();

  return new Response(JSON.stringify({ ok: true }), {
    status: 201,
    headers: { "Content-Type": "application/json" },
  });
}
