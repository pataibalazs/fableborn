// Hugo the Enormous, king of the ants. He is as high as a thumb and wants bread for peace. A friend of the ants gets wood and is
// warned of robbers. An enemy loses bread for some evenings, and then Hugo asks once more.
const ANT_KING = 'late-ant-king';
const ANT_RULES = {
  peace: { bread: -30 },
  trade: { bread: -10, wood: 25 },
  castle: { gold: -50, wood: -10 },
  robbers: { bread: -20 },
  booty: 150, // gold that the robbers leave behind
  stolen: { share: 0.15, most: 200 }, // of the gold, when nobody stops them
  war: { evenings: 3, bread: 12 },
  mostWars: 2,
  wait: 4, // days between his visits
  restDays: 30,
  leastBread: 30,
};

const ANT_WORDS = {
  name: 'Hugo the Enormous',
  visits: {
    peace: {
      words: 'Bend down, other king, or you cannot hear me! I am Hugo the Enormous, and your pantry is mine now. Give me thirty loaves, and there is peace!',
      thanks: 'You are wise, other king. We are friends now.', sorry: 'Then it is war, other king! Mind your pantry!',
    },
    trade: {
      words: 'You are a good neighbour, other king. My people can carry a whole tree. Let us trade: ten of your loaves for a big pile of our wood. Yes?',
      thanks: 'Ten thousand ants are carrying it already!', sorry: 'As you like, other king. We remain friends.',
    },
    castle: {
      words: 'I am angry with you! Yesterday somebody stepped on my castle. Build me a new one, it takes 50 gold and 10 wood. Do you do it?',
      thanks: 'It will have four towers! All is forgiven.', sorry: 'So little you think of us! Then it is war!',
    },
    robbers: {
      words: 'Other king, there is trouble! Robbers are coming from the mountain, my scouts have seen them. Shall we climb into their boots? I ask twenty loaves for it.',
      thanks: 'Forward, my people! Into the boots!', sorry: 'Then lock your treasury well, other king.',
    },
  },
  title: 'The ants of Hugo',
  war: 'The ants carry your bread away, one behind the other.',
  won: 'The robbers ran away, ants in their boots, and left {gold} gold.',
  robbed: 'The robbers came in the night and took {gold} gold.',
};
const ANT_STEPS = ['peace', 'trade', 'castle', 'robbers'];

function answerToAnts({ accepted, day, own }) {
  const { wait, war, mostWars } = ANT_RULES;
  const { step } = own;
  if (step === 'robbers') return { step, isDecided: true, hasHelp: accepted };
  const next = ANT_STEPS[ANT_STEPS.indexOf(step) + 1];
  const makesWar = !accepted && step !== 'trade';
  if (!makesWar) return { step: next, wars: own.wars, comesDay: day + wait };
  const wars = own.wars + 1;
  const isLastWar = step === 'castle' || wars === mostWars;
  const atWar = { step, wars, warEvenings: war.evenings };
  return isLastWar ? { ...atWar, isLastWar } : { ...atWar, comesDay: day + wait };
}

function eveningOfAnts({ amounts, own }) {
  if (own.isDecided) return eveningOfRobbers({ amounts, own });
  if (!own.warEvenings) return null;
  const { war } = ANT_RULES;
  const bread = Math.min(war.bread, Math.max(0, amounts.bread));
  const warEvenings = own.warEvenings - 1;
  const isOver = warEvenings === 0 && own.isLastWar === true;
  const isFirst = own.warEvenings === war.evenings;
  const evening = { own: isOver ? null : { ...own, warEvenings }, title: ANT_WORDS.title, change: { bread: -bread } };
  return isFirst ? { ...evening, line: ANT_WORDS.war, picture: 'ants-war' } : evening;
}

function eveningOfRobbers({ amounts, own }) {
  const { booty, stolen } = ANT_RULES;
  const { title, won, robbed } = ANT_WORDS;
  if (own.hasHelp) return { own: null, title, change: { gold: booty }, line: filled(won, { gold: booty }), picture: 'ants-good' };
  const part = Math.round(Math.max(0, amounts.gold) * stolen.share);
  const gold = Math.min(stolen.most, part);
  return { own: null, title, change: { gold: -gold }, line: filled(robbed, { gold }), picture: 'ants-bad' };
}

addLateVisitor(ANT_KING, { name: ANT_WORDS.name, rank: 'noble', voice: { voice: 'robin', tone: 5 }, look: lateLook('ant-king') });
addLateStory({
  id: 'ants',
  face: ANT_KING,
  isForEverybody: true,
  most: { gold: ANT_RULES.booty },
  restDays: ANT_RULES.restDays,
  words: ANT_WORDS,
  isReady: ({ amounts }) => amounts.bread >= ANT_RULES.leastBread,
  begin: ({ day }) => ({ step: 'peace', wars: 0, comesDay: day }),
  visitorsOf: ({ day, own }) => (own.comesDay !== undefined && day >= own.comesDay ? [ANT_KING] : []),
  requestOf({ own }) {
    const { words, thanks, sorry } = ANT_WORDS.visits[own.step];
    return { words, thanks, sorry, change: { ...ANT_RULES[own.step] }, changeIfRefused: {} };
  },
  answer: answerToAnts,
  evening: eveningOfAnts,
});
