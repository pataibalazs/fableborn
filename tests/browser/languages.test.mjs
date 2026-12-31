// Choosing a language: in the settings without losing the game, and on the other pages with the same stored choice.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shownTexts } from '../languages/shown-texts.mjs';
import { assertNoProblems, options, SIZES, useBrowser, whenReady } from './realm-page.mjs';
import { pause } from './browser.mjs';

const page = useBrowser();
const KEY = 'king-game-language';
const places = shownTexts();
const SPOKEN = [...places.guests, ...places.evening, ...places.deals, ...places.realm].map((text) => text.replace(/\{\w+\}/g, '120'));
const LANGUAGE_NOW = 'document.documentElement.lang';
const HEADING = "document.querySelector('h1').textContent";
const buttonOf = (id) => `.languages button[lang="${id}"]`;
const dayText = "document.querySelector('#day').textContent";

// Presses the flag of a language and waits for the page that comes back.
async function choose(tab, id) {
  await tab.waitForLoad(() => tab.run(`document.querySelector('${buttonOf(id)}').click()`));
  await tab.until(`${LANGUAGE_NOW} === '${id}'`);
}

async function goToPage(tab, address) {
  await tab.goTo(`${page.server.address}${address}`);
}

// A page in a browser that speaks these languages, without a stored choice.
async function openSpeaking(languages, address = '/news') {
  const tab = await page.browser.newPage({ ...SIZES.wide, languages });
  page.tabs.push(tab);
  await goToPage(tab, address);
  return tab;
}

async function openIn(id, size) {
  const tab = await page.open(size);
  await tab.run(`localStorage.setItem('${KEY}', '${id}')`);
  await tab.reload();
  await whenReady(tab);
  return tab;
}

test('the game starts in English and loads no other language', options, async () => {
  const tab = await page.open();
  assert.equal(await tab.run(LANGUAGE_NOW), 'en');
  assert.equal(await tab.run(dayText), 'Day 1');
  assert.equal(await tab.run("document.querySelectorAll('script[src$=\"/es.js\"], script[src$=\"/hu.js\"], script[src$=\"/de.js\"]').length"), 0);
  assertNoProblems(tab);
});

test('a new player gets the language of the browser, or English when we do not have it', options, async () => {
  for (const [languages, id, heading] of [['hu-HU,hu,en', 'hu', 'Újdonságok'], ['de-AT', 'de', 'Neu'], ['fr', 'en', "What's new"]]) {
    const tab = await openSpeaking(languages);
    assert.deepEqual(await tab.run(`[${LANGUAGE_NOW}, ${HEADING}]`), [id, heading], languages);
    assert.equal(await tab.run("getComputedStyle(document.documentElement).visibility"), 'visible');
    assert.equal(await tab.run(`localStorage.getItem('${KEY}')`), null, 'nothing was chosen');
    assertNoProblems(tab);
  }
  const game = await openSpeaking('hu-HU', '/play');
  await whenReady(game);
  assert.equal(await game.run(dayText), '1.\u00a0nap');
});

test('a choice wins over the browser, also that of English and of the language that is shown already', options, async () => {
  const tab = await openSpeaking('hu-HU');
  await choose(tab, 'en');
  await tab.reload();
  assert.equal(await tab.run(LANGUAGE_NOW), 'en');
  await choose(tab, 'hu');
  assert.equal(await tab.run(`localStorage.getItem('${KEY}')`), 'hu');
  const other = await openSpeaking('fr');
  await other.click(buttonOf('en'));
  await other.click(buttonOf('en')); // it opens the flags, and closes them again
  assert.equal(await other.run(`localStorage.getItem('${KEY}')`), 'en');
  assertNoProblems(other);
});

test('another language in the settings changes every text and keeps the game', options, async () => {
  const tab = await page.open();
  await tab.run("finishDay(true); goOn(); setStock({ gold: 321 }); saveKingdom()");
  const before = await tab.run('kingdomNow()');
  await tab.click('#gear');
  await tab.until("document.querySelector('.languages').offsetParent !== null");
  await choose(tab, 'de');
  await whenReady(tab);
  const after = await tab.run('kingdomNow()');
  assert.deepEqual([after.day, after.stock.gold], [before.day, 321]);
  assert.equal(await tab.run(dayText), `Tag ${before.day}`);
  assert.equal(await tab.run("document.querySelector('.bubble .accept').textContent.includes('Annehmen')"), true);
  await tab.run("goTo('asking'); talkOver()");
  const { shown, english } = await tab.run("({ shown: document.querySelector('.bubble .words').textContent, english: game.queue.first.request.words })");
  assert.notEqual(shown, english); // the game itself goes on in English
  const saved = await tab.run("saveKingdom(); JSON.stringify({ ...localStorage })");
  assert.doesNotMatch(saved, /Majestät/);
  await choose(tab, 'en');
  await whenReady(tab);
  assert.equal(await tab.run(dayText), `Day ${before.day}`);
  assertNoProblems(tab);
});

test('the other pages use the same choice, and each has the four flags', options, async () => {
  page.answerFor = () => ({ body: { guests: null, ideas: [], next: null, reader: null, loginReady: true } });
  const tab = await page.open();
  await goToPage(tab, '/');
  await choose(tab, 'hu');
  const headings = [];
  for (const address of ['/characters', '/privacy', '/news', '/ideas']) {
    await goToPage(tab, address);
    assert.equal(await tab.run(LANGUAGE_NOW), 'hu');
    assert.deepEqual(await tab.run("[...document.querySelectorAll('.languages button')].map((button) => button.getAttribute('aria-label'))"), ['Magyar', 'English', 'Español', 'Deutsch']);
    assert.equal(await tab.run("document.querySelector('.languages [aria-expanded]').lang"), 'hu');
    headings.push(await tab.run(HEADING));
  }
  assert.deepEqual(headings, ['Szereplők', 'Adatvédelem', 'Újdonságok', 'Szólj a királynak']);
  await goToPage(tab, '/play');
  await whenReady(tab);
  assert.equal(await tab.run(dayText), '1.\u00a0nap');
  assertNoProblems(tab);
});

test('the pictures of the game on the front page are in the chosen language, and only these are loaded', options, async () => {
  const tab = await page.open();
  const pictures = "[...document.querySelectorAll('.shot img')]";
  const names = `${pictures}.map((picture) => picture.currentSrc.split('/').pop())`;
  for (const [id, end] of [['en', ''], ['hu', '-hu']]) {
    await tab.run(`localStorage.setItem('${KEY}', '${id}')`);
    await goToPage(tab, '/');
    const heightBefore = await tab.run('document.documentElement.scrollHeight');
    await tab.run(`${pictures}.at(-1).scrollIntoView(); 0`);
    await tab.until(`${pictures}.every((picture) => picture.complete && picture.naturalWidth === 1456)`);
    assert.deepEqual(await tab.run(names), [`hall${end}.webp`, `evening${end}.webp`]);
    assert.equal(await tab.run('document.documentElement.scrollHeight'), heightBefore, 'nothing jumps');
  }
  const loaded = await tab.run("performance.getEntriesByType('resource').map(({ name }) => name.split('/').pop())");
  assert.equal(loaded.includes('hall.webp'), false);
  assertNoProblems(tab);
});

test('long words on the buttons have room, also beside a third button and on a deal that has ended', options, async () => {
  for (const id of ['es', 'hu', 'de']) {
    const tab = await openIn(id, SIZES.wide);
    await tab.run(`{
      goTo('asking');
      game.queue.first.request = audience.guestBook.requestOf('lumber-jill');
      game.startAsking(); step(0.1); talkOver();
      audience.begin(audience.guestBook.requestOf('telon-pusk'), game.day); places.update(0.05);
    }`);
    const tooLong = await tab.run("[...document.querySelectorAll('.answers .face')].filter((face) => face.offsetWidth > 0 && face.scrollWidth > face.clientWidth).map((face) => face.textContent)");
    assert.deepEqual(tooLong, [], id);
    await tab.run("document.querySelector('#deals-button').click()");
    await tab.until("places.now === 'deals' && !places.veil.isActive");
    const isTooWide = "[...document.querySelectorAll('.deals-board :is(button, p, h3), .deal-question :is(button, p, h3)')].filter((part) => part.offsetWidth > 0 && !part.matches('.deal-leave') && part.scrollWidth > part.clientWidth + 1).map((part) => part.textContent)";
    assert.deepEqual(await tab.run(isTooWide), [], id);
    await tab.run("document.querySelector('.deal-leave').click()");
    assert.deepEqual(await tab.run(isTooWide), [], id);
    await tab.run("document.querySelector('.deal-sure').click()");
    assert.deepEqual(await tab.run(isTooWide), [], id);
    assert.equal(await tab.run("document.querySelector('.deal-tile').classList.contains('is-resting')"), true);
    assertNoProblems(tab);
    await tab.close();
    page.tabs = page.tabs.filter((other) => other !== tab);
  }
});

test('no page is wider than its window in any language', options, async () => {
  const tab = await page.open(SIZES.wide);
  const tooWide = [];
  for (const width of [1024, 844, 820, 390, 360]) {
    await tab.send('Emulation.setDeviceMetricsOverride', { width, height: 700, deviceScaleFactor: 1, mobile: false });
    for (const id of ['es', 'hu', 'de']) {
      for (const address of ['/', '/characters', '/privacy', '/news', '/ideas']) {
        await tab.run(`localStorage.setItem('${KEY}', '${id}')`);
        await goToPage(tab, address);
        await tab.run('document.fonts.ready.then(() => true)');
        const more = await tab.run('document.documentElement.scrollWidth - window.innerWidth');
        if (more > 0) tooWide.push(`${address} ${id} ${width}: ${more}`);
      }
    }
  }
  assert.deepEqual(tooWide, []);
});

test('a strange stored language is English', options, async () => {
  const tab = await openIn('constructor');
  assert.equal(await tab.run(LANGUAGE_NOW), 'en');
  assert.equal(await tab.run("getComputedStyle(document.documentElement).visibility"), 'visible');
  assertNoProblems(tab);
});

test('everything that is said fits into the bubble, in every language and on every screen', options, async () => {
  for (const id of ['es', 'hu', 'de']) {
    for (const size of Object.values(SIZES)) {
      const tab = await openIn(id, size);
      await tab.run("goTo('asking'); talkOver()");
      await tab.run('document.fonts.ready.then(() => true)');
      const problems = await tab.run(`(() => {
        const bubble = document.querySelector('.bubble');
        const words = bubble.querySelector('.words');
        const isBad = (text) => {
          words.textContent = translated(text);
          bubble.classList.toggle('is-long', translated(text).length > LONGEST_USUAL_WORDS); // as in widen()
          return words.scrollWidth > words.clientWidth + 1 || bubble.getBoundingClientRect().top < 0;
        };
        const tooLong = ${JSON.stringify(SPOKEN)}.filter(isBad);
        const buttons = [...bubble.querySelectorAll('.answers button')].filter((button) => button.scrollWidth > button.clientWidth);
        return [...tooLong, ...buttons.map((button) => button.textContent)];
      })()`);
      assert.deepEqual(problems, [], `${id} ${size.width}`);
      assertNoProblems(tab);
      await tab.close();
      page.tabs = page.tabs.filter((other) => other !== tab);
    }
  }
});

test('the letters of every language are in the font', options, async () => {
  const tab = await page.open();
  const missing = await tab.run(`(async () => {
    const letters = [...'áéíóöőúüűÁÉÍÓÖŐÚÜŰñÑ¿¡äÄßÜ„“”«»'];
    await document.fonts.load("700 40px 'Baloo 2'", letters.join(''));
    const pen = document.createElement('canvas').getContext('2d');
    const widthIn = (font, letter) => { pen.font = "700 40px " + font; return pen.measureText(letter).width; };
    return letters.filter((letter) => widthIn("'Baloo 2', monospace", letter) === widthIn('monospace', letter) && widthIn("'Baloo 2', serif", letter) === widthIn('serif', letter));
  })()`);
  assert.deepEqual(missing, []);
});
