// The quest of the bet: the king of the next village says that his people will be happier than ours after five days. His number
// goes up and down between 80 and 90. What helps are guests who make people happy.
const NEIGHBOUR_RULES = {
  prize: 500, // gold, but a king who loses never pays more than half of what he has
  evenings: 5,
  begins: { least: 84, most: 86 }, // the happiness of the other village
  parties: { least: 80, most: 90 }, // it always stays between these
  step: { least: -4, most: 4 }, // from one evening to the next one
};
const NEIGHBOUR = 'neighbour';

const NEIGHBOUR_WORDS = {
  words: 'Nobody is as happy as my people in the next village! I give a huge party every night. I bet 500 gold: in five days my people are happier than yours. Do you dare?',
  thanks: 'Ha! Listen tonight, and you will hear our drums!',
  sorry: 'What a pity. My party goes on without you.',
  title: 'The bet with King Hops',
  goal: 'Whose people are happier after five evenings? The winner gets {prize} gold.',
  rows: { own: 'Your people', his: 'His people', left: 'Evenings left' },
  bars: { own: 'You', his: 'King Hops' },
  won: 'Your people are happier. King Hops lost the bet and pays you.',
  lost: 'The people of King Hops are happier. You lost the bet and pay him.',
};

function wholeBetween({ least, most }) {
  const choices = most - least + 1;
  return least + Math.floor(Math.random() * choices);
}

// The happiness of the other village after this evening.
function rivalAfterParty({ rival }) {
  const { least, most } = NEIGHBOUR_RULES.parties;
  const step = wholeBetween(NEIGHBOUR_RULES.step);
  return clamp(rival + step, least, most);
}

// With the third button the king has doubled it, see third-ideas.js.
const prizeOfBet = ({ prize = NEIGHBOUR_RULES.prize }) => prize;

function answerToBet({ request, accepted, own }) {
  if (request.isThird) return { ...own, isOn: true, prize: NEIGHBOUR_RULES.prize * THIRD_RULES.bet.times };
  return accepted ? { ...own, isOn: true } : null;
}

function endOfBet(own, amounts) {
  const prize = prizeOfBet(own);
  const isWon = amounts.happiness >= own.rival;
  const gold = isWon ? prize : -takenFromPurse(amounts, prize);
  const { title, won, lost } = NEIGHBOUR_WORDS;
  return { own: null, change: { gold }, title, line: isWon ? won : lost, picture: isWon ? 'neighbour-good' : 'neighbour-bad' };
}

addLateVisitor(NEIGHBOUR, { name: 'King Hops', rank: 'court', voice: { voice: 'gus', tone: -3 }, look: lateLook('neighbour') });
addLateStory({
  id: NEIGHBOUR,
  face: NEIGHBOUR,
  isQuest: true,
  restDays: 30,
  most: { gold: NEIGHBOUR_RULES.prize, price: NEIGHBOUR_RULES.prize },
  words: NEIGHBOUR_WORDS,

  isReady: () => true, // in good and in bad times

  begin: ({ day }) => ({ beginDay: day, evenings: NEIGHBOUR_RULES.evenings, rival: wholeBetween(NEIGHBOUR_RULES.begins), isOn: false }),

  visitorsOf({ day, own }) {
    const asksToday = !own.isOn && day === own.beginDay;
    return asksToday ? [NEIGHBOUR] : [];
  },

  requestOf() {
    const { words, thanks, sorry } = NEIGHBOUR_WORDS;
    return { words, thanks, sorry };
  },

  answer: answerToBet,

  evening({ amounts, own }) {
    if (!own.isOn) return null;
    const evenings = own.evenings - 1;
    const next = { ...own, evenings, rival: rivalAfterParty(own) };
    return evenings === 0 ? endOfBet(next, amounts) : { own: next };
  },

  quest({ amounts, own }) {
    if (!own.isOn) return null;
    const { title, goal, rows, bars } = NEIGHBOUR_WORDS;
    return {
      title, goal: filled(goal, { prize: prizeOfBet(own) }),
      rows: [[rows.own, amounts.happiness], [rows.his, own.rival], [rows.left, own.evenings]],
      bar: { value: amounts.happiness, of: HAPPINESS_RULES.most, rival: own.rival, label: bars.own, rivalLabel: bars.his },
    };
  },
});
