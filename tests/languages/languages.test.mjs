// The three translations: nothing important is missing, the values are all there, and no sentence is too long for its place.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { gameFile } from '../load-game.mjs';
import { linesOfTheDiplomat, shownBubbles, shownTexts, textsOfCode, textsOfPage, withoutValues } from './shown-texts.mjs';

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

// Runs language.js in a browser that speaks these languages and has this choice stored.
function startPage({ saved = null, languages = ['en-US'], hasStorage = true } = {}) {
  const page = { written: [], saved, reloads: 0 };
  const localStorage = { getItem: () => page.saved, setItem: (key, id) => { page.saved = id; } };
  const document = { documentElement: { style: {} }, write: (html) => page.written.push(html) };
  const location = { reload: () => { page.reloads += 1; } };
  const world = { navigator: { languages }, document, location };
  const context = vm.createContext(hasStorage ? { ...world, localStorage } : world);
  vm.runInContext(languageCode, context);
  return Object.assign(page, { context, language: vm.runInContext('language.id', context) });
}

test('a language in the address is a choice, and the address loses it', () => {
  const store = {};
  const shown = [];
  const history = { replaceState: (state, title, address) => shown.push(address) };
  const localStorage = { getItem: (key) => store[key] ?? null, setItem: (key, id) => { store[key] = id; } };
  const open = (search) => {
    const document = { documentElement: { style: {} }, written: '', write(html) { this.written = html; } };
    const location = { pathname: '/play', search, hash: '' };
    vm.runInContext(languageCode, vm.createContext({ navigator: { languages: ['es'] }, document, location, history, localStorage }));
    return document.written;
  };
  assert.match(open('?language=hu'), /hu\.js/);
  assert.match(open(''), /hu\.js/, 'it is kept');
  assert.match(open('?a=1&language=de&b=2'), /de\.js/);
  assert.match(open('?language=xx'), /de\.js/, 'nonsense changes nothing');
  assert.deepEqual(shown, ['/play', '/play?a=1&b=2']);
});

function pageIn(id) {
  const { context, written } = startPage({ saved: id });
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

test('no note about a translation stands where the translation should be', () => {
  IDS.forEach((id) => {
    const notes = pageIn(id).entries().filter(([, translation]) => /->|=>/.test(translation));
    assert.deepEqual(notes, [], id);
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
  assert.equal(translated('Granny Turbo loses the deal and comes back angry tomorrow.'), 'Oma Turbo verliert den Deal und kommt morgen wütend wieder.');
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
  const unknown = startPage({ saved: '"><script>' });
  assert.deepEqual(unknown.written, []);
  assert.equal(unknown.language, 'en');
});

// Which file of a language the page loads; none is English.
const fileIn = (values) => startPage(values).written.join();
const fileOf = (id) => `<script src="src/languages/${id}.js"></script>`;

test('without a choice the page takes the first language of the browser that we have', () => {
  assert.equal(fileIn({ languages: ['hu-HU', 'en-US'] }), fileOf('hu'));
  assert.equal(fileIn({ languages: ['de-AT'] }), fileOf('de'));
  assert.equal(fileIn({ languages: ['ES'] }), fileOf('es'));
  assert.equal(fileIn({ languages: ['fr-FR', 'fr', 'de', 'en'] }), fileOf('de'));
  assert.equal(fileIn({ languages: ['en-GB', 'hu'] }), '');
  assert.equal(fileIn({ languages: ['fr'] }), '');
  assert.equal(fileIn({ languages: [] }), '');
  assert.equal(fileIn({ languages: ['hu'], hasStorage: false }), fileOf('hu'));
});

test('a stored choice wins, and one that nobody knows does not count', () => {
  assert.equal(fileIn({ saved: 'es', languages: ['hu-HU'] }), fileOf('es'));
  assert.equal(fileIn({ saved: 'en', languages: ['hu-HU'] }), '');
  assert.equal(fileIn({ saved: 'constructor', languages: ['hu-HU'] }), fileOf('hu'));
});

test('a click on a language keeps it, also on the one that is shown already', () => {
  const inEnglish = startPage({ languages: ['fr'] });
  vm.runInContext("chooseLanguage('en')", inEnglish.context);
  assert.deepEqual([inEnglish.saved, inEnglish.reloads], ['en', 0]);
  vm.runInContext("chooseLanguage('de')", inEnglish.context);
  assert.deepEqual([inEnglish.saved, inEnglish.reloads], ['de', 1]);
  const inHungarian = startPage({ languages: ['hu-HU'] });
  vm.runInContext(readFileSync(gameFile('src/languages/hu.js'), 'utf8'), inHungarian.context);
  vm.runInContext("chooseLanguage('hu')", inHungarian.context);
  assert.deepEqual([inHungarian.saved, inHungarian.reloads], ['hu', 0]);
});

test('every word of the page Tell the king has a translation', () => {
  const ideas = [...textsOfPage('ideas.html'), ...['server', 'words-form', 'nickname', 'post', 'page'].flatMap((name) => textsOfCode(`src/ideas/${name}.js`)), ...places.server];
  const wanted = ideas.filter((text) => /[a-z]{2}/.test(text));
  assert.ok(wanted.length > 60, `only ${wanted.length}`);
  IDS.forEach((id) => {
    const { isTranslated } = pageIn(id);
    assert.deepEqual(wanted.filter((text) => !isTranslated(text)), [], id);
  });
});

// ---- the few red words, see RED_SIGN in language.js
const RED_PIECE = /\*[^*]+\*/g;
const MOST_RED_SENTENCES = 9; // of the whole game, with one that still waits (the real beast): red only frightens somebody while it is rare
const redPiecesOf = (text) => text.match(RED_PIECE) ?? [];
const signsIn = (text) => text.split('*').length - 1;

test('red is rare: at most one piece in a sentence and a few in the whole game, and no other place knows the sign', () => {
  const marked = [...new Set(everything)].filter((text) => signsIn(text) > 0);
  assert.ok(marked.length > 0 && marked.length <= MOST_RED_SENTENCES, String(marked.length));
  marked.forEach((text) => {
    assert.equal(signsIn(text), 2, text);
    assert.equal(redPiecesOf(text).length, 1, text);
    assert.doesNotMatch(redPiecesOf(text)[0], /\d/, `no price is red: ${text}`);
  });
});

test('a translation has a red piece exactly when its sentence has one', () => {
  IDS.forEach((id) => {
    const different = pageIn(id).entries().filter(([english, translation]) => signsIn(english) !== signsIn(translation) || redPiecesOf(english).length !== redPiecesOf(translation).length);
    assert.deepEqual(different, [], id);
  });
});

test('nobody ever reads the red sign, in no language', () => {
  ['en', ...IDS].forEach((id) => {
    const page = pageIn(id);
    const seen = everything.map(page.translated).filter((text) => signsIn(text) > 0);
    assert.deepEqual(seen, [], id);
  });
});
