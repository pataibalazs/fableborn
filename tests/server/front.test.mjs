// The front page is at / and the game at /play. Both must have the same safety rules, and nothing may lead to nowhere.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { test } from 'node:test';
import { loadGame } from '../load-game.mjs';

const ROOT = new URL('../../', import.meta.url);
const OWN_ADDRESS = 'https://fableborn.vercel.app/';
const PAGES = ['front.html', 'index.html', 'admin.html', 'ideas.html', 'privacy.html', 'characters.html', 'news.html', 'rules.html'];
const ICONS = ['icons/king-32.png', 'icons/king.svg', 'icons/king-180.png'];
const readOwn = (path) => readFile(new URL(path, ROOT), 'utf8');
const settings = JSON.parse(await readOwn('vercel.json'));
const front = await readOwn('front.html');

function valuesOf(page, pattern) {
  const found = page.matchAll(pattern);
  return [...found].map(([, value]) => value);
}

// Width and height of a WebP without losses stand in its first bytes, one less than they are.
async function sizeOf(path) {
  const bytes = await readFile(new URL(path, ROOT));
  assert.equal(bytes.toString('latin1', 12, 16), 'VP8L', path);
  const bits = bytes.readUInt32LE(21);
  const width = (bits & 0x3fff) + 1;
  const height = ((bits >> 14) & 0x3fff) + 1;
  return { width, height };
}

test('/ shows the front page and /play the game', () => {
  const [, route, ...others] = settings.routes; // the first one leads away from the old address
  assert.deepEqual(others, []);
  assert.equal(route.dest, '/front.html');
  const pattern = new RegExp(route.src);
  assert.equal(pattern.test('/'), true);
  ['/play', '/index.html', '/api/me', '/privacy'].forEach((path) => assert.equal(pattern.test(path), false, path));
  const play = settings.rewrites.find(({ source }) => source === '/play');
  assert.equal(play.destination, '/index.html');
});

test('the front page has the same safety rules as every other address', () => {
  // A route comes before the list of headers, so it has to bring them itself.
  const forEverything = settings.headers.find(({ source }) => source === '/(.*)');
  const pairs = forEverything.headers.map(({ key, value }) => [key, value]);
  const expected = Object.fromEntries(pairs);
  assert.deepEqual(settings.routes[1].headers, expected);
});

test('the page obeys these rules: nothing is written into it, and nobody else is asked', () => {
  assert.doesNotMatch(front, /<style|\sstyle=|\son\w+=|javascript:/i);
  const scripts = valuesOf(front, /<script([^>]*)>/g);
  scripts.forEach((script) => assert.match(script, / src="(?:front|src\/languages)\//));
  const addresses = valuesOf(front, /(https?:[^"]*)/g);
  addresses.forEach((address) => assert.equal(address.startsWith(OWN_ADDRESS), true, address));
});

test('every file and every link of the front page is there', async () => {
  const files = valuesOf(front, /(?:src|href)="(?!\/|#|https?:)([^"]+)"/g);
  const styles = await readOwn('front/front.css');
  const inStyles = valuesOf(styles, /url\('([^']+)'\)/g).map((path) => new URL(path, 'file:///front/').pathname.slice(1));
  const shared = valuesOf(front, /og:image" content="([^"]+)"/g).map((address) => address.slice(OWN_ADDRESS.length));
  assert.equal(shared.length, 1);
  [...files, ...inStyles, ...shared].forEach((path) => assert.equal(existsSync(new URL(path, ROOT)), true, path));
  const known = ['/', ...settings.rewrites.map(({ source }) => source)];
  const links = valuesOf(front, /href="(\/[^"]*)"/g);
  links.forEach((link) => assert.equal(known.includes(link), true, link));
  const jumps = valuesOf(front, /href="#([^"]+)"/g);
  jumps.forEach((id) => assert.match(front, new RegExp(`id="${id}"`)));
});

test('the pictures have the size that is written in the page, and stay light', async () => {
  const pictures = front.matchAll(/src="(front\/pictures\/[^"]+\.webp)" width="(\d+)" height="(\d+)"/g);
  for (const [, path, width, height] of pictures) {
    const size = await sizeOf(path);
    assert.deepEqual(size, { width: Number(width), height: Number(height) }, path);
  }
  const paths = new Set(valuesOf(front, /src="(front\/pictures\/[^"]+)"/g));
  let bytes = 0;
  for (const path of paths) {
    const { size } = await stat(new URL(path, ROOT));
    bytes += size;
  }
  assert.ok(bytes < 200_000, `${bytes} bytes of pictures`);
});

test('the pictures of the game are there in every language, all with the same size', async () => {
  const script = await readOwn('src/languages/language.js');
  const others = valuesOf(script, /\{ id: '(\w+)', name:/g).filter((id) => id !== 'en');
  const english = valuesOf(front, /data-in-every-language src="([^"]+)"/g);
  assert.equal(others.length, 3);
  assert.equal(english.length, 2);
  for (const path of english) {
    const size = await sizeOf(path);
    for (const id of others) {
      const own = path.replace('.webp', `-${id}.webp`);
      const { size: bytes } = await stat(new URL(own, ROOT));
      assert.deepEqual(await sizeOf(own), size, own);
      assert.ok(bytes < 60_000, `${own}: ${bytes} bytes`);
    }
  }
});

test('every language has a flag', async () => {
  const script = await readOwn('src/languages/language.js');
  const ids = valuesOf(script, /\{ id: '(\w+)', name:/g);
  assert.equal(ids.length, 4);
  for (const id of ids) {
    const flag = await readOwn(`icons/flags/${id}.svg`);
    assert.match(flag, /^<svg [^>]*viewBox="0 0 20 14"/, id);
  }
});

test('the pages say little', async () => {
  // The front page: more than half of them are the answers of the three guests, and nobody sees those before a click.
  const MOST_WORDS = { 'front.html': 325, 'news.html': 400, 'characters.html': 20, 'ideas.html': 40, 'privacy.html': 330 };
  for (const [name, most] of Object.entries(MOST_WORDS)) {
    const page = await readOwn(name);
    const [, body] = page.split('<body>');
    const words = body.replace(/<[^>]+>/g, ' ').trim().split(/\s+/);
    assert.ok(words.length <= most, `${name}: ${words.length} words`);
  }
});

test('the guests of the front page say what they say in the game, and bring the same', async () => {
  const page = await readOwn('front.html');
  const world = { location: { protocol: 'file:' } }; // no server that knows the guests of a date
  const run = loadGame({ world });
  const visits = [...run('TODAYS_CAST').values()].flatMap((guest) => guest.visits); // with the numbers of a usual village
  const said = new Set(visits.flatMap(({ words, thanks, sorry }) => [words, thanks, sorry]));
  const questions = valuesOf(page, /<p class="ask">([^<]+)</g);
  const replies = valuesOf(page, /<div class="(?:yes|no)">\s*<p>([^<]+)</g);
  assert.equal(questions.length, 3);
  assert.equal(replies.length, 6);
  [...questions, ...replies].forEach((words) => assert.ok(said.has(words), words));
});

test('every page has the icon of the game', async () => {
  for (const name of PAGES) {
    const page = await readOwn(name);
    const icons = valuesOf(page, /<link rel="(?:icon|apple-touch-icon)" href="([^"]+)"/g);
    assert.deepEqual(icons, ICONS, name);
  }
  ICONS.forEach((path) => assert.equal(existsSync(new URL(path, ROOT)), true, path));
});

test('the other pages have the same bar at the top: to the front page, into the game, and the flag', async () => {
  const buttons = '<nav class="ways"><a class="way" href="/"><span>Back</span></a><a class="way into-game" href="/play"><span>Play</span></a><div class="languages" role="group" aria-label="Language"></div></nav>';
  for (const name of ['characters.html', 'news.html', 'ideas.html', 'privacy.html', 'rules.html']) {
    const page = await readOwn(name);
    assert.ok(page.includes(buttons), name);
    assert.match(page, /href="ways\.css"/, name);
  }
});

test('the admin page leads back to the game, not to the front page', async () => {
  const page = await readOwn('admin.html');
  assert.match(page, /href="\/play"/);
  assert.doesNotMatch(page, /href="(\.?\/)"/);
});

test('the front page looks for the same saved kingdom as the game', async () => {
  const save = await readOwn('src/save.js');
  const script = await readOwn('front/front.js');
  const [key] = valuesOf(save, /const SAVE_KEY = '([^']+)'/g);
  const [version] = valuesOf(save, /const SAVE_VERSION = (\d+)/g);
  assert.match(script, new RegExp(`KINGDOM_KEY = '${key}'`));
  assert.match(script, new RegExp(`KINGDOM_VERSION = ${version};`));
});

test('nothing of the front page is left out when the site is put online', async () => {
  const ignored = await readOwn('.vercelignore');
  assert.doesNotMatch(ignored, /front|icons|fonts/);
});

test('the old address leads to the new one, but a page that is still open there can go on saving', () => {
  const isOld = ({ has }) => has?.some(({ value }) => value === 'king-game-beta.vercel.app');
  const [home] = settings.routes.filter(isOld);
  assert.deepEqual([home.src, home.status, home.headers.Location], ['^/$', 307, OWN_ADDRESS]);
  const [move, ...others] = settings.redirects.filter(isOld);
  assert.deepEqual(others, []);
  assert.equal(move.destination, `${OWN_ADDRESS}:page`);
  const [, pages] = move.source.match(/^\/:page\((.*)\)$/);
  const isMoved = (path) => new RegExp(`^/(${pages})$`).test(path);
  ['/play', '/characters', '/news', '/ideas', '/privacy', '/admin.html'].forEach((path) => assert.ok(isMoved(path), path));
  ['/api/me', '/api/save', '/fonts/baloo2.css', '/src/main.js'].forEach((path) => assert.ok(!isMoved(path), path));
});
