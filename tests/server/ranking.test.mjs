// The two rankings, from the request to the database: the one of now, with the kingdoms of the server, and the closed one of the first game.
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { deleteAccount } from '../../lib/account.mjs';
import { nameKingdom } from '../../lib/kingdom-name.mjs';
import { playTurn } from '../../lib/kingdom.mjs';
import { hideRanked, judgeSave, readRankings } from '../../lib/ranking.mjs';
import { Chance, chooseAction } from './quiet-game.mjs';
import { HonestPlayer, openGame } from './honest-player.mjs';
import { FakeSupabase, addPlayer, call, makeDatabase, makeRequest, makeServices, makeUser } from './helpers.mjs';

const HOUR = 3600 * 1000;
const PATH = '/api/ranking';
let database;
let services;
let ada;
let ben;
let admin;
before(async () => {
  database = await makeDatabase();
});
beforeEach(async () => {
  await database.postgres.exec('DELETE FROM auth.users');
  services = makeServices(new FakeSupabase(), database);
  ada = await addPlayer(services);
  ben = await addPlayer(services, makeUser({ email: 'ben@example.com' }));
  admin = await addPlayer(services, makeUser({ email: 'admin@example.com' }));
});
after(() => database.postgres.close());

const send = (handle, method, player, body, options) => call(handle, makeRequest(PATH, { method, cookie: player?.cookie, body, ...options }), services);
const nameIt = (player, kingdomName, options) => send(nameKingdom, 'PUT', player, { kingdomName }, options);
const hide = (player, body, options) => send(hideRanked, 'PATCH', player, body, options);
const look = () => call(readRankings, makeRequest(PATH), services);
const lookAs = (player) => call(readRankings, makeRequest(`${PATH}?me`, { cookie: player.cookie }), services);
const play = async (player, body = {}) => (await send(playTurn, 'POST', player, body)).body;

// A kingdom that began on the server. How its numbers came to be does not matter here.
async function addKingdom(player, name, { gold = 150, people = 15, day = 1 } = {}) {
  await play(player);
  await database.postgres.query('UPDATE public.kingdoms SET gold = $2, people = $3, day = $4 WHERE player_id = $1', [player.user.id, gold, people, day]);
  assert.equal((await nameIt(player, name)).status, 200);
}

// ---- the first game: its server has judged every save, and every kingdom with a name was in its ranking
function playedUntil(day, seed) {
  const game = openGame(seed);
  const played = new HonestPlayer(game, { now: Date.now() - 6 * HOUR });
  while (played.day < day) played.playDay();
  return played;
}

async function save(player, kingdom, savedAt, baseSavedAt = null) {
  const result = await judgeSave(database, player.user, { kingdom, savedAt });
  const values = { player: player.user.id, new_kingdom: kingdom, new_saved_at: savedAt, base_saved_at: baseSavedAt, result };
  assert.equal(await database.call('write_judged_save', values), true);
}

async function addToFirstGame(player, name, day, seed) {
  const played = playedUntil(day, seed);
  const kingdom = played.save();
  await save(player, kingdom, played.now);
  assert.equal((await nameIt(player, name)).status, 200);
  return { played, kingdom, savedAt: played.now };
}

test('every named kingdom that began on the server is shown, with its numbers of now', async () => {
  const { turn, view } = await play(ada);
  assert.deepEqual((await look()).body, { people: [], gold: [], secondGame: { people: [], gold: [] }, firstGame: { people: [], gold: [] }, mine: null, hidden: null }, 'not without a name');
  assert.deepEqual((await lookAs(ada)).body.mine, { name: null, isHidden: false, trouble: null });
  assert.deepEqual((await nameIt(ada, 'Ada')).body, { kingdomName: 'Ada' });
  const answer = chooseAction(view, new Chance(1).next); // the first guest may sell by the piece or ask a question
  const { view: later } = await play(ada, { turn, action: answer });
  const { body } = await look();
  assert.deepEqual(body.people, [{ place: 1, name: 'Ada', amount: later.stock.people, day: 1, isMine: false }]);
  assert.deepEqual(body.gold, [{ place: 1, name: 'Ada', amount: Math.floor(later.stock.gold), day: 1, isMine: false }]);
  assert.equal((await lookAs(ada)).body.gold[0].isMine, true);
  const functions = Object.keys(await import('../../api/ranking.mjs'));
  assert.deepEqual(functions.sort(), ['GET', 'PATCH']);
});

test('the numbers in a request count for nothing', async () => {
  await addKingdom(ada, 'Ada');
  const honest = (await look()).body;
  const lies = { gold: 1e9, people: 1e9, day: 99, numbers: { gold: 1e9 }, result: { gold: 1e9 }, kingdom: { stock: { gold: 1e9 } } };
  await send(nameKingdom, 'PUT', ada, { kingdomName: 'Ada', ...lies });
  await play(ada, lies);
  assert.deepEqual((await look()).body, honest);
});

test('a kingdom from the first game is not in the new ranking, and a new beginning is', async () => {
  const { played } = await addToFirstGame(ada, 'Nick', 5, 1);
  const { turn, view } = await play(ada);
  assert.equal(view.day, 5);
  const { body } = await lookAs(ada);
  assert.deepEqual([body.people, body.gold, body.mine.trouble], [[], [], 'old']);
  const oldEntry = { place: 1, name: 'Nick', amount: played.stock.amounts().people, day: 5, isMine: true };
  assert.deepEqual(body.firstGame.people, [oldEntry]);
  await play(ada, { turn, action: { type: 'restart' } });
  const { body: later } = await lookAs(ada);
  assert.deepEqual([later.people.map(({ name, day }) => [name, day]), later.mine.trouble], [[['Nick', 1]], null]);
  assert.deepEqual(later.firstGame.people, [oldEntry], 'the memory stays');
});

// ---- the start of 3.0. Its server says in the numbers which game it is, and the one of 2.0 did not know that.
const WITHOUT_GAME = ({ game, ...numbers }) => numbers;

// The same database, asked by the server of 2.0.
function servicesOfSecondGame() {
  const askLikeThen = (name, values) => database.call(name, values.numbers ? { ...values, numbers: WITHOUT_GAME(values.numbers) } : values);
  return { ...services, database: { ...database, call: askLikeThen } };
}
const playThen = async (player, body = {}) => {
  const { body: answered } = await call(playTurn, makeRequest('/api/turn', { method: 'POST', cookie: player.cookie, body }), servicesOfSecondGame());
  return answered;
};
const setNumbers = (player, { gold, people, day }) => database.postgres.query('UPDATE public.kingdoms SET gold = $2, people = $3, day = $4 WHERE player_id = $1', [player.user.id, gold, people, day]);
const answerTo = (view) => chooseAction(view, new Chance(1).next);

test('a kingdom of 2.0 stays in the ranking of 2.0 with its last numbers there, whatever its player does in 3.0', async () => {
  await playThen(ada);
  await nameIt(ada, 'Ada');
  await setNumbers(ada, { gold: 9000, people: 700, day: 60 });
  const before = (await lookAs(ada)).body;
  assert.deepEqual([before.people, before.gold, before.mine.trouble], [[], [], 'old']);
  assert.deepEqual(before.secondGame.gold, [{ place: 1, name: 'Ada', amount: 9000, day: 60, isMine: true }]);
  const { turn, view } = await play(ada);
  const { turn: later, view: seen } = await play(ada, { turn, action: answerTo(view) });
  assert.equal(later, turn + 1);
  await play(ada, { turn: later, action: answerTo(seen) });
  const { rows: [now] } = await database.postgres.query('SELECT gold, people, game FROM public.kingdoms');
  assert.notEqual(Number(now.gold), 9000, 'it goes on');
  assert.equal(now.game, 2);
  assert.deepEqual((await lookAs(ada)).body, before);
});

test('a new beginning in 3.0 is in the new ranking, and the kingdom of 2.0 stays in the old one', async () => {
  await playThen(ada);
  await nameIt(ada, 'Ada');
  await setNumbers(ada, { gold: 9000, people: 700, day: 60 });
  const { turn } = await play(ada);
  const { view } = await play(ada, { turn, action: { type: 'restart' } });
  const { body } = await lookAs(ada);
  assert.deepEqual(body.people, [{ place: 1, name: 'Ada', amount: view.stock.people, day: 1, isMine: true }]);
  assert.deepEqual(body.secondGame.people, [{ place: 1, name: 'Ada', amount: 700, day: 60, isMine: true }]);
  assert.equal(body.mine.trouble, null);
  const { turn: later } = await play(ada);
  await play(ada, { turn: later, action: { type: 'restart' } });
  assert.deepEqual((await lookAs(ada)).body.secondGame, body.secondGame, 'the memory is written once');
});

test('while 2.0 is still live after the migration, its ranking goes on as before and nothing of it gets into the new one', async () => {
  await playThen(ada);
  await nameIt(ada, 'Ada');
  const { turn, view } = await playThen(ada);
  await playThen(ada, { turn, action: answerTo(view) });
  const { turn: later } = await playThen(ada);
  await playThen(ada, { turn: later, action: { type: 'restart' } });
  const then = await database.call('find_kingdom_rankings', { reader: ada.user.id, with_hidden: false, most: 10 });
  assert.deepEqual([then.people.length, then.mine.trouble], [1, null]);
  const { rows } = await database.postgres.query('SELECT * FROM public.closed_kingdoms');
  assert.deepEqual(rows, []);
  const { body } = await look();
  assert.deepEqual([body.people, body.secondGame.people], [[], then.people.map((entry) => ({ ...entry, isMine: false }))]);
});

test('when 2.0 has to come back for a while, a kingdom of 3.0 stays one of 3.0', async () => {
  const { turn, view } = await play(ada);
  await nameIt(ada, 'Ada');
  await playThen(ada, { turn, action: answerTo(view) });
  const { body } = await look();
  assert.deepEqual([body.people.length, body.secondGame.people], [1, []]);
});

test('nothing gets into the ranking of 2.0 that was not in it: no changed kingdom, none of the first game, no hidden one', async () => {
  await addToFirstGame(ada, 'Ada', 3, 3);
  await playThen(ada);
  await playThen(ben);
  await nameIt(ben, 'Ben');
  await playThen(admin);
  await nameIt(admin, 'Boss');
  await database.postgres.query('UPDATE public.kingdoms SET is_changed_by_admin = true WHERE player_id = $1', [admin.user.id]);
  for (const player of [ada, ben, admin]) {
    const { turn } = await play(player);
    await play(player, { turn, action: { type: 'restart' } });
  }
  const namesOf = (entries) => entries.map(({ name }) => name).sort();
  const { body } = await look();
  assert.deepEqual([namesOf(body.people), namesOf(body.secondGame.people)], [['Ada', 'Ben', 'Boss'], ['Ben']]);
  await hide(admin, { name: 'Ben', isHidden: true });
  const { body: later } = await look();
  assert.deepEqual([namesOf(later.people), later.secondGame.people], [['Ada', 'Boss'], []]);
});

test('a player who leaves is out of the ranking of 2.0 as well', async () => {
  await playThen(ada);
  await nameIt(ada, 'Ada');
  const { turn } = await play(ada);
  await play(ada, { turn, action: { type: 'restart' } });
  await database.postgres.query('DELETE FROM auth.users WHERE id = $1', [ada.user.id]);
  const { rows } = await database.postgres.query('SELECT * FROM public.closed_kingdoms');
  assert.deepEqual([rows, (await look()).body.secondGame.people], [[], []]);
});

test('a kingdom that an admin has changed with the panel is not ranked', async () => {
  await addKingdom(admin, 'Boss', { gold: 1e6 });
  await database.postgres.exec('UPDATE public.kingdoms SET is_changed_by_admin = true');
  const { body } = await lookAs(admin);
  assert.deepEqual([body.gold, body.mine.trouble], [[], 'marked']);
});

test('nothing that is done now changes the ranking of the first game', async () => {
  await addToFirstGame(ada, 'Nick', 4, 2);
  const { firstGame } = (await look()).body;
  assert.equal(firstGame.gold.length, 1);
  const { turn, view } = await play(ada);
  await play(ada, { turn, action: { type: 'answer', accepted: view.guest?.choice.canAccept ?? false, isConfirmed: true } });
  await play(ben);
  await nameIt(ben, 'Ben Land');
  assert.deepEqual((await look()).body.firstGame, firstGame);
});

test('the first game remembers everybody who was in its last ranking, also without a nickname', async () => {
  await addToFirstGame(ada, 'Ada Land', 4, 2);
  await addToFirstGame(ben, 'Ben Land', 5, 7);
  const { firstGame } = (await look()).body;
  const names = firstGame.people.map(({ name }) => name);
  assert.deepEqual(names.sort(), ['Ada Land', 'Ben Land']);
});

test('the judge of the first game: what cannot be real or has the mark of the panel is not in it', async () => {
  const { kingdom, savedAt } = await addToFirstGame(ada, 'Nick', 6, 5);
  const lie = structuredClone(kingdom);
  lie.stock.gold += 100000;
  await save(ada, lie, savedAt + 1, savedAt);
  assert.deepEqual((await look()).body.firstGame.gold, []);
  await save(ada, kingdom, savedAt + 2, savedAt + 1);
  assert.equal((await look()).body.firstGame.gold.length, 1);
  await save(ada, { ...kingdom, panelChanges: 1 }, savedAt + 3, savedAt + 2);
  await save(ada, kingdom, savedAt + 4, savedAt + 3);
  assert.deepEqual((await look()).body.firstGame.gold, []);
});

test('no answer holds an id, an address or the name at Google', async () => {
  await addToFirstGame(ada, 'Nick', 3, 3);
  await addKingdom(ben, 'Ben');
  await addKingdom(admin, 'Boss');
  const answers = [await look(), await lookAs(ada), await lookAs(admin)];
  const text = JSON.stringify(answers.map(({ body }) => body));
  for (const secret of [ada.user.id, ben.user.id, admin.user.id, 'example.com', 'Ada King', 'googleusercontent']) assert.equal(text.includes(secret), false, secret);
  const keys = Object.keys(answers[0].body.people[0]);
  assert.deepEqual(keys.sort(), ['amount', 'day', 'isMine', 'name', 'place']);
});

test('the public list may be kept for a short time, the personal one never', async () => {
  assert.equal((await look()).headers.get('cache-control'), 'public, max-age=0, s-maxage=30');
  assert.match((await lookAs(ada)).headers.get('cache-control'), /no-store/);
  const withCookie = await call(readRankings, makeRequest(PATH, { cookie: ada.cookie }), services);
  assert.equal(withCookie.body.mine, null, 'without ?me a cookie changes nothing');
  assert.deepEqual(withCookie.cookies, []);
  const stranger = await call(readRankings, makeRequest(`${PATH}?me`), services);
  assert.deepEqual([stranger.status, stranger.body.mine, stranger.body.hidden], [200, null, null]);
});

test('ten places, the own one below them, and the same place for the same amount on the same day', async () => {
  const amounts = [50, 90, 90, 80, 70, 60, 40, 30, 20, 10, 9, 8];
  for (const [i, amount] of amounts.entries()) {
    const player = await addPlayer(services, makeUser({ email: `p${i}@example.com` }));
    await addKingdom(player, `Player ${i}`, { gold: amount, people: amount * 2, day: 5 });
    amounts[i] = { amount, player };
  }
  const { people, gold } = (await look()).body;
  assert.deepEqual(gold.map(({ place }) => place), [1, 1, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(people.map(({ amount }) => amount), [180, 180, 160, 140, 120, 100, 80, 60, 40, 20]);
  const last = (await lookAs(amounts[11].player)).body.gold;
  assert.equal(last.length, 11);
  assert.deepEqual(last[10], { place: 12, name: 'Player 11', amount: 8, day: 5, isMine: true });
  assert.equal((await lookAs(amounts[1].player)).body.gold.length, 10);
});

test('debts are shown as they are, at the end', async () => {
  await addKingdom(ada, 'Ada', { gold: -120 });
  await addKingdom(ben, 'Ben', { gold: 3 });
  const rows = (await look()).body.gold.map(({ place, name, amount }) => [place, name, amount]);
  assert.deepEqual(rows, [[1, 'Ben', 3], [2, 'Ada', -120]]);
});

test('an admin hides an entry, and it stays hidden under another name', async () => {
  await addKingdom(ada, 'Ada');
  for (const player of [ada, ben]) assert.equal((await hide(player, { name: 'Ada', isHidden: true })).status, 403);
  assert.equal((await hide(null, { name: 'Ada', isHidden: true })).status, 401);
  assert.equal((await hide(admin, { name: 'Ada', isHidden: true })).status, 200);
  assert.deepEqual((await look()).body.people, []);
  await nameIt(ada, 'Adas Land');
  assert.deepEqual((await look()).body.people, []);
  assert.equal((await lookAs(ada)).body.mine.isHidden, true);
  assert.equal((await lookAs(ada)).body.hidden, null, 'only admins see who is hidden');
  assert.deepEqual((await lookAs(admin)).body.hidden, ['Adas Land']);
  assert.equal((await hide(admin, { name: 'Adas Land', isHidden: false })).status, 200);
  assert.equal((await look()).body.people.length, 1);
  assert.equal((await hide(admin, { name: 'Nobody', isHidden: true })).status, 404);
  for (const body of [{}, { name: 5, isHidden: true }, { name: 'Ada' }, { name: 'Ada', isHidden: 'yes' }]) assert.equal((await hide(admin, body)).status, 400, JSON.stringify(body));
});

test('a deleted account is gone from the ranking, and its name is free again', async () => {
  await addKingdom(ada, 'Ada');
  await addKingdom(ben, 'Ben');
  await send(deleteAccount, 'DELETE', ada, {});
  assert.deepEqual((await look()).body.people.map(({ name }) => name), ['Ben']);
  assert.equal((await database.postgres.query('SELECT 1 FROM public.kingdoms')).rows.length, 1);
  assert.equal((await nameIt(ben, 'ADA')).status, 200);
  assert.deepEqual((await look()).body.gold.map(({ name }) => name), ['ADA']);
});

test('without a database the ranking says so', async () => {
  const answer = await call(readRankings, makeRequest(PATH), { ...services, database: null });
  assert.equal(answer.status >= 500, true);
  assert.doesNotMatch(answer.headers.get('cache-control') ?? '', /s-maxage/);
});
