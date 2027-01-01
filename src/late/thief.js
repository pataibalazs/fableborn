// A thief walks around the treasury. The architect warns the king and builds a strong door, but even that one wears out some day, and
// then she comes again. When he sends her away, the thief may come on one of the next nights, if there is enough gold for him.
// The king can also flirt with her. She tells him off and goes, and that is a no to the door.
const ARCHITECT = 'late-architect';
const THIEF_RULES = {
  door: 'g-15%g(40:60:90:120:150) w-40:40:60:70:80', // see quests/amounts.js
  theft: { chance: 0.5, above: 700, takes: 'g-30%g(0)', latest: 2 }, // after a no: only from a treasury with more gold, on one of the next evenings
  triesDoorAfter: 3, // evenings until the king hears that the door was worth it
};

const THIEF_WORDS = {
  name: 'Esther Angle',
  words: {
    first: 'The door of your treasury is old and weak, Your Majesty, and a thief walks around it every night! For {gold} gold and {wood} wood I build a strong one. Shall I?',
    later: 'Your treasury still has its old door, Your Majesty, and the thief is still out there! A strong door costs {gold} gold and {wood} wood. Shall I build it now?',
    worn: 'The door that I built is worn out, Your Majesty, and the thief is still out there! A new one costs {gold} gold and {wood} wood. Shall I build it?',
    afterFlirt: 'Today we only talk about the door, Your Majesty! The thief is still out there. A strong door costs {gold} gold and {wood} wood. Shall I build it?',
  },
  flirt: { first: 'I came to work, Your Majesty, not for compliments! A king should look after his treasury, not my braid. Goodbye!', again: 'AGAIN? I have measured it twice, Your Majesty: your chances are exactly zero. Goodbye!' },
  thanks: 'Good! Nobody gets through this door.',
  sorry: 'As you wish. Then I draw something else.',
  stolen: 'A thief took {stolen} gold in the night. The treasury has no strong door.',
  caught: 'The thief could not open the strong door, and the guards caught him.',
  title: 'The Thief',
};

// The next evenings are decided at once, and saved.
function answerToArchitect({ request, accepted, day, own }) {
  const warnsDay = day + GUEST_SETTINGS.daysOfStories.thief;
  if (accepted) return { hasDoor: true, triesDay: day + THIEF_RULES.triesDoorAfter, warnsDay };
  const hasFlirted = Boolean(request?.isThird) || Boolean(own.hasFlirted);
  const next = { isWarned: true, warnsDay };
  if (hasFlirted) next.hasFlirted = true;
  const { chance, latest } = THIEF_RULES.theft;
  const isComing = Math.random() < chance;
  if (isComing) next.thiefDay = day + wholeBetween({ least: 0, most: latest });
  return next;
}

function wordsOfArchitect({ isWarned, hasDoor, hasFlirted }) {
  const { first, later, worn, afterFlirt } = THIEF_WORDS.words;
  if (hasFlirted) return afterFlirt;
  if (hasDoor) return worn;
  return isWarned ? later : first;
}

// The third button, see quests/third-answer.js.
function flirtWithArchitect({ hasFlirted }) {
  const { first, again } = THIEF_WORDS.flirt;
  return { label: 'Flirt', thanks: hasFlirted ? again : first, mood: 'sad' };
}

function eveningWithDoor({ day, own }) {
  const { triesDay, ...next } = own;
  const isTrying = triesDay !== undefined && day >= triesDay;
  if (!isTrying) return null;
  return { own: next, look: ARCHITECT, title: THIEF_WORDS.title, line: THIEF_WORDS.caught, picture: 'thief-good' };
}

function eveningOfThief({ day, amounts, own }) {
  if (own.hasDoor) return eveningWithDoor({ day, own });
  const { thiefDay, ...next } = own;
  const isComing = thiefDay !== undefined && day >= thiefDay;
  if (!isComing) return null;
  const { above, takes } = THIEF_RULES.theft;
  if (amounts.gold <= above) return { own: next };
  const change = changeOfText(takes, amounts);
  const line = filled(THIEF_WORDS.stolen, { stolen: -change.gold });
  return { own: next, change, look: ARCHITECT, title: THIEF_WORDS.title, line, picture: 'thief-bad' };
}

const priceOfDoor = (amounts) => changeOfText(THIEF_RULES.door, amounts);

addLateVisitor(ARCHITECT, { name: THIEF_WORDS.name, voice: { voice: 'ben', tone: 2 }, look: lateLook('architect') });
addLateStory({
  id: 'thief',
  face: ARCHITECT,
  isQuest: false,
  most: { price: 300 },
  restDays: Infinity,
  words: THIEF_WORDS,
  isReady: ({ amounts }) => hasEnoughFor(priceOfDoor(amounts), amounts),
  begin: ({ day }) => ({ warnsDay: day }),
  // A door from the time when it was for ever has no such day, and it lasts.
  visitorsOf({ day, amounts, own }) {
    const isExpected = own.warnsDay !== undefined && day >= own.warnsDay;
    return isExpected && hasEnoughFor(priceOfDoor(amounts), amounts) ? [ARCHITECT] : [];
  },
  requestOf({ amounts, own }) {
    const { thanks, sorry } = THIEF_WORDS;
    const change = priceOfDoor(amounts);
    const words = filled(wordsOfArchitect(own), numbersOf(change));
    const third = flirtWithArchitect(own);
    return { words, thanks, sorry, change, changeIfRefused: {}, third };
  },
  answer: answerToArchitect,
  evening: eveningOfThief,
});
