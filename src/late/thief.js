// Whoever keeps a lot of gold has a thief around the treasury. The architect warns the king: at a strong door
// the guards catch him, and he never comes again. Without it he takes a fifth of the gold now and then.
// The king can also flirt with her. She tells him off and goes, and that is a no to the door.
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
    afterFlirt: 'Today we only talk about the door, Your Majesty! The thief is still out there. A strong door costs {gold} gold and {wood} wood. Shall I build it?',
  },
  flirt: { first: 'I came to work, Your Majesty, not for compliments! A king should look after his treasury, not my braid. Goodbye!', again: 'AGAIN? I have measured it twice, Your Majesty: your chances are exactly zero. Goodbye!' },
  thanks: 'Good! Nobody gets through this door.',
  sorry: 'As you wish. Then I draw something else.',
  stolen: 'A thief took {stolen} gold in the night. The treasury has no strong door.',
  caught: 'The thief could not open the strong door, and the guards caught him.',
  title: 'The Thief',
};

function answerToArchitect({ request, accepted, day, own }) {
  if (accepted) return { hasDoor: true, triesDay: day + THIEF_RULES.triesDoorAfter };
  const hasFlirted = Boolean(request?.isThird) || Boolean(own.hasFlirted);
  const flirtNote = hasFlirted ? { hasFlirted } : {};
  return { ...own, ...flirtNote, isWarned: true, warnsDay: day + THIEF_RULES.warnsAgain.afterRefusal, quietDay: day + THIEF_RULES.firstNights };
}

function wordsOfArchitect({ isWarned, hasFlirted }) {
  const { first, later, afterFlirt } = THIEF_WORDS.words;
  if (hasFlirted) return afterFlirt;
  return isWarned ? later : first;
}

// The third button, see quests/third-answer.js.
function flirtWithArchitect({ hasFlirted }) {
  const { first, again } = THIEF_WORDS.flirt;
  return { label: 'Flirt', thanks: hasFlirted ? again : first, mood: 'sad' };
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
    const { thanks, sorry } = THIEF_WORDS;
    const { gold, wood } = THIEF_RULES.door;
    const words = filled(wordsOfArchitect(own), { gold, wood });
    const third = flirtWithArchitect(own);
    return { words, thanks, sorry, change: { gold: -gold, wood: -wood }, changeIfRefused: {}, third };
  },
  answer: answerToArchitect,
  evening: eveningOfThief,
});
