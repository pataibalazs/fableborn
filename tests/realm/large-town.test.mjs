// The rules of December 27, 2026, that keep a large town exciting: attackers who come often and hurt, hungry evenings that count,
// a baker with a larger oven, and a tax collector who says why the people get angry.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TestKingdom, loadRules } from './kingdom.mjs';

const plain = (value) => JSON.parse(JSON.stringify(value));
const run = loadRules();
const RICH = { gold: 1000, bread: 1000, wood: 1000, people: 400, happiness: 50 };
const ATTACKERS = ['grumbold', 'ragnar-lothbrok', 'attila-the-hungry', 'horrible-beast'];

// On which days an attacker stood before the king. The town keeps its size, whatever happens.
function daysOfAttacks({ seed, people, days, isReopened = false }) {
  const kingdom = new TestKingdom({ seed, amounts: { ...RICH, people } });
  const attacks = [];
  for (let day = 1; day <= days; day += 1) {
    kingdom.amounts = { ...RICH, people };
    const seen = kingdom.playDay((request, { canAccept }) => canAccept);
    const ids = seen.map(({ request }) => request.id);
    assert.equal(ids.length, kingdom.audience.countOf(day), 'the day keeps its length');
    const attackers = ids.filter((id) => ATTACKERS.includes(id));
    if (attackers.length > 0) attacks.push(day);
    kingdom.amounts = { ...RICH, people };
    kingdom.audience.noteMood(kingdom.amounts);
    kingdom.sleep();
    if (isReopened) kingdom.reopen();
  }
  return attacks;
}

function breaksBetween(attacks, days) {
  const ends = [...attacks, days + 1];
  return ends.map((day, i) => day - (attacks[i - 1] ?? 0));
}

const SEEDS = [1, 2, 3, 4, 5, 6];
const DAYS = 100;
const SETTINGS = run('GUEST_SETTINGS');

function checkAttacks(attacks, days) {
  const breaks = breaksBetween(attacks, days);
  const average = days / attacks.length;
  const between = breaks.slice(1, -1);
  assert.ok(Math.min(...between) >= SETTINGS.daysBetweenAttacks, `attacks on ${attacks}`);
  assert.ok(Math.max(...breaks) <= 12, `attacks on ${attacks}`);
  assert.ok(average > 3.5 && average < 6, `one on every ${average} days`);
}

test('somebody attacks about every four or five days, and never two of them in the same days', () => {
  SEEDS.forEach((seed) => {
    const attacks = daysOfAttacks({ seed, people: 400, days: DAYS });
    checkAttacks(attacks, DAYS);
  });
});

test('it is the same when the page is closed every night', () => {
  const attacks = daysOfAttacks({ seed: 3, people: 400, days: DAYS, isReopened: true });
  checkAttacks(attacks, DAYS);
});

test('no attacker comes before his time, also when nobody else is left for the day', () => {
  const { planner } = run('new GuestBook()');
  ['grumbold', 'attila-the-hungry'].forEach((id) => {
    const { days } = planner.settingsOf(id);
    planner.markPlanned(id, 20);
    planner.record(id, 20, true);
    assert.equal(planner.canComeOn(id, 20 + days - 1), false);
    assert.equal(planner.canComeOn(id, 20 + days), true);
  });
});

test('each attacker has at least four things to say, and a no to it hurts a large town more', () => {
  const { guests } = run('new GuestBook()');
  const EATERS = ATTACKERS.filter((id) => id !== 'horrible-beast');
  EATERS.forEach((id) => {
    const { visits } = guests.get(id);
    assert.ok(visits.length >= 4, id);
    visits.forEach((visit) => {
      const inTown = (people) => run('requestWithNumbers')({ ...visit, id }, { ...RICH, people }).changeIfRefused;
      assert.ok(inTown(1015).people < inTown(100).people, id);
      assert.ok(inTown(1015).happiness <= inTown(100).happiness && inTown(100).happiness < 0, id);
    });
  });
});

// ---- hunger
const bakeryFor = (values = {}) => Object.assign(run('new Bakery()'), values);

test('without enough bread nobody new comes, and what guests bring in the evening counts', () => {
  const amounts = { ...RICH, people: 100, bread: 19 };
  const bakery = bakeryFor({ isAutomatic: false, bought: { oven: 1, worker: 0, shelf: 0 } });
  const comingWith = (bread, more) => bakery.planFor({ ...amounts, bread }, more).arriving;
  assert.equal(comingWith(20), run('arrivalsFor')(amounts), 'an empty store is still a full supper');
  assert.equal(comingWith(19), 0);
  assert.equal(comingWith(19, 1), run('arrivalsFor')(amounts));
});

test('the king hears it when the bread of tomorrow is not enough, and when the bakery is full', () => {
  const lineWith = (values, bread) => run('eveningLineAbout')(RICH, { ...RICH, people: 100, bread }, { day: 5, bakery: bakeryFor(values) });
  assert.equal(lineWith({ isAutomatic: false }, 19), 'There is not enough bread for tomorrow.');
  assert.equal(lineWith({ isAutomatic: false }, 20), null);
  const turnedBack = 'New people turned back. Your bakery cannot feed more of them.';
  assert.equal(lineWith({ isFull: true, fullEvenings: 1 }, 0), turnedBack);
  assert.equal(lineWith({ isFull: true, fullEvenings: 2 }, 0), null, 'he has heard it');
  assert.equal(lineWith({ isFull: true, fullEvenings: 1, bought: { oven: 99, store: 99 } }, 0), null, 'there is nothing left to buy');
});

test('above 300 people the baker sells up to a hundred loaves, and he says so', () => {
  const request = run('new GuestBook()').requestOf('crumbs');
  const sellsAt = (people) => plain(run('readyRequest')(request, 3, { ...RICH, people }).sells);
  const small = sellsAt(300);
  const large = sellsAt(301);
  assert.equal(small.most, 30);
  assert.equal(large.most, 100);
  assert.equal(large.ask, 'How many loaves? A hundred fit into my new oven.');
  assert.equal(large.price, small.price);
  assert.notEqual(small.ask, large.ask);
});

// ---- the tax collector
test('the tax collector says "again" exactly when the people have paid within a week, and it costs what it did', () => {
  const request = run('realmRequest')({ id: 'tax-collector' });
  const askedOn = (day, taxDays) => run('readyRequest')(request, day, { ...RICH, gold: -20 }, { taxDays });
  for (let day = 10; day < 20; day += 1) {
    const first = askedOn(day, []);
    const again = askedOn(day, [day - 7]);
    const later = askedOn(day, [day - 8]);
    assert.doesNotMatch(first.words, /again|really angry/);
    assert.match(again.words, /again.*really angry/);
    assert.deepEqual(plain(again.bubbles), [again.words], 'the bubble says the same');
    assert.equal(later.words, first.words);
    assert.deepEqual([first, again, later].map(({ change }) => change.happiness), [-17, -22, -17]);
  }
});
