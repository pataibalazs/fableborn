// The crown and the fire follow what the king has at this moment, not only in the morning.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertNoProblems, options, useBrowser } from './realm-page.mjs';

const page = useBrowser();
const pictureAfter = (amounts) => `(() => {
  setStock(${JSON.stringify(amounts)});
  const { gold, wood } = stockBar.amounts();
  return { crown: stepOf(gold, CROWN_STARTS), fire: stepOf(wood, FIRE_STARTS) };
})()`;

test('more gold means a richer crown and more wood a bigger fire, at once', options, async () => {
  const tab = await page.open();
  await tab.run("goTo('asking')");
  const poor = await tab.run(pictureAfter({ gold: 999, wood: 0 }));
  const rich = await tab.run(pictureAfter({ gold: 3000, wood: 100 }));
  const richest = await tab.run(pictureAfter({ gold: 50000, wood: 5000 }));
  assert.deepEqual([poor, rich, richest], [{ crown: 0, fire: 0 }, { crown: 2, fire: 3 }, { crown: 3, fire: 4 }]);
  assertNoProblems(tab);
});

test('every crown and every fire is another drawing', options, async () => {
  const tab = await page.open();
  const drawings = await tab.run(`[
    ...RICH_CROWNS.map((rows, index) => richCrownSprite(index + 1)),
    ...HALL_FLAMES.map((flame, step) => fireSprite(step)),
  ].map((layer) => layer.canvas.toDataURL())`);
  assert.equal(new Set(drawings).size, drawings.length);
  assertNoProblems(tab);
});
