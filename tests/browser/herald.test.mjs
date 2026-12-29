// The herald: on the morning after something important he comes in before the first guest, says it, and the king has nothing to answer.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pause } from './browser.mjs';
import { assertNoProblems, options, pressKey, reopen, useBrowser } from './realm-page.mjs';

const page = useBrowser();
const BLOCKER = "{ days: 0, missed: 0, tried: 0, coming: 1, order: FIGHTER_IDS, fights: [] }";
const beginMorning = (tab) => tab.run(`goTo('asking'); finishDay(false); audience.late.running.blocker = ${BLOCKER};
  game.goToSleep(); goTo('announcing'); step(1 / 20); 0`);
const lookAtBubble = (tab) => tab.run(`({
  name: document.querySelector('.name-text').textContent,
  words: document.querySelector('.words').textContent.replaceAll(/\\s+/g, ' ').trim(),
  buttons: [...document.querySelectorAll('.bubble .answers button')].filter((button) => button.checkVisibility()).map((button) => button.id),
  inHall: game.queue.visitors.filter(({ x }) => x < VIEW.width).length,
  decisions: game.decisions,
})`);

test('he comes alone before the first guest, one key sends him away, and the day still has all its guests', options, async () => {
  const tab = await page.open();
  await beginMorning(tab);
  const { name, words, buttons, inHall, decisions } = await lookAtBubble(tab);
  assert.equal(name, 'The Herald');
  assert.match(words, /huge man stands on the road/);
  assert.deepEqual(buttons, ['continue']);
  assert.deepEqual([inHall, decisions], [0, 0]);
  if (process.env.PICTURES) {
    await tab.run('step(8); 0');
    await pause(1500);
    await tab.picture(`${process.env.PICTURES}/herald.png`);
  }
  await tab.run('step(8); 0');
  await tab.until("document.activeElement.closest('button') === null"); // the button of the evening loses the focus a moment later
  await pressKey(tab, ' ', 'Space', ' ');
  await tab.until("game.state !== 'announcing'");
  await tab.run("goTo('asking')");
  const after = await tab.run('({ first: game.queue.first.request.id, left: game.queue.guestsLeft, wanted: game.decisionsWanted, decisions: game.decisions })');
  assert.notEqual(after.first, 'herald');
  assert.deepEqual([after.left, after.decisions], [after.wanted, 0]);
  assertNoProblems(tab);
});

test('the A key gives him no answer, and after the first guest he does not come again', options, async () => {
  const tab = await page.open();
  await beginMorning(tab);
  await tab.run('step(8); 0');
  await pressKey(tab, 'a', 'KeyA');
  assert.deepEqual(await tab.run('[game.state, game.decisions]'), ['announcing', 0]);
  await tab.run("game.goOn(); goTo('asking'); game.decide(false); goTo('reacting'); goTo('asking'); 0");
  await reopen(tab);
  await tab.run("goTo('asking', 'announcing')");
  assert.deepEqual(await tab.run('[game.state, game.decisions]'), ['asking', 1]);
  assertNoProblems(tab);
});

test('when the page is opened again in the morning, he says it again', options, async () => {
  const tab = await page.open();
  await beginMorning(tab);
  await reopen(tab);
  await tab.run("goTo('asking', 'announcing')");
  assert.equal(await tab.run('game.state'), 'announcing');
  assertNoProblems(tab);
});

test('when two things have happened he says one after the other', options, async () => {
  const tab = await page.open();
  await tab.run(`goTo('asking'); finishDay(false); audience.late.running.blocker = ${BLOCKER}; audience.late.running.roaches = { isNew: true };
    game.goToSleep(); goTo('announcing'); step(8); 0`);
  const first = await lookAtBubble(tab);
  await tab.run('game.goOn(); step(8); 0');
  const second = await lookAtBubble(tab);
  assert.match(first.words, /huge man stands on the road/);
  assert.match(second.words, /roaches in your storeroom/);
  assert.deepEqual([first.buttons, second.buttons], [['continue'], ['continue']]);
  await tab.run('game.goOn(); 0');
  await tab.until("game.state !== 'announcing'");
  assertNoProblems(tab);
});
