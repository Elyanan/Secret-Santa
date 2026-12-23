/**
 * A small local stand-in for the Supabase HTTP API, backed by the real
 * migrations and row-level security in an in-memory Postgres.
 *
 *   node scripts/local/server.mjs [port]
 *
 * It exists so the whole shop (checkout, receipts, admin, deletion) can be
 * tested end to end without placing orders in the live project. It supports
 * only the calls this app makes, listens on localhost, and forgets everything
 * when it stops. Test controls: POST /__test/sql and /__test/fail.
 */
import http from "node:http";
import { ADMIN_ID, OUTSIDER_ID, asCaller, createDatabase } from "./database.mjs";

const PORT = Number(process.argv[2] ?? 54999);
const USERS = {
  "admin@local.test": ADMIN_ID,
  "outsider@local.test": OUTSIDER_ID,
};
/** Works only against this throwaway server. */
const PASSWORD = "local-test-only";
const EMBEDS = {
  products: { categories: ["one", "id", "category_id"], product_images: ["many", "product_id"] },
  orders: { order_items: ["many", "order_id"], order_recipients: ["many", "order_id"] },
};

const db = await createDatabase();
const files = new Map();
let failNext = null; // { match, status, after }

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const makeToken = (sub) =>
  `${b64({ alg: "none", typ: "JWT" })}.${b64({ sub, role: "authenticated", aud: "authenticated", exp: Math.floor(Date.now() / 1000) + 86400 })}.local`;
const userOf = (req) => {
  try {
    const token = (req.headers.authorization ?? "").replace(/^Bearer /i, "");
    return JSON.parse(Buffer.from(token.split(".")[1], "base64url")).sub ?? null;
  } catch {
    return null;
  }
};
const userJson = (id) => ({
  id,
  aud: "authenticated",
  role: "authenticated",
  email: Object.keys(USERS).find((e) => USERS[e] === id),
  app_metadata: {},
  user_metadata: {},
  created_at: "2026-01-01T00:00:00Z",
});
const ident = (s) => {
  if (!/^[a-z_]+$/.test(s)) throw Object.assign(new Error(`bad identifier ${s}`), { code: "42601" });
  return `"${s}"`;
};
const bind = (v) => (v !== null && typeof v === "object" ? JSON.stringify(v) : v);

function selectList(table, select) {
  const parts = select.split(/,(?![^(]*\))/).map((s) => s.trim());
  return parts
    .map((p) => {
      const m = p.match(/^(\w+)\((.*)\)$/);
      if (!m) return p === "*" ? "t.*" : `t.${ident(p)}`;
      const [kind, key, local] = EMBEDS[table][m[1]];
      const name = ident(m[1]);
      return kind === "one"
        ? `(select to_jsonb(e) from ${name} e where e.${key} = t.${local}) as ${name}`
        : `(select coalesce(jsonb_agg(to_jsonb(e)), '[]') from ${name} e where e.${key} = t.id) as ${name}`;
    })
    .join(", ");
}

async function rest(req, url, body) {
  const table = url.pathname.split("/")[3];
  const user = userOf(req);
  if (table === "rpc") {
    const fn = ident(url.pathname.split("/")[4]);
    const args = Object.entries(body ?? {});
    const list = args.map(([k], i) => `${ident(k)} => $${i + 1}`).join(", ");
    const r = await asCaller(db, user, (tx) => tx.query(`select to_jsonb(public.${fn}(${list})) r`, args.map(([, v]) => bind(v))));
    return { status: 200, json: r.rows[0]?.r ?? null };
  }
  const t = `public.${ident(table)}`;
  const params = [];
  const p = (v) => `$${params.push(bind(v))}`;
  const where = [...url.searchParams]
    .filter(([, v]) => v.startsWith("eq."))
    .map(([k, v]) => `t.${ident(k)}::text = ${p(v.slice(3))}`)
    .join(" and ");
  const filter = where ? ` where ${where}` : "";
  const order = (url.searchParams.get("order") ?? "")
    .split(",")
    .filter(Boolean)
    .map((o) => `t.${ident(o.split(".")[0])} ${o.includes(".desc") ? "desc" : "asc"}`)
    .join(", ");
  const list = selectList(table, url.searchParams.get("select") ?? "*");
  const reading = `select ${list} from ${t} t`;

  const rows = await asCaller(db, user, async (tx) => {
    if (req.method === "GET") {
      return (await tx.query(`${reading}${filter}${order ? ` order by ${order}` : ""}`, params)).rows;
    }
    let sql;
    if (req.method === "DELETE") sql = `delete from ${t} t${filter}`;
    else if (req.method === "PATCH") {
      sql = `update ${t} t set ${Object.entries(body).map(([k, v]) => `${ident(k)} = ${p(v)}`).join(", ")}${filter}`;
    } else {
      const all = Array.isArray(body) ? body : [body];
      const cols = Object.keys(all[0]);
      sql = `insert into ${t} as t (${cols.map(ident).join(", ")}) values ${all.map((r) => `(${cols.map((c) => p(r[c])).join(", ")})`).join(", ")}`;
      const conflict = url.searchParams.get("on_conflict");
      if (/merge-duplicates/.test(req.headers.prefer ?? "")) {
        sql += ` on conflict (${ident(conflict)}) do update set ${cols.map((c) => `${ident(c)} = excluded.${ident(c)}`).join(", ")}`;
      }
    }
    if (!/return=representation/.test(req.headers.prefer ?? "")) {
      await tx.query(sql, params);
      return [];
    }
    const ids = (await tx.query(`${sql} returning t.id`, params)).rows.map((r) => r.id);
    return (await tx.query(`${reading} where t.id = any($1)`, [ids])).rows;
  });
  if (/pgrst\.object/.test(req.headers.accept ?? "")) {
    return rows.length === 1
      ? { status: 200, json: rows[0] }
      : { status: 406, json: { code: "PGRST116", message: "0 or many rows", details: `The result contains ${rows.length} rows` } };
  }
  return { status: 200, json: rows };
}

async function storage(req, url, raw) {
  const user = userOf(req);
  const p = decodeURIComponent(url.pathname.replace("/storage/v1/object/", ""));
  const [mode] = p.split("/");
  if (req.method === "GET") {
    const f = files.get(p.replace(/^(public|sign)\//, ""));
    return f ? { status: 200, raw: f } : { status: 404, json: { message: "not found" } };
  }
  if (mode === "sign") {
    const key = p.slice(5);
    const [bucket, ...rest] = key.split("/");
    const seen = await asCaller(db, user, (tx) => tx.query("select 1 from storage.objects where bucket_id=$1 and name=$2", [bucket, rest.join("/")]));
    if (!seen.rows.length) return { status: 400, json: { message: "Object not found" } };
    return { status: 200, json: { signedURL: `/object/sign/${key}?token=local` } };
  }
  if (req.method === "DELETE") {
    const { prefixes } = JSON.parse(raw);
    const r = await asCaller(db, user, (tx) => tx.query("delete from storage.objects where bucket_id=$1 and name = any($2) returning name", [mode, prefixes]));
    r.rows.forEach((x) => files.delete(`${mode}/${x.name}`));
    return { status: 200, json: r.rows };
  }
  // Upload: multipart from browsers, raw bytes from the receipts route.
  let bytes = raw;
  let type = req.headers["content-type"] ?? "application/octet-stream";
  if (type.startsWith("multipart/")) {
    const form = await new Response(raw, { headers: { "content-type": type } }).formData();
    const file = [...form.values()].find((v) => typeof v !== "string");
    bytes = Buffer.from(await file.arrayBuffer());
    type = file.type;
  }
  const name = p.slice(mode.length + 1);
  await asCaller(db, user, (tx) =>
    tx.query("insert into storage.objects (bucket_id, name, metadata) values ($1,$2,$3)", [mode, name, JSON.stringify({ size: bytes.length, mimetype: type })]),
  );
  files.set(p, { bytes, type });
  return { status: 200, json: { Key: p, Id: name } };
}

async function handle(req, url, raw) {
  const json = () => (raw.length ? JSON.parse(raw) : undefined);
  if (url.pathname === "/__test/sql") return { status: 200, json: (await db.query(json().sql, json().params ?? [])).rows };
  if (url.pathname === "/__test/fail") {
    failNext = json();
    return { status: 200, json: {} };
  }
  const broken = failNext && url.pathname.includes(failNext.match) ? failNext : null;
  if (broken) failNext = null;
  if (broken && !broken.after) return { status: broken.status ?? 500, json: { message: "simulated failure" } };

  let result;
  if (url.pathname.startsWith("/auth/v1/token")) {
    const { email, password } = json();
    const id = password === PASSWORD ? USERS[email] : null;
    result = id
      ? { status: 200, json: { access_token: makeToken(id), token_type: "bearer", expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, refresh_token: "local", user: userJson(id) } }
      : { status: 400, json: { code: "invalid_credentials", message: "Invalid login credentials" } };
  } else if (url.pathname.startsWith("/auth/v1/user")) {
    const id = userOf(req);
    result = id ? { status: 200, json: userJson(id) } : { status: 401, json: { message: "no session" } };
  } else if (url.pathname.startsWith("/auth/v1/")) result = { status: 204 };
  else if (url.pathname.startsWith("/storage/v1/object/")) result = await storage(req, url, raw);
  else if (url.pathname.startsWith("/rest/v1/")) result = await rest(req, url, json());
  else result = { status: 404, json: { message: "unsupported" } };
  // "after": the work was done but the reply is lost, like a dropped connection.
  return broken ? { status: 503, json: { message: "simulated lost reply" } } : result;
}

http
  .createServer(async (req, res) => {
    const cors = {
      "access-control-allow-origin": req.headers.origin ?? "*",
      "access-control-allow-headers": req.headers["access-control-request-headers"] ?? "*",
      "access-control-allow-methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
    };
    if (req.method === "OPTIONS") return res.writeHead(204, cors).end();
    const chunks = [];
    for await (const c of req) chunks.push(c);
    let out;
    try {
      out = await handle(req, new URL(req.url, "http://localhost"), Buffer.concat(chunks));
    } catch (e) {
      out = { status: e.code === "42501" ? 403 : 400, json: { message: e.message, code: e.code ?? "XX000", details: null, hint: null } };
    }
    if (out.raw) return res.writeHead(200, { ...cors, "content-type": out.raw.type }).end(out.raw.bytes);
    res.writeHead(out.status, { ...cors, "content-type": "application/json" });
    res.end(out.status === 204 ? undefined : JSON.stringify(out.json ?? null));
  })
  .listen(PORT, "127.0.0.1", () => console.log(`Local Supabase stand-in on http://127.0.0.1:${PORT}`));
