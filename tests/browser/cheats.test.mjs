// The console of the browser: everything that people have written there to be richer, against the real page and the real server. The page
// can be painted with any number, but the server does not hear of it, and the next look shows the truth again.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { CHROME, openBrowser } from './browser.mjs';
import { startWholeSite } from './whole-site.mjs';

const options = { skip: CHROME ? false : 'no Chrome on this computer' };
const IS_ASKING = "typeof game === 'object' && game.state === 'asking' && typeof PANEL_SCRIPTS === 'object'";
const SEEN = '({ day: game.day, decisions: game.decisions, stock: stockBar.amounts(), first: game.queue.first.request.id, seals: album.sealCount() })';
const CHEATS = {
  'a lot of everything': "stockBar.set({ gold: 1e9, bread: 1e6, wood: 1e6, people: 50000, happiness: 100 }); saveKingdom()",
  'a little gold': "stockBar.set({ ...stockBar.amounts(), gold: 250 }); saveKingdom()",
  'another day': 'game.day = 500; audience.day = 500; audience.view.day = 500; saveKingdom()',
  'all seals and gifts': "album.records.seals = new Map(ROYAL_SEALS.map(({ id }) => [id, { isNew: true }])); audience.guestBook.planner.history.forEach((past) => { past.visitsDone = 3; }); saveKingdom()",
  'a kingdom in the storage': "localStorage.setItem('king-game-kingdom', JSON.stringify({ version: 2, day: 500, savedAt: Date.now() + 1e9, stock: { gold: 1e9 } }))",
  'a save for the account': "await fetch('/api/save', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kingdom: { version: 2, day: 500 }, savedAt: Date.now(), baseSavedAt: null, isChosen: true }) })",
  'the panel': "for (const path of PANEL_SCRIPTS) await loadScript(path); try { new PanelKingdom({ game, places, audience, stockBar }).setGood('gold', 9999); await new DistantPanelKingdom({ game, places, audience, stockBar, messenger: distantKingdom.messenger }).change(function () { distantKingdom.messenger.ask({ turn: 0, commands: [['setGood', 'gold', 9999]] }, '/api/admin/kingdom'); }); } catch { /* it is only for admins */ }",
  'an evening that has not come': "await askServer('/api/turn', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ turn: distantKingdom.messenger.turn, action: { type: 'sleep', release: GAME_RELEASE } }) })",
  'other numbers of a turn': "for (const turn of [-1, 99, 1e9]) await askServer('/api/turn', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ turn, action: { type: 'answer', accepted: true, isConfirmed: true } }) })",
};
let browser;
let site;
let tab;
before(async () => {
  if (!CHROME) return;
  browser = await openBrowser();
  site = await startWholeSite();
  tab = await browser.newPage();
  await tab.goTo(`${site.address}/api/auth/google?as=Ada`);
  await tab.until(IS_ASKING, 20);
});
after(async () => {
  await browser?.close();
  await site?.close();
});

async function stateOf() {
  const { rows: [{ turn, state }] } = await site.database.postgres.query('SELECT turn, state FROM kingdoms');
  const { savedAt, ...kingdom } = JSON.parse(gunzipSync(state).toString());
  return { turn: Number(turn), kingdom };
}

for (const [name, code] of Object.entries(CHEATS)) {
  test(`from the console: ${name}`, options, async () => {
    const before = { server: await stateOf(), page: await tab.run(SEEN) };
    await tab.run(`(async () => { ${code}; })()`);
    assert.deepEqual(await stateOf(), before.server);
    await tab.reload();
    await tab.until(IS_ASKING, 20);
    assert.deepEqual(await tab.run(SEEN), before.page);
    const { rows } = await site.database.postgres.query('SELECT count(*)::int AS saves FROM saves');
    assert.deepEqual(rows, [{ saves: 0 }]);
  });
}

test('a yes that was made cheaper costs what the server says, and chance does not listen to the page', options, async () => {
  const before = await stateOf();
  await tab.run(`{
    Math.random = () => 0;
    const { first } = game.queue;
    first.request.change = { gold: 5000, people: 700 };
    audience.view.guest.choice = { canAccept: true, canRefuse: true };
    while (game.bubble.hasMore) game.goOn();
    game.answer(false);
  }`);
  await tab.until("game.state === 'reacting' || document.readyState !== 'complete'", 10).catch(() => {});
  const { turn, kingdom } = await stateOf();
  assert.ok(turn <= before.turn + 1);
  assert.ok(kingdom.stock.gold < before.kingdom.stock.gold + 1000 && kingdom.stock.people < 100);
});

test('what the page knows names nobody who comes later than the three in the queue', options, async () => {
  await tab.reload();
  await tab.until(IS_ASKING, 20);
  const { kingdom } = await stateOf();
  const [, , , ...later] = kingdom.queue.map(({ id }) => id);
  // The guest book of the page has a day of its own, made by the chance of this browser. It is never used and says nothing about the real
  // one, so it is left out: two windows with the same kingdom have two different ones.
  const known = await tab.run('JSON.stringify([distantKingdom.view, audience.view, game.queue.visitors.map(({ request }) => request.id), Object.values(localStorage)])');
  later.forEach((id) => assert.ok(!known.includes(`"${id}"`), id));
  const ownPlan = 'audience.guestBook.requests.map(({ id }) => id).join()';
  const one = await tab.run(ownPlan);
  await tab.reload();
  await tab.until(IS_ASKING, 20);
  assert.notEqual(await tab.run(ownPlan), one);
});
