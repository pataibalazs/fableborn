// The rules of December 27, 2026, that keep a large town exciting: attackers who come often and hurt, hungry evenings that count,
// a baker with a larger oven, and a tax collector who says why the people get angry.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TestKingdom, loadRules } from './kingdom.mjs';

const plain = (value) => JSON.parse(JSON.stringify(value));
const run = loadRules();
const RICH = { gold: 1000, bread: 1000, wood: 1000, people: 400, happiness: 50 };
const ATTACKERS = ['grumbold', 'ragnar-lothbrok', 'attila-the-hungry'];
const REST_DAYS = 4;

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

function longestBreak(attacks, days) {
  const ends = [...attacks, days + 1];
  const breaks = ends.map((day, i) => day - (attacks[i - 1] ?? 0));
  return Math.max(...breaks);
}

const SEEDS = [1, 2, 3, 4, 5, 6];
const DAYS = 50;

// On a day full of guests who may not be sent away there is no place for him, then he comes on the next one.
test('a town with more than 300 people sees an attacker every four days, and seldom one day later', () => {
  const breaks = SEEDS.map((seed) => {
    const attacks = daysOfAttacks({ seed, people: 400, days: DAYS });
    const longest = longestBreak(attacks, DAYS);
    assert.ok(longest <= REST_DAYS + 1, `kingdom ${seed}: ${longest} days without one, attacks on ${attacks}`);
    return longest;
  });
  const late = breaks.filter((longest) => longest > REST_DAYS);
  assert.ok(late.length <= SEEDS.length / 3, `longest breaks: ${breaks}`);
});

test('it is the same when the page is closed every night', () => {
  const attacks = daysOfAttacks({ seed: 3, people: 400, days: 30, isReopened: true });
  const longest = longestBreak(attacks, 30);
  assert.ok(longest <= REST_DAYS, `${longest} days without one, attacks on ${attacks}`);
});

test('nobody is sent to a town with 300 people or fewer', () => {
  const audience = run('new Audience()');
  audience.noteMood({ ...RICH, people: 300 });
  assert.equal(audience.attackersFor(30).length, 0);
  audience.noteMood({ ...RICH, people: 301 });
  assert.equal(audience.attackersFor(30).length, 1);
});

test('the attacker who was here longest ago comes, takes the place of a trade guest, and the next one waits four days', () => {
  const audience = run('new Audience()');
  const { planner } = audience.guestBook;
  planner.markPlanned('grumbold', 10);
  planner.markPlanned('attila-the-hungry', 12);
  audience.noteMood({ ...RICH });
  assert.equal(audience.attackersFor(15).length, 0, 'three days later it is too early');
  const attackers = audience.attackersFor(16);
  assert.deepEqual(plain(attackers.map(({ id }) => id)), ['ragnar-lothbrok']);
  const idsOfRole = (role) => [...audience.guestBook.guests.values()].filter((guest) => guest.role === role).map(({ id }) => id);
  const [trader] = idsOfRole('trade').filter((id) => !ATTACKERS.includes(id));
  const [funnyOne, otherFunnyOne] = idsOfRole('funny');
  const requests = [funnyOne, trader, otherFunnyOne].map((id) => audience.guestBook.requestOf(id));
  const coming = audience.makeRoomFor(attackers, requests, 16);
  assert.deepEqual(plain(coming.map(({ id }) => id)), [funnyOne, 'ragnar-lothbrok', otherFunnyOne]);
  assert.equal(audience.attackersFor(19).length, 0);
  assert.equal(audience.attackersFor(20).length, 1);
});

test('each attacker has a fourth thing to say, and a no to it hurts like the others', () => {
  const { guests } = run('new GuestBook()');
  ATTACKERS.forEach((id) => {
    const { visits } = guests.get(id);
    assert.ok(visits.length >= 4, id);
    visits.forEach((visit) => {
      const { changeIfRefused } = run('hungryRequest')({ ...visit, id }, { ...RICH, people: 1015 });
      assert.deepEqual(plain(changeIfRefused), { happiness: -10, people: -101 });
    });
  });
});

// ---- hunger
test('a hungry morning costs 5, and that evening half as many new people come', () => {
  const morning = run('amountsOfMorning')({ ...RICH, bread: -1 });
  assert.equal(morning.happiness, 45);
  const usual = run('newcomersFor')(RICH);
  const loaves = run('loavesFor')(RICH);
  const hungry = run('newcomersFor')({ ...RICH, bread: loaves - 1 });
  assert.equal(usual, run('arrivalsFor')(RICH));
  assert.equal(hungry, Math.ceil(usual / 2));
  assert.equal(run('newcomersFor')({ ...RICH, bread: loaves }), usual, 'an empty store is still a full supper');
  assert.equal(run('newcomersFor')({ ...RICH, bread: loaves - 1 }, 1), usual, 'the bread that somebody brings this evening counts');
});

test('the king hears once that the bread is nearly gone, before anybody is hungry', () => {
  const loaves = run('loavesFor')(RICH);
  const lineAfter = (before, after) => run('eveningLineAbout')({ ...RICH, bread: before * loaves }, { ...RICH, bread: after * loaves }, 5);
  assert.equal(lineAfter(3, 2), 'Bread for two more suppers.');
  assert.equal(lineAfter(2, 1), 'Bread for one more supper.');
  assert.equal(lineAfter(4, 3), null);
  assert.equal(lineAfter(2, 2), null, 'not every evening');
  assert.equal(lineAfter(1, 2), null, 'not when there is more than before');
});

test('a town that eats nothing is never warned', () => {
  const tiny = { ...RICH, people: 0, bread: 1 };
  assert.equal(run('loavesFor')(tiny), 0);
  assert.equal(run('eveningLineAbout')({ ...tiny, bread: 5 }, tiny, 5), null);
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
  const askedOn = (day, taxDays) => run('readyRequest')(request, day, { ...RICH, gold: -20 }, taxDays);
  for (let day = 10; day < 20; day += 1) {
    const first = askedOn(day, []);
    const again = askedOn(day, [day - 7]);
    const later = askedOn(day, [day - 8]);
    assert.match(first.words, /^You owe gold, Your Majesty! /);
    assert.match(again.words, /^You owe gold again! .*have just paid, so they will be angry/);
    assert.deepEqual(plain(again.bubbles), [again.words], 'the bubble says the same');
    assert.equal(later.words, first.words);
    assert.deepEqual([first, again, later].map(({ change }) => change.happiness), [-12, -18, -12]);
  }
});
