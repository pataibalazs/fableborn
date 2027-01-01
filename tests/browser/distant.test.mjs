// The whole way: the real page, the real server and a real database. The page shows what the server counts, and whatever goes wrong on
// the way between them, no answer counts twice and none gets lost.
import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, test } from 'node:test';
import { gunzipSync, gzipSync } from 'node:zlib';
import { CHROME, openBrowser, pause } from './browser.mjs';
import { startWholeSite } from './whole-site.mjs';

const options = { skip: CHROME ? false : 'no Chrome on this computer' };
const IS_ASKING = "typeof game === 'object' && game.state === 'asking' && typeof PANEL_SCRIPTS === 'object'";
// The clock of the game runs as fast as the computer can, and in between the server answers.
const HELP = `
  var breathe = () => new Promise((resolve) => { setTimeout(resolve, 0); });
  var goTo = async (...states) => {
    for (let i = 0; i < 6000 && !states.includes(game.state); i += 1) {
      if (game.state === 'news') game.skipNews();
      if (game.state === 'announcing') game.goOn();
      if (game.state === 'reacting' && game.reactionLeft === Infinity) game.hurry();
      if (['sending', 'night'].includes(game.state)) await breathe();
      places.update(1 / 10);
    }
    if (!states.includes(game.state)) throw new Error('waited in vain for ' + states + ' in ' + game.state);
    return game.state;
  };
  var sayAll = () => { while (game.state === 'asking' && game.bubble.hasMore) game.goOn(); };
  var buttonsToGuess = () => game.bubble.guessButtons.filter((button) => !button.hidden).length; // he can offer two or three
  // Presses what a king would press. The number is his mood.
  var takeTurn = async (roll) => {
    const state = await goTo('asking', 'summary');
    if (state === 'summary') { game.goToSleep(); await goTo('asking'); return 'sleep'; }
    sayAll();
    const { request } = game.queue.first;
    const { canAccept, canRefuse } = game.choice;
    if (request.questions) { game.guess(roll % buttonsToGuess()); await goTo('asking', 'reacting'); return 'guess'; }
    if (request.third && roll % 3 === 0) { game.answerThird(); await goTo('reacting'); return 'third'; }
    const wantsYes = !canRefuse || (canAccept && roll % 4 !== 0);
    if (wantsYes && request.sells) {
      game.answer(true);
      game.bubble.counter.field.value = '1';
      game.bubble.counter.field.dispatchEvent(new Event('input', { bubbles: true }));
      game.answer(true);
      if (game.state === 'asking') game.bubble.counter.close(), game.answer(false);
      await goTo('reacting');
      return 'buy';
    }
    game.answer(wantsYes);
    if (conflictWindow.dialog.open) { conflictWindow.dialog.close(); conflictWindow.goOn(); }
    await goTo('reacting');
    return 'answer';
  };
  var seenNow = () => ({
    day: game.day, decisions: game.decisions, stock: stockBar.amounts(), turn: distantKingdom.messenger.turn,
    waiting: game.queue.visitors.slice(0, Math.min(3, game.decisionsWanted - game.decisions)).map(({ request }) => request.name),
    deals: audience.effects.missions.map(({ id }) => id),
  });`;
let browser;
let site;
let tab;
before(async () => { if (CHROME) browser = await openBrowser(); });
beforeEach(async () => {
  if (!CHROME) return;
  site = await startWholeSite();
  await beginOrdinary('Ada');
  tab = await openAs('Ada');
});
afterEach(async () => {
  if (!CHROME) return;
  await tab.close();
  await site.close();
});
after(() => browser?.close());

// The first guest is one who takes both a yes and a no. Chance decides who comes, so the kingdom begins again until it is so.
async function beginOrdinary(name) {
  const { cookie } = await site.signIn(name);
  const headers = { 'Content-Type': 'application/json', Origin: site.address, Cookie: cookie };
  const isOrdinary = ({ sells, third, questions, choice }) => !sells && !third && !questions && choice.canAccept && choice.canRefuse;
  for (let i = 0; i < 100; i += 1) {
    const response = await fetch(`${site.address}/api/turn`, { method: 'POST', headers, body: '{}' });
    const { view } = await response.json();
    if (isOrdinary(view.guest)) return;
    await site.database.postgres.exec('DELETE FROM kingdoms');
  }
  throw new Error('nobody ordinary has come');
}

async function openAs(name, page = null) {
  const opened = page ?? await browser.newPage();
  await opened.goTo(`${site.address}/api/auth/google?as=${name}`);
  await ready(opened);
  return opened;
}

async function ready(page = tab) {
  await page.until(IS_ASKING, 20);
  await page.run(HELP);
}

const serverRow = async () => (await site.database.postgres.query('SELECT turn FROM kingdoms')).rows[0];
const shownWords = (page = tab) => page.run("document.querySelector('.messenger-line.is-open')?.textContent ?? ''");

test('the page shows what the server counts, day after day, and the same after it was loaded again', options, async () => {
  const kinds = new Set();
  await site.database.postgres.exec('UPDATE kingdoms SET asks = -100000');
  for (let i = 1; i <= 130; i += 1) {
    kinds.add(await tab.run(`takeTurn(${i * 7})`));
    const isEvening = await tab.run('game.isDayOver');
    if (isEvening) await tab.run("goTo('summary')");
    const problem = await tab.run(`(() => {
      const { view } = audience;
      const amounts = JSON.stringify(stockBar.amounts());
      return amounts === JSON.stringify(view.stock) && game.day === view.day && game.decisions === view.decisions ? null : [amounts, view, game.state];
    })()`);
    assert.equal(problem, null, `turn ${i}`);
    if (i % 26 !== 0) continue;
    await tab.run("goTo('asking', 'summary')");
    const before = await tab.run('seenNow()');
    await tab.reload();
    await tab.until("typeof game === 'object' && ['asking', 'announcing', 'summary', 'news'].includes(game.state)", 20);
    await tab.run(HELP);
    await tab.run("goTo('asking', 'summary')");
    assert.deepEqual(await tab.run('seenNow()'), before);
  }
  assert.ok(['answer', 'sleep'].every((kind) => kinds.has(kind)), [...kinds].join());
  assert.ok(await tab.run('game.day') > 10);
  assert.deepEqual(tab.problems, []);
});

test('a deal that would end another one shows both, although the server does not say that it is a deal', options, async () => {
  await tab.run('sayAll()');
  await tab.run(`{
    const { view } = audience;
    const { first } = game.queue;
    Object.assign(view.guest, { rivals: ['sven-sweatson'], sells: undefined, questions: undefined, choice: { ...view.guest.choice, canAccept: true } });
    first.request = { ...first.request, id: 'telon-pusk', sells: undefined, questions: undefined, mission: undefined };
    game.answer(true);
  }`);
  const names = await tab.run("['.conflict-left', '.conflict-right'].map((side) => conflictWindow.dialog.querySelector(`${side} canvas + figcaption`).firstChild.textContent)");
  assert.deepEqual(names, ['Sven Sweatson', 'Telon Pusk']);
  assert.equal(await tab.run('conflictWindow.dialog.open'), true);
});

test('the page never asks who comes on a date', options, async () => {
  const asked = [];
  site.meddle = ({ path }) => { asked.push(path); return null; };
  await tab.reload();
  await ready();
  assert.ok(asked.includes('/api/turn'));
  assert.ok(!asked.some((path) => path.includes('plan')), asked.join());
});

test('while the answer is on its way the guest stands there and nothing can be pressed', options, async () => {
  site.meddle = ({ text }) => (text.includes('action') ? { delay: 900 } : null);
  await tab.run('sayAll()');
  await pause(900);
  await tab.click('#refuse');
  const waiting = await tab.run("[game.state, document.querySelector('.answers').classList.contains('is-given'), getComputedStyle(document.querySelector('.answers')).pointerEvents, game.queue.first.path.length]");
  assert.deepEqual(waiting, ['sending', true, 'none', 0]);
  await tab.press('a');
  await tab.press('d');
  await tab.until("game.state === 'reacting'");
  assert.equal(await tab.run('game.decisions'), 1);
  assert.equal(Number((await serverRow()).turn), 1);
});

test('an answer that gets lost on the way counts once, and the player reads what is going on', options, async () => {
  let lost = 0;
  site.meddle = ({ text }) => {
    if (!text.includes('action') || lost === 2) return null;
    lost += 1;
    return lost === 1 ? { isLost: true } : { status: 503 };
  };
  await tab.run('sayAll(); game.answer(false)');
  await tab.until("document.querySelector('.messenger-line.is-open') !== null");
  assert.equal(await shownWords(), 'No answer from the castle. We try again.');
  assert.equal(await tab.run('game.state'), 'sending');
  await tab.until("game.state === 'reacting'", 15);
  assert.equal(await shownWords(), '');
  assert.deepEqual(await tab.run('[game.day, game.decisions, distantKingdom.messenger.turn]'), [1, 1, 1]);
  assert.equal(Number((await serverRow()).turn), 1);
});

test('a night without an answer is only longer', options, async () => {
  for (let i = 1; await tab.run("goTo('asking', 'summary')") === 'asking'; i += 1) await tab.run(`takeTurn(${i})`);
  site.meddle = () => ({ status: 502 });
  await tab.run('game.goToSleep()');
  await tab.run('for (let i = 0; i < 100; i += 1) places.update(1 / 10)');
  await pause(300);
  assert.deepEqual(await tab.run('[game.state, game.day]'), ['night', 1]);
  site.meddle = () => null;
  await tab.until("game.state === 'morning' || game.day === 2", 15);
  await tab.run("goTo('asking')");
  assert.deepEqual(await tab.run('[game.day, game.decisions]'), [2, 0]);
});

test('two windows show the same kingdom, and the one that comes too late begins again', options, async () => {
  const other = await openAs('Ada');
  assert.deepEqual(await other.run('seenNow()'), await tab.run('seenNow()'));
  await other.run('takeTurn(4)');
  await other.run('takeTurn(4)');
  await tab.run('sayAll(); game.marker = true; game.answer(false)');
  await tab.until("typeof game === 'object' && !game.marker", 15);
  await ready();
  assert.deepEqual(await tab.run('seenNow().turn'), await other.run('seenNow().turn'));
  await other.close();
});

test('whatever is written into the console counts only until the page is loaded again', options, async () => {
  const before = await tab.run('seenNow()');
  await tab.run("stockBar.set({ gold: 1e9, bread: 1e9, wood: 1e9, people: 1e9, happiness: 100 }); game.day = 500; audience.view.stock.gold = 1e9; localStorage.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, day: 900, decisions: 1, stock: { gold: 1e9 } }))");
  await tab.run('sayAll(); game.answer(false)');
  await tab.until("game.state === 'reacting'");
  await tab.reload();
  await ready();
  const after = await tab.run('seenNow()');
  assert.deepEqual([after.day, after.decisions, after.turn], [1, 1, before.turn + 1]);
  assert.ok(after.stock.gold < 1000 && after.stock.people < 100, JSON.stringify(after.stock));
});

test('the game begins again on the server when the player wants it', options, async () => {
  await tab.run('takeTurn(1)');
  await tab.waitForLoad(() => tab.run('startOver.restart()'));
  await ready();
  assert.deepEqual(await tab.run('[game.day, game.decisions, album.metCount()]'), [1, 0, 0]);
});

test('until the new game is there nobody can answer the guest of the old one', options, async () => {
  await tab.run('takeTurn(1)');
  await tab.run("goTo('asking')");
  site.meddle = ({ text }) => (text.includes('restart') ? { delay: 1500 } : null);
  await tab.run('sayAll(); game.marker = true; startOver.restart()');
  await pause(300);
  assert.equal(await tab.run("document.querySelector('dialog[open]:modal') !== null && document.querySelector('dialog[open]:modal').matches('.gate-window')"), true);
  await tab.press('a');
  await tab.press('d');
  await tab.press('Escape');
  await tab.until("typeof game === 'object' && !game.marker", 15);
  await ready();
  assert.deepEqual(await tab.run('[game.day, game.decisions]'), [1, 0]);
});

test('a deal that the king ends is over on the paper at once, and on the server', options, async () => {
  await site.database.postgres.exec('UPDATE kingdoms SET asks = -100000');
  for (let i = 1; await tab.run('audience.effects.missions.filter(({ isStopping }) => !isStopping).length === 0'); i += 1) {
    assert.ok(i < 200, 'nobody came with a deal');
    await tab.run('takeTurn(1)');
  }
  await tab.run("goTo('asking', 'summary')");
  const id = await tab.run("audience.effects.missions.find(({ isStopping }) => !isStopping).id");
  await tab.run(`game.stopMission('${id}')`);
  assert.equal(await tab.run(`audience.effects.missionOf('${id}').isStopping`), true);
  await tab.until('distantKingdom.messenger.waiting === 0');
  await tab.reload();
  await tab.until("typeof game === 'object' && typeof PANEL_SCRIPTS === 'object'");
  assert.equal(await tab.run(`audience.effects.missionOf('${id}')?.isStopping ?? true`), true);
});

test('a deal that grows in its room has grown on the server, and costs the same there', options, async () => {
  const canSomebodyGrow = 'audience.effects.workingMissions.some(({ id }) => DEALS_WITH_LEVELS.includes(id))';
  await site.database.postgres.exec('UPDATE kingdoms SET asks = -100000');
  for (let i = 1; !await tab.run(canSomebodyGrow); i += 1) {
    assert.ok(i < 200, 'nobody came with a deal that has levels');
    await tab.run('takeTurn(1)');
  }
  const { rows } = await site.database.postgres.query('SELECT state FROM kingdoms');
  const unpacked = gunzipSync(rows[0].state);
  const state = JSON.parse(unpacked);
  Object.assign(state.stock, { gold: 900, wood: 400, people: 640, happiness: 60 });
  const packed = gzipSync(JSON.stringify(state));
  await site.database.postgres.query('UPDATE kingdoms SET state = $1', [packed]);
  await tab.reload();
  await ready();
  const id = await tab.run('audience.effects.workingMissions.find(({ id }) => DEALS_WITH_LEVELS.includes(id)).id');
  const seen = `[audience.effects.missionOf('${id}').level, stockBar.amountOf('gold'), stockBar.amountOf('wood')]`;
  await tab.click('#deals-button');
  await tab.until("places.now === 'deals'");
  await tab.click(`.deal-tile[data-deal="${id}"]`);
  await tab.click('.deal-grow');
  assert.deepEqual(await tab.run(seen), [2, 800, 350], 'at once');
  await tab.until('distantKingdom.messenger.waiting === 0');
  assert.deepEqual(await tab.run(seen), [2, 800, 350], 'and after the answer');
  await tab.reload();
  await ready();
  assert.deepEqual(await tab.run(seen), [2, 800, 350], 'and after loading again');
  assert.deepEqual(tab.problems, []);
});

test('a session that ends in the middle of the game is told, and after the sign-in the same guest stands there', options, async () => {
  await tab.run('takeTurn(1)');
  const before = await tab.run("goTo('asking').then(() => seenNow())");
  const { token } = await site.signIn('Ada');
  const putCookie = (value) => tab.send('Network.setCookie', { name: 'try-player', value, url: `${site.address}/`, httpOnly: true });
  await putCookie('nobody');
  await tab.run('{ takeTurn(1).catch(() => {}); }'); // no answer comes, and then the page begins again
  await tab.until("document.querySelector('#gate-title').textContent === 'You were signed out' && document.querySelector('.gate-window').open");
  assert.equal(Number((await serverRow()).turn), before.turn, 'nothing has happened without a sign-in');
  await putCookie(token);
  await tab.waitForLoad(() => tab.run("document.querySelector('.gate-window .answer').click()"));
  await ready();
  assert.deepEqual(await tab.run('seenNow()'), before);
});

test('the marks of new faces are gone on every device once the book was open', options, async () => {
  await tab.run('takeTurn(1)');
  assert.equal(await tab.run('album.hasNews'), true);
  await tab.run("albumWindow.open(); document.querySelectorAll('.album-tab').forEach((page) => page.click()); albumWindow.dialog.close()");
  await tab.until('!album.hasNews && distantKingdom.messenger.waiting === 0');
  await tab.reload();
  await ready();
  assert.equal(await tab.run('album.hasNews'), false);
});

test('whoever deletes the account leaves nothing on the server, and whoever signs out finds everything again', options, async () => {
  await tab.run('takeTurn(1)');
  const before = await tab.run('seenNow().turn');
  await tab.run("document.querySelector('#account').click()");
  await tab.waitForLoad(() => tab.run("[...document.querySelectorAll('.account-window .answer')].find((button) => button.textContent.includes('Sign out')).click()"));
  await tab.until("document.querySelector('#gate-title').textContent === 'The throne is yours'");
  await openAs('Ada', tab);
  assert.equal(await tab.run('seenNow().turn'), before);
  await tab.run('window.leaving = true; globalThis.setTimeout = ((real) => (run) => real(run, 0))(setTimeout)');
  await tab.waitForLoad(() => tab.run(`(async () => {
    const press = (words) => [...document.querySelectorAll('.account-window button')].find((button) => button.textContent.includes(words)).click();
    const wait = () => new Promise((resolve) => { requestAnimationFrame(() => requestAnimationFrame(resolve)); });
    document.querySelector('#account').click();
    press('Delete my account');
    await wait();
    press('Delete it');
    for (let i = 0; i < 200 && !document.querySelector('.account-window').textContent.includes('is deleted'); i += 1) await wait();
    press('Close');
  })()`));
  const { rows } = await site.database.postgres.query('SELECT 1 FROM kingdoms');
  assert.equal(rows.length, 0);
  assert.deepEqual(tab.problems, []);
});

test('nobody plays before the gate, and whoever has just named the kingdom plays on the server', options, async () => {
  const page = await browser.newPage();
  await page.goTo(`${site.address}/play`);
  await page.until("document.querySelector('#gate-title').textContent === 'The throne is yours'");
  const { token } = await site.signIn('Zoe', { kingdomName: null });
  const { host } = new URL(site.address);
  await page.send('Network.setCookie', { name: 'try-player', value: token, url: `http://${host}/`, httpOnly: true });
  await page.reload();
  await page.until("document.querySelector('.name-field') !== null");
  await page.run("document.querySelector('.name-field').value = 'Zoeland'; document.querySelector('.gate-form').requestSubmit()");
  await page.until("typeof distantKingdom === 'object' && distantKingdom !== null && typeof game === 'object'", 20);
  assert.equal(await page.run('game.constructor.name'), 'DistantGame');
  await page.close();
});

test('a kingdom of the first game that cannot be read is told, and a new one begins only when the player wants it', options, async () => {
  const { cookie, user } = await site.signIn('Old');
  assert.ok(cookie);
  await site.database.call('write_save', { player: user.id, new_kingdom: { version: 2, day: 9 }, new_saved_at: 5, base_saved_at: null });
  const page = await browser.newPage();
  await page.goTo(`${site.address}/api/auth/google?as=Old`);
  await page.until("document.querySelector('#gate-title').textContent === 'Your kingdom does not open'");
  await page.run("[...document.querySelectorAll('.gate-window .answer')].at(-1).click()");
  await page.until(IS_ASKING, 20);
  assert.equal(await page.run('game.day'), 1);
  await page.close();
});

// ---- the admin panel, where the server makes the changes
const panelKey = (name) => `.admin-panel [data-key="${name}"]`;
async function openPanelAs(name) {
  await openAs(name, tab);
  await tab.run('openAdminPanel()');
  await tab.until("document.querySelector('.admin-panel')?.open");
}

test('an admin changes his kingdom on the server, plays on with it and puts it back', options, async () => {
  await openPanelAs('Admin');
  const before = await tab.run('({ gold: stockBar.amountOf("gold"), day: game.day, queue: audience.view.queue })');
  await tab.click(panelKey('gold+1000'));
  await tab.until("AdminPanel.only.kingdom.amounts().gold === 1150 && !AdminPanel.only.isBusy");
  await tab.click(panelKey('day+7'));
  await tab.until('AdminPanel.only.kingdom.day === 8 && !AdminPanel.only.isBusy');
  await tab.click('[data-panel-page=guests]');
  await tab.click(panelKey('guest-henny-penny'));
  await tab.click(panelKey('visit-henny-penny-1'));
  await tab.until("document.querySelector('.panel-next').textContent.includes('Henny Penny')");
  await tab.click('[data-panel-page=faces]');
  await tab.click(panelKey('animals-all'));
  await tab.until("album.membersOf('animals').every(({ id }) => album.faceOf(id) !== null)");
  await tab.waitForLoad(() => tab.click('#panel-close'));
  await ready();
  assert.deepEqual(await tab.run('[game.day, stockBar.amountOf("gold"), game.queue.visitors[1].request.id]'), [8, 1150, 'henny-penny']);
  await tab.run('takeTurn(3)');
  await tab.run("goTo('asking')");
  assert.equal(await tab.run('game.queue.first.request.id'), 'henny-penny');
  await tab.run('openAdminPanel()');
  await tab.until("document.querySelector('.admin-panel')?.open");
  await tab.click(panelKey('back'));
  await tab.until('performance.now() - AdminPanel.only.askedAt > 450');
  await tab.waitForLoad(() => tab.click(panelKey('back')));
  await ready();
  assert.deepEqual(await tab.run('({ gold: stockBar.amountOf("gold"), day: game.day, queue: audience.view.queue })'), before);
  assert.deepEqual(tab.problems, []);
});

test('a player who opens the panel from the console gets nothing from the server', options, async () => {
  const answers = await tab.run(`(async () => {
    const send = (body) => askServer('/api/admin/kingdom', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const looked = await send({});
    const changed = await send({ turn: 0, commands: [['setGood', 'gold', 99999]] });
    await openAdminPanel();
    return [looked.status, changed.status, Boolean(document.querySelector('.admin-panel').open)];
  })()`);
  assert.deepEqual(answers, [403, 403, false]);
  assert.equal(Number((await serverRow()).turn), 0);
});
