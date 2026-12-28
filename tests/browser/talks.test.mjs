// The conversations in the real page, see src/quests/talks.js. They are switched on here only.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertNoProblems, options, useBrowser } from './realm-page.mjs';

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
