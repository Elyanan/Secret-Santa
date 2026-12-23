/**
 * A throwaway in-memory Postgres (PGlite) with this project's real migrations.
 *
 * Used by the database tests and by scripts/local/server.mjs, so checkout,
 * deletion and row-level security can be exercised for real without touching
 * the live Supabase project.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";

const SQL_DIR = path.join(process.cwd(), "supabase");
export const ADMIN_ID = "11111111-1111-4111-8111-111111111111";
export const OUTSIDER_ID = "22222222-2222-4222-8222-222222222222";

/** The parts of Supabase's own schemas that the migrations rely on. */
const PLATFORM = `
  create role anon nologin; create role authenticated nologin;
  create schema extensions; create schema auth; create schema storage;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'sub')::uuid $$;
  create table storage.buckets (id text primary key, name text, public boolean,
    file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(),
    bucket_id text, name text, metadata jsonb, created_at timestamptz default now(),
    unique (bucket_id, name));
  alter table storage.objects enable row level security;
  create function extensions.moddatetime() returns trigger language plpgsql as
    $$ begin new.updated_at := now(); return new; end $$;
  grant usage on schema public, extensions, auth, storage to anon, authenticated;
  grant select, insert, update, delete on storage.objects to anon, authenticated;
  grant execute on all functions in schema auth to anon, authenticated;
`;

/**
 * @typedef {import('@electric-sql/pglite').PGlite} Database
 * @typedef {import('@electric-sql/pglite').Transaction} Transaction
 */

/**
 * @param {{ seed?: boolean, open?: boolean, upTo?: string }} options
 *   open: opens ordering with obviously fictional payment accounts.
 * @returns {Promise<Database>}
 */
export async function createDatabase({ seed = true, open = true, upTo } = {}) {
  const db = await PGlite.create({ extensions: { pgcrypto } });
  await db.exec(PLATFORM);
  await applyMigrations(db, (f) => !upTo || f.slice(0, 4) <= upTo);
  if (seed) await db.exec(readFileSync(path.join(SQL_DIR, "seed.sql"), "utf8"));
  // The seed predates the wrapping fee and brings sample orders; start clean.
  if (seed) await db.exec("update store_settings set wrap_fee_minor = 7000 where id; delete from orders");
  await db.exec(`
    insert into auth.users values ('${ADMIN_ID}', 'admin@local.test'), ('${OUTSIDER_ID}', 'outsider@local.test');
    insert into admin_profiles (user_id, email) values ('${ADMIN_ID}', 'admin@local.test');
  `);
  if (open) {
    await db.exec(`
      update store_settings set ordering_open = true where id;
      update payment_methods set enabled = true, configured = true,
        account_holder = 'Local Test Account',
        account_number = case method when 'CBE' then '1234567890123' else '0911223344' end;
    `);
  }
  return db;
}

/**
 * @param {Database} db
 * @param {(file: string) => boolean} include
 */
export async function applyMigrations(db, include = (_file) => true) {
  const dir = path.join(SQL_DIR, "migrations");
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    if (!include(file)) continue;
    const sql = readFileSync(path.join(dir, file), "utf8").replace(
      /create extension if not exists moddatetime[^;]*;/i,
      "",
    );
    try {
      await db.exec(sql);
    } catch (e) {
      throw new Error(`${file}: ${e.message}`);
    }
  }
}

/**
 * Run fn in a transaction exactly as an API caller: role + JWT claims, RLS on.
 * @template T
 * @param {Database} db
 * @param {string | null} userId
 * @param {(tx: Transaction) => Promise<T>} fn
 * @returns {Promise<T>}
 */
export function asCaller(db, userId, fn) {
  return db.transaction(async (tx) => {
    const claims = userId ? { sub: userId, role: "authenticated" } : { role: "anon" };
    await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(claims)]);
    await tx.exec(`set local role ${userId ? "authenticated" : "anon"}`);
    return fn(tx);
  });
}
