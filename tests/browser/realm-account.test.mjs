// An admin and those who come by themselves, and the helpers of these tests.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertNoProblems, options, useBrowser, whenReady } from './realm-page.mjs';

const USER = { name: 'Test Player', picture: null, isAdmin: false };

const answerForAdmin = (request) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  if (pathname === '/api/me') return { body: { loginReady: true, user: { ...USER, isAdmin: true } } };
  return { body: { guests: null } };
};
const page = useBrowser();

test('an admin calls a guest while the tax collector and the angry villagers wait, and nobody gets lost', options, async () => {
  page.answerFor = answerForAdmin;
  const tab = await page.open();
  await tab.run(`(async () => {
    for (const address of PANEL_SCRIPTS) {
      const script = document.createElement('script');
      const isLoaded = new Promise((resolve) => { script.onload = resolve; });
      script.src = address;
      document.head.append(script);
      await isLoaded;
    }
  })()`);
  await tab.run(`goTo('asking'); setStock({ gold: -300, bread: -20, wood: -20, people: 40, happiness: 0 }); finishDay(false); setStock({ gold: -300 }); game.goToSleep(); goTo('morning');`);
  await tab.run('{ window.panelKingdom = new PanelKingdom({ game, places, audience, stockBar }); true; }');
  const idsNow = () => tab.run('game.openRequests.map(({ id }) => id)');
  const before = await idsNow();
  assert.equal(before[0], 'tax-collector');
  const nextWords = await tab.run('panelKingdom.nextRequest.words');
  assert.doesNotMatch(nextWords, /[{}]/);

  const absent = await tab.run("[...audience.guestBook.guests.keys()].find((id) => !game.openRequests.some((request) => request.id === id) && !audience.guestBook.requests.some((request) => request.id === id))");
  await tab.run(`panelKingdom.change(() => panelKingdom.callNext('${absent}', 0))`);
  const withNewGuest = await idsNow();
  assert.deepEqual(withNewGuest.slice(0, 2), [absent, 'tax-collector']);
  assert.equal(withNewGuest.length, 6);
  assert.ok(withNewGuest.includes('angry-villagers'));

  const guestsNow = await tab.run('game.openRequests.map(({ id }) => id).filter((id) => audience.guestBook.guests.has(id))'); // without the baker, too
  const lastOne = guestsNow.at(-1);
  await tab.run(`panelKingdom.change(() => panelKingdom.callNext('${lastOne}', 0))`);
  const afterSwap = await idsNow();
  assert.equal(afterSwap[0], lastOne);
  assert.deepEqual([...afterSwap].sort(), [...withNewGuest].sort());

  const answered = await tab.run('finishDay(false)');
  assert.equal(answered.length, 7);
  assert.equal(answered.filter((id) => id === 'tax-collector').length, 1);
  assertNoProblems(tab);
});

test('the helpers of these tests can come twice into one page', options, async () => {
  const tab = await page.open();
  await whenReady(tab);
  assert.equal(await tab.run("goTo('asking')"), 'asking');
  const answered = await tab.run('finishDay(false)');
  assert.equal(answered.length, 7);
  assertNoProblems(tab);
});
