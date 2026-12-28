import { mkdir } from "node:fs/promises";

type Query = <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T[]>;

const SCHEMA = [
  `create table if not exists products (
     id uuid primary key,
     slug text not null unique,
     title text not null,
     description text not null default '',
     price_cents integer not null check (price_cents >= 100),
     published boolean not null default false,
     archived boolean not null default false,
     created_at timestamptz not null default now()
   )`,
  `create table if not exists product_files (
     id uuid primary key,
     product_id uuid not null references products(id) on delete cascade,
     kind text not null check (kind in ('preview','image','download')),
     storage_key text not null unique,
     filename text not null,
     size bigint not null,
     created_at timestamptz not null default now()
   )`,
  `create table if not exists users (
     id uuid primary key,
     email text not null unique,
     password_hash text not null,
     created_at timestamptz not null default now()
   )`,
  `create table if not exists sessions (
     token_hash text primary key,
     user_id uuid not null references users(id) on delete cascade,
     expires_at timestamptz not null
   )`,
  `create table if not exists orders (
     id uuid primary key,
     product_id uuid not null references products(id),
     status text not null default 'pending' check (status in ('pending','paid','refunded')),
     amount_cents integer not null,
     email text,
     provider_order_id text,
     created_at timestamptz not null default now(),
     paid_at timestamptz
   )`,
  // added after the first version; older guest orders keep null and have no owner
  "alter table orders add column if not exists user_id uuid references users(id)",
  `create table if not exists download_counts (
     order_id uuid not null references orders(id) on delete cascade,
     file_id uuid not null,
     count integer not null default 0,
     primary key (order_id, file_id)
   )`,
  `create table if not exists download_log (
     order_id uuid not null references orders(id) on delete cascade,
     file_id uuid not null,
     ip text,
     created_at timestamptz not null default now()
   )`,
];

async function connect(): Promise<Query> {
  let run: Query;
  if (process.env.DATABASE_URL) {
    const { default: postgres } = await import("postgres");
    // prepare: false works with Supabase's transaction pooler
    const sql = postgres(process.env.DATABASE_URL, { prepare: false });
    run = async (text, params = []) => (await sql.unsafe(text, params as never[])) as never;
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    await mkdir(".data", { recursive: true });
    const pg = new PGlite(".data/db");
    run = async (text, params = []) => (await pg.query(text, params)).rows as never;
  }
  for (const statement of SCHEMA) await run(statement);
  return run;
}

// One connection per process, surviving dev-mode reloads.
const g = globalThis as unknown as { __db?: Promise<Query> };

export const query: Query = async (text, params) => {
  g.__db ??= connect().catch((e) => { g.__db = undefined; throw e; });
  return (await g.__db)(text, params);
};
