// Who would be boring soon: whoever offers a deal says it in other words after a no, and nobody hears an old sentence before all the
// new ones were there.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertFits } from './bubbles.mjs';
import { openPage } from './open-page.mjs';
import { loadRules } from './realm/kingdom.mjs';

const run = loadRules();
const plain = (value) => JSON.parse(JSON.stringify(value));
const { guests } = run('new GuestBook()');
const START = { gold: 1000, bread: 400, wood: 300, people: 300, happiness: 50 };
const DEALS = [
  'telon-pusk', 'zark-muckerberg', 'sven-sweatson', 'baron-bubbles', 'cole-digwell', 'shady-sid', 'adam-wondra', 'barnaby-bugg', 'doctor-downside', 'al-liance',
];
const visitsOf = (id) => guests.get(id).visits;
const numbersIn = (words) => [...words.matchAll(/\d+/g)].map(([number]) => number);

// What he says on so many visits. "answers" are given one after the other, and the last one again and again.
function wordsAfter(id, answers, count) {
  const audience = run('new Audience()');
  const { guestBook } = audience;
  return Array.from({ length: count }, (_, index) => {
    const request = guestBook.requestOf(id);
    const accepted = answers[index] ?? answers.at(-1);
    guestBook.planner.record(id, 1 + index * 20, accepted);
    return request.words;
  });
}

test('whoever offers a deal says it in three ways, one after the other, and the price stays the same', () => {
  DEALS.forEach((id) => {
    const [usual] = visitsOf(id);
    const heard = wordsAfter(id, [false], 7);
    assert.equal(new Set(heard).size, 3, id);
    assert.deepEqual(heard.slice(0, 3), heard.slice(3, 6), id);
    assert.equal(heard[0], usual.words, id);
    heard.forEach((words) => assert.deepEqual(numbersIn(words).sort(), numbersIn(usual.words).sort(), words));
  });
});

test('the words after a no change nothing else of the deal', () => {
  DEALS.forEach((id) => {
    const audience = run('new Audience()');
    const usual = plain(audience.readyRequest(audience.guestBook.requestOf(id), 1, START));
    audience.guestBook.planner.record(id, 1, false);
    const second = plain(audience.readyRequest(audience.guestBook.requestOf(id), 9, START));
    assert.notEqual(second.words, usual.words, id);
    assert.notEqual(second.sorry, usual.sorry, id);
    ['change', 'changeIfRefused', 'mission'].forEach((key) => assert.deepEqual(second[key], usual[key], `${id}: ${key}`));
  });
});

test('after a yes he speaks as usual again', () => {
  DEALS.forEach((id) => {
    const [, later] = wordsAfter(id, [true], 2);
    const [, , afterBoth] = wordsAfter(id, [false, true, true], 3);
    assert.equal(afterBoth, later, id);
  });
});

test('a save keeps how often he has heard a no', async () => {
  const page = await openPage();
  page.audience.guestBook.planner.record('shady-sid', 1, false);
  const expected = page.audience.guestBook.requestOf('shady-sid').words;
  const opened = await openPage({ saved: plain(page.save()) });
  assert.equal(opened.audience.guestBook.requestOf('shady-sid').words, expected);
  assert.match(expected, /^Psst! You said no/);
});

test('Bridget and Nanette go on with their story after a no as well, and Bridget marries for the first time only once', () => {
  ['bridget-again', 'nanette-slick'].forEach((id) => {
    const { length } = visitsOf(id);
    const heard = wordsAfter(id, [false, true], length);
    assert.equal(new Set(heard).size, length, id);
  });
  const weddings = wordsAfter('bridget-again', [false, true, false, true], 40);
  const [first] = visitsOf('bridget-again');
  assert.equal(weddings.filter((words) => words === first.words).length, 1);
});

test('all the new words fit into the bubble', () => {
  const afterNo = DEALS.flatMap((id) => guests.get(id).wordsAfterNo.map((said) => ({ id, said })));
  assert.equal(afterNo.length, DEALS.length * 2);
  afterNo.forEach(({ id, said }) => assertFits(said, id));
});

// The tree, the medicine, the sneeze, the run, the big fish, the race and the fight: "prize" is what he can win.
test('what he can win is said in gold, wood or bread', () => {
  const prizes = { 'timber-tom': 'wood', 'glitchy-glenn': 'bread', 'linus-hum': 'bread', 'old-nemo': 'bread', chestnut: 'gold' };
  Object.entries(prizes).forEach(([id, good]) => {
    const visit = visitsOf(id).find(({ isLuckyAtOnce }) => isLuckyAtOnce);
    const ready = run('requestWithNumbers')({ ...visit, id }, START);
    const prize = ready.luck.good.change[good];
    assert.ok(numbersIn(ready.words).includes(String(prize)), `${ready.words}: ${prize}`);
  });
});
