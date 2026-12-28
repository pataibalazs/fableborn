// The gold mine, a deal that can fall in. While it stands still it brings nothing, and the miner comes for help: first for the eight
// people who are still inside, and later, when they are lost, only for the mine. He asks again every few days until the king pays.
const MINE = {
  guest: MINE_GUEST,
  safeEvenings: 7, // the first evenings, on which nothing happens
  safeAfterRepair: 10,
  chance: 0.04, // on every evening after those
  inside: 8, // people
  repair: { gold: -100, wood: -80 },
  sadness: { happiness: -12 }, // when nobody gets them out
  daysToAskAgain: 4,
};
const RESCUE_VISIT = 'rescue-';
const isRescue = ({ id }) => id.startsWith(RESCUE_VISIT);
const isMine = ({ id, isMission }) => isMission === true && id === MINE.guest;

const RESCUE_WORDS = {
  buried: {
    words: 'The mine fell in last night, Your Majesty! Eight people are still inside! // I need 100 gold and 80 wood to get them out. Until then we cannot dig for gold. Will you help?',
    thanks: 'Thank you! We begin at once. Tonight they are home.',
    sorry: 'Then they are lost, Your Majesty. The mine stays closed.',
  },
  closed: {
    words: 'The mine is still closed, Your Majesty. I need 100 gold and 80 wood to open it again. Until then we cannot dig for gold. Will you pay?',
    thanks: 'Good! Tonight we dig for gold again.',
    sorry: 'Then it stays closed, and there is no gold.',
  },
  collapsed: 'The mine fell in tonight! Eight people are still inside.',
  saved: 'All eight are out, and the mine is open again.',
  opened: 'The way is free, and the mine is open again.',
};

// ---- the evening of a mine that is open
// Whether it falls in tonight. "safe" is how many evenings are left on which that cannot happen.
function fallsIn(effect) {
  const { safe = MINE.safeEvenings } = effect;
  return isMine(effect) && safe === 0 && Math.random() < MINE.chance;
}

// The evening on which it falls in: nothing comes, and the card says it, also when the king did not want to see its picture any more.
function mineOnBadEvening(effect) {
  const lived = (effect.lived ?? 0) + 1;
  const next = { ...effect, lived, isCollapsed: true, isBuried: true, isAsking: true };
  const part = { id: effect.id, change: {}, isDeal: true, outcome: 'bad', line: RESCUE_WORDS.collapsed };
  return { next, part };
}

// The same mine after an evening on which it was open.
function withSafeEvenings(effect) {
  if (!isMine(effect)) return effect;
  const { safe = MINE.safeEvenings, reopened, ...known } = effect;
  return { ...known, safe: Math.max(0, safe - 1) };
}

// While it stands still, the evenings go by until its owner asks again.
function mineStandingStill(effect) {
  const { isAsking, askIn = 0 } = effect;
  const lived = (effect.lived ?? 0) + 1;
  if (isAsking) return { ...effect, lived };
  const evenings = askIn - 1;
  return evenings > 0 ? { ...effect, lived, askIn: evenings } : { ...effect, lived, askIn: 0, isAsking: true };
}

// ---- before the king
function rescueRequest(request, mine) {
  const { buried, closed } = RESCUE_WORDS;
  const { inside, repair, sadness } = MINE;
  const isAnybodyInside = mine?.isBuried === true;
  const { words, thanks, sorry } = isAnybodyInside ? buried : closed;
  const said = spokenWords(words);
  const changeIfRefused = isAnybodyInside ? { people: -inside, ...sadness } : {};
  return { ...request, ...said, thanks, sorry, change: { ...repair }, changeIfRefused };
}

// The answer changes the mine itself. After a yes it works again on the same evening.
function settleMine(mine, accepted) {
  const { isBuried } = mine;
  delete mine.isAsking;
  delete mine.isBuried;
  if (accepted) {
    delete mine.isCollapsed;
    delete mine.askIn;
    Object.assign(mine, { safe: MINE.safeAfterRepair, reopened: isBuried ? 'saved' : 'opened' });
  } else mine.askIn = MINE.daysToAskAgain;
}

// How much wood is missing for the repair on the next day, so that somebody can bring it.
function isWoodForMineMissing({ wood }) {
  return wood + MINE.repair.wood < STOCK_LIMITS.wood;
}

{
  const { name, rank } = TODAYS_CAST.get(MINE.guest);
  const { voice } = MISSION_WORDS[MINE.guest];
  const { buried } = RESCUE_WORDS;
  const visit = { ...buried, ...spokenWords(buried.words) };
  addMissionVisitor(`${RESCUE_VISIT}${MINE.guest}`, { name, rank, voice, look: TODAYS_LOOKS[MINE.guest], visit });
}
