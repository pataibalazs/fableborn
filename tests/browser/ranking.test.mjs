// The window of the two rankings, with a server that is played here.
import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, test } from 'node:test';
import { CHROME, openBrowser, startServer } from './browser.mjs';
import { openWindow } from './windows.mjs';

const options = { skip: CHROME ? false : 'no Chrome on this computer' };
const SIZES = [{ width: 1400, height: 788 }, { width: 844, height: 390, dots: 2 }, { width: 390, height: 844, dots: 2 }, { width: 320, height: 568, dots: 2 }];
const BUTTON = '#ranking-button';
const WINDOW = '.ranking-window';
const EVIL_NAME = '<img src=x>';
const NAMES = ['Marci', 'hencat', EVIL_NAME, 'Queen of the Potatoe', 'zsófi', 'Kovi', 'Tilda', 'Lotte', 'Mr. Pip', 'Ben'];
let browser;
let server;
let openTab = null;
let world; // what the server knows

function entriesOf(key) {
  const isGold = key === 'gold';
  const entries = NAMES.map((name, i) => ({ place: i + 1, name, amount: isGold ? 1234567 - i : 300 - i, day: 40 - i, isMine: false }));
  const own = { place: 27, name: 'Wanda', amount: isGold ? -150 : 12, day: 2, isMine: true };
  const shown = entries.filter(({ name }) => !world.hidden.includes(name));
  const hasOwn = world.user !== null && world.name !== null;
  return hasOwn ? [...shown, own] : shown;
}

function changeRanking(method, body) {
  world.changes.push([method, body]);
  if (method === 'PATCH') world.hidden = body.isHidden ? [body.name] : [];
  return { body: {} };
}

function answerFor(request, body) {
  const { pathname, searchParams } = new URL(request.url, 'http://localhost');
  if (pathname === '/api/me') return { status: world.meStatus, body: { loginReady: world.loginReady, user: world.user } };
  if (pathname !== '/api/ranking') return { body: { guests: null } };
  if (request.method !== 'GET') return changeRanking(request.method, body);
  if (world.isDown) return { status: 500, body: { error: 'Something went wrong' } };
  const isPersonal = searchParams.has('me');
  const { name, isHidden, trouble, secondGame, firstGame } = world;
  const mine = isPersonal ? { name, isHidden, trouble } : null;
  const hidden = isPersonal && world.user.isAdmin ? world.hidden : null;
  const lists = world.isEmpty ? { people: [], gold: [] } : { people: entriesOf('people'), gold: entriesOf('gold') };
  return { body: { ...lists, secondGame, firstGame, mine, hidden } };
}

before(async () => {
  if (!CHROME) return;
  browser = await openBrowser();
  server = await startServer(answerFor);
});
beforeEach(() => {
  const user = { name: 'Realname', picture: null, isAdmin: false };
  world = { meStatus: 200, loginReady: true, user, name: 'Wanda', isHidden: false, trouble: null, secondGame: { people: [], gold: [] }, firstGame: { people: [], gold: [] }, hidden: [], changes: [], isDown: false, isEmpty: false };
});
afterEach(async () => {
  await openTab?.send('Page.close').catch(() => {}); // a test may have closed it already
  openTab = null;
});
after(async () => {
  await browser?.close();
  server?.close();
});

async function openGame(size = SIZES[0]) {
  const tab = await browser.newPage(size);
  openTab = tab;
  await tab.goTo(`${server.address}/index.html`);
  return tab;
}

async function openRanking(size) {
  const tab = await openGame(size);
  await tab.until(`!document.querySelector('${BUTTON}').hidden`);
  if (world.user) await tab.until("document.querySelector('#account').getAttribute('aria-label').startsWith('Signed in')");
  await openWindow(tab, BUTTON, WINDOW);
  await tab.until(`document.querySelector('${WINDOW} .ranking-words').textContent !== 'Counting...'`);
  return tab;
}

const textOf = (tab, selector) => tab.run(`document.querySelector('${WINDOW} ${selector}').textContent`);
const countOf = (tab, selector) => tab.run(`document.querySelectorAll('${WINDOW} ${selector}').length`);
const FOOT = '.ranking-foot';
const ROW = '.ranking-row';

test('a visitor on a computer of one\'s own sees both rankings', options, async () => {
  world.user = null;
  const tab = await openRanking();
  assert.equal(await countOf(tab, ROW), 10);
  assert.equal(await textOf(tab, `${ROW}:nth-child(3) .ranking-name`), EVIL_NAME, 'a name is only text');
  assert.equal(await countOf(tab, '.ranking-row img'), 0);
  assert.equal(await textOf(tab, `${ROW} .ranking-amount`), '300');
  assert.equal(await textOf(tab, `${ROW} .ranking-day`), 'Day 40');
  await tab.click(`${WINDOW} [data-ranking="gold"]`);
  assert.equal(await textOf(tab, `${ROW} .ranking-amount`), '1,234,567');
  assert.equal(await tab.run(`document.querySelector('${WINDOW} ${FOOT}').hidden`), true);
  const problems = tab.problems.filter((problem) => !problem.includes('favicon.ico'));
  assert.deepEqual(problems, []);
});

test('the own kingdom is in it by itself, and there is no way to join or to leave', options, async () => {
  const tab = await openRanking();
  assert.equal(await textOf(tab, '.is-mine.is-further-down .ranking-place'), '27');
  await tab.click(`${WINDOW} [data-ranking="gold"]`);
  assert.equal(await textOf(tab, '.is-mine .is-below'), '\u2212150', 'debts are shown as they are');
  assert.equal(await tab.run(`document.querySelector('${WINDOW} ${FOOT}').hidden`), true);
  assert.equal(await countOf(tab, 'input, form, .ranking-foot button'), 0);
  assert.deepEqual(world.changes, []);
});

test('whoever is not ranked is told why in one line', options, async () => {
  world.trouble = 'marked';
  const tab = await openRanking();
  assert.match(await textOf(tab, FOOT), /^This kingdom was changed with the admin panel, so it is not ranked\. A new kingdom will be\.$/);
  const later = [[{ trouble: 'old' }, /began in an earlier game/], [{ isHidden: true }, /^An admin has taken/]];
  for (const [change, words] of later) {
    Object.assign(world, change);
    await tab.run(`document.querySelector('${WINDOW}').close()`);
    await openWindow(tab, BUTTON, WINDOW);
    await tab.until(`document.querySelector('${WINDOW} ${FOOT}').textContent.match(${words})`);
  }
});

test('the rankings of the first game and of 2.0 can still be looked at, and nobody can change anything in them', options, async () => {
  const winner = { place: 1, name: 'Old King', amount: 777, day: 90, isMine: false };
  world.user.isAdmin = true;
  world.firstGame = { people: [winner], gold: [{ ...winner, amount: 55 }] };
  world.secondGame = { people: [{ ...winner, name: 'Second King' }], gold: [{ ...winner, name: 'Second King' }] };
  const MEMORY = '.ranking-memory button:not([hidden])';
  const tab = await openRanking();
  const ways = () => tab.run(`[...document.querySelectorAll('${WINDOW} ${MEMORY}')].map((button) => button.textContent)`);
  assert.deepEqual(await ways(), ['Ranking of 2.0', 'Ranking of the first game']);
  await tab.click(`${WINDOW} ${MEMORY}`);
  assert.equal(await textOf(tab, `${ROW} .ranking-name`), 'Second King');
  assert.match(await textOf(tab, FOOT), /^This is how 2\.0 ended/);
  assert.deepEqual(await ways(), ['Back to the ranking of now']);
  assert.equal(await tab.run('document.activeElement.textContent'), 'Back to the ranking of now');
  await tab.click(`${WINDOW} ${MEMORY}`);
  assert.equal(await tab.run('document.activeElement.textContent'), 'Ranking of 2.0');
  await tab.click(`${WINDOW} ${MEMORY} + button`);
  assert.deepEqual([await countOf(tab, ROW), await textOf(tab, `${ROW} .ranking-name`), await textOf(tab, `${ROW} .ranking-amount`)], [1, 'Old King', '777']);
  assert.match(await textOf(tab, FOOT), /^This is how the first game ended/);
  assert.equal(await countOf(tab, `${ROW} button`), 0);
  await tab.click(`${WINDOW} [data-ranking="gold"]`);
  assert.equal(await textOf(tab, `${ROW} .ranking-amount`), '55');
  await tab.click(`${WINDOW} ${MEMORY}`);
  assert.equal(await countOf(tab, ROW), 11);
});

test('an admin hides an entry and shows it again', options, async () => {
  world.user.isAdmin = true;
  world.name = null;
  const tab = await openRanking();
  await tab.click(`${WINDOW} ${ROW}:nth-child(3) button`);
  await tab.until(`document.querySelectorAll('${WINDOW} ${ROW}').length === 9`);
  assert.deepEqual(world.changes, [['PATCH', { name: EVIL_NAME, isHidden: true }]]);
  await tab.click(`${WINDOW} .ranking-hidden button`);
  await tab.until(`document.querySelectorAll('${WINDOW} ${ROW}').length === 10`);
});

test('an empty list, a server that fails, and no server at all', options, async () => {
  Object.assign(world, { isEmpty: true, name: null });
  const tab = await openRanking();
  assert.equal(await textOf(tab, '.ranking-words'), 'Nobody is in the ranking yet.');
  world.isDown = true;
  await tab.run(`document.querySelector('${WINDOW}').close()`);
  await openWindow(tab, BUTTON, WINDOW);
  await tab.until(`document.querySelector('${WINDOW} .ranking-words').textContent.startsWith('The ranking cannot be read')`);
  assert.equal(await tab.run(`document.querySelector('${WINDOW} ${FOOT}').hidden`), true);
  await tab.send('Page.close');
  world.meStatus = 404;
  const alone = await openGame();
  await alone.until("Boolean(game)");
  await new Promise((resolve) => { setTimeout(resolve, 500); });
  assert.equal(await alone.run(`document.querySelector('${BUTTON}').hidden`), true);
});

test('without accounts everybody can look', options, async () => {
  Object.assign(world, { loginReady: false, user: null });
  const tab = await openRanking();
  assert.equal(await countOf(tab, ROW), 10);
  assert.equal(await tab.run(`document.querySelector('${WINDOW} ${FOOT}').hidden`), true);
});

test('the button finds its place in every size, and the window fits', options, async () => {
  for (const size of SIZES) {
    world.trouble = 'marked';
    world.firstGame = { people: entriesOf('people'), gold: entriesOf('gold') };
    world.secondGame = world.firstGame;
    const tab = await openRanking(size);
    const troubles = await tab.run(`(() => {
      const nodes = [...document.querySelectorAll('.gear:not([hidden]), .day, .stock')];
      const boxes = nodes.map((node) => [node.id || node.className, node.getBoundingClientRect()]);
      const isOut = (box) => box.left < -1 || box.top < -1 || box.right > innerWidth + 1;
      const isOver = (one, other) => one.left < other.right - 1 && other.left < one.right - 1 && one.top < other.bottom - 1 && other.top < one.bottom - 1;
      const outside = boxes.filter(([, box]) => isOut(box)).map(([name]) => name);
      const crossing = boxes.flatMap(([name, box], i) => boxes.slice(i + 1).filter(([, other]) => isOver(box, other)).map(([other]) => name + ' over ' + other));
      const dialog = document.querySelector('${WINDOW}');
      const parts = [dialog, ...dialog.querySelectorAll('.wardrobe-top, .ranking-tabs, .ranking-foot, .ranking-memory, .answer')];
      const cut = parts.filter((part) => { const box = part.getBoundingClientRect(); return isOut(box) || box.bottom > innerHeight + 1; }).map((part) => part.className);
      return [...outside, ...crossing, ...cut];
    })()`);
    assert.deepEqual(troubles, [], `${size.width} x ${size.height}`);
    await tab.send('Page.close');
    openTab = null;
  }
});
