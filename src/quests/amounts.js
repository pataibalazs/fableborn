// How much a guest asks for and brings. An amount can be a share of what the king has in this moment, or one number for each size of
// the town. It is worked out once, when the guest begins to speak, so what he says is exactly what is taken. Only calculates.
//
// An amount is one word: the letter of the good, its sign, a number, and perhaps more:
//   g-50                 always 50 gold
//   w-10:20:40:60:80     wood, one number for each size of the town
//   g-20%g(50:80:120)    20 percent of his gold, but at least so much; the last number is also that of the larger towns
//   w20%p(40..1000)      wood for 20 percent of the people, at least 40 and at most 1000
//   g10~20%t(25)         somewhere between 10 and 20 percent of the tax of an evening
//   w-20%w(10:25)!       never more than there is
// What the percents are of: g gold, b bread, w wood, p people, t the tax of an evening, s the bread of a supper
const TOWN_SIZES = [200, 1000, 2000, 3000]; // from so many people on a town is one size larger
const GOODS_OF_LETTERS = { g: 'gold', b: 'bread', w: 'wood', p: 'people', h: 'happiness' };
const AMOUNT_WORD = /^([gbwph])([+-]?)([\d.~:]+)(?:%([gbwpts]))?(?:\(([\d:]*)(?:\.\.([\d:]+))?\))?(!?)$/;
const BASES_OF_SHARES = {
  g: ({ gold }) => gold, b: ({ bread }) => bread, w: ({ wood }) => wood, p: ({ people }) => people,
  t: (amounts) => taxOf(amounts), s: (amounts) => loavesFor(amounts),
};
// Before anybody stands before the king, his amounts are those of this village.
const USUAL_VILLAGE = { gold: 150, bread: 20, wood: 40, people: 100, happiness: 50 };
const MIDDLE_CHANCE = 0.5;

// 0 for a village, 4 for a city.
const sizeOfTown = ({ people = 0 }) => TOWN_SIZES.filter((from) => people >= from).length;

const ofSize = (values, size) => values[Math.min(size, values.length - 1)];
const numbersIn = (text) => (text ? text.split(':').map(Number) : []);

// Every value is [least, most], and chance decides between them.
function readRange(text) {
  const [least, most = least] = text.split('~').map(Number);
  return [least, most];
}

// 'g-20%g(50:80)' -> ['gold', rule], and 'g-50' -> ['gold', -50]
function readAmount(word) {
  const parts = word.match(AMOUNT_WORD);
  if (!parts) throw new Error(`No amount: ${word}`);
  const [, letter, minus, numbers, base, least, most, isWithinStock] = parts;
  const good = GOODS_OF_LETTERS[letter];
  const sign = minus === '-' ? -1 : 1;
  const isPlain = !base && !isWithinStock && /^[\d.]+$/.test(numbers);
  if (isPlain) return [good, sign * Number(numbers)];
  const ranges = numbers.split(':').map(readRange);
  return [good, { good, sign, ranges, base, least: numbersIn(least), most: numbersIn(most), isWithinStock: isWithinStock !== '' }];
}

// 'g-50 h4' -> { gold: -50, happiness: 4 }, and where there is no fixed number, a rule
function readAmounts(text) {
  const words = text.split(' ').filter((word) => word && word !== '-');
  return Object.fromEntries(words.map(readAmount));
}

const isRule = (amount) => typeof amount === 'object';
const hasRules = (change = {}) => Object.values(change).some(isRule);

function shareNow(rule, percent, amounts, size) {
  const whole = BASES_OF_SHARES[rule.base](amounts);
  const part = (Math.max(0, whole) * percent) / 100; // also for a king with debts
  const least = ofSize(rule.least, size) ?? 0;
  const most = ofSize(rule.most, size) ?? Infinity;
  const atLeast = Math.max(least, part);
  return Math.min(most, atLeast);
}

// "chance" is a number from 0 to 1.
function amountNow(rule, amounts, chance) {
  if (!isRule(rule)) return rule;
  const size = sizeOfTown(amounts);
  const [least, most] = ofSize(rule.ranges, size);
  const number = least + (most - least) * chance;
  const wanted = rule.base ? shareNow(rule, number, amounts, size) : number;
  const count = Math.round(wanted);
  const stock = Math.max(0, amounts[rule.good]);
  const possible = rule.isWithinStock ? Math.min(count, stock) : count;
  return possible === 0 ? 0 : rule.sign * possible;
}

function changeNow(change, amounts, chance = MIDDLE_CHANCE) {
  const entries = Object.entries(change).map(([good, rule]) => [good, amountNow(rule, amounts, chance)]);
  const ready = Object.fromEntries(entries);
  if (ready.people < 0) ready.people = -peopleWhoCanGo(-ready.people, amounts);
  return ready;
}

// The last ones always stay.
function peopleWhoCanGo(wanted, { people }) {
  const mayGo = Math.max(0, people - UNREST_RULES.peopleWhoStay);
  return Math.min(wanted, mayGo);
}

// The same for an offer of the realm that is written in one place: 'g-20%g(50) w-30'
const changeOfText = (text, amounts, chance) => changeNow(readAmounts(text), amounts, chance);

// Whether the king could pay all of it without any debts.
function hasEnoughFor(change, amounts) {
  return PRICE_GOODS.every((good) => amounts[good] + (change[good] ?? 0) >= 0 || (change[good] ?? 0) >= 0);
}

// What is said in {gold}, {wood}, {bread} and {people}: always without a sign.
function numbersOf(change) {
  const entries = Object.entries(change).map(([good, amount]) => [good, Math.abs(amount)]);
  return Object.fromEntries(entries);
}

const inTurn = (list, day) => list[day % list.length];

function filled(text = '', numbers = {}) {
  const parts = Object.entries(numbers);
  return parts.reduce((words, [name, number]) => words.replaceAll(`{${name}}`, String(number)), text);
}

// Everything that is said on a visit, with the numbers of now.
function saidWithNumbers({ words, bubbles, thanks, sorry }, numbers) {
  return {
    words: filled(words, numbers), bubbles: bubbles.map((bubble) => filled(bubble, numbers)),
    thanks: filled(thanks, numbers), sorry: filled(sorry, numbers),
  };
}

// ---- a whole visit. What has to be worked out stands in "plan", and what is said is written in "said":
// plan: { change, changeIfRefused, mostShare, luck, event, afterNo, prizes }, said: { words, bubbles, thanks, sorry }
function visitNow(visit, amounts, chance) {
  const { plan, said } = visit;
  const usualChange = changeNow(plan.change, amounts, chance);
  const change = withinShare(usualChange, plan.mostShare, amounts);
  const changeIfRefused = changeNow(plan.changeIfRefused, amounts, chance);
  const ready = { change, changeIfRefused };
  const numbers = numbersOf(change);
  const { people: lostAfterNo = 0 } = changeIfRefused;
  numbers.lost = Math.abs(lostAfterNo); // so many people the king loses with a no
  if (plan.luck) {
    const stake = plan.luck.returnsStake ? Math.abs(change.gold) : 0;
    ready.luck = luckNow(plan.luck, { amounts, chance, stake });
    numbers.prize = prizeOf(ready.luck);
  }
  if (plan.event) {
    ready.event = withChangeNow(plan.event, amounts, chance);
    numbers.prize = ready.event.change.gold;
  }
  if (plan.afterNo) ready.afterNo = withChangeNow(plan.afterNo, amounts, chance);
  if (plan.prizes) ready.prizes = changeNow(plan.prizes, amounts, chance);
  const words = saidWithNumbers(said, numbers);
  return { ...ready, ...words };
}

const withChangeNow = (side, amounts, chance) => ({ ...side, change: changeNow(side.change, amounts, chance) });

// "share" is the largest part of his gold that somebody asks for, or null.
function withinShare(change, share, { gold }) {
  if (!share || !(change.gold < 0)) return change;
  const most = Math.round(Math.max(0, gold) * share);
  const price = Math.min(-change.gold, most);
  return { ...change, gold: price === 0 ? 0 : -price };
}

// luck: { good: { change, lines }, bad: { change, lines }, ... } or { outcomes: [{ change, lines }] }
// "stake" is the gold that comes back with the win.
function luckNow(luck, { amounts, chance, stake = 0 }) {
  if (luck.outcomes) {
    const outcomes = luck.outcomes.map((side) => withChangeNow(side, amounts, chance));
    return { ...luck, outcomes };
  }
  const good = withChangeNow(luck.good, amounts, chance);
  const bad = withChangeNow(luck.bad, amounts, chance);
  if (stake > 0) good.change = { ...good.change, gold: good.change.gold + stake };
  return { ...luck, good, bad };
}

// What he can win is gold, or else wood or bread.
function prizeOf({ good }) {
  const { gold, wood, bread } = good?.change ?? {};
  return gold ?? wood ?? bread;
}
