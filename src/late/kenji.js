// Kenji the samurai lives in the town as soon as the king has said yes to him, see quests/envoys.js. When somebody blocks the road he
// beats him for nothing, see blocker.js. In quiet times he asks now and then whether he may help a village far away: then he is
// gone for some days and always comes home with gold.
const KENJI_LIVES_HERE = 'kenji-lives-here'; // among the facts of the stories, because they are saved
const KENJI_RULES = {
  firstAskAfter: 5, // days after he has moved in
  asksEvery: 12, // days
  awayFor: 3, // days
  gold: 100, // that he brings home
};
const KENJI_ON_MISSION = 'kenji-mission';
const KENJI_ON_ROAD = 'kenji-road';
const KENJI_WORDS = {
  name: 'Kenji',
  title: 'Kenji is back',
  mission: {
    words: 'There are robbers in a village far away, Your Majesty. I would like to help, and the reward is yours. I am gone for three days. May I go?',
    thanks: 'In three days I am here again. At noon.', sorry: 'Then I water your flowers today.',
  },
  road: {
    words: 'A giant stands on the road, Your Majesty. I beat him. I only ask for a cup of tea afterwards. May I go?',
    thanks: 'I am back before the tea is cold.', sorry: 'Then I drink the tea now.',
  },
  home: 'Kenji came home and brought 100 gold. The robbers are gardeners now.',
  won: 'Kenji hit him once. The giant stood there a little longer, and then he fell over. The road is free!',
};

// "homeDay" is only there while he is away.
const isAtHome = ({ homeDay }) => homeDay === undefined;
const isKenjiHome = ({ running }) => running.kenji !== undefined && isAtHome(running.kenji);

[KENJI_ON_MISSION, KENJI_ON_ROAD].forEach((id) => {
  const look = TODAYS_LOOKS[`${DIPLOMAT} ${FRIEND_WHO_STAYS}`]; // until he has a drawing without Al Liance
  addLateVisitor(id, { name: KENJI_WORDS.name, voice: { voice: 'woody', tone: -2 }, look });
});

addLateStory({
  id: 'kenji',
  beginsByItself: true,
  words: KENJI_WORDS,

  isReady: ({ facts }) => facts.has(KENJI_LIVES_HERE),
  begin: ({ day }) => ({ askDay: day + KENJI_RULES.firstAskAfter }),

  // As long as the road is closed he has something else to do.
  visitorsOf({ audience, day, own }) {
    const isFree = isAtHome(own) && !audience.late.isRoadBlocked;
    return isFree && day >= own.askDay ? [KENJI_ON_MISSION] : [];
  },

  requestOf() {
    return { ...KENJI_WORDS.mission, change: {}, changeIfRefused: {} };
  },

  answer({ accepted, day }) {
    const { asksEvery, awayFor } = KENJI_RULES;
    const next = { askDay: day + asksEvery };
    return accepted ? { ...next, homeDay: day + awayFor } : next;
  },

  evening({ day, own }) {
    const { homeDay, ...atHome } = own;
    if (isAtHome(own) || homeDay > day) return { own, change: {} };
    const { title, home } = KENJI_WORDS;
    return { own: atHome, change: { gold: KENJI_RULES.gold }, title, look: KENJI_ON_MISSION, line: home };
  },
});
