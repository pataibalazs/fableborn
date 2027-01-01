// Whose yes brings everything at once, also when luck decides about it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadRules } from './realm/kingdom.mjs';

const run = loadRules();
const plain = (value) => JSON.parse(JSON.stringify(value));
const { guests } = run('new GuestBook()');
const START = { gold: 1000, bread: 100, wood: 50, people: 100, happiness: 50 };
const LUCKY = ['midnight-mittens', 'sir-osbert-rustwick', 'sir-pip-of-the-pot', 'fungilina'];
const AT_ONCE = [...LUCKY, 'count-valentin-plumeworth'];
const LUCKY_SOMETIMES = ['timber-tom', 'doctor-pricey', 'glitchy-glenn', 'linus-hum', 'old-nemo', 'chestnut', 'sir-cedric-clatterby']; // on one of their visits
const LONGEST_ANSWER = 106; // letters
const visitsOf = (id) => guests.get(id).visits.map((visit) => ({ ...visit, id }));

// The yes as game.js gives it: what changes now, what comes later, and what somebody says.
function yesTo(request, audience = run('new Audience()')) {
  const ready = audience.readyRequest(request, 1, START);
  const role = audience.roleOf(ready.id);
  const change = run('changeOfAnswer')(ready, true, role, START);
  const { now, later } = plain(run('partsOfAnswer')(ready, true, change));
  audience.effects.begin(ready.id, later);
  audience.begin(ready, 1);
  return { now, thanks: ready.thanks, promise: run('promiseOf')(ready, later), running: plain(audience.effects.running) };
}

test('nothing is left for the evening, on every visit', () => {
  AT_ONCE.flatMap(visitsOf).forEach((request) => {
    const { now, thanks, promise, running } = yesTo(request);
    assert.ok(Object.keys(now).length > 0, request.words);
    assert.ok(thanks.length > 0 && thanks.length <= LONGEST_ANSWER, `${thanks.length}: ${thanks}`);
    assert.equal(promise, null);
    assert.deepEqual(running, []);
  });
});

test('none of them speaks of the evening', () => {
  const luck = run('LUCK');
  const requests = AT_ONCE.flatMap(visitsOf).flatMap(({ words, thanks, sorry }) => [words, thanks, sorry]);
  const sidesOf = ({ good, bad }) => [...good.lines, ...bad.lines];
  const allLuck = [...LUCKY, ...LUCKY_SOMETIMES].flatMap((id) => [luck[id]].flat().filter(Boolean));
  const answers = allLuck.flatMap(sidesOf);
  const withoutMagic = [...requests, ...answers].filter((text) => !text.includes('until tonight')); // that is how long it lasts
  withoutMagic.forEach((text) => assert.doesNotMatch(text, /tonight|evening|supper/i));
});

test('the answer tells what luck has brought with the same yes', () => {
  [...LUCKY, ...LUCKY_SOMETIMES].forEach((id) => {
    const request = visitsOf(id).findLast(({ isLuckyAtOnce }) => isLuckyAtOnce);
    const { luck } = run('requestWithNumbers')(request, START);
    const { good, bad, share, keepsThanks } = luck;
    const goodLines = keepsThanks ? [request.thanks] : good.lines;
    const yeses = Array.from({ length: 2000 }, () => yesTo(request));
    const goodOnes = yeses.filter(({ thanks }) => goodLines.includes(thanks));
    const badOnes = yeses.filter(({ thanks }) => bad.lines.includes(thanks));
    assert.equal(goodOnes.length + badOnes.length, yeses.length, id);
    assert.ok(Math.abs(goodOnes.length / yeses.length - share) < 0.05, `${id}: ${goodOnes.length}`);
    const [key] = Object.keys(good.change);
    const leastWith = Math.min(...goodOnes.map(({ now }) => now[key]));
    const mostWithout = Math.max(...badOnes.map(({ now }) => now[key] ?? 0));
    assert.ok(leastWith > mostWithout, `${id}: ${leastWith} and ${mostWithout}`);
  });
});

test('a no changes nothing by luck', () => {
  const request = visitsOf('sir-pip-of-the-pot')[0];
  const ready = run('new Audience()').readyRequest(request, 1, START);
  const { now, later } = plain(run('partsOfAnswer')(ready, false, {}));
  assert.deepEqual([now, later], [{}, null]);
});
