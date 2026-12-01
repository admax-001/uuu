type D1Result = { results: Record<string, unknown>[] };
type D1Statement = {
  bind(...values: unknown[]): D1Statement;
  all<T = Record<string, unknown>>(): Promise<D1Result & { results: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
};
type D1Binding = { prepare(sql: string): D1Statement };
type PagesContext = { request: Request; env: { DB?: D1Binding } };

function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { "cache-control": "no-store" } });
}

export async function onRequest({ request, env }: PagesContext): Promise<Response> {
  if (!env.DB) return json({ error: "database_not_configured" }, 503);

  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  try {
    if (path === "/api/posts" && request.method === "GET") {
      const limitValue = Number(url.searchParams.get("limit") ?? 20);
      const offsetValue = Number(url.searchParams.get("offset") ?? 0);
      const limit = Number.isFinite(limitValue) ? Math.min(Math.max(Math.floor(limitValue), 1), 50) : 20;
      const offset = Number.isFinite(offsetValue) ? Math.max(Math.floor(offsetValue), 0) : 0;
      const section = url.searchParams.get("section");
      const statement = section
        ? env.DB.prepare("SELECT slug,type,title,summary,cover,tag,section,hot,views,comments,created_at FROM posts WHERE section=? ORDER BY created_at DESC LIMIT ? OFFSET ?").bind(section, limit, offset)
        : env.DB.prepare("SELECT slug,type,title,summary,cover,tag,section,hot,views,comments,created_at FROM posts ORDER BY created_at DESC LIMIT ? OFFSET ?").bind(limit, offset);
      const { results } = await statement.all();
      return json({ posts: results });
    }

    const postMatch = path.match(/^\/api\/posts\/([^/]+)$/);
    if (postMatch && request.method === "GET") {
      const slug = decodeURIComponent(postMatch[1]);
      const row = await env.DB.prepare("SELECT p.slug,p.type,p.title,p.summary,p.cover,p.tag,p.section,p.hot,p.views,p.comments,p.created_at,a.min_role FROM posts p LEFT JOIN post_access a ON a.post_id=p.id WHERE p.slug=? LIMIT 1")
        .bind(slug).first();
      if (!row) return json({ error: "not_found" }, 404);
      // Never return content_md from this public endpoint. Validate authenticated membership server-side before adding restricted-content delivery.
      return json({ post: row, locked: Boolean(row.min_role), minRole: row.min_role ?? null });
    }

    if (path === "/api/sections" && request.method === "GET") {
      const { results } = await env.DB.prepare("SELECT name,slug,color,sort FROM sections ORDER BY sort ASC").all();
      return json({ sections: results });
    }

    if (path === "/api/tags" && request.method === "GET") {
      const { results } = await env.DB.prepare("SELECT name,color,count FROM tags ORDER BY count DESC LIMIT 100").all();
      return json({ tags: results });
    }

    return json({ error: "not_found" }, 404);
  } catch (error) {
    console.error("Pages API error", error);
    return json({ error: "internal_error" }, 500);
  }
}
