// Debts and happiness go to the account and come back on another device.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertNoProblems, options, useBrowser, whenReady } from './realm-page.mjs';

const USER = { name: 'Test Player', picture: null, isAdmin: false };
const DEBTS = { gold: -170, bread: -11, wood: -4, people: 52, happiness: 23 };

// An account of its own for every test.
function accountOf(user) {
  const account = { save: { kingdom: null, savedAt: null } };
  account.answerFor = (request, body) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    if (pathname === '/api/me') return { body: { loginReady: true, user } };
    if (pathname === '/api/save' && request.method === 'GET') return { body: account.save };
    const isOutdated = pathname === '/api/save' && body.baseSavedAt !== account.save.savedAt;
    if (isOutdated) return { status: 409, body: { error: 'x', ...account.save } }; // as write_save() does it
    if (pathname === '/api/save') {
      account.save = { kingdom: body.kingdom, savedAt: body.savedAt };
      return { body: { savedAt: body.savedAt } };
    }
    return { body: { guests: null } };
  };
  return account;
}
const page = useBrowser();

test('another device opens the kingdom with its debts and its happiness', options, async () => {
  const account = accountOf(USER);
  page.answerFor = account.answerFor;
  const first = await page.open();
  await first.run(`goTo('asking'); game.decide(true); step(3); setStock(${JSON.stringify(DEBTS)}); saveKingdom();`);
  await first.waitForLoad(() => first.send('Page.reload')); // the account looks at the save when the page opens
  await whenReady(first);
  const end = Date.now() + 15000;
  while (account.save.kingdom?.stock.gold !== DEBTS.gold && Date.now() < end) await new Promise((resolve) => { setTimeout(resolve, 100); });
  assert.deepEqual(account.save.kingdom?.stock, DEBTS);

  const second = await page.open();
  await second.until("typeof stockBar === 'object' && stockBar.amountOf('gold') === -170", 15);
  await whenReady(second);
  assert.deepEqual(await second.run('stockBar.amounts()'), DEBTS);
  assert.equal(await second.run('game.decisions'), 1);
  assertNoProblems(second);
});

test('an admin calls a guest while the tax collector and the angry villagers wait, and nobody gets lost', options, async () => {
  const account = accountOf({ ...USER, isAdmin: true });
  page.answerFor = account.answerFor;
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
  await tab.run(`goTo('asking'); setStock({ gold: -200, bread: -20, wood: -20, people: 40, happiness: 0 }); finishDay(false); setStock({ gold: -200 }); game.goToSleep(); goTo('morning');`);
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

  const lastOne = withNewGuest.findLast((id) => !['tax-collector', 'angry-villagers'].includes(id));
  await tab.run(`panelKingdom.change(() => panelKingdom.callNext('${lastOne}', 0))`);
  const afterSwap = await idsNow();
  assert.equal(afterSwap[0], lastOne);
  assert.deepEqual([...afterSwap].sort(), [...withNewGuest].sort());

  const answered = await tab.run('finishDay(false)');
  assert.equal(answered.length, 7);
  assert.equal(answered.filter((id) => id === 'tax-collector').length, 1);
  assertNoProblems(tab);
});

// A page that takes over the kingdom of the account loads again by itself, before or after its helpers were there.
test('the helpers of these tests can come twice into one page', options, async () => {
  const tab = await page.open();
  await whenReady(tab);
  assert.equal(await tab.run("goTo('asking')"), 'asking');
  const answered = await tab.run('finishDay(false)');
  assert.equal(answered.length, 7);
  assertNoProblems(tab);
});

// ---- a save of this browser that was damaged
const sleep = (milliseconds) => new Promise((resolve) => { setTimeout(resolve, milliseconds); });
const HAS_TWO = "[...document.querySelectorAll('dialog[open] h2')].some((title) => title.textContent === 'Two kingdoms')";
const DAMAGES = {
  cut: "localStorage.setItem(SAVE_KEY, localStorage.getItem(SAVE_KEY).slice(0, 500))",
  strange: 'localStorage.setItem(SAVE_KEY, JSON.stringify({ ...JSON.parse(localStorage.getItem(SAVE_KEY)), stock: {} }))',
  gone: 'localStorage.removeItem(SAVE_KEY)',
};

// Three days were played, and the account has them.
async function openSavedKingdom(account) {
  page.answerFor = account.answerFor;
  const tab = await page.open();
  await tab.run('finishDay(true); goOn(); finishDay(true); goOn(); saveKingdom();');
  await tab.waitForLoad(() => tab.send('Page.reload'));
  await whenReady(tab);
  const end = Date.now() + 15000;
  while (account.save.kingdom?.day !== 3 && Date.now() < end) await sleep(100);
  const { savedAt } = account.save; // the answer can have been lost while the page was loading again, then only "sentAt" has it
  const isKnown = `(({ base, sentAt }) => [base, sentAt].includes(${savedAt}))(JSON.parse(localStorage.getItem('king-game-account')) ?? {})`;
  await tab.until(isKnown, 15);
  return tab;
}

async function damage(tab, how) {
  await tab.run(`kingdomSave.isOff = true; ${DAMAGES[how]}; true`);
  await tab.waitForLoad(() => tab.send('Page.reload'));
}

for (const how of Object.keys(DAMAGES)) {
  test(`a save that is ${how} does not wipe out the kingdom of the account, but gets it back`, options, async () => {
    const account = accountOf(USER);
    const tab = await openSavedKingdom(account);
    const { stock } = account.save.kingdom;
    const knownFaces = Object.keys(account.save.kingdom.album ?? {}).length;
    await damage(tab, how);
    await tab.until("typeof game === 'object' && game.day === 3", 15);
    await whenReady(tab);
    assert.deepEqual(await tab.run('stockBar.amounts()'), stock);
    assert.equal(account.save.kingdom.day, 3);
    assert.equal(Object.keys(account.save.kingdom.album ?? {}).length, knownFaces);
    assert.deepEqual(await tab.run('album.pack()'), account.save.kingdom.album, 'the book of faces came back as well');
    assertNoProblems(tab);
  });
}

test('whoever has played on after such a damage without a connection is asked, and nothing is sent before', options, async () => {
  const account = accountOf(USER);
  const tab = await openSavedKingdom(account);
  const { answerFor } = account;
  page.answerFor = (request, body) => (request.url.startsWith('/api/save') ? { status: 503, body: { error: 'x' } } : answerFor(request, body));
  await damage(tab, 'gone');
  await whenReady(tab);
  await sleep(500);
  await tab.run("goTo('asking'); game.decide(!game.choice.canRefuse); step(3); saveKingdom();");
  page.answerFor = answerFor;
  await tab.run("Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange'))");
  await sleep(500);
  assert.equal(account.save.kingdom.day, 3, 'not while leaving');
  await tab.run("window.realNow = Date.now; Date.now = () => realNow() + 20000; window.dispatchEvent(new Event('focus'))");
  await tab.until(HAS_TWO, 15);
  assert.equal(account.save.kingdom.day, 3);
});

test('"Start a new kingdom" still begins the kingdom of the account again', options, async () => {
  const account = accountOf(USER);
  const tab = await openSavedKingdom(account);
  await tab.waitForLoad(() => tab.run('setTimeout(() => { noteRestart(); kingdomSave.startOver(); }, 50); true'));
  await whenReady(tab);
  const end = Date.now() + 15000;
  while (account.save.kingdom.day !== 1 && Date.now() < end) await sleep(100);
  assert.deepEqual([account.save.kingdom.day, await tab.run('game.day')], [1, 1]);
});
