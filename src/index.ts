import { Hono } from "hono";

type Env = { DB: D1Database };
const app = new Hono<{ Bindings: Env }>();

app.get("/api/posts", async (c) => {
  const parsedLimit = Number(c.req.query("limit") ?? 20);
  const parsedOffset = Number(c.req.query("offset") ?? 0);
  const limit = Number.isFinite(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 50) : 20;
  const offset = Number.isFinite(parsedOffset) ? Math.max(parsedOffset, 0) : 0;
  const section = c.req.query("section");
  const statement = section
    ? c.env.DB.prepare(`SELECT slug,type,title,summary,cover,tag,section,hot,views,comments,created_at FROM posts WHERE section=? ORDER BY created_at DESC LIMIT ? OFFSET ?`).bind(section, limit, offset)
    : c.env.DB.prepare(`SELECT slug,type,title,summary,cover,tag,section,hot,views,comments,created_at FROM posts ORDER BY created_at DESC LIMIT ? OFFSET ?`).bind(limit, offset);
  const { results } = await statement.all();
  return c.json({ posts: results });
});

app.get("/api/posts/:slug", async (c) => {
  const row = await c.env.DB.prepare(`SELECT p.slug,p.type,p.title,p.summary,p.cover,p.tag,p.section,p.hot,p.views,p.comments,p.created_at,a.min_role FROM posts p LEFT JOIN post_access a ON a.post_id=p.id WHERE p.slug=? LIMIT 1`)
    .bind(c.req.param("slug")).first<Record<string, unknown>>();
  if (!row) return c.json({ error: "not_found" }, 404);
  // Public endpoint intentionally never returns content_md. Add verified server-side auth before serving restricted content.
  return c.json({ post: row, locked: Boolean(row.min_role), minRole: row.min_role ?? null });
});

app.get("/api/sections", async (c) => {
  const { results } = await c.env.DB.prepare("SELECT name,slug,color,sort FROM sections ORDER BY sort ASC").all();
  return c.json({ sections: results });
});

app.get("/api/tags", async (c) => {
  const { results } = await c.env.DB.prepare("SELECT name,color,count FROM tags ORDER BY count DESC LIMIT 100").all();
  return c.json({ tags: results });
});

app.notFound((c) => c.json({ error: "not_found" }, 404));
export default app;
