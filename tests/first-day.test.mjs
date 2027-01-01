// The first day of a new kingdom: somebody early brings gold, so everybody sees that a yes can pay as well.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadGame } from './load-game.mjs';
import { MONDAY, openPage } from './open-page.mjs';
import { alwaysYes, seededRandom, TestKingdom } from './realm/kingdom.mjs';

const PAYERS = ['chestnut', 'goldie-the-wish-fish', 'just-norman']; // the guests who can bring gold with their first visit
const KINGDOMS = 300;

const world = { chance: seededRandom(5) };
const run = loadGame({ last: 'src/audience.js', without: ['src/day-plan.js', 'src/sound.js'], world, before: 'Math.random = chance;' });
const firstDays = Array.from({ length: KINGDOMS }, () => {
  const requests = Array.from(run('new GuestBook()').requests); // an array of this file, not of the game
  return requests.map(({ id, change }) => ({ id, gold: change.gold ?? 0 }));
});
const isPayer = ({ id }) => PAYERS.includes(id);

test('one of the guests two to four brings 20 to 100 gold in every new kingdom', () => {
  firstDays.forEach((day) => {
    const early = day.slice(1, 4);
    const payers = early.filter(({ gold }) => gold >= 20 && gold <= 100);
    assert.ok(payers.some(isPayer), day.map(({ id }) => id).join(' '));
  });
});

test('she comes on all three places, and nobody comes twice', () => {
  [1, 2, 3].forEach((place) => {
    const count = firstDays.filter((day) => isPayer(day[place])).length;
    assert.ok(count > KINGDOMS / 6, `place ${place}: ${count}`);
  });
  firstDays.forEach((day) => {
    const ids = day.map(({ id }) => id);
    assert.equal(new Set(ids).size, 7);
  });
});

test('a yes to her is possible, also after a yes to everybody before, unless the tax collector has taken her place', () => {
  let replaced = 0;
  for (let seed = 1; seed <= 60; seed += 1) {
    const kingdom = new TestKingdom({ seed });
    const seen = kingdom.playDay(alwaysYes);
    const payer = seen.slice(1, 4).find(({ request }) => isPayer(request));
    if (!payer) {
      const collector = seen.find(({ request }) => request.id === 'tax-collector');
      assert.ok(collector.request.change.gold > 100, `kingdom ${seed}`);
      replaced += 1;
      continue;
    }
    assert.ok(payer.accepted, `kingdom ${seed}`);
    const atOnce = payer.after.gold - payer.before.gold;
    const later = payer.later?.left.gold ?? 0;
    assert.ok(atOnce + later > 0, `kingdom ${seed}: ${atOnce} at once and ${later} later`);
  }
  assert.ok(replaced <= 15, `replaced in ${replaced} of 60 kingdoms`);
});

test('a first day that somebody has planned stays as it was planned', async () => {
  const guests = ['goldie-the-wish-fish', 'paloma-daub', 'fungilina', 'chestnut', 'odo-bigpumpkin', 'bumbles', 'doc-tremor'];
  const page = await openPage({ date: MONDAY, answer: () => guests });
  assert.deepEqual(page.guestsOf(page.playDay()), guests);
});
