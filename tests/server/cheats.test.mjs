// What people have tried in order to cheat, straight at the server and without the page. Whatever they send, only answers count, each of
// them once, and only in the kingdom of whoever is signed in.
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { playTurn } from '../../lib/kingdom.mjs';
import { readRankings } from '../../lib/ranking.mjs';
import { FakeSupabase, addPlayer, call, makeDatabase, makeRequest, makeServices } from './helpers.mjs';
import { Chance, chooseAction } from './quiet-game.mjs';

const MOST_TIME_PER_TURN = 150; // milliseconds, far more than it takes, because a slow computer must not fail here
const MOST_BYTES = 60 * 1024; // of a packed kingdom after many days
let database;
let supabase;
let services;
let player;
before(async () => {
  database = await makeDatabase();
  supabase = new FakeSupabase();
  services = makeServices(supabase, database);
});
beforeEach(async () => {
  await database.postgres.exec('DELETE FROM auth.users');
  player = await addPlayer(services);
});
after(() => database.postgres.close());

const send = (body, { cookie } = player) => call(playTurn, makeRequest('/api/turn', { method: 'POST', cookie, body }), services);
const open = async (who) => (await send({}, who)).body;
const forgetLimit = () => database.postgres.exec('UPDATE kingdoms SET asks = 0');

async function rowOf({ user } = player) {
  const { rows: [row] } = await database.postgres.query('SELECT turn, seed, state FROM kingdoms WHERE player_id = $1', [user.id]);
  return { turn: Number(row.turn), seed: row.seed, state: JSON.parse(gunzipSync(row.state).toString()) };
}

// Plays honestly. "sent" has every request that was made.
async function playTurns(count, who = player, taste = 3) {
  const roll = new Chance(taste).next;
  const sent = [];
  let seen = await open(who);
  for (let i = 0; i < count; i += 1) {
    if (i % 100 === 0) await forgetLimit();
    const body = { turn: seen.turn, action: chooseAction(seen.view, roll) };
    const answered = await send(body, who);
    assert.equal(answered.status, 200, answered.body.error);
    sent.push(body);
    seen = answered.body;
  }
  return { sent, seen };
}

test('twenty equal answers at once count as one', async () => {
  const { seen } = await playTurns(9);
  const action = chooseAction(seen.view, new Chance(1).next);
  const answers = await Promise.all(Array.from({ length: 20 }, () => send({ turn: seen.turn, action })));
  const good = answers.filter(({ status }) => status === 200);
  assert.ok(good.length >= 1);
  assert.ok(answers.every(({ status, body }) => body.turn === seen.turn + 1 && [200, 409].includes(status)), JSON.stringify(answers.map(({ status }) => status)));
  assert.equal((await rowOf()).turn, seen.turn + 1);
});

test('twenty different things at once: one of them counts', async () => {
  const { seen: { turn, view } } = await playTurns(9);
  const actions = [true, false].flatMap((accepted) => [true, false].map((isConfirmed) => ({ type: 'answer', accepted, isConfirmed })));
  const others = [{ type: 'third' }, { type: 'sleep' }, { type: 'buy', count: 1 }, { type: 'guess', index: 0 }, { type: 'readAlbum' }, chooseAction(view, new Chance(1).next)];
  const all = [...actions, ...others, ...actions, ...others];
  await Promise.all(all.map((action) => send({ turn, action })));
  assert.equal((await rowOf()).turn, turn + 1);
});

test('a whole game that is sent again changes nothing', async () => {
  const { sent, seen } = await playTurns(60);
  const before = await rowOf();
  await forgetLimit();
  for (const body of sent) {
    const { status, body: said } = await send(body);
    assert.equal(status, body.turn === seen.turn - 1 ? 200 : 409);
    assert.equal(said.turn, seen.turn);
  }
  assert.deepEqual(await rowOf(), before);
});

test('two devices of one player have the same kingdom, and the answer of the slower one is told what has happened', async () => {
  const session = supabase.makeSession(player.user);
  const text = Buffer.from(JSON.stringify(session)).toString('base64url');
  const phone = { ...player, cookie: `__Host-king=base64-${text}` };
  const { seen } = await playTurns(4);
  assert.deepEqual((await open(phone)).view, seen.view);
  const action = chooseAction(seen.view, new Chance(1).next);
  const first = await send({ turn: seen.turn, action }, phone);
  assert.equal(first.status, 200);
  const late = await send({ turn: seen.turn, action: { type: 'readAlbum' } });
  assert.deepEqual([late.status, late.body.turn, late.body.view], [409, first.body.turn, first.body.view]);
});

test('nobody can reach the kingdom of somebody else', async () => {
  const other = await addPlayer(services);
  await playTurns(5, other);
  const before = await rowOf(other);
  const { turn } = await open();
  const his = { player: other.user.id, player_id: other.user.id, user: other.user, id: other.user.id, seed: before.seed };
  await send({ turn, action: { type: 'restart', ...his }, ...his });
  await send({ ...his });
  assert.deepEqual(await rowOf(other), before);
});

test('no gold, day or guest comes from outside, whatever the request is called', async () => {
  const { seen } = await playTurns(3);
  const rich = { gold: 1e9, bread: 1e6, wood: 1e6, people: 50000, happiness: 100 };
  const before = await rowOf();
  const lies = [
    { state: { ...before.state, stock: rich } }, { kingdom: { ...before.state, day: 500 } }, { view: { stock: rich } }, { numbers: rich }, { stock: rich, day: 500 }, { seed: 'f'.repeat(64) }, { today: { date: '2030-01-01', guests: ['henny-penny'] } },
    { turn: seen.turn, commands: [['setGood', 'gold', 1e9]] }, { turn: seen.turn, isBack: true }, { panelChanges: 0 },
  ];
  for (const lie of lies) assert.deepEqual((await send(lie)).body.view, seen.view);
  const names = ['setStock', 'change', 'welcome', 'setDay', 'act', 'pack', 'toString', 'hasOwnProperty'];
  for (const type of names) assert.equal((await send({ turn: seen.turn, action: { type, ...rich } })).status, 400, type);
  const { state } = await rowOf();
  assert.deepEqual({ ...state, savedAt: 0 }, { ...before.state, savedAt: 0 });
});

test('what a browser hears never has the seed, the state or an answer to a riddle in it', async () => {
  const roll = new Chance(8).next;
  let { turn, view } = await open();
  for (let i = 0; i < 150; i += 1) {
    if (i % 50 === 0) await forgetLimit();
    const { status, body } = await send({ turn, action: chooseAction(view, roll) });
    assert.equal(status, 200);
    const text = JSON.stringify(body);
    const { seed, state } = await rowOf();
    assert.ok(!text.includes(seed));
    ['"right"', '"isGood"', '"planner"', '"history"', '"plannedDay"', '"nextIndex"', '"later"', '"safe"', '"askIn"', '"ahead":[{'].forEach((secret) => assert.ok(!text.includes(secret), secret));
    const hidden = state.guests.coming.filter((id) => !state.queue.slice(0, 3).some((waiting) => waiting.id === id) && !text.includes(`"${id}":[`));
    const queue = body.view.queue.map(({ id }) => id);
    assert.ok(hidden.every((id) => !queue.includes(id)));
    ({ turn, view } = body);
  }
});

test('beginning again gives nothing but a new kingdom', async () => {
  const { seen } = await playTurns(30);
  const { body } = await send({ turn: seen.turn, action: { type: 'restart' } });
  assert.deepEqual([body.view.day, body.view.stock], [1, { gold: 150, bread: 40, wood: 100, people: 15, happiness: 50 }]);
  assert.equal((await send({ turn: seen.turn - 1, action: { type: 'sleep' } })).status, 409);
  await database.postgres.query("INSERT INTO kingdom_names (player_id, name, name_key) VALUES ($1, 'Again', 'again')", [player.user.id]);
  const { body: { gold } } = await call(readRankings, makeRequest('/api/ranking'), services);
  assert.deepEqual(gold.entries.map(({ amount, day }) => [amount, day]), [[150, 1]]);
});

test('thirty players at the same time: every answer is quick, and nobody gets into another kingdom', async () => {
  const PLAYERS = 30;
  const TURNS = 20;
  const players = await Promise.all(Array.from({ length: PLAYERS }, () => addPlayer(services)));
  await open(players[0]); // the rules are read once
  const start = performance.now();
  const played = await Promise.all(players.map((who, i) => playTurns(TURNS, who, i + 1)));
  const perTurn = (performance.now() - start) / (PLAYERS * TURNS);
  assert.ok(perTurn < MOST_TIME_PER_TURN, `${perTurn} ms`);
  for (const [i, { seen }] of played.entries()) {
    const { turn, view } = await open(players[i]);
    assert.deepEqual([turn, view], [TURNS, seen.view]);
  }
});

test('a kingdom stays small', async () => {
  await playTurns(500);
  const { rows: [{ size }] } = await database.postgres.query('SELECT octet_length(state) AS size FROM kingdoms');
  assert.ok(size < MOST_BYTES, `${size} bytes`);
});
