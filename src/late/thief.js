// Whoever keeps a lot of gold has a thief around the treasury. The architect warns the king: at a strong door
// the guards catch him, and he never comes again. Without it he takes a fifth of the gold now and then.
const ARCHITECT = 'late-architect';
const THIEF_RULES = {
  door: { gold: 150, wood: 40 }, richFrom: 700, share: 0.2, step: 5, chance: 1 / 6,
  firstNights: 2, // after a warning so many nights are quiet
  warnsAgain: { afterTheft: 2, afterRefusal: 9 }, // days
  triesDoorAfter: 3, // evenings until the king hears that the door was worth it
};

const THIEF_WORDS = {
  name: 'Esther Angle',
  words: {
    first: 'The door of your treasury is old and weak, Your Majesty, and a thief walks around it every night! For {gold} gold and {wood} wood I build a strong one. Shall I?',
    later: 'Your treasury still has its old door, Your Majesty, and the thief is still out there! A strong door costs {gold} gold and {wood} wood. Shall I build it now?',
  },
  thanks: 'Good! Nobody gets through this door.',
  sorry: 'As you wish. Then I draw something else.',
  stolen: 'A thief took {stolen} gold in the night. The treasury has no strong door.',
  caught: 'The thief could not open the strong door, and the guards caught him.',
  title: 'The Thief',
};

function answerToArchitect({ accepted, day, own }) {
  if (accepted) return { hasDoor: true, triesDay: day + THIEF_RULES.triesDoorAfter };
  return { ...own, isWarned: true, warnsDay: day + THIEF_RULES.warnsAgain.afterRefusal, quietDay: day + THIEF_RULES.firstNights };
}

function eveningWithDoor({ day, own }) {
  const isTrying = own.triesDay !== undefined && day >= own.triesDay;
  if (!isTrying) return null;
  return { own: { hasDoor: true }, look: ARCHITECT, title: THIEF_WORDS.title, line: THIEF_WORDS.caught, picture: 'thief-good' };
}

function eveningOfThief({ day, amounts, own }) {
  if (own.hasDoor) return eveningWithDoor({ day, own });
  const { richFrom, share, step, chance, warnsAgain, firstNights } = THIEF_RULES;
  const isQuiet = !own.isWarned || day < own.quietDay || amounts.gold <= richFrom;
  if (isQuiet || Math.random() >= chance) return null;
  const stolen = Math.floor((amounts.gold * share) / step) * step;
  const next = { ...own, warnsDay: day + warnsAgain.afterTheft, quietDay: day + firstNights };
  const line = filled(THIEF_WORDS.stolen, { stolen });
  return { own: next, change: { gold: -stolen }, look: ARCHITECT, title: THIEF_WORDS.title, line, picture: 'thief-bad' };
}

addLateVisitor(ARCHITECT, { name: THIEF_WORDS.name, voice: { voice: 'ben', tone: 2 }, look: lateLook('architect') });
addLateStory({
  id: 'thief',
  face: ARCHITECT,
  isQuest: false,
  most: { price: THIEF_RULES.door.gold },
  restDays: Infinity,
  words: THIEF_WORDS,
  isReady: () => true,
  begin: ({ day }) => ({ warnsDay: day }),
  visitorsOf({ day, amounts, own }) {
    const isExpected = !own.hasDoor && day >= own.warnsDay;
    const isWorthIt = amounts.gold > THIEF_RULES.richFrom;
    return isExpected && isWorthIt ? [ARCHITECT] : [];
  },
  requestOf({ own }) {
    const { words: asked, thanks, sorry } = THIEF_WORDS;
    const { gold, wood } = THIEF_RULES.door;
    const words = own.isWarned ? asked.later : asked.first;
    return { words: filled(words, { gold, wood }), thanks, sorry, change: { gold: -gold, wood: -wood }, changeIfRefused: {} };
  },
  answer: answerToArchitect,
  evening: eveningOfThief,
});
