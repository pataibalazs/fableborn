// The crown follows what the king has at this moment, not only in the morning.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertNoProblems, options, useBrowser } from './realm-page.mjs';

const page = useBrowser();
const pictureAfter = (amounts) => `(() => {
  setStock(${JSON.stringify(amounts)});
  const { gold } = stockBar.amounts();
  return stepOf(gold, CROWN_STARTS);
})()`;

test('more gold means a richer crown, at once', options, async () => {
  const tab = await page.open();
  await tab.run("goTo('asking')");
  const poor = await tab.run(pictureAfter({ gold: 999 }));
  const rich = await tab.run(pictureAfter({ gold: 3000 }));
  const richest = await tab.run(pictureAfter({ gold: 50000 }));
  assert.deepEqual([poor, rich, richest], [0, 2, 3]);
  assertNoProblems(tab);
});

test('every crown is another drawing', options, async () => {
  const tab = await page.open();
  const drawings = await tab.run(`RICH_CROWNS.map((rows, index) => richCrownSprite(index + 1).canvas.toDataURL())`);
  assert.equal(new Set(drawings).size, drawings.length);
  assertNoProblems(tab);
});
