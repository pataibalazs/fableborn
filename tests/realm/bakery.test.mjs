// The bakery: what the king bakes is ready at once, everything he buys bakes more, the bread never falls below nothing, hunger hurts more
// every evening, and a kingdom from before the bakery goes on as it was.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { alwaysNo, loadRules, sensibleKing, TestKingdom } from './kingdom.mjs';

const run = loadRules();
const plain = (value) => JSON.parse(JSON.stringify(value));
const TOWN = { gold: 500, bread: 0, wood: 100, people: 100, happiness: 50 };
const bakeryWith = (values = {}) => Object.assign(run('new Bakery()'), values);

const evening = (audience, day, amounts) => audience.endDay(day, amounts);

const PARTS = run('BAKERY_PARTS');

test('everything that is bought bakes more, and in the end there is bread for 10 000 people', () => {
  const loavesWith = (bought) => bakeryWith({ bought: { oven: 0, worker: 0, shelf: 0, ...bought } }).mostLoaves;
  assert.equal(loavesWith({}), 20);
  assert.deepEqual([loavesWith({ oven: 1 }), loavesWith({ worker: 1 }), loavesWith({ shelf: 1 })], [60, 30, 25]);
  assert.equal(loavesWith({ oven: 6, worker: 6, shelf: 6 }), 2155);
  assert.equal(bakeryWith({ bought: { oven: 6, worker: 6, shelf: 6 } }).mostPeople, 10775);
  Object.values(PARTS).forEach((list) => list.slice(1).forEach(({ loaves, price }, index) => {
    assert.ok(loaves > list[index].loaves && price > list[index].price, 'the next one is larger and dearer');
  }));
});

test('the bread is paid and there at once, and the ovens make only so much of it a day', () => {
  const bakery = bakeryWith();
  assert.equal(bakery.mostToBake({ gold: 500 }), 20);
  assert.equal(bakery.mostToBake({ gold: 7 }), 7);
  assert.equal(bakery.mostToBake({ gold: -30 }), 0, 'nobody bakes for debts');
  assert.deepEqual(plain(bakery.bake(15)), { gold: -15, bread: 15 });
  assert.equal(bakery.mostToBake({ gold: 500 }), 5);
  bakery.endDay({ wanting: 0, arriving: 0 }, 0);
  assert.equal(bakery.mostToBake({ gold: 500 }), 20, 'again on the next day');
});

test('in the evening the baker makes what is missing, and never more than the ovens or the purse allow', () => {
  const baked = (values, amounts) => bakeryWith(values).planFor({ ...TOWN, bread: 5, ...amounts }).baked;
  assert.equal(baked({}), 15);
  assert.equal(baked({}, { bread: 40 }), 0);
  assert.equal(baked({ bakedToday: 12 }), 8);
  assert.equal(baked({}, { gold: -45 }), 10, 'the tax of 55 and the debt of 45');
  assert.equal(baked({}, { gold: -200 }), 0);
  assert.equal(baked({ isAutomatic: false }), 0);
  const audience = run('new Audience()');
  const after = evening(audience, 1, { ...TOWN, bread: 5 });
  assert.equal(after.bread, 0);
  assert.equal(audience.bakery.isHungry, false);
  const paid = audience.effects.arrived.find(({ id }) => id === 'bakery');
  assert.deepEqual(plain(paid.change), { bread: 15, gold: -15 });
});

test('the bread never falls below nothing, and hunger costs 5, 10 and 15 happiness', () => {
  const audience = run('new Audience()');
  audience.bakery.isAutomatic = false;
  const hunger = [1, 2, 3, 4].map((day) => {
    const after = evening(audience, day, TOWN);
    assert.equal(after.bread, 0);
    return audience.bakery.hunger;
  });
  assert.deepEqual(hunger, [5, 10, 15, 15]);
  evening(audience, 5, { ...TOWN, bread: 100 });
  assert.equal(audience.bakery.hunger, 0, 'one good supper');
  evening(audience, 6, TOWN);
  assert.equal(audience.bakery.hunger, 15, 'takes only one step away');
});

test('new people come as long as the bakery has bread for them', () => {
  const arriving = (values, amounts) => bakeryWith(values).planFor({ ...TOWN, ...amounts }).arriving;
  const larger = { bought: { oven: 1, worker: 0, shelf: 0 } };
  assert.equal(arriving({}), 0, '100 people are all that the first oven can feed');
  assert.equal(arriving(larger), 5);
  assert.equal(arriving({}, { people: 98 }), 2);
  assert.equal(arriving({}, { people: 12, bread: 3, gold: -200 }), 1, 'a village finds a loaf for everybody');
});

test('the king can buy whatever he can pay, until everything is there', () => {
  const bakery = bakeryWith();
  assert.equal(bakery.canBuy('worker', { gold: 79 }), false);
  assert.equal(bakery.canBuy('worker', { gold: 80 }), true);
  assert.deepEqual(plain(bakery.buy('worker')), { gold: -80 });
  assert.equal(bakery.mostLoaves, 30);
  assert.deepEqual([bakery.levelOf('worker'), bakery.levelOf('oven')], [2, 1]);
  assert.equal(bakery.nextOf('worker').price, 200);
  const complete = bakeryWith({ bought: { oven: 6, worker: 6, shelf: 6 } });
  assert.deepEqual(Object.keys(PARTS).map((part) => complete.canBuy(part, { gold: 1e6 })), [false, false, false]);
});

test('the people of an older kingdom go on baking for themselves, and nobody owes bread any more', () => {
  const amounts = { gold: 10, bread: -7, wood: 0, people: 640, happiness: 50 };
  const saved = run('withBakery')({ day: 30, stock: amounts, morning: amounts });
  assert.equal(saved.stock.bread, 0);
  assert.equal(saved.bakery.ownBakers, 640);
  const bakery = bakeryWith(saved.bakery);
  assert.equal(bakery.loavesFor({ people: 640 }), 0);
  assert.equal(bakery.loavesFor({ people: 660 }), 4, 'only for those who came later');
  assert.equal(run('withBakery')({ day: 1, stock: amounts, morning: amounts }).bakery.ownBakers, 0);
});

test('everything of the bakery is in the save', () => {
  const kingdom = new TestKingdom({ seed: 3 });
  for (let day = 0; day < 12; day += 1) {
    kingdom.playDay(day % 2 === 0 ? sensibleKing : alwaysNo);
    const before = plain(kingdom.audience.bakery.pack());
    kingdom.reopen();
    assert.deepEqual(plain(kingdom.audience.bakery.pack()), before);
    kingdom.sleep();
  }
});

test('a deal brings more in a larger town, and costs the same', () => {
  const part = run('partBeforeWage')({ left: { gold: 20, happiness: -2 }, evenings: 1, cost: { wood: -3 }, factor: 1.5 });
  assert.deepEqual(plain(part), { gold: 30, happiness: -2, wood: -3 });
});

test('a supper that only has the bread of a guest stands in the list of the evening', () => {
  const run = loadRules(1);
  const audience = run('new Audience()');
  const effect = { id: 'doctor-downside', left: {}, evenings: 1, isMission: true, isOpen: true, cost: {}, ahead: [{ bread: 30 }] };
  audience.effects.running.push(effect);
  const amounts = { gold: 0, bread: 0, wood: 20, people: 100, happiness: 0 };
  const evening = audience.endDay(5, amounts);
  const supper = audience.effects.arrived.find(({ id }) => id === 'supper');
  assert.equal(supper.change.bread, -20);
  assert.equal(evening.bread, 10);
  assert.equal(audience.bakery.isHungry, false);
});
