import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { setUp } from '../../lib/core/db';

test('the tables are set up once, not on every start', async () => {
  const lite = new PGlite(); let ran = 0;
  const run = (c: any) => async (sql: string, params?: unknown[]) => { if (/create table/.test(sql)) { ran++; await c.exec(sql); return []; } return (await c.query(sql, params as any[])).rows; };
  const db: any = { q: run(lite), tx: (fn: any) => lite.transaction((t) => fn(run(t))) };
  await setUp(db); await setUp(db); assert.equal(ran, 1);
  await db.q(`update settings set value = 'older' where key = 'schema'`); await setUp(db); assert.equal(ran, 2);
  assert.equal((await db.q('select count(*)::int as n from users'))[0].n, 0);
});
