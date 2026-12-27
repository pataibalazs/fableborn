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

test('deals, pieces, trades and what a guest brings stay as they are', () => {
  const big = townOf(5000);
  const same = [visitOf('sven-sweatson'), visitOf('telon-pusk'), visitOf('timber-tom'), visitOf('chestnut', 2), visitOf('goldie-the-wish-fish')];
  same.forEach((visit) => assert.deepEqual(plain(readyRequest(visit, LATE, big).change), plain(visit.change), visit.id));
  const box = visitOf('don-banana');
  const { bread, happiness } = readyRequest(box, LATE, big).change;
  assert.deepEqual([bread, happiness], [box.change.bread, box.change.happiness]);
});

test('bread and wood grow, too, and the knights bring more home for a higher price', () => {
  const hungry = readyRequest(visitOf('grumbold'), LATE, townOf(901));
  assert.equal(hungry.change.bread, -38);
  assert.ok(hungry.changeIfRefused.people < 0);
  const knight = readyRequest({ ...visitOf('sir-evenfall') }, LATE, townOf(901));
  assert.equal(run('questReward')(run('LUCK')['sir-evenfall'], knight).gold, 250);
});

test('the sizes of the prices are the same as in the check of the hints', () => {
  const sizes = plain(run('PRICE_SIZES'));
  ['gold', 'bread', 'wood'].forEach((good) => assert.deepEqual(sizes[good], [SIZES[good].small, SIZES[good].middle]));
});

// ---- what they say
const LANGUAGES = { en: null, es: 'es', hu: 'hu', de: 'de' };

function gameIn(id) {
  if (!id) return run;
  const inLanguage = loadGame({ world });
  const words = readFileSync(gameFile(`src/languages/${id}.js`), 'utf8');
  inLanguage(words);
  return inLanguage;
}

for (const [name, id] of Object.entries(LANGUAGES)) {
  test(`${name}: from 100 gold on everybody says the new price, below it nobody does`, () => {
    const game = gameIn(id);
    const translated = game('translated');
    const ready = game('readyRequest');
    const everybody = [...game('new GuestBook()').guests.values()].filter(({ comesToCourt }) => comesToCourt);
    const visits = everybody.flatMap((guest) => guest.visits.map((visit) => ({ ...visit, id: guest.id })));
    const envoys = game('ENVOYS').map((envoy) => game('realmRequest')(envoy));
    TOWNS.forEach((people) => [...visits, ...envoys].forEach((visit) => {
      if (visit.questions || visit.takesAll || visit.isLuckyAtOnce || visit.sells) return;
      const request = ready(visit, LATE, townOf(people));
      const price = -(request.change.gold ?? 0);
      const said = request.bubbles.map((bubble) => translated(bubble)).join(' ');
      const place = `${visit.id} in a town of ${people}: ${said}`;
      const isNumberSaid = new RegExp(`\\b${price}\\b`).test(said);
      if (price >= 100) assert.ok(isNumberSaid, place);
      else if (price > 0) assert.ok(!isNumberSaid, place);
      assert.ok(!said.includes('{'), place);
      if (id) assert.ok(!said.includes('Bigger town'), place);
      if (id) request.bubbles.forEach((bubble) => assert.notEqual(translated(bubble), bubble, place));
      request.bubbles.forEach((bubble) => assert.ok(translated(bubble).length <= 270, `${translated(bubble).length} letters, ${place}`));
    }));
  });
}
