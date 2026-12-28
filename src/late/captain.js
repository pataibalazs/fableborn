// The captain has seen robbers in the hills. Twenty people have to stand on the walls for five days and do not work, and not all of
// them come home. Without them the robbers come two days later and take a part of the gold.
const CAPTAIN = {
  guest: 'captain',
  leastPeople: 60,
  soldiers: 20,
  evenings: 5,
  lostWork: 20, // gold, every evening: what the twenty would have brought
  dead: 5,
  robbersIn: 2, // days after his visit
  share: 0.2, // of the gold, for the robbers ...
  most: 500, // ... and never more than this
};

const CAPTAIN_WORDS = {
  name: 'The Captain',
  visit: {
    words: 'Robbers are in the hills, Your Majesty! In two days they are here, and they want your gold. // I need twenty people on the walls for five days. They cannot work, and not all of them will come home. Do I get them?',
    thanks: 'Good. Tonight we stand on the walls.',
    sorry: 'Then lock your gold away, Your Majesty.',
  },
  rows: { watch: 'People on the walls', robbers: 'Robbers' },
  lines: {
    away: 'The robbers saw our walls and ran away. We stay up here a bit longer.',
    home: 'The watch is over. We fought at night, and five people did not come home.',
    robbed: 'Nobody stood on the walls. The robbers came and took a part of your gold.',
  },
};

function goldForRobbers({ gold }) {
  const part = Math.floor(gold * CAPTAIN.share);
  const wanted = Math.min(CAPTAIN.most, part);
  return Math.max(0, wanted);
}

// An evening with people on the walls: what they would have brought is missing. The robbers come on the second one, see them, and run.
function eveningOnTheWalls(own) {
  const { evenings, lostWork, dead, robbersIn } = CAPTAIN;
  const { rows, lines } = CAPTAIN_WORDS;
  const watched = own.watched + 1;
  const next = { ...own, watched };
  const change = { gold: -lostWork };
  if (watched === evenings) return { own: null, change: { ...change, people: -dead }, line: lines.home, look: 'captain', title: CAPTAIN_WORDS.name };
  if (watched === robbersIn + 1) return { own: next, change, line: lines.away, picture: 'captain-good', look: 'captain', title: CAPTAIN_WORDS.name };
  return { own: next, change, title: rows.watch, look: 'captain' };
}

function eveningWithoutWatch({ day, amounts, own }) {
  if (day < own.robbersDay) return null;
  const { rows, lines } = CAPTAIN_WORDS;
  const taken = goldForRobbers(amounts);
  return { own: null, change: { gold: -taken }, line: lines.robbed, picture: 'captain-bad', look: 'thief', title: rows.robbers };
}

addLateVisitor(CAPTAIN.guest, { name: CAPTAIN_WORDS.name, voice: { voice: 'ben', tone: -2 }, look: lateLook('captain') });

addLateStory({
  id: 'captain',
  face: CAPTAIN.guest,
  words: CAPTAIN_WORDS,
  restDays: 30,
  isReady: ({ amounts }) => amounts.people >= CAPTAIN.leastPeople,
  begin: () => ({ step: 'asks' }),
  visitorsOf: ({ own }) => (own.step === 'asks' ? [CAPTAIN.guest] : []),
  requestOf: () => ({ ...CAPTAIN_WORDS.visit, change: {}, changeIfRefused: {} }),
  answer: ({ accepted, day }) => (accepted ? { step: 'watch', watched: 0 } : { step: 'open', robbersDay: day + CAPTAIN.robbersIn }),
  evening({ day, amounts, own }) {
    if (own.step === 'watch') return eveningOnTheWalls(own);
    if (own.step === 'open') return eveningWithoutWatch({ day, amounts, own });
    return null;
  },
});
