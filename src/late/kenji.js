// Kenji the samurai lives in the town as soon as the king has said yes to him, see quests/envoys.js. When somebody blocks the road he
// beats him for nothing, see blocker.js. In quiet times he asks now and then whether he may help a village far away: then he is
// gone for some days and comes home with gold. Every second time there are two ways. A yes is the bridge, with much more gold, but there
// the robbers may catch him, and then they want gold for him. A no is the valley, where nothing can happen.
const KENJI_LIVES_HERE = 'kenji-lives-here'; // among the facts of the stories, because they are saved
const KENJI_RULES = {
  firstAskAfter: 5, // days after he has moved in
  asksEvery: 12, // days
  awayFor: 3, // days
  chanceOfTrap: 0.5, // on the bridge
  ransom: 120, // gold
  digsFor: 10, // days, when the king does not pay
};
const KENJI_GOLD = { mission: 100, bridge: 300, valley: 80, paid: 0, dug: 0 }; // that he brings home from each way
const KENJI_ON_MISSION = 'kenji-mission';
const KENJI_ON_ROAD = 'kenji-road';
const KENJI_IN_TOWER = 'kenji-tower'; // the captain, who has the letter of the robbers
const KENJI_WORDS = {
  name: 'Kenji',
  title: 'Kenji is back',
  mission: {
    words: 'There are robbers in a village far away, Your Majesty. I would like to help, and the reward is yours. I am gone for three days. May I go?',
    thanks: 'In three days I am here again. At noon.', sorry: 'Then I water your flowers today.',
  },
  ways: {
    words: 'Robbers again, Your Majesty, and two ways. // Over the bridge I can bring 300 gold, but every second time they catch me there. Through the valley I bring 80 for sure. Shall I take the bridge?',
    thanks: 'Then over the bridge. I hold on to my hat.', sorry: 'Then through the valley. The cherry trees are in bloom there.',
  },
  tower: {
    words: 'Bad news, Your Majesty! The robbers have locked your samurai up in a tower. They want 120 gold for him. Without it he has to dig, and he only has a spoon. Do we pay?',
    thanks: 'I ride at once. Tonight he is home.', sorry: 'Then he digs. That can take ten days.',
  },
  road: {
    words: 'A giant stands on the road, Your Majesty. I beat him. I only ask for a cup of tea afterwards. May I go?',
    thanks: 'I am back before the tea is cold.', sorry: 'Then I drink the tea now.',
  },
  home: {
    mission: 'Kenji came home and brought 100 gold. The robbers are gardeners now.',
    bridge: 'Kenji came over the bridge and brought 300 gold. The robbers are still looking for their trousers.',
    valley: 'Kenji came through the valley and brought 80 gold and a flower for you.',
    paid: 'Kenji is free! He has taught the robbers how to make tea.',
    dug: 'Kenji dug himself out with a spoon. He would like soup now.',
  },
  missing: { title: 'Where is Kenji?', line: 'He wanted to be home today. His tea is cold.' },
  won: 'Kenji hit him once. The giant stood there a little longer, and then he fell over. The road is free!',
};

// "homeDay" is only there while he is away, and "isCaught" while he sits in the tower and nobody has decided yet.
const isAtHome = ({ homeDay, isCaught = false }) => homeDay === undefined && !isCaught;
const isKenjiHome = ({ running }) => running.kenji !== undefined && isAtHome(running.kenji);

[KENJI_ON_MISSION, KENJI_ON_ROAD].forEach((id) => {
  const look = PICTURE_LOOKS[`${DIPLOMAT} ${FRIEND_WHO_STAYS}`]; // without Al Liance
  addLateVisitor(id, { name: KENJI_WORDS.name, voice: { voice: 'woody', tone: -2 }, look });
});
addLateVisitor(KENJI_IN_TOWER, { name: 'The Captain', voice: { voice: 'ben', tone: -2 }, look: lateLook('captain') });

// What he asks next, and when. Whether there is a trap on the bridge is decided now and saved, so opening the page again changes nothing.
function nextAskOfKenji(askDay, asked) {
  const hasTrap = Math.random() < KENJI_RULES.chanceOfTrap;
  return { askDay, asked, hasTrap };
}

const hasTwoWays = ({ asked = 0 }) => asked % 2 === 1;

// The king has decided about the letter of the robbers.
function answerToRobbers({ accepted, day, own }) {
  const { isCaught, ...free } = own;
  if (accepted) return { ...free, way: 'paid', homeDay: day };
  const homeDay = day + KENJI_RULES.digsFor;
  const askDay = Math.max(own.askDay, homeDay + KENJI_RULES.firstAskAfter);
  return { ...free, askDay, way: 'dug', homeDay };
}

function answerToKenji({ accepted, day, own }) {
  const { asksEvery, awayFor } = KENJI_RULES;
  const { asked = 0, hasTrap } = own;
  const next = nextAskOfKenji(day + asksEvery, asked + 1);
  const homeDay = day + awayFor;
  if (!hasTwoWays(own)) return accepted ? { ...next, way: 'mission', homeDay } : next;
  const isInTrap = accepted && hasTrap;
  const way = accepted ? 'bridge' : 'valley';
  return { ...next, way, homeDay, isInTrap };
}

addLateStory({
  id: 'kenji',
  beginsByItself: true,
  words: KENJI_WORDS,

  isReady: ({ facts }) => facts.has(KENJI_LIVES_HERE),
  begin: ({ day }) => nextAskOfKenji(day + KENJI_RULES.firstAskAfter, 0),

  // As long as the road is closed he has something else to do.
  visitorsOf({ audience, day, own }) {
    if (own.isCaught) return [KENJI_IN_TOWER];
    const isFree = isAtHome(own) && !audience.late.isRoadBlocked;
    return isFree && day >= own.askDay ? [KENJI_ON_MISSION] : [];
  },

  requestOf({ visitorId, own }) {
    const { tower, ways, mission } = KENJI_WORDS;
    if (visitorId === KENJI_IN_TOWER) return { ...tower, change: { gold: -KENJI_RULES.ransom }, changeIfRefused: { ...SAD_ABOUT_NO } };
    if (hasTwoWays(own)) return { ...ways, change: {}, changeIfRefused: { ...SAD_ABOUT_NO } };
    return { ...mission, change: {}, changeIfRefused: {} };
  },

  answer(asked) {
    return asked.visitorId === KENJI_IN_TOWER ? answerToRobbers(asked) : answerToKenji(asked);
  },

  evening({ day, own }) {
    const { homeDay, way = 'mission', isInTrap = false, ...atHome } = own;
    if (homeDay === undefined || homeDay > day) return { own, change: {} };
    const { title, home, missing } = KENJI_WORDS;
    if (isInTrap) return { own: { ...atHome, isCaught: true }, change: {}, look: KENJI_ON_MISSION, ...missing };
    const gold = KENJI_GOLD[way];
    const change = gold > 0 ? { gold } : {};
    return { own: atHome, change, title, look: KENJI_ON_MISSION, line: home[way] };
  },
});
