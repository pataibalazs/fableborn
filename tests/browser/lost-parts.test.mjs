// When a part of the game does not arrive nobody plays without it: a window asks for the page again, and the kingdom stays as it was.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gameFile, gameScripts } from '../load-game.mjs';
import { pause } from './browser.mjs';
import { options, useBrowser, whenReady } from './realm-page.mjs';

const page = useBrowser();
const KEY = 'king-game-kingdom';
const OLD_SAVES = JSON.parse(readFileSync(gameFile('tests/old-saves.json'), 'utf8'));
const TEXT = JSON.stringify(Object.values(OLD_SAVES).find(({ day }) => day > 1));
const WINDOW = "document.querySelector('.lost-window')";
const ONE_OF_EACH_KIND = ['src/languages/language.js', 'src/palette.js', 'src/quests/effects.js', 'src/late/strike.js', 'src/album.js', 'src/save.js', 'src/gate.js', 'src/start.js', 'src/main.js', 'src/account.js'];

async function openWithout(address, languages = '') {
  const tab = await page.browser.newPage({ languages });
  page.tabs.push(tab);
  await tab.goTo(`${page.server.address}/privacy.html`);
  await tab.run(`localStorage.setItem('${KEY}', ${JSON.stringify(TEXT)})`);
  await tab.send('Network.enable');
  await tab.send('Network.setBlockedURLs', { urls: [`*${address}`] });
  await tab.goTo(`${page.server.address}/play`);
  return tab;
}

test('without one of its scripts the game does not begin, and the page asks to be loaded again', options, async () => {
  const known = gameScripts('src/start.js');
  for (const address of ONE_OF_EACH_KIND) {
    const isLoadedLater = ['src/main.js', 'src/account.js'].includes(address);
    assert.ok(isLoadedLater || known.includes(address), address);
    const tab = await openWithout(address);
    await tab.until(`${WINDOW}?.open`, 5).catch(() => assert.fail(`no window without ${address}`));
    await tab.press('Escape');
    await tab.press('Escape');
    await tab.until(`${WINDOW}.open`, 2).catch(() => assert.fail(`the window can be closed without ${address}`));
    if (address !== 'src/account.js') assert.equal(await tab.run("typeof game === 'undefined'"), true, address);
    if (address !== 'src/account.js') assert.equal(await tab.run(`localStorage.getItem('${KEY}')`), TEXT, address);
    await tab.close();
  }
});

test('the button loads the page again, and then everything is there', options, async () => {
  const tab = await openWithout('src/quests/effects.js');
  await tab.until(`${WINDOW}?.open`);
  if (process.env.PICTURES) await tab.picture(`${process.env.PICTURES}/lost.png`);
  await tab.send('Network.setBlockedURLs', { urls: [] });
  await tab.waitForLoad(() => tab.click('.lost-window button'));
  await whenReady(tab);
  await pause(100);
  assert.equal(await tab.run(WINDOW), null);
  assert.equal(await tab.run('game.day'), JSON.parse(TEXT).day);
});

test('on a very slow net a crown shows that something is coming, and it goes when the game begins', options, async () => {
  const tab = await page.browser.newPage({});
  page.tabs.push(tab);
  await tab.send('Network.enable');
  await tab.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 120000, uploadThroughput: 120000 });
  await tab.send('Page.navigate', { url: `${page.server.address}/play` });
  await tab.until("document.querySelector('.coming')?.complete && Number(getComputedStyle(document.querySelector('.coming')).opacity) > 0.5", 15);
  assert.equal(await tab.run("typeof game === 'undefined'"), true, 'it is there before the game');
  const seen = await tab.run("['.hud', '#gear', '#deals-button', '#yard-button'].map((part) => getComputedStyle(document.querySelector(part)).visibility)");
  assert.deepEqual(seen, ['hidden', 'hidden', 'hidden', 'hidden'], 'nothing stands there empty');
  if (process.env.PICTURES) await tab.picture(`${process.env.PICTURES}/coming.png`);
  await tab.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await tab.until("typeof game === 'object' && document.querySelector('.coming') === null", 30);
  assert.equal(await tab.run("getComputedStyle(document.querySelector('.hud')).visibility"), 'visible');
});

test('everything that is heard rises slowly out of the silence after the first tap', options, async () => {
  const tab = await page.open();
  await tab.until("['music-day', 'hall'].every((name) => sound.buffers.has(name))", 15);
  await tab.click('#gear');
  await tab.until("sound.context?.state === 'running'");
  const [first, hasMusic] = await tab.run("[sound.opening.gain.value, sound.loops.get('music-day').isOn]");
  assert.ok(first < 0.5, `it began at ${first}`);
  await tab.until('sound.isOpening === false');
  await tab.until('sound.opening.gain.value === 1');
  assert.equal(hasMusic || await tab.run("sound.loops.get('music-day').isOn"), true);
});

test('it speaks the language of the player', options, async () => {
  const tab = await openWithout('src/quests/effects.js', 'hu-HU,hu');
  await tab.until(`${WINDOW}?.open`);
  assert.match(await tab.run(`${WINDOW}.innerText`), /Valami hiányzik[^]*Újratöltés/);
});
