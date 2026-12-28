// The larger the town, the more its guests ask for, and they say it in every language.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { gameFile, loadGame } from './load-game.mjs';

const require = createRequire(import.meta.url);
const { SIZES } = require('../tools/balance/price-hints.js');
const world = { location: { protocol: 'file:' } }; // no server that knows the guests of a date
const run = loadGame({ world });
const plain = (value) => JSON.parse(JSON.stringify(value));
const readyRequest = run('readyRequest');
const guests = [...run('new GuestBook()').guests.values()].filter(({ comesToCourt }) => comesToCourt);
const visitOf = (id, index = 0) => ({ ...guests.find((guest) => guest.id === id).visits[index], id });
const townOf = (people) => ({ gold: 900, bread: 90, wood: 90, people, happiness: 50 });
const LATE = 30;
const goldIn = (request, people, day = LATE) => readyRequest(request, day, townOf(people)).change.gold;
const TOWNS = [50, 51, 121, 331, 901];

test('the box of Don Banana and the party of Sir Rave cost more in a larger town', () => {
  const box = visitOf('don-banana');
  const party = visitOf('sir-rave-of-the-crab');
  assert.deepEqual(TOWNS.map((people) => goldIn(box, people)), [-40, -50, -60, -80, -100]);
  assert.deepEqual(TOWNS.map((people) => goldIn(party, people)), [-200, -250, -300, -400, -500]);
});

test('in the first ten days nothing costs more', () => {
  const box = visitOf('don-banana');
  assert.equal(goldIn(box, 901, 10), -40);
  assert.equal(goldIn(box, 901, 11), -100);
});

test('deals, pieces, trades, the joy and the gold of the attackers stay as they are', () => {
  const big = townOf(5000);
  const same = [visitOf('sven-sweatson'), visitOf('telon-pusk'), visitOf('timber-tom'), visitOf('chestnut', 2), visitOf('goldie-the-wish-fish'), visitOf('ragnar-lothbrok'), visitOf('attila-the-hungry')];
  same.forEach((visit) => assert.deepEqual(plain(readyRequest(visit, LATE, big).change), plain(visit.change), visit.id));
  const box = visitOf('don-banana');
  assert.equal(readyRequest(box, LATE, big).change.happiness, box.change.happiness);
});

test('whoever takes more gold for bread or for new people also brings more of them', () => {
  const box = visitOf('don-banana');
  const breadIn = (people, day = LATE) => readyRequest(box, day, townOf(people)).change.bread;
  assert.deepEqual([50, 51, 121, 331, 901].map((people) => breadIn(people)), [20, 25, 30, 40, 50]);
  assert.equal(breadIn(901, 10), 20, 'not in the first ten days');
  const newPeople = { id: 'x', words: 'They cost 60 gold.', change: { gold: -60, people: 4 } };
  assert.deepEqual(plain(readyRequest(newPeople, LATE, townOf(901)).change), { gold: -150, people: 10 });
});

test('Grumbold never asks for more bread than there is, and he says when it is all of it', () => {
  const askedWith = (bread) => readyRequest(visitOf('grumbold'), LATE, { ...townOf(901), bread });
  assert.deepEqual([90, 38, 30, 15, 4].map((bread) => askedWith(bread).change.bread), [-38, -38, -30, -15, -15]);
  assert.ok(askedWith(30).words.includes('That is all your bread.'));
  assert.ok(!askedWith(4).words.includes('That is all your bread.'));
});

test('bread and wood grow, too, and the knights bring more home for a higher price', () => {
  const hungry = readyRequest(visitOf('grumbold'), LATE, townOf(901));
  assert.equal(hungry.change.bread, -38);
  assert.ok(hungry.changeIfRefused.people < 0);
  const knight = readyRequest({ ...visitOf('sir-evenfall') }, LATE, townOf(901));
  assert.equal(run('questReward')(run('LUCK')['sir-evenfall'], knight).gold, 250);
});

test('the sizes of the prices are the same as in the check of the hints', () => {
  const { bread } = plain(run('PRICE_SIZES'));
  assert.deepEqual(bread, [SIZES.bread.small, SIZES.bread.middle]);
});

// ---- what they say
test('whoever builds says both new numbers, and none of them is taken for the other', () => {
  const shelf = { ...visitOf('chancellor-quillby'), change: { gold: -20, wood: -8 }, bubbles: ['It costs 20 gold and 8 wood.'] };
  const saidIn = (people) => readyRequest(shelf, LATE, townOf(people)).bubbles[0];
  assert.equal(saidIn(50), 'It costs 20 gold and 8 wood.');
  assert.equal(saidIn(901), 'It costs 50 gold and 20 wood.');
});

const LANGUAGES = { en: null, es: 'es', hu: 'hu', de: 'de' };

function gameIn(id) {
  if (!id) return run;
  const inLanguage = loadGame({ world });
  const words = readFileSync(gameFile(`src/languages/${id}.js`), 'utf8');
  inLanguage(words);
  return inLanguage;
}

for (const [name, id] of Object.entries(LANGUAGES)) {
  test(`${name}: from 50 gold on everybody says the new price, below it only who builds, and wood is always a number`, () => {
    const game = gameIn(id);
    const translated = game('translated');
    const ready = game('readyRequest');
    const everybody = [...game('new GuestBook()').guests.values()].filter(({ comesToCourt }) => comesToCourt);
    const visits = everybody.flatMap((guest) => guest.visits.map((visit) => ({ ...visit, id: guest.id })));
    const envoys = game('ENVOYS').map((envoy) => game('realmRequest')(envoy));
    TOWNS.forEach((people) => [...visits, ...envoys].forEach((visit) => {
      if (visit.givesShare || visit.takesAll || visit.isLuckyAtOnce || visit.sells) return;
      const request = ready(visit, LATE, townOf(people));
      const price = -(request.change.gold ?? 0);
      const said = request.bubbles.map((bubble) => translated(bubble)).join(' ');
      const place = `${visit.id} in a town of ${people}: ${said}`;
      const wood = -(request.change.wood ?? 0);
      const isNumberSaid = new RegExp(`\\b${price}\\b`).test(said);
      if (wood > 0) assert.match(said, new RegExp(`\\b${wood}\\b`), place);
      if (price >= 50 || (price > 0 && wood > 0)) assert.ok(isNumberSaid, place);
      else if (price > 0) assert.ok(!isNumberSaid, place);
      assert.ok(!said.includes('{'), place);
      if (id) assert.ok(!said.includes('Bigger town'), place);
      if (id) request.bubbles.forEach((bubble) => assert.notEqual(translated(bubble), bubble, place));
      request.bubbles.forEach((bubble) => assert.ok(translated(bubble).length <= 270, `${translated(bubble).length} letters, ${place}`));
    }));
  });
}
