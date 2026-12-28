// A deal does not always run until the king ends it. Now and then an accident ends one: the sauna burns down, or the kettle of the
// bath bursts. And now and then somebody asks for the very thing that a deal cannot do without: whoever leads the stream to the
// fields has no water for the bath any more. In both cases the deal is over at once, and nobody comes to complain. Its owner can come
// with the same offer on another day, like after every other deal.
const TROUBLE_RULES = {
  chance: 0.01, // of an accident, for every deal on every evening
  safeEvenings: 5, // so long nothing happens to a new deal
  daysBetween: 10, // from one accident to the next one, and the same for the guests
  guestChance: 0.2, // that such a guest comes tomorrow, when one may come
};
const TROUBLE_VISIT = 'trouble-'; // before the id of the deal that ends with a yes

// Every deal that can have an accident: what the card of the evening says. The drawing has the same name, with TROUBLE_VISIT before
// it, see deals/trouble-pictures.js. The statues are not here, they fall in another way.
const DEAL_ACCIDENTS = {
  'telon-pusk': 'The data center got too hot and melted. It is over with the gold from there.',
  'shady-sid': 'The night watch found the secret market. Everybody ran away. It is over.',
  'adam-wondra': 'A storm broke the climbing wall. Nobody was hurt, but the bar is closed.',
  'barnaby-bugg': 'A window was open in the night. All the beetles flew away. The museum is empty.',
  'zark-muckerberg': 'Lightning hit the network, and it broke. The people talk to each other again.',
  'sven-sweatson': 'The sauna caught fire and burned down. Everybody got out in time.',
  'baron-bubbles': 'The big kettle of the bath burst. The bath is broken and closed.',
  'al-liance': 'Your friends had a quarrel at dinner, and all of them went home. It is over.',
  'doctor-downside': 'The machine flew away over the mountains. Nobody can catch it now.',
};

// For another deal, from the file where it is made.
function addDealAccident(dealId, line) {
  DEAL_ACCIDENTS[dealId] = line;
}

// Who asks for what a deal needs. "change" comes with the yes, "over" is what the evening says about the deal.
const TROUBLE_GUESTS = {
  'baron-bubbles': {
    name: 'Wilma Wheatley', voice: { voice: 'robin', tone: -2 }, look: 'wheat',
    words: 'My fields are dry, Your Majesty! Let me lead the stream from the town to my wheat. You get a whole cart of bread for it. In the town it only fills a very big tub. May I?',
    thanks: 'Thank you! Tonight the water runs over my fields.', sorry: 'Then my wheat dries up. Many of us lived on it.',
    change: { bread: 70 }, changeIfRefused: { happiness: -2 },
    over: 'The stream runs to the fields now. The bath has no water and is closed.',
  },
  'sven-sweatson': {
    name: 'Hector Keel', voice: { voice: 'bear', tone: -1 }, look: 'ship',
    words: 'I am building a ship, Your Majesty. I pay you a heavy purse for the whole birch forest. The man with the hot stove will not like it, because he gets his logs there. Agreed?',
    thanks: 'Good! The first trees fall this afternoon.', sorry: 'Then I sail to another king. He has trees, too.',
    change: { gold: 220 }, changeIfRefused: {},
    over: 'The birch forest is gone. The sauna has no logs for the fire and is closed.',
  },
  'telon-pusk': {
    name: 'Miles Millstone', voice: { voice: 'gus', tone: 1 }, look: 'miller',
    words: 'The river once turned my mill, Your Majesty. Now it only works for boxes that hum. Give me back the big wheel, and I bake bread for the whole town. Do I get it?',
    thanks: 'It turns! Can you smell the flour already?', sorry: 'Then my mill stands still, and the boxes hum.',
    change: { bread: 45, happiness: 2 }, changeIfRefused: {},
    over: 'The big wheel turns the mill again. The data center has no power and is over.',
  },
  'shady-sid': {
    name: 'Captain Brightley', voice: { voice: 'robin', tone: -4 }, look: 'lamps',
    words: 'People are afraid at night, Your Majesty. For 60 gold my men hang a lamp in every dark street. Honest people will sleep well. Whoever sells things in the dark will not. Yes?',
    thanks: 'Tonight you can read a letter in every street.', sorry: 'Then the streets stay dark. Somebody will be glad.',
    change: { gold: -60, happiness: 10 }, changeIfRefused: {},
    over: 'There is a lamp in every street now. The secret market is gone.',
  },
  'adam-wondra': {
    name: 'Rocco Quarry', voice: { voice: 'woody', tone: -3 }, look: 'mason',
    words: 'I build houses for rich people, Your Majesty, and the high rock in your town is the best stone far and wide. I pay a heavy purse for it. Some people still hang on it. Agreed?',
    thanks: 'A good rock! But first they have to come down.', sorry: 'A pity. So much stone, only to hang on it.',
    change: { gold: 200 }, changeIfRefused: {},
    over: 'The high rock was cut into stones. Nobody can climb now, so the bar is closed.',
  },
  'barnaby-bugg': {
    name: 'Old Finch', voice: { voice: 'ambrose', tone: 2 }, look: 'birds',
    words: 'My three hundred birds are hungry, Your Majesty. Let them fly through the town! They eat everything that has six legs, and your gardens will give more food. Shall I open the cages?',
    thanks: 'Fly, my little ones! Look into every house!', sorry: 'Then they stay in the cage and sing a sad song.',
    change: { bread: 40 }, changeIfRefused: {},
    over: 'The birds found the museum and ate all the beetles. It is closed.',
  },
};

const dealOfTrouble = (visitorId) => visitorId.replace(TROUBLE_VISIT, '');
const nameOfTrouble = (dealId) => `${TROUBLE_VISIT}${dealId}`;
const hasRested = (day, lastDay) => lastDay === undefined || day - lastDay >= TROUBLE_RULES.daysBetween;

// Nothing happens to a new deal, nor to one that stands still.
const dealsInDanger = (effects) => effects.workingMissions.filter(({ lived = 0 }) => lived > TROUBLE_RULES.safeEvenings);

// The deal is over at once. Its own card would tell how full it was, so it stays away on this evening.
function loseDeal(dealId, { effects, audience }) {
  effects.hidePicture(dealId);
  effects.stop(dealId);
  if (dealId === DIPLOMAT) audience.sendEnvoysHome();
}

// What the evening tells: the title of the deal, the face of its owner, and the drawing.
function cardOfLoss(dealId, line, picture) {
  const { title } = MISSIONS[dealId];
  return { title, look: `${STOP_VISIT}${dealId}`, line, picture };
}

// It waits all the time, as soon as there is a deal.
addLateStory({
  id: 'deal-accident',
  beginsByItself: true,
  words: { accidents: DEAL_ACCIDENTS },

  isReady({ effects }) {
    return effects.workingMissions.some(({ id }) => id in DEAL_ACCIDENTS);
  },

  begin: () => ({}),
  visitorsOf: () => [],

  evening({ day, own, effects, audience }) {
    const nothing = { own, change: {} };
    if (!hasRested(day, own.lastDay)) return nothing;
    const inDanger = dealsInDanger(effects).filter(({ id }) => id in DEAL_ACCIDENTS);
    const unlucky = inDanger.find(() => Math.random() < TROUBLE_RULES.chance);
    if (!unlucky) return nothing;
    const { id } = unlucky;
    loseDeal(id, { effects, audience });
    const card = cardOfLoss(id, DEAL_ACCIDENTS[id], `accident-${id}`);
    return { own: { ...own, lastDay: day }, change: {}, ...card };
  },
});

// Only for a deal that runs, and never a price that takes more than a trap may take.
function dealsWithTroubleGuest({ effects, amounts }) {
  const inDanger = dealsInDanger(effects).filter(({ id }) => id in TROUBLE_GUESTS);
  return inDanger.filter(({ id }) => {
    const { gold = 0 } = TROUBLE_GUESTS[id].change;
    return gold >= 0 || takenFromPurse(amounts, -gold) === -gold;
  });
}

Object.entries(TROUBLE_GUESTS).forEach(([dealId, { name, voice, look }]) => {
  addLateVisitor(nameOfTrouble(dealId), { name, voice, look: lateLook(look) });
});

addLateStory({
  id: 'deal-guest',
  beginsByItself: true,
  restDays: TROUBLE_RULES.daysBetween,
  words: { guests: Object.values(TROUBLE_GUESTS).map(({ words, thanks, sorry, over }) => ({ words, thanks, sorry, over })) },
  most: {
    gold: Math.max(...Object.values(TROUBLE_GUESTS).map(({ change }) => change.gold ?? 0)),
    price: Math.max(...Object.values(TROUBLE_GUESTS).map(({ change }) => -(change.gold ?? 0))),
  },

  isReady({ effects, amounts }) {
    const isAnybodyThere = dealsWithTroubleGuest({ effects, amounts }).length > 0;
    return isAnybodyThere && Math.random() < TROUBLE_RULES.guestChance;
  },

  begin({ effects, amounts }) {
    const deals = dealsWithTroubleGuest({ effects, amounts });
    const { id } = pickLine(deals);
    return { state: 'asks', dealId: id };
  },

  visitorsOf({ own, effects }) {
    const isRunning = effects.missionOf(own.dealId) !== undefined;
    return own.state === 'asks' && isRunning ? [nameOfTrouble(own.dealId)] : [];
  },

  requestOf({ visitorId }) {
    const { words, thanks, sorry, change, changeIfRefused } = TROUBLE_GUESTS[dealOfTrouble(visitorId)];
    return { words, thanks, sorry, change: { ...change }, changeIfRefused: { ...changeIfRefused } };
  },

  answer({ visitorId, accepted, effects, audience }) {
    if (!accepted) return null;
    const dealId = dealOfTrouble(visitorId);
    const wasRunning = effects.missionOf(dealId) !== undefined;
    if (!wasRunning) return null;
    loseDeal(dealId, { effects, audience });
    return { state: 'over', dealId };
  },

  // The king has ended the deal himself, just before this guest stands there. Then nobody needs him any more.
  hears({ own, effects }) {
    const isPointless = own.state === 'asks' && effects.missionOf(own.dealId) === undefined;
    return isPointless ? null : own;
  },

  // Without a place on his day he comes on the next one, but not when the deal is over already.
  evening({ own, effects }) {
    const { state, dealId } = own;
    if (state === 'over') return { own: null, change: {}, ...cardOfLoss(dealId, TROUBLE_GUESTS[dealId].over, `trouble-${dealId}`) };
    const isRunning = effects.missionOf(dealId) !== undefined;
    return { own: isRunning ? own : null, change: {} };
  },
});
