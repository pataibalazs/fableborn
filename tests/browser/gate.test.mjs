// The window before the game, under a real name as on the live address: nobody plays without a sign-in and a named kingdom.
import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, test } from 'node:test';
import { CHROME, openBrowser, pause, startServer } from './browser.mjs';

const options = { skip: CHROME ? false : 'no Chrome on this computer' };
const SIZES = [{ width: 1400, height: 788 }, { width: 844, height: 390, dots: 2 }, { width: 390, height: 844, dots: 2 }, { width: 320, height: 568, dots: 2 }];
const GATE = '.gate-window';
const TITLE = `document.querySelector('#gate-title').textContent`;
const IS_SEEN = `document.querySelector('${GATE}').open && !document.querySelector('${GATE}').classList.contains('is-quiet')`;
const IS_PLAYING = `typeof game === 'object' && !document.querySelector('${GATE}').open && document.querySelector('#day').textContent !== ''`;
let browser;
let server;
let openTab = null;
let world; // what the server knows

function answerForMe(request, body) {
  if (world.isDown) return { status: 503, body: { error: 'x' }, delay: world.delay };
  if (request.method === 'PUT') {
    world.namings.push(body.kingdomName);
    if (body.kingdomName === 'Taken') return { status: 409, body: { error: 'x', trouble: 'kingdom_name_taken' } };
    if (body.kingdomName === '?!') return { status: 400, body: { error: 'A name has letters.' } };
    if (body.kingdomName === 'Too late') return { status: 401, body: { error: 'Nobody is signed in' } };
    world.user.kingdomName = body.kingdomName;
    return { body: { kingdomName: body.kingdomName } };
  }
  return { body: { loginReady: world.loginReady, user: world.user }, delay: world.delay };
}

function answerFor(request, body) {
  const { pathname } = new URL(request.url, 'http://localhost');
  if (pathname === '/api/me') return answerForMe(request, body);
  if (pathname === '/api/auth/google') {
    world.signIns += 1;
    return { body: { note: 'this is Google' } };
  }
  if (pathname === '/api/auth/logout') {
    world.user = null;
    return { body: { user: null } };
  }
  return { body: { guests: null } };
}

before(async () => {
  if (!CHROME) return;
  browser = await openBrowser();
});
beforeEach(async () => {
  if (!CHROME) return;
  world = { loginReady: true, user: null, isDown: false, delay: 0, namings: [], signIns: 0 };
  server = await startServer(answerFor);
});
afterEach(async () => {
  await openTab?.close();
  openTab = null;
  server?.close();
});
after(() => browser?.close());

const makeUser = (kingdomName) => ({ name: 'Realname', picture: null, isAdmin: false, kingdomName });

async function open({ size = SIZES[0], path = '/play', address = server.liveAddress, before: code = '' } = {}) {
  const tab = await browser.newPage({ ...size, before: code });
  openTab = tab;
  await tab.goTo(`${address}${path}`);
  return tab;
}
const words = (tab) => tab.run(`document.querySelector('${GATE}').innerText`);
const press = async (tab, selector = '.answer') => {
  await tab.run(`Promise.all(document.querySelector('${GATE}').getAnimations().map((motion) => motion.finished)).then(() => true)`);
  await tab.click(`${GATE} ${selector}`);
};

test('a stranger sees one window, and nothing behind it can be pressed', options, async () => {
  const tab = await open();
  await tab.until(IS_SEEN);
  assert.equal(await tab.run(TITLE), 'The throne is yours');
  assert.match(await words(tab), /Sign in with Google/);
  await tab.until("typeof game === 'object' && game.state === 'asking' && game.stateTime > 1", 30);
  // the button of the deals stands beside the window, where a click can only hit what lies behind it
  const { x, y, isInWindow } = await tab.run(`(() => {
    const { left, top, width, height } = document.querySelector('#deals-button').getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    const { left: windowLeft, right, top: windowTop, bottom } = document.querySelector('${GATE}').getBoundingClientRect();
    const isInWindow = x > windowLeft && x < right && y > windowTop && y < bottom;
    return { x, y, isInWindow };
  })()`);
  assert.equal(isInWindow, false);
  await tab.clickAt({ x, y });
  await pause(200);
  assert.deepEqual(await tab.run('[places.now, places.veil.isActive]'), ['hall', false]);
  await tab.press('a');
  await tab.press('d');
  await tab.press('Escape');
  await tab.press('Escape');
  await pause(200);
  assert.deepEqual(await tab.run('[game.state, game.decisions]'), ['asking', 0]);
  assert.equal(await tab.run(IS_SEEN), true, 'Escape does not help either');
  await press(tab);
  await tab.until("location.pathname === '/api/auth/google'");
  assert.equal(world.signIns, 1);
});

test('the language can be chosen in the window, before the sign-in and before the name', options, async () => {
  const tab = await open();
  await tab.until(IS_SEEN);
  assert.deepEqual(await tab.run(`[...document.querySelectorAll('${GATE} .languages button')].map((button) => button.getAttribute('aria-label'))`), ['English', 'Español', 'Magyar', 'Deutsch']);
  await press(tab, '.languages [aria-expanded]'); // the others come out
  await tab.waitForLoad(() => press(tab, '.languages [lang="hu"]'));
  await tab.until(`${TITLE} === 'Tiéd a trón' && ${IS_SEEN}`);
  assert.match(await words(tab), /Bejelentkezés Google-fiókkal/);
  world.user = makeUser(null);
  await tab.reload();
  await tab.until(`${TITLE} === 'Nevezd el a királyságodat'`);
  await press(tab, '.languages [aria-expanded]'); // the others come out
  await tab.waitForLoad(() => press(tab, '.languages [lang="de"]'));
  await tab.until(`${TITLE} === 'Gib deinem Königreich einen Namen'`);
});

test('no single request that is blocked opens the game', options, async () => {
  for (const blocked of ['*/api/me', '*src/account.js', '*src/day-plan.js', '*src/gate.js', '*src/window-parts.js', '*src/start.js', '*account.css']) {
    const tab = await browser.newPage(SIZES[0]);
    openTab = tab;
    await tab.send('Network.enable');
    await tab.send('Network.setBlockedURLs', { urls: [blocked] });
    await tab.goTo(`${server.liveAddress}/play`);
    await pause(2500);
    const canPlay = await tab.run("typeof game === 'object' && !document.querySelector('dialog[open]')");
    assert.equal(canPlay, false, blocked);
    await tab.close();
    openTab = null;
  }
});

test('while the server is thinking nothing can be pressed, and after a moment there are words', options, async () => {
  world.delay = 2500;
  const tab = await open();
  assert.equal(await tab.run(`document.querySelector('${GATE}').open`), true);
  await tab.until(IS_SEEN, 3);
  assert.equal(await tab.run(TITLE), 'One moment');
  await tab.until(`${TITLE} === 'The throne is yours'`);
});

test('whoever is signed in and has a name does not see the window at all', options, async () => {
  world.user = makeUser('Wanda');
  const code = `window.seen = []; document.addEventListener('animationstart', (event) => { if (event.target.matches('${GATE}')) seen.push(event.animationName); }, true);`;
  const tab = await open({ before: code });
  await tab.until(IS_PLAYING);
  await pause(1500);
  assert.deepEqual(await tab.run('seen'), []);
  await tab.until("!document.querySelector('#account').hidden");
});

test('without a server there is a clear sentence, and "Try again" goes on', options, async () => {
  world.isDown = true;
  const tab = await open();
  await tab.until(IS_SEEN);
  assert.match(await words(tab), /not possible right now/);
  await press(tab);
  await tab.until(`${TITLE} === 'The gate is stuck'`);
  Object.assign(world, { isDown: false, loginReady: false }); // Google is off
  await press(tab);
  await tab.until(`${TITLE} === 'The gate is stuck' && ${IS_SEEN}`);
  world.loginReady = true;
  await press(tab);
  await tab.until(`${TITLE} === 'The throne is yours'`);
  world.isDown = true;
  await press(tab);
  await tab.until(`${TITLE} === 'The gate is stuck'`);
  assert.equal(world.signIns, 0, 'nobody is sent to an address that does not answer');
});

test('a sign-in that failed is told once', options, async () => {
  const tab = await open({ path: '/play?login=failed' });
  await tab.until(IS_SEEN);
  assert.match(await words(tab), /That did not work/);
  assert.equal(await tab.run('location.search'), '');
});

test('the kingdom gets a name before the first guest gets an answer', options, async () => {
  world.user = makeUser(null);
  const tab = await open();
  await tab.until(`${TITLE} === 'Name your kingdom'`);
  assert.match(await words(tab), /Everybody can read this name in the ranking\. Do not use your real name\./);
  assert.equal(await tab.run(`document.querySelector('${GATE} input').value`), '', 'nothing is suggested');
  assert.equal((await words(tab)).includes('Realname'), false);
  assert.equal(await tab.run('document.activeElement.name'), 'kingdom');
  await tab.press('Escape');
  await tab.press('Escape');
  await press(tab, '.answer');
  assert.deepEqual(world.namings, [], 'not without a name');
  for (const [name, message] of [['Taken', /Another kingdom already has this name/], ['?!', /2 to 24 letters or numbers/], ['Too late', /Sign in again/]]) {
    await tab.run(`document.querySelector('${GATE} input').value = ''; document.querySelector('${GATE} input').focus()`);
    await tab.type(name);
    await tab.press('Enter');
    await tab.until(`document.querySelector('${GATE} .name-message').textContent.match(${message})`);
    assert.equal(await tab.run(`document.querySelector('${GATE} .name-message').classList.contains('is-trouble')`), true);
  }
  await tab.run(`document.querySelector('${GATE} input').value = ''`);
  await tab.type('Wandaland');
  await press(tab, '.answer');
  await tab.until(IS_PLAYING);
  assert.deepEqual(world.namings, ['Taken', '?!', 'Too late', 'Wandaland']);
});

test('the wrong account can be left before it has a name', options, async () => {
  world.user = makeUser(null);
  const tab = await open();
  await tab.until(`${TITLE} === 'Name your kingdom'`);
  await press(tab, 'footer button');
  await tab.until(`${TITLE} === 'The throne is yours'`);
});

test('the name stands in the account window and can be changed there', options, async () => {
  world.user = makeUser('Wanda');
  const tab = await open();
  await tab.until(`${IS_PLAYING} && !document.querySelector('#account').hidden`);
  await tab.click('#account');
  await tab.until("document.querySelector('.account-name h3').textContent === 'Wanda'");
  await tab.run('new Promise((resolve) => setTimeout(() => resolve(true), 500))');
  await tab.click('.account-name button');
  await tab.until(`${TITLE} === 'Another name for your kingdom'`);
  assert.equal(await tab.run(`document.querySelector('${GATE} .languages').offsetParent`), null, 'the languages stand in the settings now');
  await press(tab, '.answer.refuse');
  await tab.until("document.querySelector('.account-window').open");
  assert.deepEqual(world.namings, []);
  await pause(500);
  await tab.click('.account-name button');
  await tab.until(`document.querySelector('${GATE}').open`);
  await tab.run(`document.querySelector('${GATE} input').select()`);
  await tab.type('Tildaland');
  await press(tab, '.answer');
  await tab.until("document.querySelector('.account-name h3').textContent === 'Tildaland'");
  assert.deepEqual(world.namings, ['Tildaland']);
  await pause(500);
  await tab.waitForLoad(() => tab.click('.account-window .answer.refuse'));
  await tab.until(`${TITLE} === 'The throne is yours'`);
});

test('on a computer of one\'s own the game needs no server, and an account there no name', options, async () => {
  world.isDown = true;
  const alone = await open({ address: server.address });
  await alone.until(IS_PLAYING);
  await alone.close();
  Object.assign(world, { isDown: false, user: { name: 'Realname', picture: null, isAdmin: false } });
  const tab = await open({ address: server.address });
  await tab.until(IS_PLAYING);
});

test('the window fits every screen', options, async () => {
  const states = [{}, { isDown: true }, { user: makeUser(null) }];
  for (const size of SIZES) {
    for (const state of states) {
      Object.assign(world, { isDown: false, user: null }, state);
      const tab = await open({ size });
      await tab.until(IS_SEEN);
      await pause(400);
      const cut = await tab.run(`(() => {
        const parts = [document.querySelector('${GATE}'), ...document.querySelectorAll('${GATE} :is(h2, p, input, button, a)')];
        const isCut = ({ left, top, right, bottom }) => left < 0 || top < 0 || right > innerWidth || bottom > innerHeight;
        return parts.filter((part) => isCut(part.getBoundingClientRect())).map((part) => part.className || part.tagName);
      })()`);
      assert.deepEqual(cut, [], `${size.width} x ${size.height} ${JSON.stringify(state)}`);
      const isTooLong = await tab.run(`(() => { const box = document.querySelector('${GATE}'); return box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1; })()`);
      assert.equal(isTooLong, false);
      await tab.close();
      openTab = null;
    }
  }
});
