// The three translations: nothing important is missing, the values are all there, and no sentence is too long for its place.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { gameFile } from '../load-game.mjs';
import { linesOfTheDiplomat, shownBubbles, shownTexts, withoutValues } from './shown-texts.mjs';

const IDS = ['es', 'hu', 'de'];
const MOST_MISSING = 0.03; // a new sentence is shown in English until somebody translates it
const LONGEST_WORDS = 126; // letters in the speech bubble; the longest English ones have 125
const LONGEST_BUBBLE = 210; // before the answer; the longest English ones may have 180
const LONGEST_NEWS = 104;
const LONGEST_BELOW_A_PICTURE = 80;
const LONGEST_BUTTON = 26;
const BUTTONS = ['Accept', 'Refuse', 'Continue', 'Flirt', 'Go on', 'Skip', 'Next day', 'Settings', 'Done', 'To the throne', 'End the deal', 'Put it back', 'Close', 'Sign in', 'Sign out', 'Not now', 'Restart the game', 'Yes, restart'];
const languageCode = readFileSync(gameFile('src/languages/language.js'), 'utf8');
const placeholdersIn = (text) => [...text.matchAll(/\{\w+\}/g)].map(([name]) => name).sort();

// Runs language.js like a browser that has this choice stored.
function pageIn(id) {
  const written = [];
  const localStorage = { getItem: () => id, setItem() {} };
  const document = { documentElement: { style: {} }, write: (html) => written.push(html) };
  const context = vm.createContext({ localStorage, document });
  vm.runInContext(languageCode, context);
  if (id !== 'en') {
    const wordsCode = readFileSync(gameFile(`src/languages/${id}.js`), 'utf8');
    vm.runInContext(wordsCode, context);
  }
  const run = (code) => vm.runInContext(code, context);
  return { run, written, translated: (text) => run('translated')(text), isTranslated: (text) => run('isTranslated')(text), entries: () => [...run('language.words')] };
}

const places = shownTexts();
const everything = Object.values(places).flat();

test('nearly every sentence that is shown has a translation', () => {
  assert.ok(everything.length > 1300, `only ${everything.length} sentences were found`);
  IDS.forEach((id) => {
    const page = pageIn(id);
    const missing = everything.filter((text) => !page.isTranslated(text));
    if (missing.length > 0) console.log(`${id}: ${missing.length} without a translation\n  ${missing.join('\n  ')}`);
    const share = missing.length / everything.length;
    assert.ok(share <= MOST_MISSING, `${id}: ${missing.length} of ${everything.length} are missing`);
  });
});

test('a translation has the same values as its sentence', () => {
  IDS.forEach((id) => {
    const different = pageIn(id).entries().filter(([english, translation]) => {
      const wanted = placeholdersIn(english).join();
      const found = placeholdersIn(translation).join();
      return wanted !== found;
    });
    assert.deepEqual(different, [], id);
  });
});

test('numbers in digits stay the same', () => {
  const digitsIn = (text) => (text.match(/\d+/g) ?? []).sort().join();
  const isVerse = (text) => /\d:\d/.test(text);
  IDS.forEach((id) => {
    const entries = pageIn(id).entries().filter(([english]) => !isVerse(english) && english !== 'none');
    const different = entries.filter(([english, translation]) => digitsIn(english) !== digitsIn(translation));
    assert.deepEqual(different, [], id);
  });
});

test('every language has the same sentences, and none that is empty', () => {
  const [first, ...others] = IDS.map((id) => pageIn(id).entries());
  const sentences = first.map(([english]) => english);
  others.forEach((entries) => assert.deepEqual(entries.map(([english]) => english), sentences));
  [first, ...others].flat().forEach(([english, translation]) => assert.ok(translation.trim(), english));
});

test('no line stands in a file without being shown', () => {
  const known = new Set(everything);
  const samples = new Set(everything.map(withoutValues));
  const ONLY_VALUES = ['none', 'even', 'odd'];
  const unused = pageIn('es').entries().map(([english]) => english)
    .filter((english) => !known.has(english) && !samples.has(withoutValues(english)) && !ONLY_VALUES.includes(english));
  assert.deepEqual(unused, []);
});

test('what is said and the news are not longer than their places', () => {
  const bubbles = new Set(shownBubbles());
  const isNews = (text) => !/[?(]/.test(text);
  IDS.forEach((id) => {
    const { translated } = pageIn(id);
    const spoken = [...places.guests, ...places.evening, ...places.deals, ...places.realm];
    const tooLong = spoken.filter((text) => {
      const { length } = translated(text);
      if (bubbles.has(text)) return length > LONGEST_BUBBLE;
      const wasLong = text.length > LONGEST_NEWS - 10;
      const most = isNews(text) && !wasLong ? LONGEST_NEWS : LONGEST_WORDS;
      return length > most;
    });
    assert.deepEqual(tooLong.map((text) => `${translated(text).length}: ${translated(text)}`), [], id);
  });
});

test('what Al Liance says in the evening stays short, because it stands below a picture', () => {
  const { announced, picture } = linesOfTheDiplomat();
  assert.equal(announced.length, 9);
  IDS.forEach((id) => {
    const { translated } = pageIn(id);
    const tooLong = [...announced, picture].map(translated).filter((text) => text.length > LONGEST_BELOW_A_PICTURE);
    assert.deepEqual(tooLong, [], id);
  });
});

test('the words on buttons are short', () => {
  IDS.forEach((id) => {
    const { translated, isTranslated } = pageIn(id);
    BUTTONS.forEach((text) => {
      assert.ok(isTranslated(text), `${id}: ${text}`);
      assert.ok(translated(text).length <= LONGEST_BUTTON, `${id}: ${translated(text)}`);
    });
  });
});

test('values are put into the sentence, and names in them are translated, too', () => {
  const { translated } = pageIn('de');
  assert.equal(translated('Day 12 is over'), 'Tag 12 ist vorbei');
  assert.equal(translated('with Granny Turbo'), 'mit Oma Turbo');
  assert.equal(translated('Brought by Somebody Unknown'), 'Mitgebracht von Somebody Unknown');
  assert.equal(translated('×2.5 of the price'), '×2,5 des Preises');
  assert.equal(translated('1 more day'), 'noch 1 Tag');
  assert.equal(translated('3 more days'), 'noch 3 Tage');
});

test('what has no translation stays English', () => {
  const { translated, isTranslated } = pageIn('hu');
  assert.equal(translated('A sentence of tomorrow.'), 'A sentence of tomorrow.');
  assert.equal(isTranslated('A sentence of tomorrow.'), false);
});

test('only the chosen language is loaded, and English is the default', () => {
  assert.deepEqual(pageIn('de').written, ['<script src="src/languages/de.js"></script>']);
  assert.deepEqual(pageIn('en').written, []);
  const unknown = vm.createContext({ localStorage: { getItem: () => '"><script>' }, document: { documentElement: { style: {} }, write: () => assert.fail('nothing may be written') } });
  vm.runInContext(languageCode, unknown);
  assert.equal(vm.runInContext('language.id', unknown), 'en');
});
