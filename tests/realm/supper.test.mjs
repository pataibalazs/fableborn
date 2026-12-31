// The supper and what the baker can do for it: he also counts the gold of the deals, a few hungry people cost little, and the king hears
// why people are hungry or stay away.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadRules } from './kingdom.mjs';

const plain = (value) => JSON.parse(JSON.stringify(value));
const run = loadRules();
const TOWN = { gold: 100, bread: 0, wood: 100, people: 200, happiness: 50 };

function townWith({ amounts = {}, bakery = {}, deals = [] } = {}) {
  const audience = run('new Audience()');
  audience.bakery.unpack({ isOpen: true, ...bakery });
  deals.forEach((id) => {
    const [visit] = run('TODAYS_CAST').get(id).visits;
    audience.begin({ ...visit, id }, 1);
  });
  const all = { ...TOWN, ...amounts };
  audience.noteMood(all);
  return { audience, amounts: all };
}
const LARGE = { bought: { oven: 2, worker: 0, shelf: 0 } };

test('the baker is also paid from the gold that the deals bring for certain on the same evening', () => {
  const poor = { gold: -60, people: 20, happiness: 50, bread: 0 };
  const alone = townWith({ amounts: poor });
  assert.equal(alone.audience.goldToCome(alone.amounts), 0);
  assert.equal(alone.audience.planOfEvening(alone.amounts).isFed, false);
  const withDeals = townWith({ amounts: poor, deals: ['shady-sid', 'cole-digwell', 'telon-pusk'] });
  assert.ok(withDeals.audience.goldToCome(withDeals.amounts) >= 40);
  assert.equal(withDeals.audience.planOfEvening(withDeals.amounts).isFed, true);
});

test('when one in ten or fewer find no bread it costs one happiness and is no hungry evening', () => {
  const { audience } = townWith();
  const { bakery } = audience;
  const plan = { loaves: 40, wanting: 5, arriving: 0 };
  bakery.endDay(plan, 4);
  assert.deepEqual([bakery.isHungry, bakery.areFewHungry, bakery.hunger, bakery.hungryEvenings], [false, true, 1, 0]);
  bakery.endDay(plan, 5);
  assert.deepEqual([bakery.isHungry, bakery.areFewHungry, bakery.hunger, bakery.hungryEvenings], [true, false, 5, 1]);
  bakery.endDay(plan, 1);
  assert.deepEqual([bakery.hunger, bakery.hungryEvenings], [1, 1], 'it neither counts on nor heals');
  bakery.endDay(plan, 0);
  assert.deepEqual([bakery.hunger, bakery.hungryEvenings], [0, 0]);
});

test('the row of the supper says how many loaves were there and how many it needed, also when nobody ate', () => {
  const supperOf = (amounts) => {
    const town = townWith({ amounts });
    town.audience.endDay(1, town.amounts);
    const row = town.audience.effects.arrived.find(({ id }) => id === run('SUPPER'));
    return row && [row.change.bread ?? 0, row.wanted];
  };
  assert.deepEqual(supperOf({ people: 180 }), [-20, 36], 'the small bakery makes twenty');
  assert.deepEqual(supperOf({ people: 180, gold: -300, happiness: 0 }), [0, 36]);
  assert.deepEqual(supperOf({ people: 100 }), [-20, undefined], 'everybody ate');
});

test('the small button in the bubble is there only when the baker can make what is missing and the supper stays safe', () => {
  const asks = { change: { bread: -15, happiness: 5 } };
  const toBake = (amounts, options = {}, request = asks) => {
    const town = townWith({ amounts, ...options });
    return run('choiceWithBaker')(town.audience, request, town.amounts).toBake;
  };
  assert.equal(toBake({ people: 20 }), 15);
  assert.equal(toBake({ people: 20, bread: 4 }), 11);
  assert.equal(toBake({ people: 20, bread: 30 }), 0, 'he can say yes already');
  assert.equal(toBake({ people: 180 }), 0, 'then nobody would have a supper');
  assert.equal(toBake({ people: 180 }, { bakery: LARGE }), 15);
  assert.equal(toBake({ people: 20 }, { bakery: { isOpen: false } }), 0);
  assert.equal(toBake({ people: 20, gold: 5 }), 0, 'no gold for the flour');
  assert.equal(toBake({ people: 20, wood: 0 }, {}, { change: { bread: -15, wood: -50 } }), 0, 'something else is missing as well');
});

test('a deal that brings less because the people are angry says so in the evening', () => {
  const lineAt = (happiness, id = 'shady-sid') => {
    const town = townWith({ amounts: { happiness, people: 300, bread: 500 }, bakery: LARGE, deals: [id] });
    town.audience.endDay(1, town.amounts);
    return town.audience.effects.arrived.find((gift) => gift.id === id).line;
  };
  assert.equal(lineAt(20), 'The people are angry. Only a few came today.');
  assert.equal(lineAt(5), 'The people are angry. Nobody came today.');
  assert.doesNotMatch(lineAt(50), /angry/);
  assert.doesNotMatch(lineAt(5, 'barnaby-bugg'), /angry/, 'his deal brings no gold anyway');
});

test('the mine says how much wood it has used', () => {
  const town = townWith({ amounts: { people: 300, bread: 500 }, deals: ['cole-digwell'] });
  const lines = plain(run('EVENING_LINES_OF_MISSIONS'))['cole-digwell'];
  assert.ok(lines.some((line) => line.includes('{wood} wood')));
  town.audience.endDay(1, town.amounts);
  const { line } = town.audience.effects.arrived.find(({ id }) => id === 'cole-digwell');
  assert.doesNotMatch(line, /\{/);
});
