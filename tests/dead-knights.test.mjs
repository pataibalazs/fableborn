// The two knights and their dragon: whoever loses is dead, and after about fifteen days his brother comes.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openPage } from './open-page.mjs';
import { withoutRealm } from './realm/kingdom.mjs';

const START = { gold: 500, bread: 50, wood: 50, people: 100, happiness: 50 };
const plain = (value) => JSON.parse(JSON.stringify(value));
const KNIGHTS = { 'sir-evenfall': { name: 'Sir Evenfall', winsOn: 2, diesOn: 3 }, 'sir-oddbright': { name: 'Sir Oddbright', winsOn: 3, diesOn: 2 } };
const requestOf = (page, id) => page.audience.guestBook.requestOf(id);

function rideOut(page, id, day) {
  const request = requestOf(page, id);
  page.audience.begin(request, day);
  page.audience.guestBook.planner.record(id, day, true);
  const after = plain(page.audience.endDay(day, START));
  const evening = withoutRealm(page.run, START, after);
  return { gold: evening.gold - START.gold, price: -request.change.gold };
}

const passDays = (page, from, until) => {
  for (let day = from; day <= until; day += 1) page.audience.endDay(day, START);
};
const mayCome = (page, id) => page.audience.guestBook.planner.mayCome(id);
const nameOnCard = (page, id) => page.audience.personOf(id).name;

test('every quest is about a dragon, and the price is lost or comes back with more', async () => {
  const page = await openPage();
  Object.entries(KNIGHTS).forEach(([id, { winsOn }]) => {
    const { visits, brother } = page.audience.guestBook.guests.get(id);
    [...visits, brother].forEach(({ words }) => assert.match(words, /dragon/));
    const { gold, price } = rideOut(page, id, winsOn);
    const dragonGold = page.run('requestWithNumbers')(requestOf(page, id), START).luck.good.change.gold;
    assert.equal(gold + price, dragonGold, 'his price comes back with the gold of the dragon');
    assert.ok(gold > 0);
    assert.ok(mayCome(page, id), 'he won, so he comes again');
    assert.equal(requestOf(page, id).name, KNIGHTS[id].name);
  });
});

for (const [id, { name, diesOn, winsOn }] of Object.entries(KNIGHTS)) {
  test(`${name}: after his death nobody comes for two weeks, then the Second says who he is until the first yes`, async () => {
    const page = await openPage();
    const { brother, visits } = page.audience.guestBook.guests.get(id);
    assert.equal(rideOut(page, id, diesOn).gold, 0);
    assert.equal(nameOnCard(page, id), name, 'the card of this evening is about the dead one');
    passDays(page, diesOn + 1, diesOn + 12);
    assert.equal(mayCome(page, id), false);
    passDays(page, diesOn + 13, diesOn + 14);
    assert.equal(mayCome(page, id), true);
    const request = requestOf(page, id);
    assert.deepEqual([request.name, request.words, request.look], [`${name} the Second`, brother.words, page.audience.personOf(id).look]);
    const winningDay = winsOn + 20;
    assert.equal(rideOut(page, id, winningDay).gold, 65);
    assert.equal(nameOnCard(page, id), `${name} the Second`);
    assert.ok(visits.some(({ words }) => words === requestOf(page, id).words), 'now he has the usual visits');
    rideOut(page, id, diesOn + 24);
    assert.equal(nameOnCard(page, id), `${name} the Second`);
    passDays(page, diesOn + 25, diesOn + 40);
    assert.equal(requestOf(page, id).name, `${name} the Third`);
  });
}

test('a save keeps the family, and an older one has nobody who died', async () => {
  const page = await openPage();
  rideOut(page, 'sir-evenfall', 3);
  const saved = page.save();
  const again = await openPage({ saved });
  assert.equal(mayCome(again, 'sir-evenfall'), false);
  assert.equal(nameOnCard(again, 'sir-evenfall'), 'Sir Evenfall');
  assert.equal(requestOf(again, 'sir-evenfall').name, 'Sir Evenfall the Second');
  delete saved.guests.brothers;
  saved.effects.running = [];
  const older = await openPage({ saved });
  assert.equal(requestOf(older, 'sir-evenfall').name, 'Sir Evenfall');
});

test('a brother who comes sooner, because a date was planned, is on his own card', async () => {
  const page = await openPage();
  rideOut(page, 'sir-evenfall', 3);
  const request = page.audience.readyRequest(requestOf(page, 'sir-evenfall'), 6, START);
  assert.equal(request.name, 'Sir Evenfall the Second');
  rideOut(page, 'sir-evenfall', 6);
  assert.equal(nameOnCard(page, 'sir-evenfall'), 'Sir Evenfall the Second');
});

test('there are names enough for a large family', async () => {
  const page = await openPage();
  const nameOfBrother = page.run('nameOfBrother');
  const names = Array.from({ length: 10 }, (_, count) => nameOfBrother('Sir X', count));
  assert.deepEqual([names[0], names[1], names[9]], ['Sir X', 'Sir X the Second', 'Sir X the Tenth']);
  assert.equal(new Set(names).size, 10);
});
