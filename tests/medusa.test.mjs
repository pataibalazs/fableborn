// Madame Dusa: the people go with the yes, and in the same evening they are gold, always.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NUMBERS } from '../lib/ranking-numbers.mjs';
import { loadRules, withoutRealm } from './realm/kingdom.mjs';

const ID = 'madame-dusa';
const START = { gold: 100, bread: 50, wood: 50, people: 100, happiness: 50 };
const PEOPLE_WANTED = ['five', 'ten', 'fifteen', 'twenty-five', 'forty'];
const LONGEST_REQUEST = 168;
const run = loadRules();
const plain = (value) => JSON.parse(JSON.stringify(value));
const { visits, comesToCourt } = run('new GuestBook()').guests.get(ID);
const requestOf = (visit) => ({ ...visits[visit], id: ID });

test('she comes to the court, but never before her time', () => {
  assert.equal(comesToCourt, true);
  assert.ok(run('GUESTS_WITH_PATIENCE').includes(ID));
});

test('she says who she is, what she can do, how many people she wants and that the gold comes tonight', () => {
  const counts = visits.map(({ change }) => -change.people);
  assert.deepEqual(plain(counts), [5, 10, 15, 25, 40]);
  visits.forEach(({ words, thanks, sorry, news, event }, index) => {
    assert.match(words, /Madame Dusa/);
    assert.match(words, /turns? (?:people )?into gold/);
    assert.ok(words.toLowerCase().includes(`${PEOPLE_WANTED[index]} of your people`), words);
    assert.match(words, /tonight/);
    assert.ok(words.length <= LONGEST_REQUEST, `${words.length}: ${words}`);
    [thanks, sorry].forEach((line) => assert.ok(line.length <= 66, line));
    [news.no, event.line].forEach((line) => assert.ok(line.length <= 80, line));
  });
  assert.equal(new Set(visits.map(({ event }) => event.line)).size, visits.length);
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

test('she pays more every time, but less for each, and always less than a new one costs', () => {
  const gold = plain(visits.map(({ event }) => event.change.gold));
  const people = plain(visits.map(({ change }) => -change.people));
  const forEach = gold.map((amount, index) => amount / people[index]);
  const [{ change: trained }] = run('new GuestBook()').guests.get('count-valentin-plumeworth').visits;
  const priceOfNewOne = -trained.gold / trained.people;
  assert.deepEqual(gold, [...gold].sort((one, other) => one - other));
  assert.deepEqual(forEach, [...forEach].sort((one, other) => other - one));
  assert.ok(Math.max(...forEach) < priceOfNewOne);
});

test('nobody can give people whom he does not have', () => {
  const missing = (people) => run('missingGoodFor')(visits[1].change, { ...START, people });
  assert.deepEqual([missing(9), missing(10)], ['people', undefined]);
});

test('the ranking knows what she brings', () => {
  const { gold, people } = NUMBERS.guests[ID];
  assert.deepEqual(gold.visits, plain(visits.map(({ event }) => event.change.gold)));
  assert.ok(people.visits.every((amount) => amount === 0));
});
