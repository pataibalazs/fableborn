// How guests who say no number tell how much they take. Every hint belongs to one good and one size.
// From 30 gold on, and for wood, a guest says the number instead, see said-prices.js.
const SIZES = { // the most that still belongs to a size
  gold: { small: Infinity },
  bread: { small: 9, middle: 19, big: Infinity },
};

const PRICE_HINTS = {
  gold: {
    small: [
      'a few coins', 'wheels need coins', 'a small purse', 'a handful of gold', 'a little gold', 'some gold', 'a purse of gold', 'a purse for',
      'less than a good horse', 'costs the same', 'the lemon was not free', 'a few... zzz... coins', 'a few small coins', 'a few shiny coins', 'a few muddy coins', 'a handful of coins', 'a handful... zzz... of coins',
      'a hat full of coins', 'a sleeve of coins', 'a pocketful of coins', 'a jar of coins', 'a bowl of coins', 'a small bag of coins', 'a beakful of coins',
      'a few beakfuls of coins', 'a pawful of coins', 'a clawful of coins', 'a cheekful of coins', 'a mouthful of coins', 'a pinch of gold', 'a drop of gold',
      'a little of your gold', 'gold not worth mentioning', 'a little wool money', 'small change', 'only pennies', 'a mere trifle', 'the price of a supper', 'a small tip',
      'a small fee', 'a small wage', 'a modest wage', 'it is a small foot', 'cost as little as he weighs', 'costs hardly anything', 'not much more', 'not expensive',
      'costs... zzz... not much', 'not dear', 'next to nothing', 'costs very little', 'costs... very... little', 'it costs little', 'cost only a little',
      'asks for little', 'is cheap', 'very cheap', 'surprisingly cheap', 'a cheap one', 'a cheap rug', 'very small prices', 'a simple lantern', 'a thin book',
      'a spoon of honey',
    ],
  },
  bread: {
    small: [
      'some bread', 'a little bread', 'a spoonful', 'one slice', 'a plate of everything', 'a pot of soup', 'a few seeds', 'eats like a bird', 'a few bowls',
      'the second one may be small', 'a snack', 'a whole ham', 'a small sausage', 'half a cake', 'a bit hungrier', 'a few apples', 'an apple or two', 'for a few more',
      'a small corner', 'small bites', 'a light supper',
    ],
    middle: ['a basket of bread', 'a big basket of bread', 'a sack of bread'],
    big: ['a cartload of bread'],
  },
};

function sizeOf(good, amount) {
  const sizes = Object.entries(SIZES[good]);
  const [size] = sizes.find(([, most]) => amount <= most);
  return size;
}

// The hints for one good in a request: { hint, size }.
function hintsIn(words, good) {
  const text = words.toLowerCase();
  const sizes = Object.entries(PRICE_HINTS[good]);
  const all = sizes.flatMap(([size, hints]) => hints.map((hint) => ({ hint, size })));
  return all.filter(({ hint }) => text.includes(hint));
}

module.exports = { SIZES, PRICE_HINTS, sizeOf, hintsIn };
