// The quest of the bet: the king of the next village says that his people will be happier than ours after five days. He gives a huge
// party every evening, so his number is above 90. What helps are guests who make people happy, and whoever sends Zark Muckerberg
// away: he then goes to the other village, and his false news make the people there quarrel.
const NEIGHBOUR_RULES = {
  prize: 500, // gold, but a king who loses never pays more than half of what he has
  evenings: 5,
  begins: { least: 92, most: 95 }, // the happiness of the other village
  parties: { least: 91, most: 97 }, // it stays between these as long as nobody quarrels there
  quarrel: { least: 4, most: 6 }, // so much is lost there every evening after the false news
};
const NEIGHBOUR = 'neighbour';
const NETWORK_OWNER = 'zark-muckerberg';

const NEIGHBOUR_WORDS = {
  words: 'Nobody is as happy as my people in the next village! I give a huge party every night. I bet 500 gold: in five days my people are happier than yours. Do you dare?',
  thanks: 'Ha! Listen tonight, and you will hear our drums!',
  sorry: 'What a pity. My party goes on without you.',
  title: 'The bet with King Hops',
  goal: 'Whose people are happier after five evenings? The winner gets {prize} gold.',
  rows: { own: 'Your people', his: 'His people', left: 'Evenings left', tonight: 'His plan for tonight' },
  bars: { own: 'You', his: 'King Hops' },
  parties: ['A dance with a hundred drums', 'Free beer for everybody', 'Fireworks', 'A pig race with prizes', 'The largest cake in the land'],
  quarrel: 'A party, but everybody quarrels',
  newsTitle: 'False news',
  news: 'Zark now spreads false news in the next village. The people there quarrel.',
  won: 'Your people are happier. King Hops lost the bet and pays you.',
  lost: 'The people of King Hops are happier. You lost the bet and pay him.',
};

function wholeBetween({ least, most }) {
  const choices = most - least + 1;
  return least + Math.floor(Math.random() * choices);
}

// The happiness of the other village after this evening.
function rivalAfterParty({ rival, hasQuarrel }) {
  if (hasQuarrel) return rival - wholeBetween(NEIGHBOUR_RULES.quarrel);
  const { least, most } = NEIGHBOUR_RULES.parties;
  const step = wholeBetween({ least: -1, most: 1 });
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

  isReady: ({ amounts }) => moodOf(amounts) === 'calm',

  begin: ({ day }) => ({ beginDay: day, evenings: NEIGHBOUR_RULES.evenings, rival: wholeBetween(NEIGHBOUR_RULES.begins), isOn: false }),

  // Zark comes on every day until he has got an answer.
  visitorsOf({ day, own }) {
    if (!own.isOn) return day === own.beginDay ? [NEIGHBOUR] : [];
    return own.wasZarkHere ? [] : [NETWORK_OWNER];
  },

  requestOf() {
    const { words, thanks, sorry } = NEIGHBOUR_WORDS;
    return { words, thanks, sorry };
  },

  answer: answerToBet,

  // Also when the king ends the deal with him and does not sign again.
  hears({ request, accepted, own }) {
    const isAboutNetwork = [NETWORK_OWNER, `${STOP_VISIT}${NETWORK_OWNER}`].includes(request.id);
    if (!own.isOn || !isAboutNetwork) return own;
    const goesToNeighbour = !accepted && !own.hasQuarrel;
    const known = { ...own, wasZarkHere: true };
    return goesToNeighbour ? { ...known, hasQuarrel: true, isNews: true } : known;
  },

  evening({ amounts, own }) {
    if (!own.isOn) return null;
    const { isNews, ...known } = own;
    const evenings = own.evenings - 1;
    const next = { ...known, evenings, rival: rivalAfterParty(own) };
    if (evenings === 0) return endOfBet(next, amounts);
    if (!isNews) return { own: next };
    const { news, newsTitle } = NEIGHBOUR_WORDS;
    return { own: next, title: newsTitle, line: news, look: NETWORK_OWNER };
  },

  quest({ amounts, own }) {
    if (!own.isOn) return null;
    const { title, goal, rows, bars, parties, quarrel } = NEIGHBOUR_WORDS;
    const party = parties[NEIGHBOUR_RULES.evenings - own.evenings];
    const tonight = own.hasQuarrel ? quarrel : party;
    return {
      title, goal: filled(goal, { prize: prizeOfBet(own) }),
      rows: [[rows.own, amounts.happiness], [rows.his, own.rival], [rows.left, own.evenings], [rows.tonight, tonight]],
      bar: { value: amounts.happiness, of: HAPPINESS_RULES.most, rival: own.rival, label: bars.own, rivalLabel: bars.his },
    };
  },
});
