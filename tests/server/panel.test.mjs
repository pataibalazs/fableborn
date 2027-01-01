// The admin panel works on the server, only for admins, and only with the changes that it has.
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { playTurn } from '../../lib/kingdom.mjs';
import { usePanel } from '../../lib/panel.mjs';
import { readRankings } from '../../lib/ranking.mjs';
import { loadRules } from '../../lib/kingdom/rules.mjs';
import { Chance, chooseAction } from './quiet-game.mjs';
import { FakeSupabase, addPlayer, call, makeDatabase, makeRequest, makeServices, makeUser } from './helpers.mjs';

let database;
let services;
let admin;
before(async () => {
  database = await makeDatabase();
  services = makeServices(new FakeSupabase(), database);
});
beforeEach(async () => {
  await database.postgres.exec('DELETE FROM auth.users');
  admin = await addPlayer(services, makeUser({ email: 'admin@example.com' }));
});
after(() => database.postgres.close());

const play = (body = {}, { cookie } = admin) => call(playTurn, makeRequest('/api/turn', { method: 'POST', cookie, body }), services);
const panel = (body = {}, options = {}) => call(usePanel, makeRequest('/api/admin/kingdom', { method: 'POST', cookie: admin.cookie, body, ...options }), services);
const rowOf = async () => {
  const { rows } = await database.postgres.query('SELECT * FROM kingdoms WHERE player_id = $1', [admin.user.id]);
  await database.postgres.exec('UPDATE kingdoms SET asks = 0');
  return { ...rows[0], state: JSON.parse(gunzipSync(rows[0].state).toString()) };
};
async function change(...commands) {
  const { body: { turn } } = await panel();
  const { status, body } = await panel({ turn, commands });
  assert.equal(status, 200, body.error);
  return body;
}

test('only an admin gets in, and only from our own page', async () => {
  const player = await addPlayer(services);
  await play();
  await play({}, player);
  const commands = [['setGood', 'gold', 99999]];
  assert.equal((await panel({}, { cookie: null })).status, 401);
  for (const body of [{}, { turn: 0, commands }, { turn: 0, isBack: true }]) assert.equal((await panel(body, { cookie: player.cookie })).status, 403);
  assert.equal((await panel({ turn: 0, commands }, { origin: 'https://evil.example' })).status, 403);
  const { rows } = await database.postgres.query('SELECT turn, gold FROM kingdoms');
  assert.deepEqual(rows, [{ turn: 0, gold: 150 }, { turn: 0, gold: 150 }]);
});

test('goods, the day, things, faces and seals change, and the game goes on with them', async () => {
  await play();
  const changed = await change(['setGood', 'gold', 5000], ['setGood', 'bread', 0], ['setDay', 40], ['switchThing', 'button', 2, true], ['setFace', 'chestnut', true]);
  assert.deepEqual([changed.day, changed.stock.gold, changed.stock.bread, changed.yesCounts.button], [40, 5000, 0, 2]);
  assert.ok(changed.album.faces.chestnut);
  const { body } = await play();
  assert.deepEqual([body.turn, body.view.day, body.view.stock.gold, body.view.visits.button[0]], [changed.turn, 40, 5000, 2]);
  const off = await change(['switchThing', 'button', 1, false], ['setFace', 'chestnut', false]);
  assert.equal(off.yesCounts.button, undefined);
  assert.equal(off.album.faces.chestnut, undefined);
});

test('the chosen guest comes next, with the chosen visit', async () => {
  await play();
  const { body: before } = await panel();
  const id = before.speaker === 'henny-penny' ? 'button' : 'henny-penny';
  const { next, nextVisits } = await change(['callNext', id, 1]);
  assert.equal(nextVisits[id], 1);
  const { body: { view } } = await play();
  assert.deepEqual([view.queue[1].id, view.queue[1].name], [id, next.name]);
  assert.equal(view.queue[0].id, before.speaker, 'whoever speaks stays');
});

test('a changed kingdom has the mark and leaves the ranking; put back it is as before', async () => {
  await play();
  await database.postgres.query("INSERT INTO kingdom_names (player_id, name, name_key) VALUES ($1, 'Adminia', 'adminia')", [admin.user.id]);
  const placesOf = async () => (await call(readRankings, makeRequest('/api/ranking?me', { cookie: admin.cookie }), services)).body;
  const before = await rowOf();
  assert.equal((await placesOf()).gold.entries.length, 1);
  await change(['setGood', 'gold', 77]);
  const changed = await change(['setDay', 9]);
  assert.deepEqual([changed.panelChanges, changed.copy], [2, { day: 1 }]);
  const seen = await placesOf();
  assert.deepEqual([seen.gold.entries.length, seen.mine.trouble], [0, 'marked']);
  const back = await panel({ turn: changed.turn, isBack: true });
  assert.deepEqual([back.status, back.body.day, back.body.copy, back.body.panelChanges], [200, 1, null, 0]);
  const after = await rowOf();
  assert.deepEqual({ ...after.state, savedAt: 0 }, { ...before.state, savedAt: 0 });
  assert.equal(after.is_changed_by_admin, false);
  assert.equal((await placesOf()).gold.entries.length, 1);
  assert.equal((await panel({ turn: back.body.turn, isBack: true })).status, 422);
});

test('a new beginning forgets the copy', async () => {
  await play();
  const { turn } = await change(['setGood', 'gold', 77]);
  await play({ turn, action: { type: 'restart' } });
  const { body } = await panel();
  assert.deepEqual([body.copy, body.panelChanges], [null, 0]);
});

test('anything else is refused as a whole, and an old number of a turn too', async () => {
  assert.equal((await panel()).status, 404);
  await play();
  const before = await rowOf();
  const good = ['setGood', 'gold', 10];
  const refused = [
    ['setGood', 'gold', 1e12], ['setGood', 'gold', -301], ['setGood', 'gold', 1.5], ['setGood', 'gold', '5'], ['setGood', 'happiness', 101], ['setGood', '__proto__', 1], ['setGood', 'gold'],
    ['setDay', 0], ['setDay', 10000], ['switchThing', 'nobody', 1, true], ['switchThing', 'button', 99, true], ['switchThing', 'button', 1, 1], ['setFace', 'nobody', true], ['setSeal', 'nothing', true],
    ['callNext', 'nobody', 0], ['callNext', 'button', 99], ['callNext', 'button'], ['constructor'], ['run', 'x'], ['__proto__'], [],
  ];
  for (const command of refused) assert.equal((await panel({ turn: 0, commands: [good, command] })).status, 422, JSON.stringify(command));
  for (const commands of [[], 'setDay', [good, null], [[{}]], [['setGood', ['gold'], 1]], [[1, 2, 3, 4, 5]], Array(1001).fill(good)]) assert.equal((await panel({ turn: 0, commands })).status, 400);
  assert.equal((await panel({ turn: 1, commands: [good] })).status, 409);
  assert.equal((await panel({ commands: [good] })).status, 409);
  assert.deepEqual((await rowOf()).state, before.state);
});

test('whatever an admin changes, the kingdom can be played on', () => {
  const rules = loadRules();
  const [guests, faces] = JSON.parse(JSON.stringify(rules.run('[[...new GuestBook().guests.values()].map(({ id, visits }) => [id, visits.length]), [...album.ids]]')));
  // Nobody can be called when only people of the realm are waiting. Everything else has to work.
  const changeIfAllowed = (wanted) => {
    try {
      return rules.changeWithPanel(wanted);
    } catch (error) {
      assert.equal(error.message, 'This guest cannot come next');
      return null;
    }
  };
  for (let round = 0; round < 25; round += 1) {
    const luck = new Chance(round + 1).next;
    const pick = (list) => list[Math.floor(luck() * list.length)];
    const seed = String(round % 10).repeat(64);
    const now = 1e12;
    let turn = 0;
    let kingdom = rules.begin({ seed, today: undefined, now });
    for (let i = 0; i < 80; i += 1) {
      const [guest, visits] = pick(guests);
      const visit = Math.floor(luck() * visits);
      const all = [['setGood', pick(['gold', 'bread', 'wood', 'people']), Math.floor(luck() * 900)], ['setDay', 1 + Math.floor(luck() * 60)], ['switchThing', guest, visit + 1, luck() < 0.6], ['setFace', pick(faces), luck() < 0.5], ['callNext', guest, visit]];
      const command = pick(all);
      const { speaker } = rules.changeWithPanel({ state: kingdom.state, seed, turn, commands: [] }).view;
      const isPossible = command[0] !== 'callNext' || speaker !== guest;
      const changed = i % 3 === 0 && isPossible ? changeIfAllowed({ state: kingdom.state, seed, turn, commands: [command] }) : null;
      if (changed) {
        const { state, view } = changed;
        kingdom = { state, view: rules.look({ state, seed, turn: turn + 1, now }).view };
        if (command[0] === 'callNext' && !view.next.isTomorrow) assert.equal(kingdom.view.queue[1].id, guest, `${round} ${i}`);
      } else {
        const action = chooseAction(kingdom.view, luck);
        kingdom = rules.play({ state: kingdom.state, seed, turn, action, today: undefined, now });
      }
      turn += 1;
    }
  }
});
