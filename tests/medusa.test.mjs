// Madame Dusa: the people go with the yes, and in the same evening they are gold, always.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NUMBERS } from '../lib/ranking-numbers.mjs';
import { loadRules, withoutRealm } from './realm/kingdom.mjs';

const ID = 'madame-dusa';
const START = { gold: 100, bread: 50, wood: 50, people: 100, happiness: 50 };
const PEOPLE_WANTED = ['5', '10', '15', '25', '40'];
const LONGEST_REQUEST = 180;
const run = loadRules();
const plain = (value) => JSON.parse(JSON.stringify(value));
const { visits, comesToCourt } = run('new GuestBook()').guests.get(ID);
const requestOf = (visit) => ({ ...visits[visit], id: ID });

test('she comes to the court', () => {
  assert.equal(comesToCourt, true);
});

test('she says what she can do, how many people she wants and that the gold comes tonight', () => {
  const counts = visits.map(({ change }) => -change.people);
  assert.deepEqual(plain(counts), [5, 10, 15, 25, 40]);
  visits.forEach(({ words, thanks, sorry, event }, index) => {
    assert.match(words, /(?:turns?|turn people) into gold/);
    assert.ok(words.toLowerCase().includes(PEOPLE_WANTED[index]), words);
    assert.match(words, /tonight/);
    assert.ok(words.length <= LONGEST_REQUEST, `${words.length}: ${words}`);
    [thanks, sorry].forEach((line) => assert.ok(line.length <= 66, line));
    assert.ok(event.line.length <= 80, event.line);
  });
  assert.equal(new Set(visits.map(({ event }) => event.line)).size, visits.length);
});

test('in a large town she takes three times as many people and pays three times as much', () => {
  const inTownOf = (people) => visits.map((visit) => run('readyRequest')({ ...visit, id: ID }, 1, { ...START, people }));
  const small = inTownOf(999);
  const large = inTownOf(1000);
  large.forEach(({ change, event, words }, index) => {
    assert.equal(change.people, 3 * small[index].change.people);
    assert.equal(event.change.gold, 3 * small[index].event.change.gold);
    assert.ok(words.includes(String(-change.people)), words);
  });
});

test('the people go at once, and the gold of this visit comes in the same evening, always and once', () => {
  visits.forEach((visit, index) => {
    const request = requestOf(index);
    const atOnce = run('changeOfAnswer')(request, true, 'trade', START);
    const { now, later } = run('partsOfAnswer')(request, true, atOnce);
    assert.deepEqual([now.people, now.gold, later], [visit.change.people, undefined, null]);
    for (let i = 0; i < 20; i += 1) {
      const audience = run('new Audience()');
      audience.begin(request, 1);
      const evening = audience.endDay(1, START);
      const after = plain(withoutRealm(run, START, evening));
      assert.deepEqual(after, { ...START, gold: START.gold + visit.event.change.gold });
      const told = audience.effects.arrived.filter(({ line }) => line === visit.event.line);
      assert.equal(told.length, 1);
      const nextEvening = audience.endDay(2, START);
      assert.deepEqual(plain(withoutRealm(run, START, nextEvening)), START);
    }
  });
});

test('she pays more every time, but less for each', () => {
  const gold = plain(visits.map(({ event }) => event.change.gold));
  const people = plain(visits.map(({ change }) => -change.people));
  const forEach = gold.map((amount, index) => amount / people[index]);
  assert.deepEqual(gold, [...gold].sort((one, other) => one - other));
  assert.deepEqual(forEach, [...forEach].sort((one, other) => other - one));
});

test('she never takes the last five', () => {
  const missing = (people) => run('missingGoodFor')(visits[1].change, { ...START, people });
  assert.deepEqual([missing(9), missing(14), missing(15)], ['people', 'people', undefined]);
});

test('when there are not enough people she does not come, also not when somebody has planned it', () => {
  const audience = run('new Audience()');
  const { planner } = audience.guestBook;
  const first = -visits[0].change.people;
  audience.noteMood({ ...START, people: first + 4 });
  assert.equal(planner.mayCome(ID), false);
  assert.ok(!planner.useDay(2, [ID]).includes(ID));
  audience.noteMood({ ...START, people: first + 5 });
  assert.equal(planner.mayCome(ID), true);
  assert.ok(planner.useDay(3, [ID]).includes(ID));
});

test('whoever was planned while there were enough people makes room for somebody else', () => {
  const audience = run('new Audience()');
  const { guestBook } = audience;
  const count = guestBook.requests.length;
  guestBook.requests[2] = requestOf(0);
  guestBook.planner.markPlanned(ID, 1);
  audience.noteMood({ ...START, people: 6 });
  const names = [];
  for (let i = 0; i < count; i += 1) names.push(audience.next(names).name);
  assert.equal(new Set(names).size, count);
  assert.ok(!names.includes('Madame Dusa'));
  assert.ok(guestBook.planner.history.get(ID).lastPlanned < 1);
});

test('the ranking knows what she brings', () => {
  const { gold, people } = NUMBERS.guests[ID];
  assert.deepEqual(gold.visits, plain(visits.map(({ event }) => event.change.gold)));
  assert.ok(people.visits.every((amount) => amount === 0));
});
