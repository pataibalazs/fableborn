// Blind Odile tells the king one thing for a small part of his gold, and it is always true. She says what helps him most on this day:
// who is the best and who is the weakest against the man on the road, whom the secret group sends in the next three days, or how his
// fighters have done so far. Without anything new to tell she stays at home.
const SEER = 'late-seer';
const SEER_RULES = {
  price: { share: 0.05, least: [50, 100, 100, 100, 100] }, // of the gold
  seesAhead: 2, // days; she speaks of three, so somebody who finds no place on his day is still in time
};
const SEER_HAS_TOLD = 'seer-has-told-'; // among the facts: what she has told last

const SEER_WORDS = {
  name: 'Blind Odile',
  words: 'I see nothing, Your Majesty, and still I know everything. For {price} gold I tell you whom you should not trust. Do you want to hear it?',
  thanks: 'Then come a little closer.',
  sorry: 'Then you see no more than I do.',
  tips: {
    road: 'The best one against the man on the road today: {best}. The weakest one today: {worst}. Send the right one!',
    kenji: 'Kenji beats the man on the road for sure, and he wants no gold for it. The weakest one today: {worst}.',
    record: 'Your best fighter so far: {best}, with {won} of {tried} fights won. The weakest one: {worst}, with only {few} of {many}.',
    fighters: 'Monky is the best one of your fighters. He wins six of ten fights. Sir Osbert Rustwick is the weakest one. He wins only two.',
  },
};

const isOnRoad = (late) => late.running.blocker !== undefined;

// Who can go today, the best one first.
function fightersFromBest({ effects, day }) {
  const ready = FIGHTER_IDS.filter((id) => !effects.isMourning(id));
  return ready.sort((one, other) => winShareOn(day, other) - winShareOn(day, one));
}

function tipAboutRoad({ audience, effects, day }) {
  const { late, guestBook } = audience;
  if (!isOnRoad(late)) return undefined;
  const fighters = fightersFromBest({ effects, day });
  const best = guestBook.nameOf(fighters[0]);
  const worst = guestBook.nameOf(fighters.at(-1));
  const { road, kenji } = SEER_WORDS.tips;
  const words = isKenjiHome(late) ? kenji : road;
  return { key: `road-${day}`, words: filled(words, { best, worst }) };
}

// Who of the secret group stands before the king soon. Her word holds: then this one comes whatever happens, see secret-crown.js.
function tipAboutCrown({ audience, day, amounts }) {
  const own = audience.late.running.crown;
  const comesDay = own && nextDayOfCrown({ own, day, amounts });
  const isSoon = comesDay !== undefined && comesDay <= day + SEER_RULES.seesAhead;
  if (!isSoon) return undefined;
  const [id] = own.left;
  return { key: id, words: CROWN_PEOPLE[id].tip, promisedDay: comesDay };
}

// Only when one is really better than all the others, and one really worse.
function tipAboutRecord({ audience, day }) {
  const { late, guestBook } = audience;
  const fighters = late.recordOfFighters(day);
  const shares = fighters.map(({ won, tried }) => won / tried);
  const [best, worst] = [Math.max(...shares), Math.min(...shares)].map((share) => fighters.filter((fighter, i) => shares[i] === share));
  const isClear = fighters.length > 1 && best.length === 1 && worst.length === 1;
  if (!isClear) return undefined;
  const [{ id: bestId, won, tried }] = best;
  const [{ id: worstId, won: few, tried: many }] = worst;
  const names = { best: guestBook.nameOf(bestId), worst: guestBook.nameOf(worstId) };
  const words = filled(SEER_WORDS.tips.record, { ...names, won, tried, few, many });
  return { key: words, words };
}

const tipAboutFighters = () => ({ key: 'fighters', words: SEER_WORDS.tips.fighters });

function tipOfSeer(world) {
  return tipAboutRoad(world) ?? tipAboutCrown(world) ?? tipAboutRecord(world) ?? tipAboutFighters();
}

const isToldAlready = ({ key }, facts) => facts.has(`${SEER_HAS_TOLD}${key}`);

function rememberTip({ key }, facts) {
  const earlier = [...facts].filter((fact) => fact.startsWith(SEER_HAS_TOLD));
  earlier.forEach((fact) => facts.delete(fact));
  facts.add(`${SEER_HAS_TOLD}${key}`);
}

addLateVisitor(SEER, { name: SEER_WORDS.name, voice: { voice: 'tilda', tone: -3 }, look: lateLook('seer') });
addLateStory({
  id: 'seer',
  face: SEER,
  beginsByItself: true,
  restDays: RARE_DAYS.seer.restDays,
  words: { ...SEER_WORDS, tips: Object.values(SEER_WORDS.tips) },

  isReady(world) {
    const { day, amounts, facts } = world;
    const isTime = day >= GUEST_STORY_RULES.firstDay && amounts.gold >= rarePrice(SEER_RULES.price, amounts);
    if (!isTime || !isLuckyEvening(RARE_DAYS.seer)) return false;
    const tip = tipOfSeer(world);
    return !isToldAlready(tip, facts);
  },

  begin: () => ({}),
  visitorsOf: () => [SEER],

  requestOf(world) {
    const { words, thanks, sorry } = SEER_WORDS;
    const price = rarePrice(SEER_RULES.price, world.amounts);
    const { words: riddle } = tipOfSeer(world);
    return { words: filled(words, { price }), thanks, sorry, riddle, change: { gold: -price }, changeIfRefused: { ...SAD_ABOUT_NO } };
  },

  answer(world) {
    if (!world.accepted) return null;
    const tip = tipOfSeer(world);
    rememberTip(tip, world.facts);
    const { crown } = world.audience.late.running;
    if (tip.promisedDay !== undefined) crown.promisedDay = tip.promisedDay;
    return null;
  },
});
