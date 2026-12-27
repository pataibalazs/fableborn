// Madame Dusa: the people go with the yes, and in the evening they are gold or not. She waits for her look, so she does not come yet.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NUMBERS } from '../lib/ranking-numbers.mjs';
import { openPage } from './open-page.mjs';
import { loadRules } from './realm/kingdom.mjs';

const ID = 'madame-dusa';
const START = { gold: 100, bread: 50, wood: 50, people: 100, happiness: 50 };
const PEOPLE_WANTED = ['Five', 'Ten', 'Fifteen', 'Twenty-five', 'Forty'];
const run = loadRules();
const plain = (value) => JSON.parse(JSON.stringify(value));
const { visits } = run('new GuestBook()').guests.get(ID);
const { share, visits: evenings } = plain(run('LUCK')[ID]);
const requestOf = (visit) => ({ ...visits[visit], id: ID });

test('she says how many people she wants and that they are gold tonight, and every line fits', () => {
  const counts = visits.map(({ change }) => -change.people);
  assert.deepEqual(plain(counts), [5, 10, 15, 25, 40]);
  visits.forEach(({ words, thanks, sorry, news }, index) => {
    assert.ok(words.includes(`${PEOPLE_WANTED[index]} of your people`), words);
    assert.match(words, /onight they are gold/);
    assert.ok(words.length <= 106, words);
    [thanks, sorry].forEach((line) => assert.ok(line.length <= 66, line));
    [news.yes, news.no].forEach((line) => assert.ok(line.length <= 80, line));
  });
  const lines = evenings.flatMap(({ good, bad }) => [...good.lines, ...bad.lines]);
  lines.forEach((line) => assert.ok(line.length <= 80, line));
  assert.equal(new Set(lines).size, visits.length * 2);
});

test('the people go at once, and the evening brings the gold of this visit, or only those who come home', () => {
  visits.forEach((visit, index) => {
    const { good, bad } = evenings[index];
    const request = requestOf(index);
    const atOnce = run('changeOfAnswer')(request, true, 'trade', START);
    const { now, later } = run('partsOfAnswer')(request, true, atOnce);
    assert.deepEqual([now.people, later], [visit.change.people, null]);
    const seen = new Set();
    for (let i = 0; i < 60; i += 1) {
      const audience = run('new Audience()');
      audience.begin(request, 1);
      const after = plain(audience.endDay(1, START));
      const [{ line }] = audience.effects.arrived;
      const isGood = good.lines.includes(line);
      const expected = isGood ? good.change : bad.change;
      assert.ok(isGood || bad.lines.includes(line), line);
      assert.equal(after.gold - START.gold, expected.gold ?? 0);
      assert.equal(after.people - START.people, expected.people ?? 0);
      assert.deepEqual(plain(audience.endDay(2, START)), START, 'nothing comes twice');
      seen.add(isGood);
    }
    assert.equal(seen.size, 2);
  });
});

test('it works as often as she says', () => {
  const rounds = 4000;
  const request = requestOf(0);
  const results = Array.from({ length: rounds }, () => run('drawLuck')(request, 1));
  const good = results.filter(({ isGood }) => isGood).length;
  assert.ok(Math.abs(good / rounds - share) < 0.04, `${good} of ${rounds}`);
});

test('nobody can give people whom he does not have', () => {
  const missing = (people) => run('missingGoodFor')(visits[1].change, { ...START, people });
  assert.deepEqual([missing(9), missing(10)], ['people', undefined]);
});

test('the ranking knows the most that she can bring', () => {
  const { gold, people } = NUMBERS.guests[ID];
  const mostOf = (key) => evenings.map(({ good, bad }) => Math.max(good.change[key] ?? 0, bad.change[key] ?? 0));
  assert.deepEqual(gold.visits, mostOf('gold'));
  assert.deepEqual(people.visits, mostOf('people'));
});

test('she comes to the court only when nobody announces her any more, and never before her time', async () => {
  const isAnnounced = run('COMING_SOON').has(ID);
  const page = await openPage();
  const { guests } = page.audience.guestBook;
  assert.equal(guests.get(ID).comesToCourt, !isAnnounced);
  assert.ok(run('GUESTS_WITH_PATIENCE').includes(ID));
  if (!isAnnounced) return;
  for (let day = 1; day <= 30; day += 1) page.playDay(true).forEach(({ id }) => assert.notEqual(id, ID));
});

test('there are five looks of her with numbers, and one of them is chosen', () => {
  const looks = run('MEDUSA_LOOKS');
  assert.deepEqual(plain(looks.map(({ number }) => number)), [1, 2, 3, 4, 5]);
  assert.equal(new Set(looks.map(({ look }) => look.id)).size, 5);
  const chosen = looks.find(({ number }) => number === run('MEDUSA_LOOK'));
  assert.equal(run('TODAYS_LOOKS')[ID], chosen.look);
});
