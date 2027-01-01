// What guests ask for and bring, see src/quests/amounts.js: a share of what the king has or a number for each size of the town. What they
// say is exactly what is taken, in every language.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gameFile, loadGame } from './load-game.mjs';

const world = { location: { protocol: 'file:' } }; // no server that knows the guests of a date
const run = loadGame({ world });
const plain = (value) => JSON.parse(JSON.stringify(value));
const AMOUNTS = { gold: 1000, bread: 200, wood: 100, people: 400, happiness: 50 };
const PEOPLE_OF_TOWNS = [100, 400, 1500, 2500, 5000];
const DAY = 30;
const changeOf = (text, amounts = {}, chance = 0.5) => plain(run('changeOfText')(text, { ...AMOUNTS, ...amounts }, chance));

test('an amount is a fixed number, or one for each size of the town', () => {
  assert.deepEqual(changeOf('g-50 h4'), { gold: -50, happiness: 4 });
  const woodIn = (people) => changeOf('w10:20:40:60:80', { people }).wood;
  assert.deepEqual(PEOPLE_OF_TOWNS.map(woodIn), [10, 20, 40, 60, 80]);
  assert.deepEqual([199, 200, 999, 1000, 1999, 2000, 2999, 3000].map(woodIn), [10, 20, 20, 40, 40, 60, 60, 80]);
});

test('a share is never less than the least and never more than the most', () => {
  const priceWith = (gold, people = 400) => changeOf('g-20%g(50:80:120..:500)', { gold, people }).gold;
  assert.deepEqual([1000, 100, 0, -90].map((gold) => priceWith(gold)), [-200, -80, -80, -80]);
  assert.equal(priceWith(9000), -500);
  const all = (wood) => changeOf('w-20%w(25)!', { wood }).wood;
  assert.deepEqual([1000, 50, 10, 0, -5].map(all), [-200, -25, -10, 0, 0], 'with ! never more than there is');
});

test('a share can be of the tax, of the supper and of the people, and the last people stay', () => {
  const tax = run('taxOf')(AMOUNTS);
  assert.equal(changeOf('g50%t').gold, Math.round(tax / 2));
  assert.equal(changeOf('b-100%s').bread, -run('loavesFor')(AMOUNTS));
  assert.equal(changeOf('p-10%p').people, -40);
  assert.equal(changeOf('p-3', { people: 6 }).people, -1);
});

test('chance decides inside a range', () => {
  const at = (chance) => changeOf('g10~20%g', {}, chance).gold;
  assert.deepEqual([0, 0.5, 1].map(at), [100, 150, 200]);
});

test('what a guest says stays the same as long as he stands there, and is exactly what is taken', () => {
  const audience = run('new Audience()');
  const request = audience.introduce(audience.guestBook.requestOf('midnight-mittens'));
  const ready = audience.readyRequest(request, DAY, AMOUNTS);
  const later = audience.readyRequest(request, DAY, { ...AMOUNTS, gold: 5 });
  assert.deepEqual(plain(later.change), plain(ready.change));
  assert.equal(later.words, ready.words);
});

const GIVES_WAY = 'florian-holdstill'; // Isabella Rose comes instead of him, with sentences of her own
const LANGUAGES = { en: null, es: 'es', hu: 'hu', de: 'de' };

function gameIn(id) {
  if (!id) return run;
  const inLanguage = loadGame({ world });
  const words = readFileSync(gameFile(`src/languages/${id}.js`), 'utf8');
  inLanguage(words);
  return inLanguage;
}

for (const [name, id] of Object.entries(LANGUAGES)) {
  test(`${name}: in towns of every size a price from 30 gold on is said, and wood is always a number`, () => {
    const game = gameIn(id);
    const translated = game('translated');
    const ready = game('readyRequest');
    const everybody = [...game('new GuestBook()').guests.values()].filter(({ comesToCourt }) => comesToCourt);
    const visits = everybody.flatMap((guest) => guest.visits.map((visit) => ({ ...visit, id: guest.id })));
    const leastPrice = game('EXACT_PRICE_FROM');
    assert.equal(leastPrice, 30);
    PEOPLE_OF_TOWNS.forEach((people) => visits.forEach((visit) => {
      if (visit.takesAll || visit.sells || visit.id === GIVES_WAY) return;
      const request = ready(visit, DAY, { ...AMOUNTS, people });
      const price = -(request.change.gold ?? 0);
      const wood = -(request.change.wood ?? 0);
      const bubbles = request.bubbles.map((bubble) => translated(bubble));
      const said = bubbles.join(' ');
      const place = `${visit.id} in a town of ${people}: ${said}`;
      if (price >= leastPrice) assert.match(said, new RegExp(`\\b${price}\\b`), place);
      if (wood > 0) assert.match(said, new RegExp(`\\b${wood}\\b`), place);
      assert.ok(!said.includes('{'), place);
      const isReadable = /[a-z]/i.test(said); // the Dark One begins with a sign that stays the same in every language
      if (id && isReadable) request.bubbles.forEach((bubble, index) => assert.notEqual(bubbles[index], bubble, place));
      bubbles.forEach((bubble) => assert.ok(bubble.length <= 220, `${bubble.length} letters, ${place}`));
    }));
  });
}
