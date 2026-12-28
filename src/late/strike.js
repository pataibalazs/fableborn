// When the king has more than three deals, one of their owners comes with a sign and wants more. With a yes his deal brings less
// from now on. With a no all of them stand still for some evenings: they bring nothing and cost nothing.
const STRIKE_RULES = { moreThan: 3, evenings: 3, restDays: 25, wage: 5, wageOfRich: 10, richFrom: 25 }; // deals, evenings, days, gold
const STRIKE_VISIT = 'strike-';

const STRIKE_WORDS = {
  title: 'The strike',
  begins: 'Nobody works tonight. All your deals stand still.',
  ends: 'The strike is over. From tomorrow on, your deals run again.',
};

// One for every owner of a deal.
const STRIKERS = {
  'telon-pusk': {
    words: 'My data center runs day and night, Your Majesty, and that costs me more and more. I want to keep more of the gold. If not, all your deals stand still for three evenings. Yes?',
    thanks: 'Good. The boxes thank you. I heard them.', sorry: 'Then it is quiet tonight. Listen! Nothing hums.',
  },
  'shady-sid': {
    words: 'Psst! The night watch wants its share now, so I need more of the gold. If you say no, we all go home, and no deal brings anything for three evenings. Yes?',
    thanks: 'A wise king. Nobody has to know about it.', sorry: 'Then the night stays dark. And your purse stays light.',
  },
  'professor-oops': {
    words: 'I work for people who do not understand my work. That costs extra. Give me more every evening, or all your deals stand still for three evenings. Well?',
    thanks: 'Correct answer. I did not expect it.', sorry: 'Then nobody works. I am good at that, too.',
  },
  'adam-wondra': {
    words: 'People climb my wall every day, and the ropes get old, Your Majesty. I need more gold for new ones. If not, all your deals stop for three evenings. Do I get it?',
    thanks: 'Thank you! Now everybody comes down safely.', sorry: 'Then the wall is closed. And all the others stop, too.',
  },
  'barnaby-bugg': {
    words: 'Horst has a big family now, Your Majesty, and they are all hungry! The museum needs more gold for food. If not, all your deals stand still for three evenings. Yes?',
    thanks: 'Horst thanks you with all six legs.', sorry: 'Then we close the door. The beetles are on my side.',
  },
  'zark-muckerberg': {
    words: 'Everybody is in my network, Your Majesty, so I have more work. I want to keep more of the gold. If not, all your deals stand still for three evenings. Do you agree?',
    thanks: 'I knew your answer. I just wanted to hear it.', sorry: 'I told all the others already. Nobody works tonight.',
  },
  'sven-sweatson': {
    words: 'My sauna is full every night, Your Majesty, and I carry all the wood alone. I want a little more gold. If not, we all put out our fires for three evenings. Yes?',
    thanks: 'Good! Now I can pay somebody to help me.', sorry: 'Then it gets cold. For everybody, not only for me.',
  },
  'baron-bubbles': {
    words: 'Everybody comes to my bath, Your Majesty, and the soap is always gone! I need more gold for it. If not, all your deals stand still for three evenings. Yes?',
    thanks: 'Splendid! The good soap, the one with roses.', sorry: 'Then I let the water out. The others do the same.',
  },
  'al-liance': {
    words: 'My friends travel a long way to you, Your Majesty, and their shoes are worn out. They need some gold every evening. If not, all your deals rest for three evenings. Yes?',
    thanks: 'They will be so glad! New shoes for nine countries.', sorry: 'Then my friends wait. And everybody else waits with them.',
  },
  'doctor-downside': {
    words: 'My machine has to float higher, Your Majesty, and that needs more oil. I want a little more gold every evening. If not, all your deals stop for three evenings. Yes?',
    thanks: 'Up it goes! You will hear from me from above.', sorry: 'Then everything comes down now, and everybody goes home.',
  },
  'sculptor-ugly': {
    words: 'I wash your statue every day, Your Majesty, and birds sit on it every night. I want more of the gold. If not, all your deals stand still for three evenings. Yes?',
    thanks: 'Good. I start with the nose. That takes until noon.', sorry: 'Then I cover the statue. Some people will be glad.',
  },
  'sculptor-fine': {
    words: 'White marble has to be polished every day, Your Majesty, and my hands hurt. I want more of the gold. If not, all your deals rest for three evenings. Do you agree?',
    thanks: 'Thank you. It will shine as on the first day.', sorry: 'Then I put a cloth over it, and we all go home.',
  },
  'cole-digwell': {
    words: 'My people work deep under the ground, Your Majesty, and it is dangerous. They want more of the gold. If not, all your deals stand still for three evenings. Do you agree?',
    thanks: 'Thank you. Now they go down again, and I go first.', sorry: 'Then nobody goes down. Their lives are worth more than gold.',
  },
};

const dealOfStriker = (visitorId) => visitorId.replace(STRIKE_VISIT, '');

// Only deals that really work, and only of those who have something to say. A mine that has fallen in has other troubles.
const dealsWithStriker = (effects) => effects.workingMissions.filter(({ id, isCollapsed }) => id in STRIKERS && !isCollapsed);

// Whoever brings a lot also wants more for himself.
function wageFor(deal) {
  const { wage, wageOfRich, richFrom } = STRIKE_RULES;
  const { gold = 0 } = deal ? partOfEvening(deal) : {};
  return gold >= richFrom ? wageOfRich : wage;
}

const strikersOfGame = Object.keys(STRIKERS).filter((id) => id in MISSIONS); // older games do not have every deal
strikersOfGame.forEach((dealId) => {
  const guest = TODAYS_CAST.get(dealId) ?? STATUES[dealId];
  const usualLook = TODAYS_LOOKS[dealId] ?? lateLook(dealId);
  const { voice } = MISSION_WORDS[dealId];
  addLateVisitor(`${STRIKE_VISIT}${dealId}`, { name: guest.name, rank: guest.rank, voice, look: withSign(usualLook, dealId) });
});

addLateStory({
  id: 'strike',
  restDays: STRIKE_RULES.restDays,
  words: { ...STRIKE_WORDS, strikers: STRIKERS },

  isReady({ effects }) {
    return dealsWithStriker(effects).length > STRIKE_RULES.moreThan;
  },

  begin({ effects }) {
    const deals = dealsWithStriker(effects);
    const { id } = pickLine(deals);
    return { state: 'asks', dealId: id };
  },

  visitorsOf({ own, effects }) {
    const isRunning = effects.missionOf(own.dealId) !== undefined; // an accident can have ended it
    return own.state === 'asks' && isRunning ? [`${STRIKE_VISIT}${own.dealId}`] : [];
  },

  requestOf({ visitorId }) {
    const { words, thanks, sorry } = STRIKERS[dealOfStriker(visitorId)];
    return { words, thanks, sorry, change: {}, changeIfRefused: {} };
  },

  answer({ visitorId, accepted, effects }) {
    const dealId = dealOfStriker(visitorId);
    if (!accepted) {
      effects.beginStrike(STRIKE_RULES.evenings);
      return { state: 'stands', dealId, evenings: STRIKE_RULES.evenings };
    }
    const wage = wageFor(effects.missionOf(dealId));
    effects.raiseWage(dealId, wage);
    return null;
  },

  evening({ own, effects }) {
    const isRunning = effects.missionOf(own.dealId) !== undefined;
    if (own.state === 'asks') return { own: isRunning ? own : null, change: {} };
    const { title, begins, ends } = STRIKE_WORDS;
    const visitorId = `${STRIKE_VISIT}${own.dealId}`;
    const evenings = own.evenings - 1;
    const isFirst = own.evenings === STRIKE_RULES.evenings;
    if (evenings === 0) return { own: null, change: {}, title, visitorId, line: ends, picture: 'strike-good' };
    const card = isFirst ? { line: begins, picture: 'strike-bad' } : {};
    return { own: { ...own, evenings }, change: {}, title, visitorId, ...card };
  },
});
