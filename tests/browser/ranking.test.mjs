// The page of the ranking, with a server that is played here.
import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, test } from 'node:test';
import { CHROME, openBrowser, startServer } from './browser.mjs';

const options = { skip: CHROME ? false : 'no Chrome on this computer' };
const SIZES = [{ width: 1400, height: 788 }, { width: 844, height: 390, dots: 2 }, { width: 390, height: 844, dots: 2 }, { width: 320, height: 568, dots: 2 }];
const ROW = '.ranking-row';
const EVIL_NAME = '<img src=x>';
const NAMES = ['Marci', 'hencat', EVIL_NAME, 'Queen of the Potatoe', 'zsófi', 'Kovi', 'Tilda', 'Lotte', 'Mr. Pip', 'Ben'];
let browser;
let server;
let openTab = null;
let world; // what the server knows

// Ten on the first page, and the own kingdom alone on the second one.
function pageOf(key, page) {
  if (world.isEmpty) return { entries: [], hasMore: false, own: null };
  const isGold = key === 'gold';
  const entries = NAMES.map((name, i) => ({ place: i + 1, name, amount: isGold ? 1234567 - i : 300 - i, day: 40 - i, isMine: false }));
  const shown = entries.filter(({ name }) => !world.hidden.includes(name));
  const wanda = { place: 27, name: 'Wanda', amount: isGold ? -150 : 12, day: 2, isMine: world.user !== null };
  const own = wanda.isMine && world.name !== null ? { place: 27, page: 2 } : null;
  return { entries: page === 1 ? shown : [wanda], hasMore: page === 1, own };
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
  const { name, isHidden, trouble } = world;
  const mine = isPersonal ? { name, isHidden, trouble } : null;
  const hidden = isPersonal && world.user.isAdmin ? world.hidden : null;
  const page = Number(searchParams.get('page'));
  const lists = { people: pageOf('people', page), gold: pageOf('gold', page) };
  return { body: { page, ...lists, mine, hidden } };
}

before(async () => {
  if (!CHROME) return;
  browser = await openBrowser();
  server = await startServer(answerFor);
});
beforeEach(() => {
  const user = { name: 'Realname', picture: null, isAdmin: false };
  world = { meStatus: 200, loginReady: true, user, name: 'Wanda', isHidden: false, trouble: null, hidden: [], changes: [], isDown: false, isEmpty: false };
});
afterEach(async () => {
  await openTab?.send('Page.close').catch(() => {}); // a test may have closed it already
  openTab = null;
});
after(async () => {
  await browser?.close();
  server?.close();
});

async function openRanking(size = SIZES[0], path = '/ranking') {
  const tab = await browser.newPage(size);
  openTab = tab;
  await tab.goTo(`${server.address}${path}`);
  await tab.until("document.querySelector('#ranking-words').textContent !== 'Counting...'");
  return tab;
}

const textOf = (tab, selector) => tab.run(`document.querySelector('${selector}').textContent`);
const countOf = (tab, selector) => tab.run(`document.querySelectorAll('${selector}').length`);
const isHiddenIn = (tab, selector) => tab.run(`document.querySelector('${selector}').hidden`);

test('a visitor sees both rankings', options, async () => {
  world.user = null;
  const tab = await openRanking();
  assert.equal(await countOf(tab, ROW), 10);
  assert.equal(await textOf(tab, `${ROW}:nth-child(3) .ranking-name`), EVIL_NAME, 'a name is only text');
  assert.equal(await countOf(tab, `${ROW} img`), 0);
  assert.deepEqual([await textOf(tab, `${ROW} .ranking-amount`), await textOf(tab, `${ROW} .ranking-day`)], ['300', 'Day 40']);
  await tab.click('[data-ranking="gold"]');
  await tab.until(`document.querySelector('${ROW} .ranking-amount').textContent === '1,234,567'`);
  assert.equal(await isHiddenIn(tab, '#ranking-foot'), true);
  const problems = tab.problems.filter((problem) => !problem.includes('favicon.ico'));
  assert.deepEqual(problems, []);
});

test('the other pages, the way to the own place, and the arrows of the browser', options, async () => {
  const tab = await openRanking();
  const turns = () => tab.run("[...document.querySelectorAll('#ranking-pager button')].map((button) => button.textContent)");
  const isOnOwnPage = `document.querySelector('${ROW}.is-mine .ranking-place')?.textContent === '27'`;
  assert.deepEqual(await turns(), ['My place', 'Next']);
  await tab.click('.is-own');
  await tab.until(isOnOwnPage);
  assert.deepEqual(await turns(), ['Previous']);
  assert.equal(await tab.run('location.search'), '?by=people&page=2');
  await tab.run('history.back()');
  await tab.until(`document.querySelectorAll('${ROW}').length === 10`);
  await tab.click('.is-next');
  await tab.until(isOnOwnPage);
  await tab.goTo(`${server.address}/ranking?by=gold&page=2`);
  await tab.until(isOnOwnPage);
  assert.equal(await textOf(tab, '.is-mine .is-below'), '\u2212150', 'debts are shown as they are');
});

test('whoever is not ranked is told why in one line', options, async () => {
  Object.assign(world, { trouble: 'marked', name: null });
  const marked = await openRanking();
  assert.equal(await textOf(marked, '#ranking-foot'), 'This kingdom was changed by an admin, so it is not ranked.');
  await marked.send('Page.close');
  world.isHidden = true;
  const hidden = await openRanking();
  assert.match(await textOf(hidden, '#ranking-foot'), /^An admin has taken/);
});

test('an admin hides an entry and shows it again', options, async () => {
  world.user.isAdmin = true;
  const tab = await openRanking();
  await tab.click(`${ROW}:nth-child(3) button`);
  await tab.until(`document.querySelectorAll('${ROW}').length === 9`);
  assert.deepEqual(world.changes, [['PATCH', { name: EVIL_NAME, isHidden: true }]]);
  await tab.click('#ranking-foot button');
  await tab.until(`document.querySelectorAll('${ROW}').length === 10`);
});

test('an empty list, and a server that fails', options, async () => {
  world.isEmpty = true;
  const empty = await openRanking();
  assert.equal(await textOf(empty, '#ranking-words'), 'Nobody is in the ranking yet.');
  await empty.send('Page.close');
  world.isDown = true;
  const failed = await openRanking();
  assert.match(await textOf(failed, '#ranking-words'), /^The ranking cannot be read/);
});

test('the button in the hall opens the ranking in the game, with the same lists and pages', options, async () => {
  for (const size of SIZES) {
    const tab = await browser.newPage(size);
    openTab = tab;
    await tab.goTo(`${server.address}/index.html?language=de`);
    await tab.until("!document.querySelector('#ranking-button').hidden");
    await tab.run("document.querySelector('#ranking-button').click()");
    await tab.until(`document.querySelectorAll('.ranking-window ${ROW}').length === 10`);
    const inWindow = '.ranking-window .ranking-';
    await tab.run(`document.querySelector('${inWindow}tab[data-ranking="gold"]').click()`);
    await tab.until(`document.querySelector('${inWindow}amount').textContent === '1.234.567'`);
    if (process.env.PICTURES) await tab.picture(`${process.env.PICTURES}/ranking-${size.width}.png`);
    const isOutside = `(() => { const { left, right, top, bottom } = document.querySelector('.ranking-window').getBoundingClientRect(); return left < 0 || top < 0 || right > innerWidth || bottom > innerHeight; })()`;
    const isTooWide = `[...document.querySelectorAll('${inWindow}tab, ${inWindow}turn, ${inWindow}row')].some((part) => part.scrollWidth > part.clientWidth + 1)`;
    assert.deepEqual(await tab.run(`[${isOutside}, ${isTooWide}]`), [false, false], `${size.width} x ${size.height}`);
    await tab.run(`document.querySelector('${inWindow}turn.is-own').click()`);
    await tab.until(`document.querySelector('.ranking-window ${ROW}.is-mine .ranking-place')?.textContent === '27'`);
    await tab.run("document.querySelector('.ranking-window .wardrobe-top .answer').click()");
    const after = await tab.run("[document.querySelector('.ranking-window').open, location.pathname]");
    assert.deepEqual(after, [false, '/index.html'], 'he is still in the game');
    await tab.send('Page.close');
    openTab = null;
  }
});

test('the page fits every window', options, async () => {
  for (const size of SIZES) {
    const tab = await openRanking(size, '/ranking?language=de');
    const isTooWide = "[...document.querySelectorAll('.ranking-tab, .ranking-turn, .ranking-row')].filter((part) => part.scrollWidth > part.clientWidth + 1).length";
    const answer = await tab.run(`[document.documentElement.scrollWidth - innerWidth, ${isTooWide}]`);
    assert.deepEqual(answer, [0, 0], `${size.width} x ${size.height}`);
    await tab.send('Page.close');
    openTab = null;
  }
});
