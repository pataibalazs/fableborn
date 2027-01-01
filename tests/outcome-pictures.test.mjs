// What was left to luck: the card of the evening has to know how it went, also after a save, and it has a picture of it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gameFile } from './load-game.mjs';
import { openPage } from './open-page.mjs';

const START = { gold: 500, bread: 50, wood: 50, people: 100, happiness: 50 };
const plain = (value) => JSON.parse(JSON.stringify(value));

function requestOf(page, id) {
  const { visits } = page.audience.guestBook.guests.get(id);
  const isOfLuck = ({ isLucky, isLuckyAtOnce }) => Boolean(isLucky || isLuckyAtOnce);
  const visit = visits.findLast(isOfLuck) ?? visits.at(-1); // some leave nothing to luck on every visit
  return { ...visit, id };
}

const cardOf = (page, id) => plain(page.audience.effects.arrived).find((gift) => gift.id === id && gift.line);

test('the evening knows the outcome, and it belongs to the line', async () => {
  const page = await openPage();
  const everybody = [...page.audience.guestBook.guests.values()];
  const visits = everybody.flatMap(({ id, visits: ownVisits }) => ownVisits.map((visit) => ({ ...visit, id })));
  const seenInTheEvening = visits.filter(({ isLucky, plan }) => isLucky && plan.luck.share !== 0); // the dusty snail never wins
  assert.ok(seenInTheEvening.length > 10);
  seenInTheEvening.forEach((request) => {
    const { id, plan } = request;
    const { outcomes, good, bad } = plan.luck;
    const linesOf = outcomes ? outcomes.map(({ lines }) => lines) : { good: good.lines, bad: bad.lines };
    const seen = new Set();
    for (let day = 1; day <= 200; day += 1) {
      page.audience.begin(request, day);
      page.audience.endDay(day, START);
      const { outcome, line } = cardOf(page, id);
      assert.ok(linesOf[outcome].includes(line), `${id}: ${outcome}, ${line}`);
      seen.add(String(outcome));
    }
    assert.deepEqual([...seen].sort(), Object.keys(linesOf).sort(), id);
  });
});

test('an illness is an outcome as well, and what happens in any case has none', async () => {
  const page = await openPage();
  const [withRent] = page.audience.guestBook.guests.get('glitchy-glenn').visits;
  const requests = [requestOf(page, 'coughing-carl'), { ...withRent, id: 'glitchy-glenn' }];
  requests.forEach((request) => page.audience.begin(request, 1));
  page.audience.endDay(1, START);
  assert.equal(cardOf(page, 'coughing-carl').outcome, 'ill');
  assert.equal('outcome' in cardOf(page, 'glitchy-glenn'), false);
});

test('the picture of Al Liance shows whom he brings tomorrow, and there is none on an evening without news', async () => {
  const page = await openPage();
  page.run('GUEST_SETTINGS').daysBetweenFriends = 18; // twice as often as in the game
  const envoys = plain(page.run('ENVOYS').map(({ id, look }) => ({ id, look })));
  page.audience.begin(requestOf(page, 'al-liance'), 1);
  let newsCount = 0;
  for (let day = 1; day <= 40; day += 1) {
    page.audience.endDay(day, START);
    const card = cardOf(page, 'al-liance');
    const [coming] = plain(page.audience.effects.envoysOfTomorrow(page.audience.places));
    assert.equal(coming !== undefined, card !== undefined, `day ${day}`);
    if (!card) continue;
    newsCount += 1;
    assert.equal(envoys.find(({ look }) => look === card.outcome).id, coming.id);
    page.audience.record(coming, day + 1, true, 1);
  }
  assert.ok(newsCount > 8 && newsCount < 32, `${newsCount} of 40 evenings`);
});

test('a save keeps the outcome before the evening and in the middle of it', async () => {
  const ids = ['kingsley-knockoff', 'granny-purl', 'coughing-carl'];
  const page = await openPage();
  ids.forEach((id) => page.audience.begin(requestOf(page, id), 1));
  const before = await openPage({ saved: plain(page.save()) });
  page.audience.endDay(1, START);
  before.audience.endDay(1, START);
  const inTheEvening = await openPage({ saved: plain(page.save()) });
  ids.forEach((id) => {
    const { outcome } = cardOf(page, id);
    assert.notEqual(outcome, undefined, id);
    assert.equal(cardOf(before, id).outcome, outcome, id);
    assert.equal(cardOf(inTheEvening, id).outcome, outcome, id);
  });
});

test('the races of Thunder and Lightning are left to luck, and the third snail never wins', async () => {
  const page = await openPage();
  const { visits } = page.audience.guestBook.guests.get('nanette-slick');
  const isRace = visits.map(({ isLucky }) => isLucky === true);
  assert.deepEqual(plain(isRace), [true, true, true, true, true, false], 'on her last visit the snails only run through the hall');
  const race = { ...visits[1], id: 'nanette-slick' };
  const draw = page.run('drawLuck');
  const results = Array.from({ length: 2000 }, () => plain(draw(race, 1)));
  const wins = results.filter(({ outcome }) => outcome === 'good');
  assert.ok(wins.length > 850 && wins.length < 1150, `${wins.length} of 2000`);
  const stake = -race.change.gold;
  wins.forEach(({ change }) => assert.ok(change.gold > stake, `${change.gold} for ${stake}`));
  results.filter(({ outcome }) => outcome === 'bad').forEach(({ change }) => assert.deepEqual(change, {}));
  const emperor = { ...visits[2], id: 'nanette-slick' };
  const lost = Array.from({ length: 200 }, () => draw(emperor, 1).outcome);
  assert.ok(lost.every((outcome) => outcome === 'bad'));
});

test('an older kingdom without outcomes is still opened, and nonsense is not', async () => {
  const page = await openPage();
  page.audience.begin(requestOf(page, 'granny-purl'), 1);
  const saved = plain(page.save());
  saved.effects.running.forEach((effect) => { delete effect.outcome; });
  const older = await openPage({ saved });
  older.audience.endDay(1, START);
  assert.equal(cardOf(older, 'granny-purl').outcome, undefined);
  saved.effects.running[0].outcome = { good: true };
  assert.equal(page.run('isKingdom')(saved), false);
});

test('every outcome that is seen in the evening has a picture, and both pages load the drawings before the table', () => {
  const read = (address) => readFileSync(gameFile(address), 'utf8');
  const code = read('src/deals/outcome-pictures.js');
  const drawings = `${read('src/deals/luck-pictures.js')}${read('src/deals/quest-pictures.js')}${read('src/deals/knight-pictures.js')}`;
  const drawNames = [...code.matchAll(/: (draw\w+)/g)].map(([, name]) => name);
  const drawnOnce = drawNames.filter((name) => !name.startsWith('drawKnight')); // the two knights share theirs
  assert.equal(new Set(drawnOnce).size, drawnOnce.length);
  drawNames.forEach((name) => assert.ok(drawings.includes(`function ${name}(`), name));
  const rowOf = (id) => code.split('\n').find((line) => line.startsWith(`  '${id}'`)) ?? '';
  const twoWays = ['granny-purl', 'scarlet-the-pirate', 'griselda-the-witch', 'sir-evenfall', 'sir-oddbright'];
  twoWays.forEach((id) => assert.match(rowOf(id), /good: draw.* bad: draw/, id));
  ['sir-evenfall', 'sir-oddbright'].forEach((id) => assert.match(rowOf(id), /good: drawKnightVictory, bad: drawKnightBones/, id));
  assert.match(rowOf('kingsley-knockoff'), /0: draw/);
  assert.match(rowOf('coughing-carl'), /ill: draw/);
  const inOrder = ['pictures', 'luck-pictures', 'race-pictures', 'quest-pictures', 'knight-pictures', 'supper-pictures', 'outcome-pictures'];
  ['index.html', 'characters.html'].map(read).forEach((page) => {
    const places = inOrder.map((name) => page.indexOf(`<script src="src/deals/${name}.js"`));
    assert.ok(places.every((place) => place > 0));
    assert.deepEqual([...places].sort((one, other) => one - other), places);
  });
});
