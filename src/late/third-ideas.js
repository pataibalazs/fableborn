// Ideas for the third button, see quests/third-answer.js. Nobody has it in the game before the owner has picked him: approvedThirds is
// the list of the ids. Each idea makes the third answer of a request that is ready, with the numbers of now, or null when it makes no
// sense today. "own" is what a running story has saved. Before an id goes into that list, the most that he can bring has to be told to
// the ranking as well (tools/ranking/write-numbers.mjs), or the server does not believe the gold.
const THIRD_RULES = {
  viking: { chance: 0.5, prize: { gold: 60, happiness: 3 }, dearer: 1.3 },
  ogre: { chance: 0.65, wood: 40, happiness: 3, eatsMore: 0.5 }, // of the bread that he wanted
  haggling: { chance: 0.5, part: 0.5 },
  trader: { chance: 0.7, happiness: 5 },
  swap: { chance: 0.6, happiness: 8, gold: 90 },
  mirror: { chance: 0.5, gold: 120, bread: 40, goldOfBread: 40 },
  taxes: { chance: 0.6, happiness: 2, people: 4 },
  villagers: { chance: 0.55, happiness: 6, angrier: 2 },
  bet: { times: 2 },
};

const THIRD_WORDS = {
  viking: {
    label: 'Arm-wrestle!',
    good: 'By Thor, you are strong! Take this. I sail home.',
    bad: 'Ha! I win! Now it costs {price} gold. Then I sail home.',
  },
  ogre: {
    label: 'Work for me!',
    thanks: 'WORK? FOR BREAD? I HAVE NEVER DONE THAT. GOOD, I TRY IT.',
    good: 'Grumbold carried whole trees to your castle. He ate nobody today.',
    bad: 'Grumbold ate his wages, the bread of the cook and a wheelbarrow.',
  },
  haggling: {
    label: 'Half the price!',
    good: 'You are a hard man, king. I like that. Take the bananas!',
    bad: 'Half? My bananas have their pride! We are leaving.',
  },
  trader: {
    label: 'You go first!',
    thanks: 'Me, bro? With MY gold? Okay. Watch and learn!',
    good: 'Bro, my own gold is gone. The whole town laughs at me. Can I eat with you?',
    bad: 'TEN TIMES MORE, BRO! And all of it is mine. You only watched.',
  },
  swap: {
    label: 'Let us swap!',
    thanks: 'I sit on the throne, and you wear my old coat? With pleasure!',
    good: 'In an old coat you heard in the inn what people need, and you helped them.',
    bad: 'He sat on your throne all day and gave your gold to his friends.',
  },
  mirror: {
    label: 'Look in here!',
    good: 'Is that me? So beautiful! One snake turned to gold. Keep it.',
    bad: 'A mirror! My look flew into your pantry. Now the bread is gold.',
  },
  taxes: {
    label: 'Only the rich!',
    good: '(He is back already.) They were angry, but here is the gold!',
    bad: '(He is back already.) The rich have packed up and moved away!',
  },
  villagers: {
    label: 'Sit with them!',
    good: 'THE KING SITS DOWN WITH US! Good, then we can talk.',
    bad: 'YOU ARE WARM IN HERE, AND WE ARE NOT! Now we are even angrier!',
  },
  bet: { label: 'Double it!', thanks: 'A thousand gold? Ha! Then I dance twice as fast!' },
  dice: {
    label: 'Turn it around!',
    won: 'That makes {sum}. So you win my part, Your Majesty! {stake} gold.',
    lost: 'That makes {sum}. So I win your part! That is {prize} gold.',
  },
};

// Two ways how it can end.
const goodOrBad = (chance, good, bad) => [{ share: chance, ...good }, { share: 1 - chance, ...bad, mood: 'sad' }];

// He likes it either way.
const withSmile = (outcomes) => outcomes.map((outcome) => ({ ...outcome, mood: 'happy' }));

// How it went only turns out in the evening, so nobody may see it on his face.
const onlyLater = withSmile;

function wrestleWithViking({ request }) {
  const { chance, prize, dearer } = THIRD_RULES.viking;
  const { label, good, bad } = THIRD_WORDS.viking;
  const usualPrice = -request.change.gold;
  const price = Math.round(usualPrice * dearer / 10) * 10;
  const won = { thanks: good, change: prize };
  const lost = { thanks: filled(bad, { price }), change: { gold: -price } };
  return { label, outcomes: withSmile(goodOrBad(chance, won, lost)) };
}

function hireOgre({ request }) {
  const { chance, wood, happiness, eatsMore } = THIRD_RULES.ogre;
  const { label, thanks, good, bad } = THIRD_WORDS.ogre;
  const { bread } = request.change;
  const wages = { thanks, change: { bread } };
  const moreBread = Math.round(bread * eatsMore);
  const works = { ...wages, evening: { change: { wood, happiness }, line: good } };
  const eats = { ...wages, evening: { change: { bread: moreBread }, line: bad } };
  return { label, outcomes: onlyLater(goodOrBad(chance, works, eats)) };
}

function haggleWithBanana({ request }) {
  const { chance, part } = THIRD_RULES.haggling;
  const { label, good, bad } = THIRD_WORDS.haggling;
  const { gold, ...goods } = request.change;
  const cheaper = { ...goods, gold: Math.round(gold * part) };
  return { label, outcomes: goodOrBad(chance, { thanks: good, change: cheaper }, { thanks: bad }) };
}

function letTraderBegin({ request }) {
  const isAboutGold = request.change.gold < 0; // a king without gold gets some from him
  if (!isAboutGold) return null;
  const { chance, happiness } = THIRD_RULES.trader;
  const { label, thanks, good, bad } = THIRD_WORDS.trader;
  const loses = { thanks, evening: { change: { happiness }, line: good } };
  const wins = { thanks, evening: { change: {}, line: bad } };
  return { label, outcomes: onlyLater(goodOrBad(chance, loses, wins)) };
}

function swapWithDouble({ amounts }) {
  const { chance, happiness, gold } = THIRD_RULES.swap;
  const { label, thanks, good, bad } = THIRD_WORDS.swap;
  const given = takenFromPurse(amounts, gold);
  if (given === 0) return null;
  const helps = { thanks, evening: { change: { happiness }, line: good } };
  const wastes = { thanks, evening: { change: { gold: -given }, line: bad } };
  return { label, outcomes: onlyLater(goodOrBad(chance, helps, wastes)) };
}

function holdUpMirror({ amounts }) {
  const { chance, gold, bread, goldOfBread } = THIRD_RULES.mirror;
  const { label, good, bad } = THIRD_WORDS.mirror;
  if (amounts.bread < bread) return null;
  const flattered = { thanks: good, change: { gold } };
  const startled = { thanks: bad, change: { bread: -bread, gold: goldOfBread } };
  return { label, outcomes: goodOrBad(chance, flattered, startled) };
}

function taxTheRich({ request }) {
  const { chance, happiness, people } = THIRD_RULES.taxes;
  const { label, good, bad } = THIRD_WORDS.taxes;
  const { gold } = request.change;
  const paid = { thanks: good, change: { gold, happiness } };
  const moved = { thanks: bad, change: { people: -people } };
  return { label, outcomes: goodOrBad(chance, paid, moved) };
}

function sitWithVillagers({ request }) {
  const wantGold = request.change.gold < 0;
  if (!wantGold) return null;
  const { chance, happiness, angrier } = THIRD_RULES.villagers;
  const { label, good, bad } = THIRD_WORDS.villagers;
  const refused = request.changeIfRefused;
  const angry = { ...refused, happiness: refused.happiness * angrier };
  return { label, outcomes: goodOrBad(chance, { thanks: good, change: { happiness } }, { thanks: bad, change: angry }) };
}

// His bet for twice as much. The answer reaches the story, see neighbour.js.
function doubleBet({ amounts }) {
  const prize = NEIGHBOUR_RULES.prize * THIRD_RULES.bet.times;
  const canPay = takenFromPurse(amounts, prize) === prize;
  return canPay ? { ...THIRD_WORDS.bet } : null;
}

// The king plays the part of the player: he gets the stake when he would have lost, and pays the prize when he would have won.
function turnDiceAround({ amounts, own }) {
  const { offer, faces } = own;
  const { label, won, lost } = THIRD_WORDS.dice;
  const stake = stakeOfDice(own);
  const prize = stake * offer.times;
  const canPay = takenFromPurse(amounts, prize) === prize;
  if (!canPay) return null;
  const sum = sumOfDice(faces);
  const isWon = !isDiceWon(offer, sum);
  const thanks = filled(isWon ? won : lost, { sum, stake, prize });
  const change = { gold: isWon ? stake : -prize };
  return { label, thanks, change, mood: isWon ? 'sad' : 'happy', dice: { faces } };
}

const THIRD_IDEAS = {
  'ragnar-lothbrok': wrestleWithViking,
  grumbold: hireOgre,
  'don-banana': haggleWithBanana,
  'griselda-the-witch': letTraderBegin,
  'kingsley-knockoff': swapWithDouble,
  'madame-dusa': holdUpMirror,
  [TAX_COLLECTOR]: taxTheRich,
  [ANGRY_VILLAGERS]: sitWithVillagers,
  [NEIGHBOUR]: doubleBet,
  [DICE]: turnDiceAround,
};

const isThirdApproved = (id) => approvedThirds.includes(id);

// Whatever comes of it, the king can pay it.
function canPayThird({ outcomes, change = {} }, amounts) {
  const changes = outcomes ? outcomes.map((outcome) => outcome.change ?? {}) : [change];
  return changes.every((one) => whyNotPayable(one, amounts) === '');
}

function withThirdIdea(request, amounts, own) {
  const isPossible = isThirdApproved(request.id) && !request.isForced;
  if (!isPossible) return request;
  const third = THIRD_IDEAS[request.id]({ request, amounts, own });
  const isFair = third !== null && canPayThird(third, amounts);
  return isFair ? { ...request, third } : request;
}
