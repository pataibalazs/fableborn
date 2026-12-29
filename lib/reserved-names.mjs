// Names that nobody may take, because others would think that they talk to somebody who looks after the game: also when they are
// written with letters that only look like them. And whether all letters of a name come from one alphabet.
const RESERVED = ['admin', 'moderator', 'fableborn'];
const HARMLESS = ['badminton'];

// What looks like a letter of the Latin alphabet, or is read like one: digits, small capitals, Cyrillic and Greek.
const LOOKS_LIKE = {
  a: '4\u0251\u1d00\u0430\u03b1', b: '8\u0299\u0432\u0431\u044c\u03b2', d: '\u0111\u0257\u1d05\u0501\u0434\u03b4', e: '3\u025b\u1d07\u0435\u0454\u03b5',
  f: '\ua730\u0444\u03c6', i: '1l|\u0131\u026a\u029f\u0142\u0456\u0438\u04cf\u043b\u03b9\u03bb', m: '\u1d0d\u043c\u03bc', n: '\u0274\u014b\u043d\u043f\u03bd\u03b7',
  o: '0\u00f8\u1d0f\u043e\u03bf', r: '\u0280\u0433\u0440\u03c1', t: '7\u0167\u1d1b\u0442\u03c4',
};
const LETTER_OF = new Map(Object.entries(LOOKS_LIKE).flatMap(([letter, others]) => [...others].map((other) => [other, letter])));
const PAIRS = [[/rn/g, 'm'], [/cl/g, 'd']]; // two letters that look like one

// The same text for everything that looks the same. An "l" is an "i" here.
function shapeOf(text) {
  const parts = text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
  const joined = PAIRS.reduce((letters, [pair, letter]) => letters.replace(pair, letter), parts);
  const letters = [...joined].map((letter) => LETTER_OF.get(letter) ?? letter);
  return letters.join('');
}

const RESERVED_SHAPES = RESERVED.map(shapeOf);
const HARMLESS_SHAPES = HARMLESS.map(shapeOf);

// Some of these words written together: "ad min" is one of them, and "road mine" is none.
function isWrittenApart(words, reserved) {
  return words.some((_, first) => {
    const joined = words.slice(first).reduce((all, word) => [...all, (all.at(-1) ?? '') + word], []);
    return joined.includes(reserved);
  });
}

export function isReservedName(name) {
  const words = shapeOf(name).split(/[^\p{L}\p{N}]+/u).filter((word) => word !== '' && !HARMLESS_SHAPES.includes(word));
  return RESERVED_SHAPES.some((reserved) => words.some((word) => word.includes(reserved)) || isWrittenApart(words, reserved));
}

// ---- one alphabet. Chinese, Japanese and Korean are written with several at once. All that are not in this list count as one.
const ALPHABETS = [
  /\p{Script=Latin}/u, /\p{Script=Cyrillic}/u, /\p{Script=Greek}/u, /\p{Script=Armenian}/u, /\p{Script=Georgian}/u, /\p{Script=Cherokee}/u, /\p{Script=Coptic}/u,
  /\p{Script=Hebrew}/u, /\p{Script=Arabic}/u, /\p{Script=Devanagari}/u, /\p{Script=Bengali}/u, /\p{Script=Thai}/u,
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Bopomofo}]/u,
];
const OF_NO_ALPHABET = /[\p{Script=Common}\p{Script=Inherited}]/u; // digits, spaces and accents

export function hasOneAlphabet(name) {
  const letters = [...name].filter((letter) => !OF_NO_ALPHABET.test(letter));
  const places = letters.map((letter) => ALPHABETS.findIndex((alphabet) => alphabet.test(letter)));
  const alphabets = new Set(places);
  return alphabets.size <= 1;
}
