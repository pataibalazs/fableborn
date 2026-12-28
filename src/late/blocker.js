// A quest: somebody stands on the road to the town and lets nobody in. As long as he is there nobody new comes: not in the evening,
// and no guest who brings people. Every day one of the two knights offers to beat him, and he wins every second time. Whoever
// loses comes home hurt, and on the next day the other one tries it.
const BLOCKER_RULES = { price: 150, mostOfPurse: 0.5, leastPrice: 20, winShare: 0.5, joy: 6, cardEvery: 3 };
const KNIGHT_VISIT = 'fight-';

const BLOCKER_WORDS = {
  name: 'Ulric Standstill',
  title: 'The road is closed',
  goal: 'A knight beats him, and the road is free again.',
  begins: 'A huge man stands on the road and lets nobody into your town.',
  stays: 'He is still standing on the road. Nobody new came to your town.',
  lost: 'The knight lost the fight and came home hurt. The road is still closed.',
  won: 'The knight won! The road is free, and new people can come again.',
};

// What the knights say: the first time, and when somebody has lost already.
const KNIGHT_OFFERS = {
  'sir-evenfall': {
    first: 'A huge man blocks the road, Your Majesty. While he stands there, nobody new can come. For {price} gold I fight him. Maybe I win, maybe I lose. Shall I go?',
    again: 'He is still on the road, Your Majesty, and people have to turn back. For {price} gold I fight him today. He is strong, so I may lose. Shall I go?',
    thanks: 'Then I ride. In the evening you will know how it went.', sorry: 'Then he stays there, and nobody comes in.',
  },
  'sir-oddbright': {
    first: 'Your Majesty, a huge man blocks the road and lets nobody into your town! For {price} gold I fight him. I win every second time. May I try?',
    again: 'I want to fight the man on the road, Your Majesty! For {price} gold I try it today. I may lose, but somebody has to do it. May I?',
    thanks: 'Hurrah! I ride at once. Look out for me in the evening!', sorry: 'Then the road stays closed. What a pity!',
  },
};
const KNIGHTS_OF_ROAD = Object.keys(KNIGHT_OFFERS);
const CHEAP_FIGHT = { said: '{price} gold', hinted: 'a small purse' }; // for a king who has hardly anything

const knightOfVisit = (visitorId) => visitorId.replace(KNIGHT_VISIT, '');

// The knights fight on the road and have no time for a dragon.
const isKnightOfRoad = (id) => KNIGHTS_OF_ROAD.includes(id);

// Not the one who has just lost, and nobody whose family mourns, unless there is no other.
function nextKnight(lastKnight, effects) {
  const rested = KNIGHTS_OF_ROAD.filter((id) => id !== lastKnight);
  const free = rested.filter((id) => !effects.isMourning(id));
  const alive = KNIGHTS_OF_ROAD.filter((id) => !effects.isMourning(id));
  return free[0] ?? alive[0] ?? rested[0];
}

function priceOfFight({ gold }) {
  const { price, mostOfPurse, leastPrice } = BLOCKER_RULES;
  const possible = Math.floor((gold * mostOfPurse) / 10) * 10;
  const wanted = Math.min(price, possible);
  return Math.max(leastPrice, wanted);
}

function offerOfKnight({ first, again }, tried, price) {
  const words = tried > 0 ? again : first;
  const { said, hinted } = CHEAP_FIGHT;
  const isCheap = price < EXACT_PRICE_FROM;
  return isCheap ? words.replace(said, hinted) : filled(words, { price });
}

// How the evening looks: after a fight always, otherwise only now and then.
function cardOfRoad({ days, fight }) {
  const { begins, stays, lost } = BLOCKER_WORDS;
  if (fight) return { line: lost, picture: 'blocker-bad' };
  if (days === 0) return { line: begins, picture: 'blocker-bad' };
  return days % BLOCKER_RULES.cardEvery === 0 ? { line: stays, picture: 'blocker-bad' } : {};
}

KNIGHTS_OF_ROAD.forEach((id) => {
  const { name, rank } = TODAYS_CAST.get(id);
  addLateVisitor(`${KNIGHT_VISIT}${id}`, { name, rank, voice: CAST_VOICES[id], look: TODAYS_LOOKS[id] });
});

addLateStory({
  id: 'blocker',
  isQuest: true,
  restDays: 30,

  // Somebody must want to come in, or nobody would notice him.
  isReady({ amounts }) {
    return arrivalsFor(amounts) >= 3;
  },

  begin() {
    return { days: 0, missed: 0, tried: 0, lastKnight: '', fight: null };
  },

  // Whether nobody can come into the town now. After a victory the road is free on the same evening.
  blocksRoad({ own }) {
    return own.fight?.isWon !== true;
  },

  visitorsOf({ own, effects }) {
    if (own.days === 0) return []; // nobody has seen him yet
    const id = nextKnight(own.lastKnight, effects);
    return [`${KNIGHT_VISIT}${id}`];
  },

  requestOf({ visitorId, amounts, own, audience }) {
    const id = knightOfVisit(visitorId);
    const offer = KNIGHT_OFFERS[id];
    const price = priceOfFight(amounts);
    const words = offerOfKnight(offer, own.tried, price);
    const name = audience.guestBook.nameOf(id);
    return { name, words, thanks: offer.thanks, sorry: offer.sorry, change: { gold: -price }, changeIfRefused: {} };
  },

  // How the fight goes is decided with the yes, so nobody can try it again by closing the page.
  answer({ visitorId, accepted, own }) {
    if (!accepted) return own;
    const isWon = Math.random() < BLOCKER_RULES.winShare;
    return { ...own, tried: own.tried + 1, lastKnight: knightOfVisit(visitorId), fight: { isWon } };
  },

  evening({ own, effects }) {
    const { title, won } = BLOCKER_WORDS;
    const look = 'blocker';
    const isFree = own.fight?.isWon === true;
    if (isFree) return { own: null, change: { happiness: BLOCKER_RULES.joy }, title, look, line: won, picture: 'blocker-good' };
    const card = cardOfRoad(own);
    const missed = own.missed + effects.turnedAway;
    const next = { ...own, days: own.days + 1, missed, fight: null };
    return { own: next, change: {}, title, look, ...card };
  },

  quest({ own }) {
    const { days, missed, tried } = own;
    const rows = [
      ['Days without new people', days],
      ['People who had to turn back', missed],
      ['Knights who tried it', tried],
      ['Chance of a knight', '50%'],
    ];
    return { title: BLOCKER_WORDS.title, goal: BLOCKER_WORDS.goal, rows };
  },
});
