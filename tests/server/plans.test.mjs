import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { after, before, beforeEach, test } from 'node:test';
import { readPlans, writePlans } from '../../lib/plans.mjs';
import { FakeSupabase, addPlayer, call, makeDatabase, makeRequest, makeServices, makeUser } from './helpers.mjs';

const NOW = Date.parse('2026-12-31T23:30:00Z');
const PLAN = ['baker', 'cat-with-hat', 'knight-2'];
let database;
let services;
let admin;
let player;
before(async () => {
  database = await makeDatabase();
  services = { ...makeServices(new FakeSupabase(), database), now: () => NOW };
  ({ cookie: admin } = await addPlayer(services, makeUser({ email: 'admin@example.com' })));
  ({ cookie: player } = await addPlayer(services));
});
beforeEach(() => database.postgres.exec('DELETE FROM day_plans'));
after(() => database.postgres.close());

const readRange = (from, to, cookie = admin) => call(readPlans, makeRequest(`/api/admin/plan?from=${from}&to=${to}`, { cookie }), services);
const write = (days, options) => call(writePlans, makeRequest('/api/admin/plan', { method: 'PUT', cookie: admin, body: { days }, ...options }), services);

test('no player can ask for a day, not even for today: whom the server calls is seen when he stands in the queue', async () => {
  await assert.rejects(access(new URL('../../api/plan.mjs', import.meta.url)), 'nobody answers at /api/plan');
  const asked = await Promise.all(['2026-12-31', '2027-01-01'].map((date) => readRange(date, date, player)));
  assert.deepEqual(asked.map(({ status }) => status), [403, 403]);
});

test('only an admin reads and writes the plans', async () => {
  assert.equal((await readRange('2026-12-01', '2026-12-31', null)).status, 401);
  assert.equal((await readRange('2026-12-01', '2026-12-31', player)).status, 403);
  assert.equal((await write({ '2026-12-31': PLAN }, { cookie: null })).status, 401);
  assert.equal((await write({ '2026-12-31': PLAN }, { cookie: player })).status, 403);
  assert.equal((await write({ '2026-12-31': PLAN }, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await write({ '2026-12-31': PLAN }, { type: 'text/plain' })).status, 415);
  assert.deepEqual((await readRange('2026-12-01', '2026-12-31')).body, { days: {} });
});

test('days are written, changed and removed together', async () => {
  assert.deepEqual((await write({ '2026-12-24': PLAN, '2026-12-25': ['inn'] })).body, { saved: 2 });
  assert.deepEqual((await write({ '2026-12-24': null, '2026-12-25': ['cat', 'inn'], '2026-12-26': [] })).body, { saved: 3 });
  assert.deepEqual((await readRange('2026-12-01', '2026-12-31')).body, { days: { '2026-12-25': ['cat', 'inn'] } });
  assert.deepEqual((await write({})).body, { saved: 0 });
});

test('a range has at most 62 days, in the right order', async () => {
  assert.equal((await readRange('2026-12-01', '2027-01-31')).status, 200);
  assert.equal((await readRange('2026-12-01', '2027-02-01')).status, 400);
  assert.equal((await readRange('2026-12-02', '2026-12-01')).status, 400);
  assert.equal((await readRange('', '')).status, 400);
});

test('wrong plans are refused as a whole', async () => {
  const thirteen = Array.from({ length: 13 }, (_, index) => `guest-${index}`);
  const wrong = [
    ['Baker'], ['a b'], [''], ['a'.repeat(61)], [5], [null], ['cat', 'cat'], thirteen, 'cat', { 0: 'cat' }, 7,
  ];
  for (const guests of wrong) {
    const answer = await write({ '2026-12-20': PLAN, '2026-12-21': guests });
    assert.equal(answer.status, 400, JSON.stringify(guests));
  }
  assert.equal((await write({ '2026-02-30': PLAN })).status, 400);
  assert.equal((await write([])).status, 400);
  assert.equal((await write(null)).status, 400);
  const manyDays = Object.fromEntries(Array.from({ length: 63 }, (_, index) => [new Date(NOW + index * 86400000).toISOString().slice(0, 10), PLAN]));
  assert.equal((await write(manyDays)).status, 400);
  assert.deepEqual((await readRange('2026-12-01', '2026-12-31')).body, { days: {} });
  assert.equal((await write({ '2026-12-20': thirteen.slice(1) })).status, 200);
});
