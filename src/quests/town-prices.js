// The larger the town, the more its guests ask for: gold, bread and wood. Whoever takes more gold for bread or for new people also
// brings more of them. The first days are the same for everybody. A deal, whatever is sold by the piece and the gold of the attackers
// cost the same everywhere, and nobody asks for more who pays for what he takes.
const TOWN_PRICES = {
  firstDay: 11, // before it nothing costs more
  steps: [{ above: 900, factor: 2.5 }, { above: 330, factor: 2 }, { above: 120, factor: 1.5 }, { above: 50, factor: 1.25 }], // of people
  goldStep: 5, // gold stays a round number
};
const MOST_TOWN_FACTOR = TOWN_PRICES.steps[0].factor;
const PRICED_GOODS = ['gold', 'bread', 'wood'];
const GOODS_THAT_GROW = ['bread', 'people'];
// The most that still sounds like "some bread" or "a sack of bread". Gold is always "a few coins" until a guest says the number, and
// wood always has one.
const PRICE_SIZES = { gold: [], bread: [9, 19], wood: [] };
const EXACT_PRICE_FROM = 50; // gold
const PRICE_NOTES = { exact: '(Bigger town, bigger prices: {count} gold.)', higher: '(Bigger town, bigger prices!)', everything: '(That is all your bread.)' };
const LEAST_BREAD_FOR_HUNGRY = 15;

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

function growsWithTown({ change = {}, mission, sells, takesAll, eats }) {
  const isTrade = (change.gold ?? 0) > 0;
  const isAttackForGold = Boolean(eats) && (change.gold ?? 0) < 0;
  const isSpecial = Boolean(mission || sells || takesAll || isAttackForGold);
  return !isTrade && !isSpecial && takenGoods(change).length > 0;
}

function changeInTown(change, factor) {
  const prices = takenGoods(change).map((good) => {
    const price = priceInTown(good, -change[good], factor);
    return [good, -price];
  });
  return { ...change, ...Object.fromEntries(prices), ...goodsForMore(change, factor) };
}

// What the king gets for his gold, so that a dearer town still makes a fair trade.
function goodsForMore(change, factor) {
  const isSold = (change.gold ?? 0) < 0;
  const goods = isSold ? GOODS_THAT_GROW.filter((good) => (change[good] ?? 0) > 0) : [];
  const larger = goods.map((good) => [good, Math.round(change[good] * factor)]);
  return Object.fromEntries(larger);
}

// Whoever needs wood builds something, and he says how much of both, also when it is little gold.
function goodsWithNumber(change) {
  const { gold = 0, wood = 0 } = change;
  const isBuilding = wood < 0;
  if (isBuilding) return takenGoods(change).filter((good) => good !== 'bread');
  return -gold >= EXACT_PRICE_FROM ? ['gold'] : [];
}

// ---- what he says about it. A number that he has said is another one now, and a hint that is too small gets a note behind it.
function noteAboutPrice(before, after) {
  const gold = -(after.gold ?? 0);
  if (gold >= EXACT_PRICE_FROM) return PRICE_NOTES.exact.replace('{count}', String(gold));
  const isLarger = (good) => sizeOfPrice(good, -after[good]) > sizeOfPrice(good, -before[good]);
  const isHintTooSmall = takenGoods(after).some(isLarger);
  return isHintTooSmall ? PRICE_NOTES.higher : '';
}

// How the changed bubbles were made: new bubble -> { english, numbers } or { english, note }. The server sends it along with a guest,
// and the page makes the same bubble again with retell(), because only then it can be translated there.
const retoldBubbles = new Map();

// All the steps to this bubble, the first one first. None when it is said as it is written.
function stepsTo(bubble) {
  const step = retoldBubbles.get(bubble);
  if (!step) return [];
  const earlier = stepsTo(step.english);
  return [...earlier, step];
}

function retell({ english, numbers, note }) {
  return numbers ? withOtherNumbers(english, new Map(numbers)) : withNote(english, note);
}

// "numbers" says for every price of a small town what it is now. All of them are changed at once, so no new number is taken for an old one.
function withOtherNumbers(bubble, numbers) {
  const saidOnes = [...numbers.keys()].join('|');
  const anyNumber = new RegExp(`\\b(?:${saidOnes})\\b`, 'g');
  if (bubble.search(anyNumber) < 0) return bubble;
  const change = (text) => text.replace(anyNumber, (said) => numbers.get(said));
  const retold = sayDifferently(bubble, change);
  retoldBubbles.set(retold, { english: bubble, numbers: [...numbers] });
  return retold;
}

function withNote(bubble, note) {
  const change = (text, translate) => `${text} ${translate(note)}`;
  const retold = sayDifferently(bubble, change);
  retoldBubbles.set(retold, { english: bubble, note });
  return retold;
}

function bubblesInTown(bubbles, before, after) {
  const saidGoods = goodsWithNumber(before);
  if (saidGoods.length > 0) {
    const pairs = saidGoods.map((good) => [String(-before[good]), String(-after[good])]);
    const numbers = new Map(pairs);
    return bubbles.map((bubble) => withOtherNumbers(bubble, numbers));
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

// Whoever eats bread never asks for more than there is in the store, but he is not content with crumbs. "asked" is what he says in a
// small town.
function withBreadInStore(priced, asked, { bread }) {
  const wanted = -(priced.change.bread ?? 0);
  const possible = Math.max(LEAST_BREAD_FOR_HUNGRY, bread);
  if (wanted <= possible) return priced;
  const change = { ...priced.change, bread: -possible };
  const isEverything = possible === bread;
  if (!isEverything) return { ...asked, change };
  const usual = bubblesOf(asked);
  const last = usual.length - 1;
  const lastWithNote = withNote(usual[last], PRICE_NOTES.everything);
  const bubbles = usual.with(last, lastWithNote);
  return { ...asked, change, bubbles, words: bubbles.join(' ') };
}
