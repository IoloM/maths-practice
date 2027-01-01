/**
 * The Supabase migration run in a real Postgres (PGlite), with stand-ins for the parts of Supabase
 * it relies on (auth.users, auth.uid(), the anon/authenticated roles and their default grants), to
 * check the security rules: who can read and write what.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

const SUPABASE_STANDINS = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  grant usage on schema auth to anon, authenticated, service_role;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  create schema storage;
  grant usage on schema storage to anon, authenticated, service_role;
  create table storage.buckets (id text primary key, name text not null, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets (id), name text);
  alter table storage.objects enable row level security;
  grant select on storage.buckets, storage.objects to anon, authenticated, service_role;
`;

const dir = new URL('../supabase/migrations/', import.meta.url);
const migrations = readdirSync(dir)
  .filter((f) => f.endsWith('.sql'))
  .sort()
  .map((f) => readFileSync(new URL(f, dir), 'utf8'));

const ADMIN = '00000000-0000-4000-8000-000000000001';
const ANA = '00000000-0000-4000-8000-000000000002';
const BEN = '00000000-0000-4000-8000-000000000003';
let db: PGlite;

/** Run as a signed-in person (or signed out with null), the way PostgREST does. */
async function as<T = Record<string, unknown>>(uid: string | null, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ''}', false); set role ${uid ? 'authenticated' : 'anon'};`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec('reset role;');
  }
}
const fails = async (p: Promise<unknown>) => {
  let err: unknown = null;
  await p.catch((e) => (err = e));
  return err !== null;
};

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STANDINS);
  for (const m of migrations) await db.exec(m);
  // what the admin function does with the service role
  for (const [id, username, name, admin] of [
    [ADMIN, 'iolo', 'Iolo', true],
    [ANA, 'ana', 'Ana', false],
    [BEN, 'ben', 'Ben', false],
  ] as const) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await db.query('insert into public.profiles (id, username, name, admin, must_change) values ($1, $2, $3, $4, false)', [id, username, name, admin]);
  }
}, 60_000);

describe('security rules', () => {
  it('signed-out visitors see nothing and can only ping', async () => {
    expect(await fails(as(null, 'select * from public.profiles'))).toBe(true);
    expect(await fails(as(null, 'select * from public.progress'))).toBe(true);
    expect(await fails(as(null, "select public.save_progress(0, 'x', '{}')"))).toBe(true);
    expect(await as(null, 'select public.ping() as p')).toEqual([{ p: 'ok' }]);
  });

  it('members see only their own profile (admins see everyone), and change only their own name', async () => {
    expect((await as(ANA, 'select username from public.profiles order by username')).map((r) => r.username)).toEqual(['ana']);
    await as(ANA, "update public.profiles set name = 'Ana B' where id = $1", [ANA]);
    await as(ANA, "update public.profiles set name = 'Hacked' where id = $1", [BEN]); // no rows: not hers
    expect(await fails(as(ANA, 'update public.profiles set admin = true where id = $1', [ANA]))).toBe(true);
    expect(await fails(as(ANA, "insert into public.profiles (id, username, name) values ($1, 'x', 'X')", [BEN]))).toBe(true);
    expect(await fails(as(ANA, 'delete from public.profiles where id = $1', [BEN]))).toBe(true);
    const rows = await as<{ id: string; name: string; admin: boolean }>(ADMIN, 'select id, name, admin from public.profiles order by username');
    expect(rows.map((r) => [r.name, r.admin])).toEqual([
      ['Ana B', false],
      ['Ben', false],
      ['Iolo', true],
    ]);
  });

  it('progress is private, versioned, and updates the group stats', async () => {
    expect(await as(ANA, "select public.save_progress(0, 'ana-1', '{\"attempts\": 3}') as v")).toEqual([{ v: 1 }]);
    expect(await as(ANA, "select public.save_progress(0, 'stale', '{}') as v")).toEqual([{ v: -1 }]);
    expect(await as(ANA, "select public.save_progress(1, 'ana-2', '{\"attempts\": 4}') as v")).toEqual([{ v: 2 }]);
    expect(await as(ANA, "select public.save_progress(1, 'stale', '{}') as v")).toEqual([{ v: -1 }]);
    expect(await as(ANA, 'select v, data from public.progress')).toEqual([{ v: 2, data: 'ana-2' }]);
    // nobody else can read or overwrite it, not even an admin
    expect(await as(BEN, 'select * from public.progress')).toEqual([]);
    expect(await as(ADMIN, 'select * from public.progress')).toEqual([]);
    await as(BEN, "update public.progress set data = 'hacked' where user_id = $1", [ANA]);
    expect(await as(ANA, 'select data from public.progress')).toEqual([{ data: 'ana-2' }]);
    // her stats: hers and the admins' to see, not other members', and last_seen moved
    expect(await as(BEN, 'select summary from public.stats where user_id = $1', [ANA])).toEqual([]);
    expect(await as(ANA, 'select summary from public.stats where user_id = $1', [ANA])).toEqual([{ summary: { attempts: 4 } }]);
    expect(await as(ADMIN, 'select summary from public.stats where user_id = $1', [ANA])).toEqual([{ summary: { attempts: 4 } }]);
    expect(await fails(as(BEN, "update public.stats set summary = '{}' where user_id = $1 returning 1", [ANA]).then((r) => (r.length ? r : Promise.reject(new Error('no rows')))))).toBe(true);
    expect((await as<{ last_seen: unknown }>(ANA, 'select last_seen from public.profiles where id = $1', [ANA]))[0].last_seen).not.toBeNull();
  });

  it('only admins set work; everyone hands in their own results', async () => {
    const items = JSON.stringify([{ templateId: 'p1.13.definite-polynomial', seed: 3 }]);
    expect(await fails(as(ANA, "insert into public.assignments (title, items, duration_min, created_by) values ('x', $1, 10, $2)", [items, ANA]))).toBe(true);
    const [a] = await as<{ id: string }>(ADMIN, "insert into public.assignments (title, items, duration_min, due, created_by) values ('Integration', $1, 10, '2027-01-10', $2) returning id", [items, ADMIN]);
    expect((await as(BEN, 'select title from public.assignments')).map((r) => r.title)).toEqual(['Integration']);
    await as(ANA, 'insert into public.assignment_results (assignment_id, user_id, got, "of") values ($1, $2, 3, 4)', [a.id, ANA]);
    expect(await fails(as(ANA, 'insert into public.assignment_results (assignment_id, user_id, got, "of") values ($1, $2, 4, 4)', [a.id, BEN]))).toBe(true);
    expect(await fails(as(ANA, 'insert into public.assignment_results (assignment_id, user_id, got, "of") values ($1, $2, 9, 4)', [a.id, ANA]))).toBe(true);
    // results: your own, or everyone's for admins
    expect(await as(BEN, 'select user_id, got from public.assignment_results')).toEqual([]);
    expect(await as(ANA, 'select user_id, got from public.assignment_results')).toEqual([{ user_id: ANA, got: 3 }]);
    expect(await as(ADMIN, 'select user_id, got from public.assignment_results')).toEqual([{ user_id: ANA, got: 3 }]);
    expect(await fails(as(ANA, 'delete from public.assignments where id = $1 returning 1', [a.id]).then((r) => (r.length ? r : Promise.reject(new Error('no rows')))))).toBe(true);
    await as(ADMIN, 'delete from public.assignments where id = $1', [a.id]);
    expect(await as(ADMIN, 'select * from public.assignment_results')).toEqual([]);
  });

  it('keeps the last 20 saves of each person, out of everyone’s reach but the owner’s', async () => {
    await db.query('delete from public.progress where user_id = $1', [BEN]);
    await db.query('delete from public.progress_history where user_id = $1', [BEN]);
    let v = 0;
    for (let i = 1; i <= 25; i++) v = (await as<{ v: number }>(BEN, `select public.save_progress($1, 'ben-${i}', '{}') as v`, [v]))[0].v;
    const kept = (await db.query<{ v: number; data: string }>('select v, data from public.progress_history where user_id = $1 order by id', [BEN])).rows;
    expect(kept).toHaveLength(20);
    expect(kept[0]).toEqual({ v: 6, data: 'ben-6' });
    expect(kept.at(-1)).toEqual({ v: 25, data: 'ben-25' });
    expect(await fails(as(BEN, 'select * from public.progress_history'))).toBe(true);
    expect(await fails(as(ADMIN, 'select * from public.progress_history'))).toBe(true);
  });

  it('activity: you see your own, admins see everyone’s, other members see none', async () => {
    await as(ANA, `insert into public.activity (user_id, detail) values ($1, '{"recent": [1]}')`, [ANA]);
    await as(BEN, `insert into public.activity (user_id, detail) values ($1, '{"recent": [2]}')`, [BEN]);
    expect(await fails(as(ANA, `insert into public.activity (user_id, detail) values ($1, '{}')`, [ADMIN]))).toBe(true);
    expect((await as(ANA, 'select user_id from public.activity')).map((r) => r.user_id)).toEqual([ANA]);
    expect((await as(ADMIN, 'select user_id from public.activity order by user_id')).map((r) => r.user_id)).toEqual([ANA, BEN]);
    await as(ANA, `update public.activity set detail = '{"recent": [3]}' where user_id = $1`, [BEN]); // not hers: no rows
    expect((await as<{ detail: unknown }>(ADMIN, 'select detail from public.activity where user_id = $1', [BEN]))[0].detail).toEqual({ recent: [2] });
    expect(await fails(as(null, 'select * from public.activity'))).toBe(true);
  });

  it('the weekly target: everyone sees it, only admins set it', async () => {
    expect(await fails(as(ANA, 'insert into public.group_target (weekly_questions) values (30)'))).toBe(true);
    await as(ADMIN, 'insert into public.group_target (weekly_questions, updated_by) values (30, $1)', [ADMIN]);
    expect(await as(BEN, 'select weekly_questions from public.group_target')).toEqual([{ weekly_questions: 30 }]);
    await as(ANA, 'update public.group_target set weekly_questions = 1'); // not an admin: no rows
    expect(await as(BEN, 'select weekly_questions from public.group_target')).toEqual([{ weekly_questions: 30 }]);
    expect(await fails(as(ADMIN, 'insert into public.group_target (id, weekly_questions) values (2, 5)'))).toBe(true);
    expect(await fails(as(null, 'select * from public.group_target'))).toBe(true);
    await as(ADMIN, 'delete from public.group_target');
    expect(await as(ANA, 'select * from public.group_target')).toEqual([]);
  });

  it('phone reminders were taken out: their table is gone', async () => {
    expect((await db.query("select to_regclass('public.push_subscriptions') as t")).rows).toEqual([{ t: null }]);
  });

  it('invites: only the admin function can see or use them; a place is taken once', async () => {
    await db.query("insert into public.invites (code, created_by, expires_at, max_uses) values ('abcdefghijklmnopqrstuvwx', $1, now() + interval '1 day', 1)", [ADMIN]);
    expect(await fails(as(ADMIN, 'select * from public.invites'))).toBe(true);
    expect(await fails(as(null, 'select * from public.invites'))).toBe(true);
    expect(await fails(as(ANA, "select public.take_invite('abcdefghijklmnopqrstuvwx')"))).toBe(true);
    expect((await db.query<{ ok: boolean }>("select public.take_invite('abcdefghijklmnopqrstuvwx') as ok")).rows).toEqual([{ ok: true }]);
    expect((await db.query<{ ok: boolean }>("select public.take_invite('abcdefghijklmnopqrstuvwx') as ok")).rows).toEqual([{ ok: false }]); // full
    await db.query("insert into public.invites (code, expires_at, max_uses) values ('zyxwvutsrqponmlkjihgfedc', now() - interval '1 minute', 5)");
    expect((await db.query<{ ok: boolean }>("select public.take_invite('zyxwvutsrqponmlkjihgfedc') as ok")).rows).toEqual([{ ok: false }]); // expired
    expect(await fails(db.query("insert into public.invites (code, expires_at, max_uses) values ('short', now(), 1)"))).toBe(true);
  });

  it('a switched-off login loses access straight away', async () => {
    await db.query('update public.profiles set disabled = true where id = $1', [BEN]);
    expect(await as(BEN, 'select * from public.profiles')).toEqual([]);
    expect(await fails(as(BEN, "select public.save_progress(0, 'x', '{}')"))).toBe(true);
    await db.query('update public.profiles set disabled = false where id = $1', [BEN]);
  });

  it('usernames keep their capitals but are unique ignoring case', async () => {
    const id = '00000000-0000-4000-8000-0000000000c1';
    await db.query("insert into auth.users (id) values ($1)", [id]);
    await db.query("insert into public.profiles (id, username, name) values ($1, 'IoloM', 'Iolo M')", [id]);
    expect((await db.query<{ username_key: string }>('select username_key from public.profiles where id = $1', [id])).rows).toEqual([{ username_key: 'iolom' }]);
    const other = '00000000-0000-4000-8000-0000000000c2';
    await db.query("insert into auth.users (id) values ($1)", [other]);
    expect(await fails(db.query("insert into public.profiles (id, username, name) values ($1, 'iolom', 'X')", [other]))).toBe(true);
    expect(await fails(db.query("insert into public.profiles (id, username, name) values ($1, 'Iolo M', 'X')", [other]))).toBe(true);
    await db.query('delete from public.profiles where id = $1', [id]);
  });
  it("Mr Astbury's booklets: a private bucket that signed-in people can read and nobody else", async () => {
    expect((await db.query<{ public: boolean }>("select public from storage.buckets where id = 'booklets'")).rows[0].public).toBe(false);
    await db.query("insert into storage.objects (bucket_id, name) values ('booklets', 'astbury-questions.pdf')");
    expect(await as(ANA, "select name from storage.objects where bucket_id = 'booklets'")).toHaveLength(1);
    expect(await as(null, "select name from storage.objects where bucket_id = 'booklets'")).toHaveLength(0);
  });

  describe('problem reports', () => {
    const T1 = '11111111-1111-4111-8111-111111111111';
    const T2 = '22222222-2222-4222-8222-222222222222';
    const send = (uid: string | null, token: string, device = 'device-aaaa', kind = 'marking', message = 'marked wrong') =>
      as(uid, `select public.report_problem($1, $2, $3, $4, '#/q/x/1', 'x:1', '{"parts": []}'::jsonb, '0.1.0+abc') as ok`, [token, device, kind, message]);

    it('anyone can send one, signed in or not; a retry with the same token stores it once', async () => {
      expect(await send(null, T1)).toEqual([{ ok: true }]);
      expect(await send(null, T1)).toEqual([{ ok: true }]);
      expect(await send(ANA, T2, 'device-bbbb', 'question', 'typo in part b')).toEqual([{ ok: true }]);
      const rows = (await db.query<{ token: string; user_id: string | null; kind: string; status: string }>('select token, user_id, kind, status from public.problem_reports order by id')).rows;
      expect(rows).toEqual([
        { token: T1, user_id: null, kind: 'marking', status: 'new' },
        { token: T2, user_id: ANA, kind: 'question', status: 'new' },
      ]);
    });

    it('only admins can read them; nobody can write them directly', async () => {
      expect(await fails(as(null, 'select * from public.problem_reports'))).toBe(true);
      expect(await as(ANA, 'select * from public.problem_reports')).toEqual([]);
      expect(await as(ADMIN, 'select token from public.problem_reports order by id')).toEqual([{ token: T1 }, { token: T2 }]);
      expect(await fails(as(null, "insert into public.problem_reports (token, device, kind) values (gen_random_uuid(), 'device-cccc', 'other')"))).toBe(true);
      expect(await fails(as(ANA, "insert into public.problem_reports (token, device, kind) values (gen_random_uuid(), 'device-cccc', 'other')"))).toBe(true);
      expect(await fails(as(ADMIN, 'delete from public.problem_reports'))).toBe(true);
    });

    it('admins answer with a status and a reply, and can change nothing else', async () => {
      await as(ANA, "update public.problem_reports set status = 'fixed'"); // not an admin: no rows
      expect((await db.query('select status from public.problem_reports where token = $1', [T1])).rows).toEqual([{ status: 'new' }]);
      await as(ADMIN, "update public.problem_reports set status = 'fixed', reply = 'Thanks, fixed.' where token = $1", [T1]);
      expect(await fails(as(ADMIN, "update public.problem_reports set message = 'changed' where token = $1", [T1]))).toBe(true);
      expect(await fails(as(ADMIN, "update public.problem_reports set status = 'sorted' where token = $1", [T1]))).toBe(true);
      const r = (await db.query<{ status: string; reply: string; changed: boolean }>('select status, reply, updated_at > created_at as changed from public.problem_reports where token = $1', [T1])).rows[0];
      expect(r).toEqual({ status: 'fixed', reply: 'Thanks, fixed.', changed: true });
    });

    it('the sender reads back the status and reply of their own reports by token, and nothing else', async () => {
      const rows = await as<{ token: string; status: string; reply: string }>(null, 'select token, status, reply from public.report_replies($1::uuid[])', [[T1, '33333333-3333-4333-8333-333333333333']]);
      expect(rows).toEqual([{ token: T1, status: 'fixed', reply: 'Thanks, fixed.' }]);
      const cols = await as(null, 'select * from public.report_replies($1::uuid[])', [[T2]]);
      expect(Object.keys(cols[0]).sort()).toEqual(['reply', 'status', 'token', 'updated_at']);
    });

    it('refuses nonsense and limits how many a device sends in a day', async () => {
      expect(await fails(send(null, gen(), 'bad device!'))).toBe(true);
      expect(await fails(send(null, gen(), 'device-dddd', 'rant'))).toBe(true);
      expect(await fails(send(null, gen(), 'device-dddd', 'other', 'x'.repeat(2001)))).toBe(true);
      for (let i = 0; i < 20; i++) await send(null, gen(), 'device-eeee');
      expect(await fails(send(null, gen(), 'device-eeee'))).toBe(true);
      expect(await send(null, gen(), 'device-ffff')).toEqual([{ ok: true }]); // another device still can
    });
  });
});

let gn = 0;
/** a fresh token */
const gen = () => `44444444-4444-4444-8444-${String(++gn).padStart(12, '0')}`;
