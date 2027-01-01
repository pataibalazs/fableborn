// The evening pictures that move, see src/deals/moving-pictures.js: every file is there, every scene runs, and the card shows it.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { gameFile } from '../load-game.mjs';
import { pause } from './browser.mjs';
import { assertNoProblems, options, useBrowser, whenReady } from './realm-page.mjs';

const page = useBrowser();
const HELP = `
  places.update = () => {}; // the test moves the clock
  var guestOfName = (name) => {
    const ids = [...MOVING_NAMES].filter((one) => !LATE_PICTURES[one] && name.includes(one));
    const known = Object.keys(DEAL_PICTURES).filter((id) => name.includes(id));
    return known[0] ?? ids[0] ?? 'al-liance';
  };
  var dealOf = (name) => {
    if (LATE_PICTURES[name]) { const id = guestOfName(name); return { id, title: 'x', picture: name, isOnce: true }; }
    const id = [...audience.guestBook.guests.keys()].filter((one) => name === one || name.startsWith(one + '-')).sort((a, b) => b.length - a.length)[0];
    const outcome = name === id ? undefined : name.slice(id.length + 1);
    return { id, title: 'x', outcome, isOnce: true };
  };
  var cardOf = (name) => {
    const deal = dealOf(name);
    const look = PICTURE_LOOKS[deal.id] ?? audience.guestBook.lookOf(deal.id);
    return { name: 'x', look, accepted: true, words: 'x', changes: [], deal: { ...deal, look } };
  };
  var sky = { sky: '', moon: '' };
  var pixels = () => { const { layer } = newsCards.movingPicture; return layer.context.getImageData(0, 0, layer.width, layer.height).data; };
  var isSame = (one, other) => one.every((value, index) => value === other[index]);
  var hasHole = (data) => data.some((value, index) => index % 4 === 3 && value < 255);
`;

async function openHall() {
  const tab = await page.open();
  await whenReady(tab);
  await tab.run(HELP);
  return tab;
}

test('every moving picture has its file, and every file is known', options, async () => {
  const tab = await openHall();
  const names = await tab.run('[...MOVING_NAMES].sort()');
  const files = readdirSync(gameFile('moving-pictures')).map((file) => file.replace('.js', '')).sort();
  assert.deepEqual(names, files);
  const misnamed = await tab.run('[...MOVING_NAMES].filter((name) => movingNameOf(dealOf(name)) !== name)');
  assert.deepEqual(misnamed, []);
});

test('every scene runs to its end and round again, without a hole', options, async () => {
  const tab = await openHall();
  await tab.run('Promise.all([...MOVING_NAMES].map(loadMovingPicture)).then(() => 1)');
  const names = await tab.run('[...MOVING_NAMES]');
  for (const name of names) {
    const seen = await tab.run(`(() => {
      newsCards.open(1, [cardOf('${name}')], sky);
      const still = pixels();
      const { intro, loop } = MOVING_PICTURES['${name}'];
      const whole = intro + loop + 0.5;
      let moving = 0;
      let holes = 0;
      for (let time = 0; time < whole; time += 0.1) {
        newsCards.update(0.1);
        const now = pixels();
        moving += isSame(still, now) ? 0 : 1;
        holes += hasHole(now) ? 1 : 0;
      }
      return { moves: moving > 5, holes };
    })()`);
    assert.deepEqual(seen, { moves: true, holes: 0 }, name);
  }
  assertNoProblems(tab);
});

test('a picture stands still until its file is there, and for whoever wants less motion', options, async () => {
  const tab = await openHall();
  const before = await tab.run(`(() => { newsCards.open(1, [cardOf('granny-purl-good')], sky); const still = pixels(); newsCards.update(1); return isSame(still, pixels()); })()`);
  assert.equal(before, true);
  await pause(600);
  const after = await tab.run(`(() => { const still = pixels(); newsCards.update(0.1); newsCards.update(1); return isSame(still, pixels()); })()`);
  assert.equal(after, false);
  const calm = await tab.run(`(() => { Object.defineProperty(wantsLessMotion, 'matches', { get: () => true }); newsCards.open(1, [cardOf('granny-purl-good')], sky); const still = pixels(); newsCards.update(1); return isSame(still, pixels()); })()`);
  assert.equal(calm, true);
  assertNoProblems(tab);
});
