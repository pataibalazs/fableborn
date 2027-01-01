// The front page in a real Chrome, under the rules of the real server: node --test tests/browser/front.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { gameFile } from '../load-game.mjs';
import { CHROME, openBrowser, startServer } from './browser.mjs';

const SIZES = [[1400, 788], [1920, 1000], [1280, 640], [1024, 700], [820, 1180], [844, 390], [390, 844], [360, 640]];
const SAVED_KEY = 'king-game-kingdom';
const skip = CHROME ? false : 'Chrome is not here';
let server;
let browser;

before(async () => {
  if (skip) return;
  server = await startServer();
  browser = await openBrowser();
});

after(async () => {
  await browser?.close();
  server?.close();
});

async function openFront(size = { width: 1400, height: 788 }) {
  const tab = await browser.newPage(size);
  await tab.goTo(`${server.address}/`);
  await tab.run('document.fonts.ready.then(() => true)');
  return tab;
}

const problemsOf = (tab) => tab.problems.filter((problem) => !problem.includes('/api/'));

test('an answer shows in the bubble what the guest says and what comes of it, and the same button brings the question back', { skip }, async () => {
  const tab = await openFront();
  const first = '#cases > li:first-child';
  await tab.run(`document.querySelector('${first}').scrollIntoView({ block: 'center' })`);
  const words = () => tab.run(`document.querySelector('${first}').innerText`);
  const height = () => tab.run(`document.querySelector('${first}').offsetHeight`);
  const heightBefore = await height();
  assert.match(await words(), /big box with 30 bananas/);
  assert.doesNotMatch(await words(), /eats bananas|lawyers/); // nothing is told before an answer
  await tab.click(`${first} [data-answer="yes"]`);
  assert.match(await words(), /eats bananas[^]*−15[^]*\+30[^]*−4/);
  assert.doesNotMatch(await words(), /big box with 30 bananas/);
  await tab.click(`${first} [data-answer="no"]`);
  assert.match(await words(), /lawyers[^]*You keep your gold/);
  assert.doesNotMatch(await words(), /eats bananas/);
  const pressed = await tab.run(`[...document.querySelectorAll('${first} button')].map((button) => button.getAttribute('aria-pressed'))`);
  assert.deepEqual(pressed, ['false', 'true']);
  assert.equal(await height(), heightBefore, 'nothing jumps');
  await tab.click(`${first} [data-answer="no"]`);
  assert.match(await words(), /big box with 30 bananas/);
  assert.deepEqual(problemsOf(tab), []);
  await tab.close();
});

test('the button at the throne starts the game', { skip }, async () => {
  const tab = await openFront();
  assert.equal(await tab.run("document.querySelector('.sit').innerText"), 'Play');
  await tab.click('.sit');
  await tab.until('typeof game !== "undefined" && game.state');
  assert.equal(await tab.run('location.pathname'), '/play');
  assert.deepEqual(problemsOf(tab), []);
  await tab.close();
});

test('kings who have played before go on where they stopped', { skip }, async () => {
  const text = readFileSync(gameFile('tests/old-saves.json'), 'utf8');
  const saves = Object.values(JSON.parse(text)); // real ones, made by earlier versions of the game
  assert.ok(saves.length > 0);
  for (const save of saves) {
    const { day, decisions, stock } = save;
    const isPlayed = day > 1 || decisions > 0; // an empty kingdom is left behind by everybody who only looks at /play
    const words = isPlayed ? `Back to day ${day}` : 'Play';
    const tab = await browser.newPage({ width: 1400, height: 788 });
    await tab.goTo(`${server.address}/privacy.html`); // the same storage, and no game that writes into it
    const saved = JSON.stringify(save);
    await tab.run(`localStorage.setItem('${SAVED_KEY}', ${JSON.stringify(saved)})`);
    await tab.goTo(`${server.address}/`);
    assert.equal(await tab.run("document.querySelector('.sit').innerText"), words);
    assert.equal(await tab.run("document.querySelector('a.last').innerText"), words);
    assert.equal(await tab.run(`localStorage.getItem('${SAVED_KEY}')`), saved); // the front page only reads
    await tab.click('.sit');
    await tab.until('typeof game !== "undefined" && game.state');
    const { day: dayNow, gold } = await tab.run('({ day: game.day, gold: stockBar.amounts().gold })');
    assert.equal(dayNow, day);
    assert.equal(gold, stock.gold);
    await tab.run('kingdomSave.isOff = true; localStorage.clear()');
    await tab.close();
  }
});

test('the way back into the kingdom is said in every language, and fits a phone', { skip }, async () => {
  const words = { en: 'Back to day 1250', es: 'Volver al día 1250', hu: 'Tovább: 1250. nap', de: 'Zurück zu Tag 1250' };
  const tab = await openFront({ width: 360, height: 640 });
  const saved = JSON.stringify({ version: 2, day: 1250 });
  await tab.run(`localStorage.setItem('${SAVED_KEY}', '${saved}')`);
  for (const [id, expected] of Object.entries(words)) {
    await tab.run(`localStorage.setItem('king-game-language', '${id}')`);
    await tab.reload();
    await tab.run('document.fonts.ready.then(() => true)');
    const shown = await tab.run("[...document.querySelectorAll('.sit, .last')].map((button) => button.innerText)");
    assert.deepEqual(shown, [expected, expected], id);
    const over = await tab.run('document.documentElement.scrollWidth - innerWidth');
    assert.ok(over <= 0, `${id} can be moved sideways by ${over}`);
  }
  await tab.run('localStorage.clear()');
  await tab.close();
});

test('something unreadable in the storage does no harm', { skip }, async () => {
  const tab = await openFront();
  for (const text of ['{', 'null', '{"version":1,"day":9}', '{"version":2}']) {
    await tab.run(`localStorage.setItem('${SAVED_KEY}', ${JSON.stringify(text)})`);
    await tab.reload();
    assert.equal(await tab.run("document.querySelector('.sit').innerText"), 'Play', text);
  }
  assert.deepEqual(problemsOf(tab), []);
  await tab.run('localStorage.clear()');
  await tab.close();
});

test('it fits every window, and the button is in the middle below the throne', { skip }, async () => {
  for (const [width, height] of SIZES) {
    const tab = await openFront({ width, height });
    const { over, off, isCrossed, isCut, below, gap } = await tab.run(`(() => {
      const boxOf = (selector) => document.querySelector(selector).getBoundingClientRect();
      const button = boxOf('.sit');
      const picture = boxOf('.picture');
      const head = boxOf('.head');
      const title = boxOf('h1 span');
      const over = document.documentElement.scrollWidth - innerWidth;
      const off = Math.abs((button.left + button.right) - (picture.left + picture.right)) / 2;
      const isCrossed = title.top < head.bottom - 20; // the box of these letters is higher than they are
      const night = boxOf('.night');
      const square = picture.height / 296;
      const steps = picture.bottom - 69 * square; // the last row of the throne in the picture
      const isPhone = Math.min(innerWidth, innerHeight) < 480;
      const isCut = isPhone && button.bottom > innerHeight;
      return { over, off, isCrossed, isCut, below: night.bottom - button.bottom, gap: button.top - steps };
    })()`);
    const name = `${width}x${height}`;
    assert.ok(over <= 0, `${name} can be moved sideways by ${over}`);
    assert.ok(off <= 1, `${name}: the button is ${off} beside the throne`);
    assert.equal(isCrossed, false, `${name}: the title runs into the links`);
    assert.ok(below >= (height < 460 ? 12 : 24), `${name}: only ${below} below the button`);
    assert.ok(gap >= 6, `${name}: the button is ${gap} from the steps`);
    assert.equal(isCut, false, `${name}: the button is cut off`);
    await tab.close();
  }
});

test('one flag stands at the top, and neither it nor the open flags cover the links, the title or the throne', { skip }, async () => {
  for (const [width, height] of [[1440, 900], [1200, 800], ...SIZES]) {
    const tab = await openFront({ width, height });
    for (const id of ['en', 'es', 'hu', 'de']) {
      await tab.run(`localStorage.setItem('king-game-language', '${id}')`);
      await tab.reload();
      await tab.run('document.fonts.ready.then(() => true)');
      const flags = () => tab.run("[...document.querySelectorAll('.languages button')].filter((button) => button.offsetWidth > 0).map(({ lang }) => lang)");
      const name = `${width}x${height} ${id}`;
      assert.deepEqual(await flags(), [id], name);
      await tab.click('.languages button');
      const shown = await flags();
      assert.deepEqual([...shown].sort(), ['de', 'en', 'es', 'hu'], name);
      const covered = await tab.run(`(() => {
        const boxes = [...document.querySelectorAll('.languages button')].map((button) => button.getBoundingClientRect());
        const others = [...document.querySelectorAll('.head a, .words p, .sit')].filter((node) => node.offsetWidth > 0);
        const meets = (one, other) => one.left < other.right && other.left < one.right && one.top < other.bottom && other.top < one.bottom;
        const covered = others.filter((node) => meets(boxes[0], node.getBoundingClientRect())).map((node) => node.textContent);
        const isOutside = boxes.some(({ left, right, top, bottom }) => left < 0 || top < 0 || right > innerWidth || bottom > innerHeight);
        return isOutside ? [...covered, 'outside'] : covered;
      })()`);
      assert.deepEqual(covered, [], name);
    }
    await tab.run('localStorage.clear()');
    await tab.close();
  }
});

test('the flags close with Escape and with a press beside them, and they can be used with the keyboard', { skip }, async () => {
  const tab = await openFront();
  const isOpen = () => tab.run("document.querySelector('.languages button').getAttribute('aria-expanded')");
  const pressEscape = () => tab.run("document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))");
  assert.equal(await isOpen(), 'false');
  await tab.click('.languages button');
  assert.equal(await isOpen(), 'true');
  await tab.run("document.querySelector('.other-languages button').focus()");
  await pressEscape();
  assert.equal(await isOpen(), 'false');
  assert.equal(await tab.run("document.activeElement === document.querySelector('.languages button')"), true);
  await tab.click('.languages button');
  await tab.click('h1');
  assert.equal(await isOpen(), 'false');
  await tab.click('.languages button');
  await tab.run("document.querySelector('.other-languages button').focus(); document.querySelector('.sit').focus()");
  assert.equal(await isOpen(), 'false', 'the keyboard has gone on');
  const names = await tab.run("[...document.querySelectorAll('.languages button')].map((button) => button.getAttribute('aria-label'))");
  assert.deepEqual(names, ['English', 'Español', 'Magyar', 'Deutsch']);
  await tab.close();
});

test('the chosen language goes along to the other pages, which can have another address', { skip }, async () => {
  const tab = await openFront();
  const LINKS = "[...document.querySelectorAll('a[href^=\"/\"]')].filter((link) => link.pathname !== '/').map((link) => link.search)";
  const before = await tab.run(LINKS);
  assert.ok(before.length > 5);
  assert.deepEqual([...new Set(before)], [''], 'nothing is chosen yet');
  await tab.run("localStorage.setItem('king-game-language', 'hu')");
  await tab.reload();
  await tab.run('document.fonts.ready.then(() => true)');
  assert.deepEqual([...new Set(await tab.run(LINKS))], ['?language=hu']);
});

test('nothing moves for those who want it calm', { skip }, async () => {
  const tab = await browser.newPage({ width: 1400, height: 788 });
  await tab.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await tab.goTo(`${server.address}/`);
  assert.equal(await tab.run('document.getAnimations().length'), 0);
  await tab.close();
});
