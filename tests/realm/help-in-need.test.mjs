// Whoever wakes up with little wood, or with less bread than the supper needs, finds somebody in the queue on that day who brings or sells it. He takes the place
// of another guest, so the day keeps its seven decisions.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TestKingdom, loadRules } from './kingdom.mjs';

const run = loadRules();
const bringsHelp = run('bringsHelp');
const LITTLE = { gold: 300, bread: 40, wood: 20, people: 60, happiness: 50 };
const DAYS = 40;
const SEEDS = [1, 2, 3];

// Everybody who has at least one visit on which he brings this good.
const guestsWith = (good) => [...run('new GuestBook()').guests.values()].filter(({ comesToCourt, visits }) => comesToCourt && visits.some((visit) => bringsHelp(visit, good)));

// Plays days on which the king has these amounts every morning. Returns whom he sees on every day after the first one.
function daysWith(amounts, { seed, isReopened = false }) {
  const kingdom = new TestKingdom({ seed, amounts });
  kingdom.audience.bakery.isAutomatic = false; // the baker sleeps
  const days = [];
  for (let day = 1; day <= DAYS; day += 1) {
    kingdom.amounts = { ...amounts };
    const seen = kingdom.playDay(() => false);
    const wanted = kingdom.audience.countOf(day);
    if (day > 1) days.push({ day, wanted, requests: seen.map(({ request }) => request) });
    kingdom.amounts = { ...amounts };
    kingdom.audience.noteMood(kingdom.amounts);
    kingdom.sleep();
    if (isReopened) kingdom.reopen();
  }
  return days;
}

function assertHelped(days, goods, name) {
  days.forEach(({ day, wanted, requests }) => {
    const ids = requests.map(({ id }) => id);
    assert.equal(requests.length, wanted, `${name}, day ${day}: the day keeps its length`);
    assert.equal(new Set(ids).size, ids.length, `${name}, day ${day}: nobody comes twice: ${ids}`);
    goods.forEach((good) => assert.ok(requests.some((request) => bringsHelp(request, good)), `${name}, day ${day}: no ${good} from ${ids}`));
  });
}

test('without wood somebody brings or sells it on every day, and so it is with bread', () => {
  SEEDS.forEach((seed) => {
    assertHelped(daysWith({ ...LITTLE, wood: -1 }, { seed }), ['wood'], `wood, kingdom ${seed}`);
    assertHelped(daysWith({ ...LITTLE, bread: 0 }, { seed }), ['bread'], `bread, kingdom ${seed}`);
  });
});

test('without both there is somebody for each of them, also when the page is closed every night', () => {
  const needy = { ...LITTLE, wood: -8, bread: 0 };
  SEEDS.forEach((seed) => assertHelped(daysWith(needy, { seed }), ['wood', 'bread'], `kingdom ${seed}`));
  assertHelped(daysWith(needy, { seed: 4, isReopened: true }), ['wood', 'bread'], 'reopened');
});

test('somebody is sent before everything is gone, and nobody to a king who has enough', () => {
  const audience = run('new Audience()');
  audience.bakery.isAutomatic = false;
  const helpersOf = (amounts) => {
    audience.noteMood({ ...LITTLE, ...amounts });
    return audience.helpersFor([], 5).length;
  };
  assert.equal(helpersOf({ wood: 15 }), 0);
  assert.equal(helpersOf({ wood: 14 }), 1);
  assert.equal(helpersOf({ people: 300, bread: 60 }), 0, 'bread for one supper');
  assert.equal(helpersOf({ people: 300, bread: 59 }), 1);
  audience.bakery.isAutomatic = true;
  assert.equal(helpersOf({ people: 300, bread: 59 }), 0, 'the baker makes the last loaf');
  assert.equal(helpersOf({ people: 4, bread: 0 }), 0, 'a handful of people eats nothing');
});

test('nobody more is sent when a planned guest brings it already', () => {
  const audience = run('new Audience()');
  audience.noteMood({ ...LITTLE, wood: -1 });
  const planned = audience.guestBook.requestOf('timber-tom');
  assert.equal(audience.helpersFor([planned], 5).length, 0);
});

test('the help takes the place of a trade guest', () => {
  const audience = run('new Audience()');
  audience.noteMood({ ...LITTLE, wood: -1 });
  const requestOf = (id) => audience.guestBook.requestOf(id);
  const planned = ['dozy-dave', 'shady-sid', 'fungilina', 'doctor-pricey', 'bumbles', 'florian-holdstill', 'granny-purl'].map(requestOf);
  const coming = audience.prepareDay([], planned, 5);
  const missing = planned.filter((request) => !coming.includes(request));
  assert.equal(coming.length, planned.length);
  assert.deepEqual(missing.map(({ id }) => audience.roleOf(id)), ['trade']);
});

test('somebody comes whom the king can pay', () => {
  const audience = run('new Audience()');
  const { planner } = audience.guestBook;
  planner.markPlanned('timber-tom', 3); // so Lumber Jill has the longer rest, but she wants 20 gold
  const poor = { ...LITTLE, gold: -285, bread: 0, wood: -20 };
  audience.noteMood(poor);
  const helpers = audience.helpersFor([], 5).map(({ request }) => request);
  assert.equal(helpers.length, 2);
  helpers.forEach(({ id, change }) => assert.equal(run('missingGoodFor')(change, poor), undefined, `${id} asks for ${JSON.stringify(change)}`));
  assert.equal(helpers[1].id, 'timber-tom');
});

test('there are enough guests with wood and with bread, so it is not always the same one', () => {
  ['wood', 'bread'].forEach((good) => assert.ok(guestsWith(good).length >= 4, good));
});
