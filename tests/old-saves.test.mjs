// A kingdom must never be refused because the game has changed. tests/saves has real kingdoms of every release of the first game that
// saved in another way, and the server takes each of them over. Never take one away.
// The second half looks the other way: a page of the first game that is still open has to stop when it asks the server, or it would go
// on with a kingdom that is long out of date.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';
import { loadRules } from '../lib/kingdom/rules.mjs';
import { readSave, refuseSave } from '../lib/saves.mjs';
import { ROOT } from './load-game.mjs';
import { chooseAction } from './server/quiet-game.mjs';

const SAVES = new URL('./saves/', import.meta.url);
const FIRST_GAME = 'c8b5b10'; // the last commit whose page still saved in the account by itself
const NOW = Date.parse('2027-01-10T12:00:00Z');
const seed = 'a'.repeat(64);
const rules = loadRules();
const readOne = (name) => JSON.parse(readFileSync(new URL(name, SAVES), 'utf8'));
const oldSaves = readdirSync(SAVES).sort().map(readOne);
const takeOver = (kingdom) => rules.takeOver({ saved: structuredClone(kingdom), seed, now: NOW });

const OUT_OF_THE_GAME = ['crumbs']; // they never come again, so nobody has to know how often they have been here
const yesCountsOf = ({ guests }) => {
  const visited = Object.entries(guests.history).filter(([id, { visitsDone }]) => visitsDone > 0 && !OUT_OF_THE_GAME.includes(id));
  return Object.fromEntries(visited.map(([id, { visitsDone }]) => [id, visitsDone]));
};
const dealsOf = ({ effects }) => (effects?.running ?? []).map(({ id }) => id);

for (const { release, releasedAt, kingdoms } of oldSaves) {
  test(`a kingdom from ${releasedAt} (${release}) is taken over, and nothing the king has is lost`, () => {
    kingdoms.forEach((kingdom) => {
      const taken = takeOver(kingdom);
      assert.ok(taken, `day ${kingdom.day} is refused`);
      const { state, view } = taken;
      const { day, stock } = state;
      assert.deepEqual([day, view.day], [kingdom.day, kingdom.day]);
      for (const key of ['gold', 'bread', 'wood', 'people']) assert.ok(stock[key] >= kingdom.stock[key], `${key} on day ${day}`); // more when something waited in the harbour
      assert.deepEqual(yesCountsOf(state), yesCountsOf(kingdom));
      const later = rules.look({ state, seed, turn: 0, now: NOW });
      assert.deepEqual(later.view, view, 'it is the same when it is opened again');
    });
  });
}

test('a deal only disappears on purpose', () => {
  const ENDED_ON_PURPOSE = ['professor-oops', 'glitchy-glenn', 'doctor-pricey']; // no deals any more since 26 December 2026
  const kingdoms = oldSaves.flatMap((file) => file.kingdoms);
  const lost = kingdoms.flatMap((kingdom) => {
    const after = dealsOf(takeOver(kingdom).state);
    return dealsOf(kingdom).filter((id) => !after.includes(id));
  });
  const surprising = [...new Set(lost)].filter((id) => !ENDED_ON_PURPOSE.includes(id));
  assert.deepEqual(surprising, []);
});

// Crumbs, who sold bread, and the winter of Old Frostbeard left the game on 1 January 2027. A kingdom of the first game and one of
// the second can still have both of them: in the history, in the queue and as a quest that is going on.
const WINTER = { beginDay: 1, coldDay: 4, evenings: 3, ruined: 6, wasHungry: false, isKnown: true, isPrepared: false };
const WINTER_IN_SAVE = { running: { winter: WINTER }, ended: { winter: 1 }, begun: { winter: 2 }, lastBegin: 1, lastId: 'winter', expected: { winter: 'winter' }, waiting: ['winter'], first: ['winter'] };
const CRUMBS_IN_HISTORY = { visitsDone: 3, refused: 1, nextDay: 1, lastPlanned: 1, isFinished: false, ending: 1 };

function withBothOfThem(kingdom) {
  const { guests, queue } = kingdom;
  const coming = ['crumbs', 'winter', ...guests.coming];
  const history = { ...guests.history, crumbs: CRUMBS_IN_HISTORY };
  const waiting = [{ id: 'crumbs' }, { id: 'winter' }, ...queue];
  return { ...kingdom, late: WINTER_IN_SAVE, guests: { ...guests, coming, history }, queue: waiting };
}

const assertBothAreGone = ({ view }) => assert.doesNotMatch(JSON.stringify(view), /crumbs"|Frostbeard|cold winter/i);

test('a kingdom with a running winter and with Crumbs in the queue goes on without them', () => {
  const kingdoms = oldSaves.flatMap((file) => file.kingdoms);
  const latest = kingdoms.slice(-6);
  latest.forEach((kingdom) => {
    const first = takeOver(withBothOfThem(kingdom));
    assert.ok(first, `day ${kingdom.day} is refused`);
    assertBothAreGone(first);
    const second = { ...first.state, ...withBothOfThem(first.state) };
    let { state, view } = rules.look({ state: second, seed, turn: 1, now: NOW });
    assertBothAreGone({ view });
    for (let turn = 2; turn < 25; turn += 1) { // three days
      const roll = () => (turn % 10) / 10;
      const action = chooseAction(view, roll);
      ({ state, view } = rules.play({ state, seed, turn, action, now: NOW }));
      assertBothAreGone({ view });
    }
    assert.ok(view.day > kingdom.day);
  });
});

// ---- the pages of the first game, out of git and without a second folder
function fileOfRelease(address) {
  return execFileSync('git', ['-C', ROOT, 'show', `${FIRST_GAME}:${address}`], { encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] });
}

function whyNoRelease() {
  try {
    fileOfRelease('src/account.js');
    return false;
  } catch {
    return `${FIRST_GAME} is not in this copy of the project`;
  }
}

// Its account.js, with a browser that has a kingdom of its own. "sent" is what it wants to save.
function openOldPage(kingdom, answers) {
  const stored = new Map();
  const localStorage = { getItem: (key) => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, value), removeItem: (key) => stored.delete(key) };
  const seen = { sent: 0, reloads: 0 };
  const fetch = async (path, { method = 'GET' } = {}) => {
    if (method === 'PUT') seen.sent += 1;
    const { status, body } = answers[method];
    return { status, json: async () => structuredClone(body) };
  };
  const location = { protocol: 'file:', reload: () => { seen.reloads += 1; } };
  const album = { pack: () => ({}), unite() {}, replace() {}, hasMoreThan: () => false };
  const world = vm.createContext({ console, setTimeout, clearTimeout, AbortController, structuredClone, localStorage, location, fetch, album, saveKingdom() {} });
  const text = JSON.stringify(kingdom);
  vm.runInContext(fileOfRelease('src/window-parts.js'), world);
  vm.runInContext(`const SAVE_VERSION = ${/const SAVE_VERSION = (\d+)/.exec(fileOfRelease('src/save.js'))[1]}; const isKingdom = () => true; const kingdomSave = { isOff: false, isOutdated: false, text: ${JSON.stringify(text)} };`, world);
  vm.runInContext(fileOfRelease('src/account.js'), world, { filename: join(FIRST_GAME, 'src/account.js') });
  const asked = [];
  world.askPlayer = async () => asked.push('asked');
  const sync = vm.runInContext("new KingdomSync({ name: 'Ada', picture: '' }, askPlayer)", world);
  return { sync, seen, asked };
}

test('a page of the first game that is still open stops, and does not begin again', { skip: whyNoRelease() }, async () => {
  const answerOf = async (response) => ({ status: response.status, body: await response.json() });
  const answers = { GET: await answerOf(await readSave()), PUT: await answerOf(await refuseSave()) };
  const [{ kingdoms: [kingdom] }] = oldSaves.slice(-1);
  const looking = openOldPage(kingdom, answers);
  await looking.sync.look();
  assert.deepEqual([looking.sync.isOver, looking.seen, looking.asked], [true, { sent: 0, reloads: 0 }, []]);
  const sending = openOldPage(kingdom, answers);
  await sending.sync.run(() => sending.sync.upload(null)); // it was playing at this moment
  await sending.sync.look();
  await sending.sync.sendNews();
  assert.deepEqual([sending.sync.isOver, sending.seen, sending.asked], [true, { sent: 1, reloads: 0 }, []]);
});
