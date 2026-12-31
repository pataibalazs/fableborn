// The lumber yard, and the woodcutter and the baker who want to open their places in a new kingdom.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TestKingdom, loadRules } from './kingdom.mjs';

const run = loadRules(1, { after: {} });
const plain = (value) => JSON.parse(JSON.stringify(value));
const NEW_TOWN = { gold: 150, bread: 40, wood: 20, people: 15, happiness: 50 };
const WOODCUTTER = 'founder-yard';
const BAKER = 'founder-bakery';

function openYard(values = {}) {
  const yard = run('new Yard()');
  yard.unpack({ isOpen: true, ...values });
  return yard;
}

const newKingdom = (seed) => new TestKingdom({ seed, amounts: NEW_TOWN, run: loadRules(seed, { after: {} }) });

// ---- the yard
test('the yard cuts ten logs a day for one gold each, and nothing before it is open', () => {
  const closed = run('new Yard()');
  assert.deepEqual([closed.mostLogs, closed.mostToCut({ gold: 100 }), closed.canBuy('axe', { gold: 1e6, wood: 1e6 })], [0, 0, false]);
  const yard = openYard();
  assert.deepEqual([yard.mostToCut({ gold: 100 }), yard.mostToCut({ gold: 4 }), yard.mostToCut({ gold: -20 })], [10, 4, 0]);
  assert.deepEqual(plain(yard.cut(7)), { gold: -7, wood: 7 });
  assert.equal(yard.mostToCut({ gold: 100 }), 3);
  yard.endDay();
  assert.equal(yard.mostToCut({ gold: 100 }), 10);
});

test('a cart, an axe and a woodcutter cost gold and wood, and each of them makes more logs', () => {
  const yard = openYard();
  assert.equal(yard.canBuy('cart', { gold: 60, wood: 19 }), false);
  assert.equal(yard.canBuy('cart', { gold: 59, wood: 20 }), false);
  assert.deepEqual(plain(yard.buy('cart')), { gold: -60, wood: -20 });
  assert.deepEqual([yard.levelOf('cart'), yard.mostLogs], [2, 15]);
  const complete = openYard({ bought: { cart: 4, axe: 4, cutter: 4 } });
  assert.equal(complete.mostLogs, 160);
  assert.equal(complete.canGetBetter('axe'), false);
});

// ---- the founders
test('the woodcutter comes on the first day and the baker on the second one', () => {
  for (let seed = 1; seed <= 12; seed += 1) {
    const kingdom = newKingdom(seed);
    const idsOf = (seen) => seen.map(({ request }) => request.id);
    const first = idsOf(kingdom.playDay(({ id }) => id === WOODCUTTER));
    assert.deepEqual([first.includes(WOODCUTTER), first.includes(BAKER), first.length], [true, false, 7], `kingdom ${seed}`);
    assert.deepEqual([kingdom.audience.yard.isOpen, kingdom.audience.bakery.isOpen], [true, false]);
    kingdom.sleep();
    const second = idsOf(kingdom.playDay(({ id }) => id === BAKER));
    assert.deepEqual([second.includes(WOODCUTTER), second.includes(BAKER)], [false, true], `kingdom ${seed}`);
    assert.equal(kingdom.audience.bakery.isOpen, true);
  }
});

test('they ask for 50 gold, 10 wood and some people, and for no more wood than there is', () => {
  const plans = run('createFounderPlans()');
  const asked = (id, wood) => plain(run('founderRequest')({ id }, { ...NEW_TOWN, wood }, plans));
  assert.deepEqual(asked(WOODCUTTER, 20).change, { gold: -50, people: -1, wood: -10 });
  assert.deepEqual(asked(BAKER, 4).change, { gold: -50, people: -2, wood: -4 });
  assert.match(asked(BAKER, 4).words, /50 gold and 4 wood/);
  [0, -8].forEach((wood) => {
    const { change, words } = asked(WOODCUTTER, wood);
    assert.deepEqual(change, { gold: -50, people: -1 });
    assert.match(words, /You have no wood/);
  });
});

test('whoever is refused comes back after two days, after four more, and then every tenth day, and says something else', () => {
  const kingdom = newKingdom(2);
  const visits = [];
  for (let day = 1; day <= 30; day += 1) {
    kingdom.amounts = { ...NEW_TOWN };
    const seen = kingdom.playDay(() => false);
    const visit = seen.find(({ request }) => request.id === WOODCUTTER);
    if (visit) visits.push({ day, words: visit.request.words });
    kingdom.amounts = { ...NEW_TOWN };
    kingdom.sleep();
  }
  assert.deepEqual(visits.map(({ day }) => day), [1, 3, 7, 17, 27]);
  const words = visits.map((visit) => visit.words);
  assert.equal(new Set(words).size, 4);
  assert.equal(words[3], words[4]);
});

test('who is refused and when he comes back is in the save', () => {
  const kingdom = newKingdom(3);
  kingdom.playDay(() => false);
  const before = plain([kingdom.audience.founders, kingdom.audience.yard.pack()]);
  assert.deepEqual(before[0].yard, { refused: 1, day: 3 });
  kingdom.reopen();
  assert.deepEqual(plain([kingdom.audience.founders, kingdom.audience.yard.pack()]), before);
});

test('a debt brings the tax collector although only the founder still waits, and the founder comes tomorrow', () => {
  const { audience } = newKingdom(4);
  const founder = run('realmRequest')({ id: WOODCUTTER });
  const other = run('new GuestBook()').requestOf('bumbles');
  const coming = audience.callCollector([founder, other], 1, 1, { ...NEW_TOWN, gold: -5 });
  assert.deepEqual(plain(coming).map(({ id }) => id), ['tax-collector', 'bumbles']);
  assert.ok(plain(audience.foundersFor(2)).some(({ id }) => id === WOODCUTTER));
});

test('without a bakery the king cannot bake, and a village of 20 people does not grow any more', () => {
  const bakery = run('new Bakery()');
  assert.deepEqual([bakery.mostLoaves, bakery.mostToBake?.({ gold: 100 }) ?? 0], [0, 0]);
  const arriving = (people) => bakery.planFor({ ...NEW_TOWN, people, bread: 200 }).arriving;
  assert.ok(arriving(10) > 0);
  assert.equal(arriving(20), 0);
});
