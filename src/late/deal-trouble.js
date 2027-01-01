// A deal does not always run until the king ends it. Now and then an accident ends one: the sauna burns down, or the kettle of the
// bath bursts. And now and then somebody asks for the very thing that a deal cannot do without: whoever leads the stream to the
// fields has less water for the bath. Then the deal falls back one level, and on the first level it is over, as after an accident.
// Nobody comes to complain. Its owner can come with the same offer on another day, like after every other deal.
const TROUBLE_RULES = {
  chance: 0.01, // of an accident, for every deal on every evening
  safeEvenings: 5, // so long nothing happens to a new deal
  daysBetween: 10, // from one accident to the next one
  guests: RARE_DAYS.dealGuest,
};
const TROUBLE_VISIT = 'trouble-'; // before the id of the deal that ends with a yes

// Every deal that can have an accident: what the card of the evening says. The drawing has the same name, with TROUBLE_VISIT before
// it, see deals/trouble-pictures.js. The statues are not here, they fall in another way, and the floating machine only stops when the
// king wants it.
const DEAL_ACCIDENTS = {
  'telon-pusk': 'The data center got too hot and melted. It is over with the gold from there.',
  'shady-sid': 'The night watch found the secret market. Everybody ran away. It is over.',
  'adam-wondra': 'A storm broke the climbing wall. Nobody was hurt, but the bar is closed.',
  'barnaby-bugg': 'A window was open in the night. All the beetles flew away. The museum is empty.',
  'zark-muckerberg': 'Lightning hit the network, and it broke. The people talk to each other again.',
  'sven-sweatson': 'The sauna caught fire and burned down. Everybody got out in time.',
  'baron-bubbles': 'The big kettle of the bath burst. The bath is broken and closed.',
  'al-liance': 'Your friends had a quarrel at dinner, and all of them went home. It is over.',
};

// For another deal, from the file where it is made.
function addDealAccident(dealId, line) {
  DEAL_ACCIDENTS[dealId] = line;
}

// Who asks for what a deal needs. "change" comes with the yes and "inTheEvening" after it, and a list has one amount for every size
// of a town, see rare-guests.js. In the evening "smaller" says that the deal has lost a level, and "over" that it is gone.
const TROUBLE_GUESTS = {
  'baron-bubbles': {
    name: 'Wilma Wheatley', voice: { voice: 'robin', tone: -2 }, look: 'wheat',
    words: 'My fields are dry, Your Majesty! Let me lead the stream from the town to my wheat. You get a whole cart of bread for it. In the town it only fills a very big tub. May I?',
    thanks: 'Thank you! Tonight the water runs over my fields.', sorry: 'Then my wheat dries up. Many of us lived on it.',
    change: { bread: [100, 150, 300, 450, 700] },
    smaller: 'The stream runs to the fields now. The bath has less water and is one level smaller.',
    over: 'The stream runs to the fields now. The bath has no water and is closed.',
  },
  'sven-sweatson': {
    name: 'Hector Keel', voice: { voice: 'bear', tone: -1 }, look: 'ship',
    words: 'I am building a ship, Your Majesty, and I need a lot of wood. I pay you a heavy purse if I may cut down the whole forest beside the sauna. Agreed?',
    thanks: 'Good! The first trees fall this afternoon.', sorry: 'Then I sail to another king. He has trees, too.',
    change: { gold: [150, 200, 350, 500, 800] },
    smaller: 'The forest is gone. The sauna gets less wood and is one level smaller.',
    over: 'The forest is gone. The sauna has no logs for the fire and is closed.',
  },
  'telon-pusk': {
    name: 'Miles Millstone', voice: { voice: 'gus', tone: 1 }, look: 'miller',
    words: 'The data center took the big wheel of my mill, because its boxes need power. Without it I cannot make flour, Your Majesty! Give it back, and I bake bread for the whole town. Yes?',
    thanks: 'It turns! Can you smell the flour already?', sorry: 'Then my mill stands still, and the boxes hum.',
    change: { bread: [80, 120, 250, 400, 600], happiness: 2 },
    smaller: 'The big wheel turns the mill again. The data center has less power and is one level smaller.',
    over: 'The big wheel turns the mill again. The data center has no power and is over.',
  },
  'shady-sid': {
    name: 'Captain Brightley', voice: { voice: 'robin', tone: -4 }, look: 'lamps',
    words: 'People are afraid at night, Your Majesty. For 60 gold my men hang a lamp in every dark street. Everybody will sleep better. Only business at night may get a little quieter. Yes?',
    thanks: 'Tonight you can read a letter in every street.', sorry: 'Then the streets stay dark. Somebody will be glad.',
    change: { gold: -60, happiness: 10 },
    smaller: 'There is a lamp in every street now. The secret market is one level smaller.',
    over: 'There is a lamp in every street now. The secret market is gone.',
  },
  'barnaby-bugg': {
    name: 'Old Finch', voice: { voice: 'ambrose', tone: 2 }, look: 'birds',
    words: 'My three hundred birds are hungry, Your Majesty. Let them fly through the town! They eat everything that has six legs. Then more grain grows, and you get more bread. Yes?',
    thanks: 'Fly, my little ones! Look into every house!', sorry: 'Then they stay in the cage and sing a sad song.',
    change: {}, inTheEvening: { bread: [80, 120, 250, 400, 600] },
    smaller: 'The birds ate many beetles. The museum is one level smaller, but there is more bread.',
    over: 'The birds ate all the beetles. The museum is closed, but there is more bread.',
  },
};

function troubleChange(change, amounts) {
  const entries = Object.entries(change).map(([key, amount]) => [key, Array.isArray(amount) ? amountInTown(amount, amounts) : amount]);
  return Object.fromEntries(entries);
}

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
  if (effects.workingMissions.length < TROUBLE_RULES.guests.leastDeals) return [];
  const inDanger = dealsInDanger(effects).filter(({ id }) => id in TROUBLE_GUESTS);
  return inDanger.filter(({ id }) => {
    const { gold = 0 } = troubleChange(TROUBLE_GUESTS[id].change, amounts);
    return gold >= 0 || takenFromPurse(amounts, -gold) === -gold;
  });
}

Object.entries(TROUBLE_GUESTS).forEach(([dealId, { name, voice, look }]) => {
  addLateVisitor(nameOfTrouble(dealId), { name, voice, look: lateLook(look) });
});

addLateStory({
  id: 'deal-guest',
  beginsByItself: true,
  restDays: TROUBLE_RULES.guests.restDays,
  words: { guests: Object.values(TROUBLE_GUESTS).map(({ words, thanks, sorry, smaller, over }) => ({ words, thanks, sorry, smaller, over })) },
  isReady({ effects, amounts }) {
    const isAnybodyThere = dealsWithTroubleGuest({ effects, amounts }).length > 0;
    return isAnybodyThere && isLuckyEvening(TROUBLE_RULES.guests);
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

  requestOf({ visitorId, amounts }) {
    const { words, thanks, sorry, change } = TROUBLE_GUESTS[dealOfTrouble(visitorId)];
    return { words, thanks, sorry, change: troubleChange(change, amounts), changeIfRefused: { ...SAD_ABOUT_NO } };
  },

  answer({ visitorId, accepted, effects, audience }) {
    if (!accepted) return null;
    const dealId = dealOfTrouble(visitorId);
    const wasRunning = effects.missionOf(dealId) !== undefined;
    if (!wasRunning) return null;
    const isStillOpen = effects.shrinkDeal(dealId);
    if (!isStillOpen) loseDeal(dealId, { effects, audience });
    return { state: isStillOpen ? 'smaller' : 'over', dealId };
  },

  // The king has ended the deal himself, just before this guest stands there. Then nobody needs him any more.
  hears({ own, effects }) {
    const isPointless = own.state === 'asks' && effects.missionOf(own.dealId) === undefined;
    return isPointless ? null : own;
  },

  // Without a place on his day he comes on the next one, but not when the deal is over already.
  evening({ own, effects, amounts }) {
    const { state, dealId } = own;
    if (state !== 'asks') {
      const { [state]: line, inTheEvening = {} } = TROUBLE_GUESTS[dealId];
      const card = cardOfLoss(dealId, line, `trouble-${dealId}`);
      return { own: null, change: troubleChange(inTheEvening, amounts), ...card };
    }
    const isRunning = effects.missionOf(dealId) !== undefined;
    return { own: isRunning ? own : null, change: {} };
  },
});
