// The three kinds of conversations in the real page, see src/quests/talks.js. They are switched on here only.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertNoProblems, options, pressKey, useBrowser } from './realm-page.mjs';

const tools = useBrowser();

// Somebody stands before the king, and somebody else behind him.
const beginWith = (tab, { id, next, story, own }) => tab.run(`{
  goTo('asking');
  setStock({ gold: 2000, bread: 200, wood: 200, people: 60, happiness: 60 });
  audience.late.running['${story}'] = ${JSON.stringify(own)};
  ['${id}', '${next}'].forEach((visitorId, index) => {
    audience.late.expected[visitorId] = '${story}';
    const request = realmRequest({ id: visitorId });
    Object.assign(game.queue.visitors[index], { request, look: request.look });
  });
  game.startAsking();
  wholeBubble();
  step(1);
}`);
const isShown = (tab, selector) => tab.run(`document.querySelector('${selector}').offsetParent !== null`);
const loan = { id: 'late-loan', next: 'late-watchman', story: 'loan', own: { isHonest: true, visit: 0, comesDay: 1 } };

test('nobody can ask anything while the talks are off', options, async () => {
  const tab = await tools.open();
  await beginWith(tab, loan);
  assert.equal(await isShown(tab, '.king-asks'), false);
  await pressKey(tab, '1', 'Digit1', '1');
  assert.equal(await tab.run('game.state'), 'asking');
  await assertNoProblems(tab);
});

test('the king asks with a key, the price stays in sight, and it is no decision', options, async () => {
  const tab = await tools.open();
  await tab.run('TALK_FORMS.asks = true');
  await beginWith(tab, loan);
  const before = await tab.run('game.decisions');
  assert.equal(await isShown(tab, '.king-asks'), true);
  await pressKey(tab, '1', 'Digit1', '1');
  assert.match(await tab.run("document.querySelector('.words').textContent"), /My best horse/);
  assert.match(await tab.run("document.querySelector('.heard-note').textContent"), /400 gold now, 550 back/);
  assert.equal(await isShown(tab, '.king-asks'), false);
  assert.equal(await isShown(tab, '#accept'), true);
  assert.equal(await tab.run('game.decisions'), before);
  await tab.run('step(1); game.answer(true); step(1)');
  assert.equal(await tab.run('game.decisions'), before + 1);
  await assertNoProblems(tab);
});

test('whoever stands behind joins in under his own name', options, async () => {
  const tab = await tools.open();
  await tab.run('TALK_FORMS.queue = true');
  const own = { place: 'lake', rhyme: 'a / b', isRhymeKnown: false, bought: [] };
  await beginWith(tab, { id: 'late-treasure-left', next: 'late-treasure-right', story: 'treasure', own });
  const nameNow = () => tab.run("document.querySelector('.name-text').textContent");
  const goOn = () => tab.run('game.goOn(); wholeBubble(); step(1)');
  assert.equal(await nameNow(), 'Monty Digwell');
  await goOn();
  assert.equal(await nameNow(), 'Wade Digwell');
  assert.equal(await isShown(tab, '#accept'), false);
  await goOn();
  assert.equal(await nameNow(), 'Monty Digwell');
  assert.equal(await isShown(tab, '#accept'), true);
  await assertNoProblems(tab);
});
