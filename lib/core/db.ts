import { createHash } from 'node:crypto';
import { attachDatabasePool } from '@vercel/functions';

export type Row = Record<string, any>;
export type Q = (sql: string, params?: unknown[]) => Promise<Row[]>;
interface Db {
  q: Q;
  tx<T>(fn: (q: Q) => Promise<T>): Promise<T>;
}

/** Money is kept in micro-dollars, 1,000,000 to the dollar, and only ever added to the ledger. */
const SCHEMA = `
create table if not exists users (id text primary key, name text not null default '', first_worker text, tz text not null default 'UTC', created_at timestamptz not null default now());
create table if not exists identities (kind text not null, value text not null, user_id text not null references users(id) on delete cascade, at timestamptz not null default now(), primary key (kind, value));
create table if not exists sessions (hash text primary key, user_id text not null references users(id) on delete cascade, expires_at timestamptz not null);
create table if not exists proofs (id text primary key, kind text not null, value text not null, secret text not null, tries int not null default 0, expires_at timestamptz not null);
create table if not exists limits (key text primary key, n int not null, until timestamptz not null);
create table if not exists tasks (id text primary key, user_id text not null references users(id) on delete cascade, worker text not null, title text not null, status text not null, via text not null default 'web', unread boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists tasks_user on tasks (user_id, updated_at desc);
create table if not exists runs (id text primary key, task_id text not null references tasks(id) on delete cascade, ask text not null, status text not null, steps jsonb not null default '[]', answer text not null default '', error text, price bigint not null default 0, cost_usd float8 not null default 0, live jsonb, job jsonb, opts jsonb, busy_until timestamptz, created_at timestamptz not null default now(), done_at timestamptz);
create index if not exists runs_task on runs (task_id, created_at);
create index if not exists runs_open on runs (created_at) where status = 'working';
create table if not exists frames (run_id text not null references runs(id) on delete cascade, n int not null, url text not null, jpg bytea not null, at timestamptz not null default now(), primary key (run_id, n));
-- What a free token check found, kept for a few minutes for everyone who asks for the same one.
create table if not exists looks (address text primary key, data jsonb not null, at timestamptz not null default now());
create table if not exists watches (task_id text primary key references tasks(id) on delete cascade, watch jsonb not null, seen jsonb, every_min int not null default 120, is_on boolean not null default true, next_at timestamptz not null, paid_until timestamptz not null, locked_until timestamptz, fails int not null default 0);
create index if not exists watches_due on watches (next_at) where is_on;
create table if not exists checks (id bigint generated always as identity primary key, task_id text not null references tasks(id) on delete cascade, at timestamptz not null default now(), status text not null, message text not null, alert boolean not null default false, cost_usd float8 not null default 0);
create index if not exists checks_task on checks (task_id, id desc);
create table if not exists ledger (id bigint generated always as identity primary key, user_id text not null references users(id) on delete cascade, micros bigint not null, label text not null, ref text not null unique, at timestamptz not null default now());
create index if not exists ledger_user on ledger (user_id, id desc);
create table if not exists desks (user_id text primary key references users(id) on delete cascade, status text not null, way text, keep_on boolean not null default false, workers boolean not null default false, started_at timestamptz, seen_at timestamptz, changed_at timestamptz not null default now(), tended_at timestamptz, busy_until timestamptz, paid_to timestamptz, cpu_base float8 not null default 0, cpu_ms float8 not null default 0, note text);
alter table desks add column if not exists size text not null default 'small';
create table if not exists orders (id text primary key, user_id text not null references users(id) on delete cascade, usd_micros bigint not null, coin text not null, chain text not null, units text not null, price float8 not null, status text not null default 'open', tx text, note text, created_at timestamptz not null default now(), expires_at timestamptz not null, seen_at timestamptz, paid_at timestamptz);
create unique index if not exists orders_tx on orders (chain, tx) where tx is not null;
create unique index if not exists orders_units on orders (chain, coin, units) where status <> 'paid';
create table if not exists moves (id text primary key, kind text not null, usd float8 not null, what text not null, status text not null default 'sent', tx text, note text, at timestamptz not null default now());
create table if not exists settings (key text primary key, value text not null);
create table if not exists files (id text primary key, user_id text not null references users(id) on delete cascade, task_id text references tasks(id) on delete cascade, run_id text references runs(id) on delete cascade, name text not null, size int not null, data bytea not null, made boolean not null default false, at timestamptz not null default now());
create index if not exists files_user on files (user_id, at desc);
create index if not exists files_task on files (task_id);
create table if not exists workers (id text primary key, user_id text not null references users(id) on delete cascade, name text not null, about text not null, uses jsonb not null default '[]', at timestamptz not null default now());
create table if not exists offers (id text primary key, user_id text not null references users(id) on delete cascade, worker_id text unique references workers(id) on delete set null, slug text not null unique, name text not null, about text not null, uses jsonb not null default '[]', status text not null default 'checked', asked numeric not null, checked_at timestamptz not null default now(), sent text, tx text unique, wallet text, burned numeric, opened_at timestamptz, hired int not null default 0, blocked text);
-- Tokens that people sent in, what they spent them on, and what left our wallet again. Units have 18 decimals.
create table if not exists token_ins (ref text primary key, wallet text not null, units numeric not null, user_id text references users(id) on delete set null, at timestamptz not null default now());
create table if not exists token_book (id bigint generated always as identity primary key, user_id text not null references users(id) on delete cascade, units numeric not null, label text not null, ref text not null unique, at timestamptz not null default now());
create index if not exists token_book_user on token_book (user_id, id desc);
-- A run that was paid with the token. The row outlives the task, because its burn may still be ahead.
create table if not exists token_runs (run_id text primary key, payer text references users(id) on delete set null, units numeric not null, back numeric not null default 0, burn numeric not null default 0, share float8 not null, micros bigint not null, status text not null default 'held', at timestamptz not null default now(), done_at timestamptz, receipt bigint unique, burn_out text, keep_out text);
create table if not exists token_outs (id text primary key, kind text not null, user_id text references users(id) on delete set null, wallet text not null, units numeric not null, status text not null default 'waiting', nonce int, tx text, at timestamptz not null default now(), sent_at timestamptz, done_at timestamptz);
create table if not exists token_rates (at timestamptz primary key default now(), usd float8 not null, pool float8 not null);
-- The open desk: what people need and cannot pay for, and who paid for it.
create table if not exists asks (id text primary key, user_id text not null references users(id) on delete cascade, worker text not null, ask text not null, public boolean not null default false, status text not null default 'open', payer text references users(id) on delete set null, task_id text, run_id text, tries int not null default 0, blocked text, at timestamptz not null default now(), taken_at timestamptz, done_at timestamptz);
create index if not exists asks_open on asks (at) where status = 'open';
create table if not exists apps (user_id text not null references users(id) on delete cascade, app text not null, label text not null default '', secret text not null, is_on boolean not null default true, at timestamptz not null default now(), primary key (user_id, app));
create table if not exists approvals (id text primary key, user_id text not null references users(id) on delete cascade, task_id text not null references tasks(id) on delete cascade, run_id text not null references runs(id) on delete cascade, app text not null, action text not null, args jsonb not null, summary text not null, status text not null default 'waiting', result text, at timestamptz not null default now(), done_at timestamptz);
create index if not exists approvals_user on approvals (user_id, status);
create table if not exists plans (task_id text primary key references tasks(id) on delete cascade, ask text not null, spec jsonb not null, tz text not null, is_on boolean not null default true, next_at timestamptz not null, locked_until timestamptz, note text);
create index if not exists plans_due on plans (next_at) where is_on;
create table if not exists chats (kind text not null, chat text not null, user_id text not null references users(id) on delete cascade, reach boolean not null default true, at timestamptz not null default now(), primary key (kind, chat));
create table if not exists payouts (id text primary key, user_id text references users(id) on delete set null, micros bigint not null, chain text not null, address text not null, known boolean not null default false, status text not null default 'waiting', tx text, note text, at timestamptz not null default now(), done_at timestamptz);
create unique index if not exists payouts_tx on payouts (tx) where tx is not null;
create table if not exists trials (user_id text primary key references users(id) on delete cascade, tasks jsonb not null default '[]', ended_at timestamptz, at timestamptz not null default now());
create table if not exists freed (who text primary key, net text, at timestamptz not null default now());
create table if not exists letters (id text primary key, user_id text references users(id) on delete cascade, contact text not null default '', text text not null, answer text, at timestamptz not null default now(), done_at timestamptz);
create table if not exists faults (id text primary key, tag text not null, text text not null, n int not null default 1, at timestamptz not null default now(), last_at timestamptz not null default now(), told_at timestamptz);
create table if not exists sites (id text primary key, user_id text not null references users(id) on delete cascade, task_id text not null unique references tasks(id) on delete cascade, slug text not null unique, token text not null unique, title text not null, version int not null, top int not null, live int, blocked text, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists site_files (site_id text not null references sites(id) on delete cascade, version int not null, path text not null, data bytea not null, primary key (site_id, version, path));
create table if not exists shares (task_id text primary key references tasks(id) on delete cascade, user_id text not null references users(id) on delete cascade, slug text not null unique, upto timestamptz not null, blocked text, at timestamptz not null default now());
create table if not exists reports (id text primary key, site_id text not null references sites(id) on delete cascade, reason text not null, text text not null default '', contact text not null default '', at timestamptz not null default now(), done_at timestamptz);
alter table reports alter column site_id drop not null;
alter table reports add column if not exists page_id text references shares(task_id) on delete cascade;
alter table reports add column if not exists offer_id text references offers(id) on delete cascade;
alter table reports add column if not exists ask_id text references asks(id) on delete cascade;
alter table reports add column if not exists key text;
alter table reports add column if not exists answer text;
alter table reports add column if not exists outcome text;
alter table letters add column if not exists key text;
create unique index if not exists reports_key on reports (key);
create unique index if not exists letters_key on letters (key);
create table if not exists receipts (no bigint generated always as identity primary key, run_id text unique references runs(id) on delete set null, worker text not null, paid bigint not null, back bigint not null default 0, a bigint not null, b bigint not null, mark text not null, seal int);
create index if not exists receipts_seal on receipts (seal);
create table if not exists salts (run_id text primary key references runs(id) on delete cascade, salt text not null);
create table if not exists seals (id int primary key, root text not null, n int not null, a bigint not null, b bigint not null, status text not null default 'sent', tx text, at timestamptz not null default now());
create table if not exists hires (id text primary key, user_id text not null references users(id) on delete cascade, task_id text references tasks(id) on delete set null, run_id text references runs(id) on delete set null, worker text not null, payer text not null, units bigint not null, "after" bigint not null, "before" bigint not null, nonce text not null, signature text not null, status text not null default 'working', tx text, cost float8 not null default 0, at timestamptz not null default now(), unique (payer, nonce));
create index if not exists hires_run on hires (run_id);
create table if not exists memory (id text primary key, user_id text not null references users(id) on delete cascade, line text not null, at timestamptz not null default now());
create table if not exists pulse (id bigint generated always as identity primary key, at timestamptz not null default now(), worker text not null, ok boolean not null, secs int not null, paid bigint not null, back bigint not null default 0);
create index if not exists pulse_at on pulse (at);
insert into pulse (at, worker, ok, secs, paid, back) select r.done_at, case when t.worker like 'my:%' then 'own' else t.worker end, r.status = 'done', greatest(0, extract(epoch from r.done_at - r.created_at))::int, r.price, case when r.status = 'failed' or r.opts ? 'back' then r.price else 0 end from runs r join tasks t on t.id = r.task_id where r.status in ('done', 'failed') and r.done_at is not null and not exists (select 1 from pulse) order by r.done_at;
`;

/** Sets the tables up once per change of the schema. Doing it on every start would wait for tables that others are writing to, and they for us. */
export async function setUp(db: Db) {
  const mark = createHash('sha256').update(SCHEMA).digest('hex').slice(0, 20);
  const done = () => db.q(`select 1 from settings where key = 'schema' and value = $1`, [mark]).then((r) => r.length > 0, () => false);
  if (await done()) return;
  await db.tx(async (q) => {
    await q('select pg_advisory_xact_lock(727001)');
    const [t] = await q(`select to_regclass('settings') is not null as there`);
    if (t.there && (await q(`select 1 from settings where key = 'schema' and value = $1`, [mark])).length) return;
    await q(SCHEMA);
    await q(`insert into settings (key, value) values ('schema', $1) on conflict (key) do update set value = excluded.value`, [mark]);
  });
}
async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (url) {
    const { Pool } = await import('pg');
    const pool = new Pool({ connectionString: url.replace(/sslmode=(require|prefer|verify-ca)\b/, 'sslmode=verify-full'), max: 5, idleTimeoutMillis: 5000 });
    attachDatabasePool(pool);
    const db: Db = {
      q: async (sql, params) => (await pool.query(sql, params as any[])).rows,
      async tx(fn) {
        const c = await pool.connect();
        try {
          await c.query('begin');
          const out = await fn(async (sql, params) => (await c.query(sql, params as any[])).rows);
          await c.query('commit');
          return out;
        } catch (e) {
          await c.query('rollback').catch(() => {});
          throw e;
        } finally {
          c.release();
        }
      },
    };
    await setUp(db);
    return db;
  }
  if (process.env.VERCEL) throw new Error('DATABASE_URL is not set in this project.');
  // On a laptop and in tests: a small Postgres that runs inside this process.
  const { PGlite } = await import('@electric-sql/pglite');
  const lite = new PGlite(process.env.PGLITE_DIR || undefined);
  await lite.exec(SCHEMA);
  return {
    q: async (sql, params) => (await lite.query(sql, params as any[])).rows as Row[],
    tx: (fn) => lite.transaction((t) => fn(async (sql, params) => (await t.query(sql, params as any[])).rows as Row[])) as any,
  };
}

const g = globalThis as unknown as { __worvaneDb?: Promise<Db> };
export const db = () => (g.__worvaneDb ??= connect().catch((e) => {
  g.__worvaneDb = undefined;
  throw e;
}));
export const q: Q = async (sql, params) => (await db()).q(sql, params);
export const tx = async <T>(fn: (q: Q) => Promise<T>) => (await db()).tx(fn);
