// The larger the town, the more its guests ask for: gold, bread and wood. The first days are the same for everybody. A deal and
// whatever is sold by the piece cost the same everywhere, and nobody asks for more who pays for what he takes.
const TOWN_PRICES = {
  firstDay: 11, // before it nothing costs more
  steps: [{ above: 900, factor: 2.5 }, { above: 330, factor: 2 }, { above: 120, factor: 1.5 }, { above: 50, factor: 1.25 }], // of people
  goldStep: 5, // gold stays a round number
};
const MOST_TOWN_FACTOR = TOWN_PRICES.steps[0].factor;
const PRICED_GOODS = ['gold', 'bread', 'wood'];
// The most that still sounds like "a few coins" or "a full purse". From "exactFrom" on a guest says the number.
const PRICE_SIZES = { gold: [40, 99], bread: [9, 19], wood: [9, 19] };
const EXACT_PRICE_FROM = 100; // gold
const PRICE_NOTES = { exact: '(Bigger town, bigger prices: {count} gold.)', higher: '(Bigger town, bigger prices!)' };

function townFactor({ people }, day) {
  const { firstDay, steps } = TOWN_PRICES;
  if (day < firstDay) return 1;
  const step = steps.find(({ above }) => people > above);
  return step?.factor ?? 1;
}

// "price" is more than 0.
function priceInTown(good, price, factor) {
  const step = good === 'gold' ? TOWN_PRICES.goldStep : 1;
  const steps = Math.round((price * factor) / step);
  return steps * step;
}

const takenGoods = (change) => PRICED_GOODS.filter((good) => (change[good] ?? 0) < 0);
const sizeOfPrice = (good, price) => PRICE_SIZES[good].filter((most) => price > most).length;

function growsWithTown({ change = {}, mission, sells, takesAll }) {
  const isTrade = (change.gold ?? 0) > 0;
  const isSpecial = Boolean(mission || sells || takesAll);
  return !isTrade && !isSpecial && takenGoods(change).length > 0;
}

function changeInTown(change, factor) {
  const prices = takenGoods(change).map((good) => {
    const price = priceInTown(good, -change[good], factor);
    return [good, -price];
  });
  return { ...change, ...Object.fromEntries(prices) };
}

// ---- what he says about it. A number that he has said is another one now, and a hint that is too small gets a note behind it.
function noteAboutPrice(before, after) {
  const gold = -(after.gold ?? 0);
  if (gold >= EXACT_PRICE_FROM) return PRICE_NOTES.exact.replace('{count}', String(gold));
  const isLarger = (good) => sizeOfPrice(good, -after[good]) > sizeOfPrice(good, -before[good]);
  const isHintTooSmall = takenGoods(after).some(isLarger);
  return isHintTooSmall ? PRICE_NOTES.higher : '';
}

function withOtherNumber(bubble, said, now) {
  const number = new RegExp(`\\b${said}\\b`);
  if (!number.test(bubble)) return bubble;
  const change = (text) => text.replace(number, String(now));
  return sayDifferently(bubble, change);
}

function withNote(bubble, note) {
  const change = (text, translate) => `${text} ${translate(note)}`;
  return sayDifferently(bubble, change);
}

function bubblesInTown(bubbles, before, after) {
  const said = -(before.gold ?? 0);
  if (said >= EXACT_PRICE_FROM) {
    const now = -after.gold;
    return bubbles.map((bubble) => withOtherNumber(bubble, said, now));
  }
  const note = noteAboutPrice(before, after);
  if (note === '') return bubbles;
  const last = bubbles.length - 1;
  const lastWithNote = withNote(bubbles[last], note);
  return bubbles.with(last, lastWithNote);
}

// The request as it is in a town of this size.
function withTownPrices(request, amounts, day) {
  const factor = townFactor(amounts, day);
  if (factor === 1 || !growsWithTown(request)) return request;
  const change = changeInTown(request.change, factor);
  const usual = bubblesOf(request);
  const bubbles = bubblesInTown(usual, request.change, change);
  const words = bubbles.join(' ');
  return { ...request, change, bubbles, words };
}
