// The ranking by people and by gold, from the request to the database: with the kingdoms of the server and those of the first game.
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
const look = (page = 1) => call(readRankings, makeRequest(`${PATH}?page=${page}`), services);
const lookAs = (player, page = 1) => call(readRankings, makeRequest(`${PATH}?me&page=${page}`, { cookie: player.cookie }), services);
const EMPTY = { entries: [], hasMore: false, own: null };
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
  assert.deepEqual((await look()).body, { page: 1, people: EMPTY, gold: EMPTY, mine: null, hidden: null }, 'not without a name');
  assert.deepEqual((await lookAs(ada)).body.mine, { name: null, isHidden: false, trouble: null });
  assert.deepEqual((await nameIt(ada, 'Ada')).body, { kingdomName: 'Ada' });
  const answer = chooseAction(view, new Chance(1).next); // the first guest may sell by the piece or ask a question
  const { view: later } = await play(ada, { turn, action: answer });
  const { body } = await look();
  assert.deepEqual(body.people.entries, [{ place: 1, name: 'Ada', amount: later.stock.people, day: 1, isMine: false }]);
  assert.deepEqual(body.gold.entries, [{ place: 1, name: 'Ada', amount: Math.floor(later.stock.gold), day: 1, isMine: false }]);
  assert.equal((await lookAs(ada)).body.gold.entries[0].isMine, true);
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

test('a kingdom from the first game is in the ranking with the others, and after a new beginning with its numbers of now', async () => {
  const { played } = await addToFirstGame(ada, 'Nick', 5, 1);
  await addKingdom(ben, 'Ben', { people: 1e6, day: 30 });
  const { turn, view } = await play(ada);
  assert.equal(view.day, 5);
  const { people } = (await lookAs(ada)).body;
  const oldEntry = { place: 2, name: 'Nick', amount: played.stock.amounts().people, day: 5, isMine: true };
  assert.deepEqual(people.entries.map(({ name }) => name), ['Ben', 'Nick']);
  assert.deepEqual(people.entries[1], oldEntry);
  assert.deepEqual(people.own, { place: 2, page: 1 });
  await play(ada, { turn, action: { type: 'restart' } });
  const { body: later } = await lookAs(ada);
  assert.deepEqual([later.people.entries.map(({ name, day }) => [name, day]), later.mine.trouble], [[['Ben', 30], ['Nick', 1]], null]);
});

test('a kingdom that an admin has changed with the panel is not ranked', async () => {
  await addKingdom(admin, 'Boss', { gold: 1e6 });
  await database.postgres.exec('UPDATE public.kingdoms SET is_changed_by_admin = true');
  const { body } = await lookAs(admin);
  assert.deepEqual([body.gold.entries, body.mine.trouble], [[], 'marked']);
});

test('the first game remembers everybody who was in its last ranking, also without a nickname', async () => {
  await addToFirstGame(ada, 'Ada Land', 4, 2);
  await addToFirstGame(ben, 'Ben Land', 5, 7);
  const { people } = (await look()).body;
  const names = people.entries.map(({ name }) => name);
  assert.deepEqual(names.sort(), ['Ada Land', 'Ben Land']);
});

test('the judge of the first game: what cannot be real or has the mark of the panel is not in it', async () => {
  const { kingdom, savedAt } = await addToFirstGame(ada, 'Nick', 6, 5);
  const lie = structuredClone(kingdom);
  lie.stock.gold += 100000;
  await save(ada, lie, savedAt + 1, savedAt);
  assert.deepEqual((await look()).body.gold.entries, []);
  await save(ada, kingdom, savedAt + 2, savedAt + 1);
  assert.equal((await look()).body.gold.entries.length, 1);
  await save(ada, { ...kingdom, panelChanges: 1 }, savedAt + 3, savedAt + 2);
  await save(ada, kingdom, savedAt + 4, savedAt + 3);
  assert.deepEqual((await look()).body.gold.entries, []);
});

test('no answer holds an id, an address or the name at Google', async () => {
  await addToFirstGame(ada, 'Nick', 3, 3);
  await addKingdom(ben, 'Ben');
  await addKingdom(admin, 'Boss');
  const answers = [await look(), await lookAs(ada), await lookAs(admin)];
  const text = JSON.stringify(answers.map(({ body }) => body));
  for (const secret of [ada.user.id, ben.user.id, admin.user.id, 'example.com', 'Ada King', 'googleusercontent']) assert.equal(text.includes(secret), false, secret);
  const keys = Object.keys(answers[0].body.people.entries[0]);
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

test('a hundred on a page, the rest on the next ones, and the same place for the same amount on the same day', async () => {
  const players = [];
  for (let i = 0; i < 103; i += 1) {
    const player = await addPlayer(services, makeUser({ email: `p${i}@example.com` }));
    const amount = 1000 - Math.max(1, i); // the first two have the same
    await addKingdom(player, `Player ${i}`, { gold: amount, people: amount * 2, day: 5 });
    players.push(player);
  }
  const { people, gold } = (await look()).body;
  assert.deepEqual([gold.entries.length, people.entries.length, gold.hasMore, people.entries[0].amount], [100, 100, true, 1998]);
  assert.deepEqual(gold.entries.slice(0, 3).map(({ place }) => place), [1, 1, 3]);
  const second = (await look(2)).body.gold;
  assert.deepEqual([second.entries.map(({ place }) => place), second.hasMore], [[101, 102, 103], false]);
  const ofLast = (await lookAs(players[102])).body.gold;
  assert.deepEqual([ofLast.entries.length, ofLast.own, ofLast.hasMore], [100, { place: 103, page: 2 }, true]);
  assert.equal((await lookAs(players[102], 2)).body.gold.entries[2].isMine, true);
  assert.deepEqual((await look(9)).body.gold, EMPTY);
  for (const page of ['0', '-1', '1.5', 'x', '101']) assert.equal((await look(page)).status, 400, page);
});

test('debts are shown as they are, at the end', async () => {
  await addKingdom(ada, 'Ada', { gold: -120 });
  await addKingdom(ben, 'Ben', { gold: 3 });
  const rows = (await look()).body.gold.entries.map(({ place, name, amount }) => [place, name, amount]);
  assert.deepEqual(rows, [[1, 'Ben', 3], [2, 'Ada', -120]]);
});

test('an admin hides an entry, and it stays hidden under another name', async () => {
  await addKingdom(ada, 'Ada');
  for (const player of [ada, ben]) assert.equal((await hide(player, { name: 'Ada', isHidden: true })).status, 403);
  assert.equal((await hide(null, { name: 'Ada', isHidden: true })).status, 401);
  assert.equal((await hide(admin, { name: 'Ada', isHidden: true })).status, 200);
  assert.deepEqual((await look()).body.people.entries, []);
  await nameIt(ada, 'Adas Land');
  assert.deepEqual((await look()).body.people.entries, []);
  assert.equal((await lookAs(ada)).body.mine.isHidden, true);
  assert.equal((await lookAs(ada)).body.hidden, null, 'only admins see who is hidden');
  assert.deepEqual((await lookAs(admin)).body.hidden, ['Adas Land']);
  assert.equal((await hide(admin, { name: 'Adas Land', isHidden: false })).status, 200);
  assert.equal((await look()).body.people.entries.length, 1);
  assert.equal((await hide(admin, { name: 'Nobody', isHidden: true })).status, 404);
  for (const body of [{}, { name: 5, isHidden: true }, { name: 'Ada' }, { name: 'Ada', isHidden: 'yes' }]) assert.equal((await hide(admin, body)).status, 400, JSON.stringify(body));
});

test('a deleted account is gone from the ranking, and its name is free again', async () => {
  await addKingdom(ada, 'Ada');
  await addKingdom(ben, 'Ben');
  await send(deleteAccount, 'DELETE', ada, {});
  assert.deepEqual((await look()).body.people.entries.map(({ name }) => name), ['Ben']);
  assert.equal((await database.postgres.query('SELECT 1 FROM public.kingdoms')).rows.length, 1);
  assert.equal((await nameIt(ben, 'ADA')).status, 200);
  assert.deepEqual((await look()).body.gold.entries.map(({ name }) => name), ['ADA']);
});

test('without a database the ranking says so', async () => {
  const answer = await call(readRankings, makeRequest(PATH), { ...services, database: null });
  assert.equal(answer.status >= 500, true);
  assert.doesNotMatch(answer.headers.get('cache-control') ?? '', /s-maxage/);
});
