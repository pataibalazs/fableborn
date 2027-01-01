// What the king has done is saved at once, and a window that another one has left behind takes no answers.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pause } from './browser.mjs';
import { askFor, assertNoProblems, options, useBrowser, whenReady } from './realm-page.mjs';

const page = useBrowser();
const KEY = 'king-game-kingdom';
const SAVED = `JSON.parse(localStorage.getItem('${KEY}'))`;
const RICH = '{ gold: 3000, bread: 150, wood: 90, people: 120, happiness: 60 }';
const DARK_ONE = `{ const [visit] = audience.guestBook.guests.get('the-dark-one').visits;
  const request = audience.withRiddleOf(game.day, { ...visit, id: 'the-dark-one' });
  game.queue.first.request = request; }`;

// Everything in one piece of code, so no frame and no timer can save in between.
const savedAfter = (tab, act) => tab.run(`(() => { untilSave = 100; ${act}; const { day, decisions, today, riddle, effects, stock } = ${SAVED}; return { day, decisions, today, riddle, effects, stock }; })()`);

test('a yes, a no and the evening are saved at once', options, async () => {
  const tab = await page.open();
  await tab.run(`goTo('asking'); setStock(${RICH})`);
  const refused = await savedAfter(tab, 'game.decide(false)');
  assert.deepEqual([refused.decisions, refused.today.length, refused.today[0].accepted], [1, 1, false], 'with the answer itself');
  const accepted = await savedAfter(tab, "goTo('asking'); game.decide(true)");
  assert.deepEqual([accepted.decisions, accepted.today[1].accepted], [2, true]);
  const evening = await savedAfter(tab, "finishDay(false); goTo('summary')");
  assert.deepEqual([evening.effects.paidOn, evening.day], [1, 1]);
  assert.equal(evening.stock.gold, await tab.run('stockBar.amounts().gold'));
  const morning = await savedAfter(tab, 'goOn()');
  assert.deepEqual([morning.day, morning.decisions], [2, 0]);
  assertNoProblems(tab);
});

test('a guess is saved at once, whether it was right or wrong', options, async () => {
  const tab = await page.open();
  await tab.run(`goTo('asking'); setStock(${RICH})`);
  await tab.run(`${DARK_ONE} talkOver()`);
  const right = await savedAfter(tab, 'game.guess(audience.riddle.right[0])');
  assert.deepEqual([right.riddle.done, right.decisions], [1, 0]);
  const playsOn = await savedAfter(tab, 'talkOver(); game.guess(1)');
  assert.deepEqual([playsOn.riddle.done, playsOn.decisions], [2, 0]);
  const wrong = await savedAfter(tab, 'talkOver(); game.guess((audience.riddle.right[1] + 1) % 3)');
  assert.equal(wrong.decisions, 1);
  assertNoProblems(tab);
});

test('a window takes no answer when another one has played on: it begins again with that kingdom', options, async () => {
  const tab = await page.open();
  await askFor(tab, { gold: -1 }, { gold: 500, people: 50 });
  const playOnElsewhere = `{ saveKingdom(); const kingdom = ${SAVED}; localStorage.setItem('${KEY}', JSON.stringify({ ...kingdom, stock: { ...kingdom.stock, gold: 1234 } })); window.isOldPage = true; }`;
  await tab.run(playOnElsewhere);
  await tab.run("game.onAnswer = () => { localStorage.setItem('answered', 'yes'); }");
  await tab.click('#accept');
  await tab.until('window.isOldPage === undefined', 5);
  await whenReady(tab);
  assert.equal(await tab.run("localStorage.getItem('answered')"), null);
  assert.deepEqual(await tab.run('({ gold: stockBar.amounts().gold, decisions: game.decisions })'), { gold: 1234, decisions: 0 });
  await pause(100);
  assertNoProblems(tab);
});
