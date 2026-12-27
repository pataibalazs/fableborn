// On the second day the player reads once that a click on the floor saves time.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pause } from './browser.mjs';
import { assertNoProblems, options, SIZES, useBrowser } from './realm-page.mjs';

const page = useBrowser();
const HINT = "document.querySelector('#hurry-hint')";
const IS_OPEN = `${HINT}.classList.contains('is-open')`;
const SAVED = "localStorage.getItem('king-game-hurry-known')";
const ONE_MOMENT = 450; // longer than a double click, see hall-input.js
const FREE_FLOOR = "(() => { const { left, top, height } = document.querySelector('#hurry-hint').getBoundingClientRect(); return { x: left + 20, y: top + height / 2 }; })()";
const answerOnDay = (tab, day) => tab.run(`goTo('asking'); game.day = ${day}; game.decide(true); hurryHint.update(); 0`);

test('the hint comes with the first wait of day two and never again', options, async () => {
  const tab = await page.open();
  await answerOnDay(tab, 1);
  assert.equal(await tab.run(IS_OPEN), false);
  await answerOnDay(tab, 2);
  assert.equal(await tab.run(IS_OPEN), true);
  assert.equal(await tab.run(`${HINT}.textContent`), 'In a hurry? Click on the floor.');
  await tab.run("goTo('asking'); hurryHint.update(); 0");
  assert.equal(await tab.run(IS_OPEN), false, 'nothing disturbs a question');
  assert.equal(await tab.run(SAVED), 'yes');
  await answerOnDay(tab, 2);
  assert.equal(await tab.run(IS_OPEN), false);
  assertNoProblems(tab);
});

test('whoever has clicked on the floor on the first day never sees it', options, async () => {
  const tab = await page.open();
  await answerOnDay(tab, 1);
  await pause(ONE_MOMENT);
  const place = await tab.run(FREE_FLOOR);
  await tab.run("game.state = 'reacting'; game.stateTime = 5; 0");
  await tab.clickAt(place);
  assert.equal(await tab.run(SAVED), 'yes');
  await answerOnDay(tab, 2);
  assert.equal(await tab.run(IS_OPEN), false);
});

for (const [name, size] of Object.entries(SIZES)) {
  test(`${name}: the hint covers no button and stays in the picture`, options, async () => {
    const tab = await page.open(size);
    await answerOnDay(tab, 2);
    const { hint, others } = await tab.run(`(() => {
      const boxOf = (node) => { const { left, right, top, bottom } = node.getBoundingClientRect(); return { left, right, top, bottom }; };
      const nodes = [...document.querySelectorAll('.stage > button, #bubble, #toast')].filter((node) => node.offsetParent !== null);
      return { hint: boxOf(${HINT}), others: nodes.map(boxOf) };
    })()`);
    assert.ok(hint.left >= 0 && hint.right <= size.width && hint.bottom <= size.height);
    others.forEach((other) => {
      const isApart = hint.right <= other.left || other.right <= hint.left || hint.bottom <= other.top || other.bottom <= hint.top;
      assert.ok(isApart, JSON.stringify([hint, other]));
    });
  });
}
