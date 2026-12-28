// Whoever keeps a lot of gold has a thief around the treasury. The night watchman warns the king: a strong door keeps him out for
// ever. Without it he takes a fifth of the gold now and then.
const THIEF_WARNER = 'late-watchman';
const THIEF_RULES = {
  door: { gold: 150, wood: 40 }, richFrom: 700, share: 0.2, step: 5, chance: 1 / 6,
  firstNights: 2, // after a warning so many nights are quiet
  warnsAgain: { afterTheft: 2, afterRefusal: 9 }, // days
  triesDoorAfter: 3, // evenings until the king hears that the door was worth it
};

const THIEF_WORDS = {
  name: 'The Night Watchman',
  words: {
    first: 'Somebody walks around your treasury every night, Your Majesty! For {gold} gold and {wood} wood I build a strong door. Then nobody gets in any more. Shall I?',
    later: 'He is still out there, Your Majesty! I saw his footprints under your window. A strong door costs {gold} gold and {wood} wood. Shall I build it now?',
  },
  thanks: 'Good! Nobody gets through this door.',
  sorry: 'As you wish. Then I keep my eyes open.',
  stolen: 'A thief took {stolen} gold in the night. The treasury has no strong door.',
  stopped: 'The thief was at the treasury, but the strong door kept him out.',
  title: 'The Thief',
};

function answerToWatchman({ accepted, day, own }) {
  if (accepted) return { hasDoor: true, triesDay: day + THIEF_RULES.triesDoorAfter };
  return { ...own, isWarned: true, warnsDay: day + THIEF_RULES.warnsAgain.afterRefusal, quietDay: day + THIEF_RULES.firstNights };
}

function eveningWithDoor({ day, own }) {
  const isTrying = own.triesDay !== undefined && day >= own.triesDay;
  if (!isTrying) return null;
  return { own: { hasDoor: true }, look: THIEF_WARNER, title: THIEF_WORDS.title, line: THIEF_WORDS.stopped, picture: 'thief-good' };
}

function eveningOfThief({ day, amounts, own }) {
  if (own.hasDoor) return eveningWithDoor({ day, own });
  const { richFrom, share, step, chance, warnsAgain, firstNights } = THIEF_RULES;
  const isQuiet = !own.isWarned || day < own.quietDay || amounts.gold <= richFrom;
  if (isQuiet || Math.random() >= chance) return null;
  const stolen = Math.floor((amounts.gold * share) / step) * step;
  const next = { ...own, warnsDay: day + warnsAgain.afterTheft, quietDay: day + firstNights };
  const line = filled(THIEF_WORDS.stolen, { stolen });
  return { own: next, change: { gold: -stolen }, look: THIEF_WARNER, title: THIEF_WORDS.title, line, picture: 'thief-bad' };
}

addLateVisitor(THIEF_WARNER, { name: THIEF_WORDS.name, voice: { voice: 'bear', tone: 1 }, look: lateLook('watchman') });
addLateStory({
  id: 'thief',
  face: THIEF_WARNER,
  isQuest: false,
  most: { price: THIEF_RULES.door.gold },
  restDays: Infinity,
  words: THIEF_WORDS,
  isReady: () => true,
  begin: ({ day }) => ({ warnsDay: day }),
  visitorsOf({ day, amounts, own }) {
    const isExpected = !own.hasDoor && day >= own.warnsDay;
    const isWorthIt = amounts.gold > THIEF_RULES.richFrom;
    return isExpected && isWorthIt ? [THIEF_WARNER] : [];
  },
  requestOf({ own }) {
    const { words: asked, thanks, sorry } = THIEF_WORDS;
    const { gold, wood } = THIEF_RULES.door;
    const words = own.isWarned ? asked.later : asked.first;
    return { words: filled(words, { gold, wood }), thanks, sorry, change: { gold: -gold, wood: -wood }, changeIfRefused: {} };
  },
  answer: answerToWatchman,
  evening: eveningOfThief,
});
