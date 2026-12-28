// The conversations in the real page, see src/quests/talks.js. They are switched on here only.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertNoProblems, options, useBrowser } from './realm-page.mjs';

const tools = useBrowser();

// Somebody stands before the king, and somebody else behind him.
const beginWith = (tab, { id, next, own }) => tab.run(`{
  goTo('asking');
  setStock({ gold: 2000, bread: 200, wood: 200, people: 60, happiness: 60 });
  Object.assign(audience.late.running, ${JSON.stringify(own)});
  const stories = Object.keys(${JSON.stringify(own)});
  ['${id}', '${next}'].forEach((visitorId, index) => {
    audience.late.expected[visitorId] = stories[index];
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
  await beginWith(tab, { id: 'late-noble', next: 'late-watchman', own: { noble: { rights: [], comesDay: 1 }, thief: { warnsDay: 1 } } });
  const nameNow = () => tab.run("document.querySelector('.name-text').textContent");
  const goOn = () => tab.run('game.goOn(); wholeBubble(); step(1)');
  assert.equal(await nameNow(), 'Lord Ferdinand the Grand');
  await goOn();
  assert.equal(await nameNow(), 'The Night Watchman');
  assert.equal(await isShown(tab, '#accept'), false);
  await goOn();
  assert.equal(await nameNow(), 'Lord Ferdinand the Grand');
  assert.equal(await isShown(tab, '#accept'), true);
  await assertNoProblems(tab);
});
