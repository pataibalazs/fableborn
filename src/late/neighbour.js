// The quest of the bet: the king of the next village says that his people will be happier than ours after five days. His number
// goes up and down between 80 and 90. What helps are guests who make people happy.
const NEIGHBOUR_RULES = {
  win: 'g20%t(80:80:80:120:200)', // see quests/amounts.js
  lose: 'g-20%g(80:80:120:160:200)',
  peopleFrom: 300,
  evenings: 5,
  begins: { least: 84, most: 86 }, // the happiness of the other village
  parties: { least: 80, most: 90 }, // it always stays between these
  step: { least: -4, most: 4 }, // from one evening to the next one
};
const NEIGHBOUR = 'neighbour';

const NEIGHBOUR_WORDS = {
  words: 'I give a huge party every night, and nobody is as happy as my people! Let us bet. If yours are happier in five days, you get {win} gold. If not, I get {lose} gold. Do you dare?',
  thanks: 'Ha! Listen tonight, and you will hear our drums!',
  sorry: 'What a pity. My party goes on without you.',
  title: 'The bet with King Hops',
  goal: 'Whose people are happier after five evenings? You win {win} gold, or you pay {lose} gold.',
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

// What both of them have bet on this day: { win, lose }. It stays the same until the last evening.
function betOfNow(amounts) {
  const { win, lose } = NEIGHBOUR_RULES;
  const won = changeOfText(win, amounts);
  const lost = changeOfText(lose, amounts);
  return { win: won.gold, lose: -lost.gold };
}

// An older kingdom has saved one prize for both.
const savedBet = ({ prize = 500, win = prize, lose = prize }) => ({ win, lose });

// With the third button the king has doubled it, see third-ideas.js.
function answerToBet({ request, accepted, own }) {
  const { win, lose } = request.bet;
  const { times } = THIRD_RULES.bet;
  if (request.isThird) return { ...own, isOn: true, win: win * times, lose: lose * times };
  return accepted ? { ...own, isOn: true, win, lose } : null;
}

// Nobody gets into debt by a bet.
function endOfBet(own, amounts) {
  const { win, lose } = savedBet(own);
  const isWon = amounts.happiness >= own.rival;
  const inPurse = Math.max(0, amounts.gold);
  const gold = isWon ? win : -Math.min(lose, inPurse);
  const { title, won, lost } = NEIGHBOUR_WORDS;
  return { own: null, change: { gold }, title, line: isWon ? won : lost, picture: isWon ? 'neighbour-good' : 'neighbour-bad' };
}

addLateVisitor(NEIGHBOUR, { name: 'King Hops', rank: 'court', voice: { voice: 'gus', tone: -3 }, look: lateLook('neighbour') });
addLateStory({
  id: NEIGHBOUR,
  face: NEIGHBOUR,
  isQuest: true,
  restDays: restOfStory(NEIGHBOUR),
  most: { gold: 206, price: 200 },
  words: NEIGHBOUR_WORDS,

  isReady: ({ amounts }) => amounts.people >= NEIGHBOUR_RULES.peopleFrom && amounts.gold >= betOfNow(amounts).lose, // in good and in bad times

  begin: ({ day }) => ({ beginDay: day, evenings: NEIGHBOUR_RULES.evenings, rival: wholeBetween(NEIGHBOUR_RULES.begins), isOn: false }),

  visitorsOf({ day, own }) {
    const asksToday = !own.isOn && day === own.beginDay;
    return asksToday ? [NEIGHBOUR] : [];
  },

  requestOf({ amounts }) {
    const { words, thanks, sorry } = NEIGHBOUR_WORDS;
    const bet = betOfNow(amounts);
    return { words: filled(words, bet), thanks, sorry, bet };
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
      title, goal: filled(goal, savedBet(own)),
      rows: [[rows.own, amounts.happiness], [rows.his, own.rival], [rows.left, own.evenings]],
      bar: { value: amounts.happiness, of: HAPPINESS_RULES.most, rival: own.rival, label: bars.own, rivalLabel: bars.his },
    };
  },
});
