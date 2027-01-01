// The gold mine, a deal that can fall in. Then some people are inside, it brings nothing, and the miner comes for help every day.
// Every no makes the town sadder, like any other no, and on the third evening they are lost. After that he only asks
// for the mine, every few days until the king pays. A king who closes the mine while they are inside loses them at once.
const MINE = {
  guest: MINE_GUEST,
  safeEvenings: 7, // the first evenings, on which nothing happens
  safeAfterRepair: 10,
  chance: 0.03, // on every evening after those
  fallsFrom: 20, // people, and only when the king could help
  inside: 'p1%p(8)', // how many people, see amounts.js
  rescue: 'g-20%g(50:80:120:160:200) w-30:50:80:90:100',
  eveningsInside: 3, // on the last one they are lost
  sadness: { happiness: -20 }, // when nobody gets them out
  opening: { gold: -150, wood: -60 }, // when nobody is inside any more: as much as a new mine
  daysToAskAgain: 4,
};
const RESCUE_VISIT = 'rescue-';
const isRescue = ({ id }) => id.startsWith(RESCUE_VISIT);
const isMine = ({ id, isMission }) => isMission === true && id === MINE.guest;

const RESCUE_THANKS = 'Thank you! We begin at once. Tonight they are home.';
const RESCUE_WAITS = 'Then we dig with our hands, Your Majesty. I come again tomorrow.';
const RESCUE_WORDS = {
  buried: [ // one for each day on which he asks
    {
      words: 'The mine fell in last night, Your Majesty! Our miners are still inside! I need {gold} gold and {wood} wood to get them out, and the whole town is afraid. Will you help?',
      thanks: RESCUE_THANKS, sorry: RESCUE_WAITS,
    },
    {
      words: 'They are still inside, Your Majesty! We can hear them knocking. I need {gold} gold and {wood} wood to get them out. Will you help them now?',
      thanks: RESCUE_THANKS, sorry: RESCUE_WAITS,
    },
    {
      words: 'The knocking gets quieter, Your Majesty. *Tonight it will be too late.* I need {gold} gold and {wood} wood to get them out. Will you help them now?',
      thanks: RESCUE_THANKS, sorry: 'Then they are lost, Your Majesty. The mine stays closed.',
    },
  ],
  closed: {
    words: 'The mine is still closed, Your Majesty. I need {gold} gold and {wood} wood to open it again. Until then we cannot dig for gold. Will you pay?',
    thanks: 'Good! Tonight we dig for gold again.',
    sorry: 'Then it stays closed, and there is no gold.',
  },
  collapsed: 'The mine fell in tonight! Our miners are still inside.',
  blast: 'The explosion shook the hill, and the mine fell in! Our miners are still inside.',
  inside: 'Our miners are still in the mine. The whole town is afraid.',
  lost: 'Nobody helped in time. The miners did not come home.',
  saved: 'All the miners are out, and the mine is open again.',
  opened: 'The way is free, and the mine is open again.',
};

// ---- the evening of a mine that is open
const couldHelpMiners = (amounts) => amounts.people >= MINE.fallsFrom && hasEnoughFor(priceOfRescue(amounts), amounts);

// Whether it falls in tonight. "safe" is how many evenings are left on which that cannot happen.
// "isShaken": somebody has made an explosion beside it, see late/blast.js.
function fallsIn(effect, amounts) {
  const { safe = MINE.safeEvenings, isShaken } = effect;
  if (!isMine(effect)) return false;
  if (isShaken) return true;
  return safe === 0 && couldHelpMiners(amounts) && Math.random() < MINE.chance;
}

// The evening on which it falls in: nothing comes, and the card says it, also when the king did not want to see its picture any more.
function mineOnBadEvening(effect, amounts) {
  const lived = (effect.lived ?? 0) + 1;
  const { isShaken, ...mine } = effect;
  const line = isShaken ? RESCUE_WORDS.blast : RESCUE_WORDS.collapsed;
  const next = { ...mine, lived, isCollapsed: true, isBuried: true, isAsking: true, inside: changeOfText(MINE.inside, amounts).people };
  const part = { id: effect.id, change: {}, isDeal: true, outcome: 'bad', line };
  return { next, part };
}

// The same mine after an evening on which it was open.
function withSafeEvenings(effect) {
  if (!isMine(effect)) return effect;
  const { safe = MINE.safeEvenings, reopened, ...known } = effect;
  return { ...known, safe: Math.max(0, safe - 1) };
}

// An evening on which the eight are inside: { next, part }. On the last one they are lost, and only that one has a card.
function eveningInside(mine) {
  const evenings = (mine.eveningsInside ?? 0) + 1;
  const isLost = evenings >= MINE.eveningsInside;
  const told = { id: mine.id, isDeal: true };
  if (!isLost) {
    const part = { ...told, change: {}, isQuiet: true, line: RESCUE_WORDS.inside };
    return { next: { ...mine, eveningsInside: evenings }, part };
  }
  const change = changeWhenLost(mine);
  const part = { ...told, change, outcome: 'lost', line: RESCUE_WORDS.lost };
  return { next: mineWithoutPeople(mine), part };
}

const INSIDE_IN_OLDER_KINGDOMS = 8;
const changeWhenLost = ({ inside = INSIDE_IN_OLDER_KINGDOMS }) => ({ people: -inside, ...MINE.sadness });

// The mine when nobody is alive inside any more: closed until the king pays for a new way in.
function mineWithoutPeople(mine) {
  const { isBuried, isAsking, eveningsInside, inside, ...closed } = mine;
  return { ...closed, askIn: MINE.daysToAskAgain };
}

// While it stands still, the evenings go by until its owner asks again: { next, part }. There is only a part while people are inside.
function mineStandingStill(effect) {
  const lived = (effect.lived ?? 0) + 1;
  const mine = { ...effect, lived };
  const { isBuried, isAsking, askIn = 0 } = mine;
  if (isBuried) return eveningInside(mine);
  if (isAsking) return { next: mine };
  const evenings = Math.max(0, askIn - 1);
  if (evenings > 0) return { next: { ...mine, askIn: evenings } };
  return { next: { ...mine, askIn: 0, isAsking: true } };
}

// ---- before the king
const priceOfRescue = (amounts) => changeOfText(MINE.rescue, amounts);

function rescueRequest(request, mine, amounts) {
  const { buried, closed } = RESCUE_WORDS;
  const isAnybodyInside = mine?.isBuried === true;
  const evenings = mine?.eveningsInside ?? 0;
  const { words, thanks, sorry } = isAnybodyInside ? buried[evenings] : closed;
  const change = isAnybodyInside ? priceOfRescue(amounts) : { ...MINE.opening };
  const said = spokenWords(filled(words, numbersOf(change)));
  return { ...request, ...said, thanks, sorry, change, changeIfRefused: {} };
}

// A yes changes the mine itself: it works again on the same evening. After a no they are still inside, and he comes again tomorrow.
function settleMine(mine, accepted) {
  const { isBuried } = mine;
  if (accepted) {
    ['isAsking', 'isBuried', 'eveningsInside', 'inside', 'isCollapsed', 'askIn'].forEach((key) => delete mine[key]);
    Object.assign(mine, { safe: MINE.safeAfterRepair, reopened: isBuried ? 'saved' : 'opened' });
    return;
  }
  if (isBuried) return;
  delete mine.isAsking;
  mine.askIn = MINE.daysToAskAgain;
}

// How much wood is missing for the repair on the next day, so that somebody can bring it.
function isWoodForMineMissing(amounts) {
  const { wood } = priceOfRescue(amounts);
  return amounts.wood + wood < STOCK_LIMITS.wood;
}

{
  const { name, rank } = TODAYS_CAST.get(MINE.guest);
  const { voice } = MISSION_WORDS[MINE.guest];
  const [first] = RESCUE_WORDS.buried;
  const visit = { ...first, ...spokenWords(first.words) };
  addMissionVisitor(`${RESCUE_VISIT}${MINE.guest}`, { name, rank, voice, look: TODAYS_LOOKS[MINE.guest], visit });
}
