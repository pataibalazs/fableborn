// The kingdom on the server: what a browser can do with it, and what it can never do.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, beforeEach, test } from 'node:test';
import { gunzipSync, gzipSync } from 'node:zlib';
import { playTurn } from '../../lib/kingdom.mjs';
import { loadRules } from '../../lib/kingdom/rules.mjs';
import { FakeSupabase, addPlayer, call, makeDatabase, makeRequest, makeServices, makeUser } from './helpers.mjs';
import { GAME_RELEASE, Chance, chooseAction } from './quiet-game.mjs';

const rules = loadRules();
const COMING = [...rules.run("[...new GuestBook().guests.values()].filter(({ comesToCourt, days, isRare }) => comesToCourt && !isRare).map(({ id }) => id)")];
const NOW = Date.parse('2027-01-10T12:00:00Z');
const TODAY = '2027-01-10';
let database;
let services;
let cookie;
let user;
let now;
before(async () => {
  database = await makeDatabase();
  services = { ...makeServices(new FakeSupabase(), database), now: () => now };
});
beforeEach(async () => {
  now = NOW;
  await database.postgres.exec('DELETE FROM auth.users; DELETE FROM day_plans');
  ({ cookie, user } = await addPlayer(services));
});
after(() => database.postgres.close());

const send = (body, options = {}) => call(playTurn, makeRequest('/api/turn', { method: 'POST', cookie, body, ...options }), services);
const open = async (options) => (await send({}, options)).body;
const planFor = (date, guests) => database.call('write_day_plans', { days: { [date]: guests } });

// A new kingdom whose first guest only wants to hear yes or no. Chance decides who comes first, so it begins again until it is so.
async function openOrdinary() {
  const isOrdinary = ({ sells, third, questions, choice }) => !sells && !third && !questions && choice.canAccept && choice.canRefuse;
  for (let i = 0; i < 100; i += 1) {
    const seen = await open();
    if (isOrdinary(seen.view.guest)) return seen;
    await database.postgres.query('DELETE FROM kingdoms WHERE player_id = $1', [user.id]);
  }
  throw new Error('nobody ordinary has come');
}

async function rowOf(id = user.id) {
  await database.postgres.exec('UPDATE kingdoms SET asks = 0');
  const { rows } = await database.postgres.query('SELECT * FROM kingdoms WHERE player_id = $1', [id]);
  const [row] = rows;
  return row && { ...row, state: JSON.parse(gunzipSync(row.state).toString()) };
}

async function writeState(state) {
  await database.postgres.query('UPDATE kingdoms SET state = $1', [gzipSync(JSON.stringify(state))]);
}

// Plays with the answers of the browser until something is true about what it sees.
async function playUntil(isReached, taste = 5) {
  const roll = new Chance(taste).next;
  let seen = await open();
  for (let i = 0; i < 900 && !isReached(seen.view); i += 1) {
    if (i % 100 === 0) await rowOf(); // so that the limit for a minute is never reached
    const action = chooseAction(seen.view, roll);
    const { status, body } = await send({ turn: seen.turn, action });
    assert.equal(status, 200, JSON.stringify([action, body.error]));
    seen = body;
  }
  assert.ok(isReached(seen.view), 'it never came to that');
  return seen;
}

// ---- two people in two windows of the same browser: the cookie is the one of whoever has signed in last
test('an answer that was meant for the kingdom of somebody else changes nothing', async () => {
  const ada = await open();
  const ben = await addPlayer(services, makeUser({ email: 'ben@example.com' }));
  const seenByBen = await open({ cookie: ben.cookie });
  assert.equal(seenByBen.turn, ada.turn);
  assert.notEqual(seenByBen.king, ada.king);
  assert.equal(JSON.stringify(ada).includes(user.id), false);
  const before = await rowOf(ben.user.id);
  for (const action of [{ type: 'restart' }, { type: 'answer', accepted: false }]) {
    const { status } = await send({ turn: ada.turn, king: ada.king, action }, { cookie: ben.cookie });
    assert.equal(status, 409);
  }
  const after = await rowOf(ben.user.id);
  assert.deepEqual([after.turn, after.seed], [before.turn, before.seed]);
  const { status, body } = await send({ turn: ada.turn, king: ada.king, action: { type: 'restart' } });
  assert.deepEqual([status, body.king], [200, ada.king]);
});

// ---- beginning
test('a new player gets a new kingdom, and the same one again', async () => {
  const first = await open();
  assert.equal(first.turn, 0);
  assert.deepEqual(first.view.stock, { gold: 150, bread: 40, wood: 100, people: 15, happiness: 50 });
  assert.equal(first.view.queue.length, 3);
  assert.deepEqual(await open(), first);
  const { seed, is_from_first_game: isFromFirstGame } = await rowOf();
  assert.match(seed, /^[0-9a-f]{64}$/);
  assert.equal(isFromFirstGame, false);
});

test('only the player gets in, from our own page and with a small request', async () => {
  assert.equal((await send({}, { cookie: null })).status, 401);
  assert.equal((await send({}, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await send({}, { type: 'text/plain' })).status, 415);
  assert.equal((await send('[]')).status, 400);
  const { cookie: other } = await addPlayer(services);
  await playUntil(({ day }) => day === 2);
  assert.equal((await open({ cookie: other })).view.day, 1);
});

test('two windows that open a new kingdom at once see the same one', async () => {
  const [one, two] = await Promise.all([open(), open()]);
  assert.deepEqual(one, two);
});

test('the kingdom of the first game goes on, taken from the database and marked', async () => {
  const text = await readFile(new URL('./older-kingdoms.json', import.meta.url), 'utf8');
  const olderOnes = JSON.parse(text);
  for (const { kingdom } of olderOnes) {
    const { cookie: his, user: he } = await addPlayer(services);
    await database.call('write_save', { player: he.id, new_kingdom: kingdom, new_saved_at: kingdom.savedAt, base_saved_at: null });
    const { turn, view } = await open({ cookie: his });
    assert.deepEqual([turn, view.day, view.decisions], [0, kingdom.day, kingdom.decisions]);
    assert.equal(view.stock.wood, Math.max(0, kingdom.stock.wood), 'nobody owes wood any more');
    assert.ok(view.stock.gold >= kingdom.stock.gold && view.stock.people >= kingdom.stock.people, 'what waited in the harbour is there as well');
    const again = await open({ cookie: his });
    assert.deepEqual(again.view.stock, view.stock, 'and only once');
    assert.equal((await rowOf(he.id)).is_from_first_game, true);
    const kept = await database.call('find_save', { player: he.id });
    assert.deepEqual(kept.kingdom, kingdom, 'the old save stays as it was');
  }
});

test('a later save of the first game changes nothing any more', async () => {
  await open();
  const [{ kingdom }] = JSON.parse(await readFile(new URL('./older-kingdoms.json', import.meta.url), 'utf8'));
  await database.call('write_save', { player: user.id, new_kingdom: kingdom, new_saved_at: kingdom.savedAt, base_saved_at: null });
  assert.equal((await open()).view.day, 1);
});

test('a save that cannot be read is not lost: nothing begins until the player wants it', async () => {
  await database.call('write_save', { player: user.id, new_kingdom: { version: 2, day: 3 }, new_saved_at: 5, base_saved_at: null });
  const refused = await send({});
  assert.deepEqual([refused.status, refused.body.trouble], [500, 'unreadable']);
  assert.equal(await rowOf(), undefined);
  const begun = await send({ turn: 0, action: { type: 'restart' } });
  assert.deepEqual([begun.status, begun.body.view.day], [200, 1]);
  assert.equal((await rowOf()).is_from_first_game, false);
});

test('a damaged save says so too, so the player can begin again', async () => {
  const [{ kingdom }] = JSON.parse(await readFile(new URL('./older-kingdoms.json', import.meta.url), 'utf8'));
  const damaged = { ...kingdom, guests: { ...kingdom.guests, morningGifts: null } };
  await database.call('write_save', { player: user.id, new_kingdom: damaged, new_saved_at: kingdom.savedAt, base_saved_at: null });
  const usualError = console.error;
  console.error = () => {}; // it is written into the log of the server
  const refused = await send({});
  console.error = usualError;
  assert.deepEqual([refused.status, refused.body.trouble], [500, 'unreadable']);
  assert.equal((await send({ turn: 0, action: { type: 'restart' } })).status, 200);
});

// ---- turns
test('an answer counts once: sent again it brings the same reply, and another one is too late', async () => {
  const { turn, view } = await openOrdinary();
  const action = { type: 'answer', accepted: view.guest.choice.canAccept, isConfirmed: true };
  const first = await send({ turn, action });
  assert.equal(first.status, 200);
  assert.equal(first.body.turn, turn + 1);
  const again = await send({ turn, action });
  assert.equal(again.status, 200);
  assert.deepEqual([again.body.turn, again.body.view, again.body.reply], [first.body.turn, first.body.view, first.body.reply]);
  const taken = await send({ turn, action: { ...action, accepted: !action.accepted } });
  assert.equal(taken.status, 409);
  assert.deepEqual([taken.body.turn, taken.body.view], [first.body.turn, first.body.view]);
  assert.equal((await send({ turn: turn + 7, action })).status, 409);
});

test('of two answers at the same moment only one counts', async () => {
  const { turn, view } = await openOrdinary();
  const accepted = view.guest.choice.canAccept;
  const answers = await Promise.all([true, false].map((isConfirmed) => send({ turn, action: { type: 'answer', accepted, isConfirmed } })));
  assert.deepEqual(answers.map(({ status }) => status).sort(), [200, 409]);
  assert.equal((await open()).turn, turn + 1);
  const { state } = await rowOf();
  assert.equal(state.decisions, 1);
});

test('whoever asks again gets the same luck', async () => {
  const seen = await playUntil(({ guest }) => guest?.third !== undefined);
  const { state, turn } = await rowOf();
  const action = { type: 'third' };
  const first = await send({ turn: seen.turn, action });
  await writeState(state);
  await database.postgres.query('UPDATE kingdoms SET turn = $1', [turn]);
  const again = await send({ turn: seen.turn, action });
  assert.deepEqual(again.body, first.body);
});

test('the state before the last turn is kept', async () => {
  const { turn, view } = await openOrdinary();
  const { state } = await rowOf();
  await send({ turn, action: { type: 'answer', accepted: view.guest.choice.canAccept, isConfirmed: true } });
  const { earlier_state: earlier } = await rowOf();
  assert.deepEqual(JSON.parse(gunzipSync(earlier).toString()), state);
});

test('a new beginning has a new seed and loses the mark', async () => {
  const seen = await playUntil(({ day }) => day === 2);
  await database.postgres.exec('UPDATE kingdoms SET is_from_first_game = true');
  const { seed } = await rowOf();
  const begun = await send({ turn: seen.turn, action: { type: 'restart' } });
  assert.deepEqual([begun.body.turn, begun.body.view.day, begun.body.view.decisions], [seen.turn + 1, 1, 0]);
  const after = await rowOf();
  assert.notEqual(after.seed, seed);
  assert.equal(after.is_from_first_game, false);
  assert.deepEqual(after.state.album.faces ?? {}, {});
});

test('too many requests in one minute are refused, and the next minute is a new one', async () => {
  await open();
  await database.postgres.exec('UPDATE kingdoms SET asks = 120');
  assert.equal((await send({})).status, 429);
  await database.postgres.exec("UPDATE kingdoms SET asked_since = now() - interval '61 seconds'");
  assert.equal((await send({})).status, 200);
});

// ---- cheats
async function refusesAll(turn, actions) {
  const { state } = await rowOf();
  for (const action of actions) {
    const { status } = await send({ turn, action });
    assert.ok([400, 422].includes(status), `${JSON.stringify(action)}: ${status}`);
  }
  const after = await rowOf();
  assert.deepEqual(after.state, state, 'nothing has changed');
}

test('what the king cannot do is refused', async () => {
  const { turn } = await openOrdinary();
  const sleep = { type: 'sleep', release: GAME_RELEASE };
  const nonsense = [sleep, { type: 'welcome' }, { type: 'constructor' }, { type: '__proto__' }, { type: 5 }, 'sleep', [], { type: 'answer' }, { type: 'answer', accepted: 'yes' }, { type: 'answer', accepted: { a: 1 } },
    { type: 'guess', index: 0 }, { type: 'third' }, { type: 'buy', count: 1 }, { type: 'stop', deal: 'telon-pusk' }, { type: 'stop', deal: '__proto__' }, { type: 'hide', deal: 'monky' }];
  await refusesAll(turn, nonsense);
  for (const wrong of [undefined, null, -1, 0.5, '0']) assert.equal((await send({ turn: wrong, action: sleep })).status, 400);
});

test('a page of an older game cannot begin the next night, it has to load the new one', async () => {
  const { turn, view } = await playUntil((seen) => !seen.guest);
  const before = await rowOf();
  for (const release of [undefined, GAME_RELEASE - 1]) {
    const { status } = await send({ turn, action: { type: 'sleep', release } });
    assert.equal(status, 409, `release ${release}`);
  }
  assert.deepEqual((await rowOf()).state, before.state, 'nothing has changed');
  const { status, body } = await send({ turn, action: { type: 'sleep', release: GAME_RELEASE } });
  assert.deepEqual([status, body.view.day], [200, view.day + 1]);
});

test('numbers that the king sends along change nothing', async () => {
  const { turn, view } = await openOrdinary();
  const { state } = await rowOf();
  const plain = { type: 'answer', accepted: false, isConfirmed: true };
  const withGifts = { ...plain, stock: { gold: 1e9 }, change: { gold: 1e9 }, day: 90, amounts: { gold: 1e9 } };
  const cheated = await send({ turn, action: withGifts, stock: { gold: 1e9 }, state });
  assert.equal(cheated.status, 200);
  assert.ok(cheated.body.view.stock.gold <= view.stock.gold + 500);
  assert.equal(cheated.body.view.day, 1);
});

test('a seller takes only a number that the king can pay', async () => {
  const { turn, view } = await playUntil(({ guest }) => guest?.sells?.most > 0);
  const { most, price } = view.guest.sells;
  const counts = [0, -5, 1.5, most + 1, 1e9, '3', true];
  await refusesAll(turn, [...counts.map((count) => ({ type: 'buy', count })), { type: 'buy' }, { type: 'answer', accepted: true, isConfirmed: true }]);
  const { body } = await send({ turn, action: { type: 'buy', count: 1 } });
  assert.equal(body.reply.now.gold, -Math.ceil(price)); // one log costs half a coin, and nobody has half a coin
});

test('a guess is one of three, a yes is no guess, and the right one is told to nobody', async () => {
  const { turn, view } = await playUntil(({ guest }) => guest?.questions !== undefined);
  assert.deepEqual(Object.keys(view.guest.questions), ['answers']);
  await refusesAll(turn, [{ type: 'answer', accepted: true, isConfirmed: true }, { type: 'answer', accepted: false }, { type: 'guess', index: 3 }, { type: 'guess', index: -1 }, { type: 'guess' }]);
});

test('whom the king cannot refuse he cannot refuse, and what he cannot pay he cannot take', async () => {
  const dear = await playUntil(({ guest }) => guest && !guest.choice.canAccept && !guest.sells && !guest.questions);
  await refusesAll(dear.turn, [{ type: 'answer', accepted: true, isConfirmed: true }]);
});

test('a deal that the king cannot pay in full rests on that evening on the server as well', async () => {
  await openOrdinary();
  const { state } = await rowOf();
  const deal = { id: 'doctor-downside', left: { gold: -100 }, evenings: 9, cost: { gold: -100 }, isMission: true, isOpen: true, atOnce: {}, soFar: {} };
  const poor = { ...state.stock, gold: -290 }; // nobody lends him more than 300, and his taxes are smaller than the price
  await writeState({ ...state, stock: poor, decisions: state.guests.counts[1] - 1, effects: { ...state.effects, running: [deal] } });
  const { turn } = await open();
  const { body } = await send({ turn, action: { type: 'answer', accepted: false } });
  const row = body.view.evening.arrived.find(({ id }) => id === deal.id);
  assert.deepEqual([row.isUnpaid, row.change], [true, {}]);
});

// ---- the guests of a date
test('the guests of today come, and nobody can see those of tomorrow', async () => {
  const planned = COMING.slice(0, 7);
  await planFor(TODAY, planned);
  await planFor('2027-01-11', COMING.slice(7, 14));
  const { view } = await open();
  assert.ok(view.queue.every(({ id }) => planned.includes(id)), JSON.stringify(view.queue));
  const text = JSON.stringify(view);
  assert.ok(COMING.slice(7, 14).every((id) => !text.includes(id)));
});

test('a day that has not begun yet gets the guests of the date once, also when the plan comes late', async () => {
  const before = await open();
  const planned = COMING.slice(20, 27);
  await planFor(TODAY, planned);
  const later = await open();
  assert.equal(later.turn, before.turn + 1);
  assert.ok(later.view.queue.every(({ id }) => planned.includes(id)), JSON.stringify(later.view.queue));
  assert.deepEqual(await open(), later);
});

// ---- the ranking
test('the numbers for the ranking are those of the kingdom after every turn', async () => {
  const isSame = async () => {
    const { gold, people, day, state } = await rowOf();
    assert.deepEqual([Number(gold), Number(people), Number(day)], [Math.floor(state.stock.gold), state.stock.people, state.day]);
  };
  await open();
  await isSame();
  for (const days of [2, 3]) {
    await playUntil(({ day, decisions }) => day === days && decisions === 2);
    await isSame();
  }
});

// ---- what leaves the server
// The same kingdom with other secrets: the browser must not be able to tell the difference.
function withOtherSecrets(state) {
  const saved = structuredClone(state);
  if (saved.riddle) saved.riddle.right = saved.riddle.right.map((index, i) => (i < saved.riddle.done ? index : (index + 1) % 3));
  saved.effects.running.forEach((effect) => {
    if (effect.ahead) effect.ahead = effect.ahead.map((change) => ({ ...change, gold: change.gold + 7 }));
    if (effect.illShare !== undefined) effect.illShare /= 2;
    if (effect.safe) effect.safe += 1;
    if (!effect.isMission && effect.line) Object.assign(effect, { line: 'another end', left: { gold: 1 }, outcome: 'bad' });
    if (effect.isSecret) Object.assign(effect, { line: 'another end', title: 'another thing' });
  });
  const { crown, dice, blocker } = saved.late.running;
  if (crown?.left) crown.left.reverse();
  saved.late.fights = (saved.late.fights ?? []).map((fight) => ({ ...fight, isWon: !fight.isWon }));
  if (crown?.delay !== undefined) crown.delay = -crown.delay;
  if (dice?.faces) dice.faces = dice.faces.map((face) => 7 - face);
  if (blocker) {
    blocker.order.reverse();
    blocker.coming = 3 - blocker.coming;
    blocker.fights = blocker.fights.map((isWon) => !isWon);
  }
  const left = saved.guests.counts[saved.day] - saved.decisions;
  const known = Math.max(0, Math.min(3, left));
  saved.queue = [...saved.queue.slice(0, known), ...saved.queue.slice(known).reverse()];
  saved.guests.coming.reverse();
  return saved;
}

test('the view is the same whatever the secrets are', () => {
  let views = 0;
  const kinds = new Set();
  for (let k = 0; k < 12; k += 1) {
    const seed = `seed ${k}`;
    const roll = new Chance(k + 1).next;
    let { state, view } = rules.begin({ seed, now: NOW });
    if (k % 2 === 0) state.stock.gold = 5000; // some only come to a rich king
    for (let turn = 0; turn < 500; turn += 1) {
      const other = withOtherSecrets(state);
      const seen = rules.look({ state: other, seed: 'another seed', turn: 3, now: NOW }).view;
      const mine = rules.look({ state, seed, turn, now: NOW }).view;
      assert.deepEqual(seen, mine, `kingdom ${k}, day ${state.day}`);
      if (state.riddle) kinds.add('riddle');
      Object.keys(state.late.running).forEach((kind) => kinds.add(kind));
      views += 1;
      ({ state, view } = rules.play({ state, seed, turn, action: chooseAction(view, roll), now: NOW }));
    }
  }
  assert.ok(views === 6000 && ['riddle', 'crown', 'dice', 'blocker'].every((kind) => kinds.has(kind)), `the secrets were there: ${[...kinds]}`);
});

test('no word about the two ends of a yes before the king has chosen', async () => {
  const secret = /"(right|thanks|sorry|change|changeIfRefused|luckChange|effect|gift|ahead|illShare|outcome|seed|isTrue|truth)":(?!\[\])/;
  const seen = await playUntil(({ day }) => day === 4);
  let { turn, view } = seen;
  const roll = new Chance(9).next;
  for (let i = 0; i < 40; i += 1) {
    const { evening, magic, ...beforeAnswer } = view; // what has happened already
    assert.doesNotMatch(JSON.stringify(beforeAnswer), secret);
    ({ body: { turn, view } } = await send({ turn, action: chooseAction(view, roll) }));
  }
});

test('the address hands wood, the yard and the levels of the deals on, and refuses what is not possible yet', async () => {
  const { turn } = await open();
  const actions = [{ type: 'cut', count: 1 }, { type: 'growYard', part: 'axe' }, { type: 'growDeal', deal: 'shady-sid' }];
  for (const action of actions) {
    const { status } = await send({ turn, action });
    assert.equal(status, 422, JSON.stringify(action));
  }
  assert.equal((await send({ turn, action: { type: 'cut', count: { much: 1 } } })).status, 400);
  assert.equal((await open()).turn, turn);
});
