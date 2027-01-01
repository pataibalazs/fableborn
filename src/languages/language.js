// The language of the game and of the pages. English is the source: everything in the game, in the saves and on the server is
// English, and a text is only translated where it is shown. es.js, hu.js and de.js have one line for each English sentence;
// what is missing there is shown in English. Only the chosen language is loaded, before anything can be seen.
const LANGUAGE_KEY = 'king-game-language';
const LANGUAGES = [{ id: 'en', name: 'English' }, { id: 'es', name: 'Español' }, { id: 'hu', name: 'Magyar' }, { id: 'de', name: 'Deutsch' }];
// numbers and dates: how the browser writes them; units: 1e12, 1e9, 1e6 and 1e3 behind a short amount
const language = { id: 'en', numbers: 'en-US', dates: 'en-GB', units: ['T', 'B', 'M', 'K'], comma: '.', words: new Map(), templates: [], known: new Map(), variants: new Map() };

const isLanguage = (id) => LANGUAGES.some((one) => one.id === id);

// What the player has chosen here, or null.
function savedLanguage() {
  try {
    const id = localStorage.getItem(LANGUAGE_KEY);
    return isLanguage(id) ? id : null;
  } catch {
    return null; // no storage
  }
}

// The front page of the other address sends the language along, because a browser keeps a choice for one address only. From then on
// it is a choice here, too. Null without one.
const LANGUAGE_IN_ADDRESS = /([?&])language=(\w+)&?/;

function languageOfAddress() {
  const { pathname, search = '', hash } = location;
  const [, before, id] = search.match(LANGUAGE_IN_ADDRESS) ?? [];
  if (!isLanguage(id)) return null;
  const rest = search.replace(LANGUAGE_IN_ADDRESS, before).replace(/[?&]$/, '');
  history.replaceState(null, '', `${pathname}${rest}${hash}`);
  try {
    localStorage.setItem(LANGUAGE_KEY, id);
  } catch {
    // no storage, then only this page has it
  }
  return id;
}

// The first language of the browser that we have, or null. "hu-HU" is "hu".
function browserLanguage() {
  const ids = navigator.languages.map((tag) => {
    const [id] = tag.toLowerCase().split('-');
    return id;
  });
  return ids.find(isLanguage) ?? null;
}

// The page begins again in the new language. The game saves itself when a page is left. The language that is shown already is
// kept, too: from then on it is a choice, whatever the browser speaks.
function chooseLanguage(id) {
  try {
    localStorage.setItem(LANGUAGE_KEY, id);
  } catch {
    return; // it could not be kept, so nothing would change
  }
  if (id !== language.id) location.reload();
}

// ---- sentences with values: "Day {day} is over" fits "Day 5 is over"
const PLACEHOLDER = /\{(\w+)\}/g;
const LONG_VALUES = ['name', 'names', 'title', 'best', 'worst']; // all the others are one word or number

function templateOf(english) {
  const names = [...english.matchAll(PLACEHOLDER)].map(([, name]) => name);
  const pieces = english.split(/\{\w+\}/);
  const safePieces = pieces.map((piece) => piece.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const pattern = safePieces.reduce((before, piece, index) => {
    const value = LONG_VALUES.includes(names[index - 1]) ? '(.+?)' : '(\\S+?)';
    return `${before}${value}${piece}`;
  });
  return { english, names, shape: new RegExp(`^${pattern}$`), letters: pieces.join('').length };
}

// Called by the file of a language. words: { 'English sentence': 'translation' }
function learnLanguage({ words, ...settings }) {
  const entries = Object.entries(words);
  const templates = entries.map(([english]) => english).filter((english) => english.includes('{')).map(templateOf);
  templates.sort((one, other) => other.letters - one.letters); // the one that says most fits best
  Object.assign(language, settings, { words: new Map(entries), templates, known: new Map() });
}

// A value can be a name or a title that has a translation itself, or a number like 2.5.
function valueInLanguage(value) {
  if (language.words.has(value)) return language.words.get(value);
  const isBrokenNumber = /^\d+\.\d+$/.test(value);
  return isBrokenNumber ? value.replace('.', language.comma) : value;
}

function filledTranslation({ english, names, shape }, text) {
  const [, ...values] = text.match(shape);
  const translation = language.words.get(english);
  return translation.replace(PLACEHOLDER, (place, name) => {
    const value = values[names.indexOf(name)];
    return valueInLanguage(value);
  });
}

// A known sentence that somebody says a little differently, with another number for example. change(text, translate) makes the new
// one out of the old one, in English and in every other language. Returns the new sentence in English.
function sayDifferently(english, change) {
  const inEnglish = change(english, (text) => text);
  const variant = () => {
    const usual = translated(english);
    return change(usual, translated);
  };
  language.variants.set(inEnglish, variant);
  return inEnglish;
}

function findTranslation(text) {
  const { words, templates, variants } = language;
  if (words.has(text)) return words.get(text);
  if (variants.has(text)) return variants.get(text)();
  const template = templates.find(({ shape }) => shape.test(text));
  return template ? filledTranslation(template, text) : null;
}

const isTranslated = (text) => findTranslation(text) !== null;

// ---- very few words are red in the speech bubble, because something about them is not right. In the texts they stand between two
// of these signs, "Then *our soldiers come*.", and only bubble.js ever asks for the text with them. A secret word stands in italics,
// "_FTK_, Your Majesty!", in the same way.
const RED_SIGN = '*';
const ITALIC_SIGN = '_';
function withoutSigns(text) {
  if (typeof text !== 'string') return text;
  const withoutRed = text.replaceAll(RED_SIGN, '');
  return withoutRed.replaceAll(ITALIC_SIGN, '');
}
const translatedWithSigns = (text) => findTranslation(text) ?? text;

// The text as the player reads it. It is always given in English, with its values already in it.
function translated(text) {
  const { known } = language;
  if (known.has(text)) return known.get(text); // some texts are asked for in every frame
  const isEnglish = language.words.size === 0;
  const found = isEnglish ? text : translatedWithSigns(text);
  const shown = withoutSigns(found);
  known.set(text, shown);
  return shown;
}

// For lines that are made of texts and of small pictures.
const translatedParts = (parts) => parts.map((part) => (typeof part === 'string' ? translated(part) : part));

// ---- at the start of a page. page.js shows it again as soon as it is translated.
{
  const id = languageOfAddress() ?? savedLanguage() ?? browserLanguage() ?? 'en';
  if (id !== 'en') {
    document.documentElement.style.visibility = 'hidden';
    document.write(`<script src="src/languages/${id}.js"></script>`); // the next script waits for it
  }
}
