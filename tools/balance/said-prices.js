// Compares what guests say about their price with what they really take. From 30 gold on they say the exact number ("One hundred and
// fifty gold" and "150 gold" are both 150), and below it they may also only hint at it, see price-hints.js. Whoever builds needs wood, and he says
// the number of the wood and of the gold, however little it is. For bread a hint is enough, but a number has to be the right one.
const { sizeOf, hintsIn } = require('./price-hints.js');

const NUMBER_WORDS = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14,
  fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
const PART = `(?:${Object.keys(NUMBER_WORDS).join('|')}|hundred|and|\\d+)`;
const UNITS = { gold: 'gold', bread: 'loaves', wood: 'wood' }; // what stands behind the number
const WORDS_OF_UNITS = { gold: 'gold', bread: '(?:loaves|bread)', wood: '(?:wood|pieces)' }; // Mawrice counts his wood in pieces
const GOODS = Object.keys(UNITS);
const COUNTED_THINGS = 'gold|coins?|pennies|purses?|bags?|chests?|loaves|loaf|bread|baskets?|logs?|wood|planks?|boards?|sticks?|carts?|cartloads?';
const COUNTED_PRICE = new RegExp(`\\b(?:${Object.keys(NUMBER_WORDS).join('|')}|hundred|\\d+)(?: \\w+)? (?:${COUNTED_THINGS})\\b`, 'i'); // "ten gold", "two full purses"

const MOST_TAKEN = 1600; // the wedding of Isabella Rose, and nobody else takes more than 500
const EXACT_FROM = 30; // gold, see EXACT_PRICE_FROM in src/quests/town-prices.js

function numberFrom(text) {
  const parts = text.toLowerCase().split(/[ -]/);
  let number = 0;
  parts.forEach((part) => {
    if (part === 'and') return;
    if (part === 'hundred') number *= 100;
    else number += NUMBER_WORDS[part] ?? Number(part);
  });
  return number;
}

// All amounts of one good in a request, in the order in which they are said.
function saidAmounts(words, good) {
  const unit = WORDS_OF_UNITS[good];
  const amount = new RegExp(`\\b(${PART}(?:[ -]${PART})*) ${unit}\\b`, 'gi');
  const matches = [...words.matchAll(amount)];
  const numbers = matches.map((match) => match[1]).filter((text) => text.toLowerCase() !== 'and'); // "gold and wood" is no number
  return numbers.map(numberFrom);
}

const saidPrices = (words) => saidAmounts(words, 'gold');

function takenOf(change, good) {
  const difference = change[good] ?? 0;
  return Math.max(0, -difference);
}

const takesSomething = (change) => GOODS.some((good) => takenOf(change, good) > 0);

// What is wrong with the numbers that somebody says about one good, or null. Whoever pays the king can say how much that is.
function describeNumberProblem(good, words, change) {
  const taken = takenOf(change, good);
  const amount = Math.abs(change[good] ?? 0);
  const unit = UNITS[good];
  const said = saidAmounts(words, good);
  const isEveryNumberTrue = said.every((price) => price === amount);
  if (!isEveryNumberTrue) return `says ${said.join(' and ')} ${unit}, but takes ${taken}`;
  if (taken > 0 && said.length === 0) return `takes ${taken} ${unit} and does not say it`;
  return null;
}

// What is wrong with the hints that somebody gives about one good, or null.
function describeHintProblem(good, words, taken) {
  const hints = hintsIn(words, good);
  const names = hints.map(({ hint, size }) => `"${hint}" (${size})`);
  if (taken === 0) return hints.length > 0 ? `hints at ${good} with ${names.join(' and ')}, but takes none` : null;
  if (hints.length === 0) return `takes ${taken} ${good} without a hint`;
  const size = sizeOf(good, taken);
  const isEveryHintTrue = hints.every((hint) => hint.size === size);
  return isEveryHintTrue ? null : `hints at ${good} with ${names.join(' and ')}, but ${taken} is ${size}`;
}

// What is wrong with the way in which a request talks about its price, or null.
function describePriceProblem(words, change) {
  const isReadable = /[a-z]/i.test(words); // nobody understands the black shape, so nobody can be misled by it
  if (!isReadable) return null;
  const expensive = GOODS.find((good) => takenOf(change, good) > MOST_TAKEN);
  if (expensive) return `takes more than ${MOST_TAKEN} ${expensive}`;
  const isBuilding = takenOf(change, 'wood') > 0;
  const isNumberSaid = saidPrices(words).length > 0; // also allowed for a small price, but then it has to be the right one
  const isExact = isBuilding || isNumberSaid || takenOf(change, 'gold') >= EXACT_FROM;
  const [countedPrice] = words.match(COUNTED_PRICE) ?? [];
  const isOtherSaid = ['bread', 'wood'].some((good) => saidAmounts(words, good).length > 0); // how much somebody brings is a number, too
  if (countedPrice && !isExact && !isOtherSaid) return `only hints at prices, but says "${countedPrice}"`;
  const problems = GOODS.map((good) => {
    const taken = takenOf(change, good);
    const isBreadSaid = good === 'bread' && saidAmounts(words, good).length > 0;
    const isNumberWanted = good === 'wood' || isBreadSaid || (good === 'gold' && isExact);
    return isNumberWanted ? describeNumberProblem(good, words, change) : describeHintProblem(good, words, taken);
  });
  const found = problems.filter((problem) => problem !== null);
  return found.length > 0 ? found.join(', ') : null;
}

module.exports = { saidAmounts, saidPrices, takesSomething, describePriceProblem };
