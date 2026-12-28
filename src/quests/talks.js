// Conversations: a few guests say more than one sentence to the king. There are three ways, and each of them is off until the owner of
// the game has chosen it. A talk is never a decision of its own: the seven of a day stay seven.
// asks: the king may ask one of two short questions before he decides. The answer is worth something: a hint, a secret, a better price.
// queue: whoever stands behind the guest joins in, and the guest has to answer him.
// remembers: the guest comes back and knows what the king said last time.
const TALK_FORMS = { asks: false, queue: false, remembers: false };
const FROM_QUEUE = 'next'; // who says a bubble: the guest himself (''), or the one behind him

// ---- asks: { words, offer, questions: [{ ask, reply, change, offer }] } for a guest, or null when he has nothing to tell now.
// "offer" stays in small letters below the reply, so nobody forgets the price.
const LOAN_TALK = {
  words: 'Lend me {takes} gold for new goods, Your Majesty! In {evenings} days I bring you {brings}. Will you help me?',
  offer: '{takes} gold now, {brings} back in {evenings} days',
  asks: ['What do you leave with me?', 'Who lent you gold before?'],
  honest: {
    pledges: ['My best horse, Your Majesty. I miss him already, so I will be quick!', 'My gold ring, Your Majesty. My wife will send me back for it!', 'The key of my house, Your Majesty. Without it I sleep outside!'],
    before: 'The baker, Your Majesty. He has his gold back. Ask him, he is outside!',
  },
  dishonest: {
    pledge: 'My word, Your Majesty! It is very light, so you can carry it easily.',
    before: 'Oh, many people, Your Majesty! Sadly, all of them have moved away.',
  },
};

function talkOfLoan({ own }) {
  const { words, offer, asks, honest, dishonest } = LOAN_TALK;
  const pledge = own.isHonest ? honest.pledges[own.visit] : dishonest.pledge;
  const { before } = own.isHonest ? honest : dishonest;
  const replies = [pledge, before];
  const questions = asks.map((ask, index) => ({ ask, reply: replies[index] }));
  return { words: filled(words, LOAN_RULES), offer: filled(offer, LOAN_RULES), questions };
}

const MACS_TALK = {
  offer: '{takes} gold now, {brings} back in two days',
  questions: [
    { ask: 'Where is the gold from?', reply: 'From the others, Your Majesty. Every day somebody new brings me his gold, and with that I pay the old ones.' },
    { ask: 'What if nobody new comes?', reply: '(He looks at his shoes for a long time.) Somebody always comes, Your Majesty. Until now.' },
  ],
};

// Only the last time, when he asks for a lot.
function talkOfMacs({ own, amounts }) {
  if (!isLargeStep(own)) return null;
  const { offer, questions } = MACS_TALK;
  return { offer: filled(offer, offerOfMacs(own, amounts)), questions };
}

const SID_TALK = {
  offer: 'Gold every evening, but the people will be angry',
  questions: [
    { ask: 'What do you see at night?', reply: 'Two children, Your Majesty. They paint a big monster on a board. Look at its shoes when it comes to you!' },
    { ask: 'And if I change my mind?', reply: 'Then you close the market, Your Majesty, on any day you like. I always leave through the window.' },
  ],
};

const EVENFALL_TALK = {
  offer: '{price} gold for him, and his dragon has much more',
  questions: [
    { ask: 'When did you last win?', reply: 'On the fourth, Your Majesty, and before that on the second. On the third I stayed in bed. I had a bad feeling.' },
    { ask: 'Are you never afraid?', reply: 'Only every other day, Your Majesty. Today I have to look at the calendar first.' },
  ],
};

function talkOfEvenfall({ request }) {
  const price = -request.change.gold;
  const isSaid = price >= EXACT_PRICE_FROM;
  const { offer, questions } = EVENFALL_TALK;
  return { offer: isSaid ? filled(offer, { price }) : '', questions };
}

// A king can know more or pay less, but not both.
const ALLIANCE_TALK = {
  offer: '{price} gold, and every few days a friend comes with an offer',
  discount: 20,
  asks: ['Who comes first?', 'Is there a better price?'],
  cheaper: 'For you {price}, Your Majesty! But please do not tell the other kings about it.',
  first: { // what the next one wants, by his look
    'desert-queen': 'A queen with spices, Your Majesty. She never smiles, but your people will.',
    'tea-master': 'A man with hot tea for the whole town, Your Majesty. He costs little.',
    highlander: 'A man with a lot of wood, Your Majesty. Keep a bit of gold, and close your ears.',
    'llama-trader': 'A woman with a mountain of potatoes, Your Majesty. Her llama spits.',
    hussar: 'A captain with hungry horses, Your Majesty. Keep some bread, he pays well for it!',
    'mask-maker': 'A man with a mask for everybody, Your Majesty. They are not cheap.',
    singer: 'A singer, Your Majesty. Her cousins look for a new home, so there will be more of you.',
    drummer: 'A prince who builds drums, Your Majesty. Keep some wood, he pays well for it!',
    northerner: 'A woman who builds a sledge for the whole town, Your Majesty. Keep some wood!',
  },
};

function talkOfAlliance({ request, audience }) {
  const { offer, discount, asks, cheaper, first } = ALLIANCE_TALK;
  const price = -request.change.gold;
  const lowPrice = price - discount;
  const { look } = nextEnvoy(audience.effects.heard);
  const [whoComes, howMuch] = asks;
  const cheaperChange = { ...request.change, gold: -lowPrice };
  return {
    offer: filled(offer, { price }),
    questions: [
      { ask: whoComes, reply: first[look] },
      { ask: howMuch, reply: filled(cheaper, { price: lowPrice }), change: cheaperChange, offer: filled(offer, { price: lowPrice }) },
    ],
  };
}

const QUESTION_TALKS = {
  [LOAN]: talkOfLoan,
  [MACS]: talkOfMacs,
  'shady-sid': () => SID_TALK,
  'sir-evenfall': talkOfEvenfall,
  [DIPLOMAT]: talkOfAlliance,
};

// ---- queue: { bubbles: [{ by, words }], offer } between a guest and the one behind him, or null.
// The liar has only ever been at the other place, and his answer tells it.
const BROTHERS_TALK = {
  offer: 'His map costs {price} gold',
  mountain: {
    doubt: 'You were never on that mountain, brother! You are even afraid of our stairs.',
    honest: 'I was up there all day! A goat ate my hat. Do you want the map, Your Majesty?',
    liar: 'I was up there all night! The frogs sang so nicely. Do you want the map, Your Majesty?',
  },
  lake: {
    doubt: 'You were never at that lake, brother! You do not even wash.',
    honest: 'I was there all night! The frogs sang so nicely. Do you want the map, Your Majesty?',
    liar: 'I was there all day! A goat ate my hat. Do you want the map, Your Majesty?',
  },
};

// Whoever has paid for the rhyme knows enough.
function talkOfBrothers({ request, own }) {
  const isFirstMap = own.bought.length === 0;
  if (own.isRhymeKnown || !isFirstMap) return null;
  const place = placeOfBrother(request.id);
  const { doubt, honest, liar } = BROTHERS_TALK[place];
  const answer = own.place === place ? honest : liar;
  const price = -request.change.gold;
  return { bubbles: [{ by: FROM_QUEUE, words: doubt }, { by: '', words: answer }], offer: filled(BROTHERS_TALK.offer, { price }) };
}

// The watchman is awake when all the others sleep, so he knows what this guest really wants.
const WATCHMAN_TALK = {
  offer: '{gold} gold now, and he gets a third of your taxes for twenty evenings',
  warning: 'I saw this lord here last night, Your Majesty. He measured your throne with a string!',
  answer: 'I just like beautiful chairs, Your Majesty. So, do we agree?',
};

function talkAboutNoble({ request, own }) {
  const isFirstVisit = own.rights.length === 0;
  if (!isFirstVisit) return null;
  const { offer, warning, answer } = WATCHMAN_TALK;
  const { gold } = request.change;
  return { bubbles: [{ by: FROM_QUEUE, words: warning }, { by: '', words: answer }], offer: filled(offer, { gold }) };
}

// First whoever stands before the king, then who has to be behind him.
const QUEUE_TALKS = {
  [TREASURE_MAPS.mountain]: { [TREASURE_MAPS.lake]: talkOfBrothers },
  [TREASURE_MAPS.lake]: { [TREASURE_MAPS.mountain]: talkOfBrothers },
  [NOBLE]: { [THIEF_WARNER]: talkAboutNoble },
};

// ---- remembers: { words, change, changeIfRefused, sorry } after a yes and after a no of the last time, or null.
const BRIDE_TALK = {
  visit: 2, // the baker is over, and now it is the fisherman
  yes: { words: 'You paid for my last dress, Your Majesty! Help me again, and the baker sends you bread. Tonight I marry the fisherman. I need {price} gold for flowers. Yes?', bread: 15 },
  no: { words: 'Last time you gave me nothing, Your Majesty, so I danced in my old dress. Everybody laughed! Tonight I marry the fisherman. Flowers cost {price} gold. Yes?', sadness: -2 },
};

function memoryOfBride({ request, wasYes, visit }) {
  if (visit !== BRIDE_TALK.visit) return null;
  const price = -request.change.gold;
  const { yes, no } = BRIDE_TALK;
  if (wasYes) return { words: filled(yes.words, { price }), change: { ...request.change, bread: yes.bread } };
  const { happiness = 0 } = request.changeIfRefused;
  const sadder = { ...request.changeIfRefused, happiness: happiness + no.sadness };
  return { words: filled(no.words, { price }), changeIfRefused: sadder };
}

const MOUNTAIN_TALK = {
  yes: { words: 'The three from last time are well, Your Majesty! One of them taught me to sing. So today two people are enough. If you say no, I howl all night. Yes?', people: -2 },
  no: {
    words: 'You said no last time, Your Majesty, and I howled all night. Now my voice is gone! Give me three people. If you say no, I can only whisper. Yes?',
    sorry: 'Then I whisper all night. Can you hear me? No? What a pity.', changeIfRefused: { happiness: 0 },
  },
};

function memoryOfMountain({ request, wasYes }) {
  const { yes, no } = MOUNTAIN_TALK;
  return wasYes ? { words: yes.words, change: { ...request.change, people: yes.people } } : no;
}

const MEMORY_TALKS = { 'bridget-again': memoryOfBride, mawrice: memoryOfMountain };

// ---- the request with its talk
function withQuestions(request, world) {
  const talkOf = QUESTION_TALKS[request.id];
  const talk = TALK_FORMS.asks && talkOf ? talkOf(world) : null;
  if (!talk) return request;
  const { words, offer, questions } = talk;
  const said = words ? spokenWords(words) : {};
  return { ...request, ...said, talk: { offer, questions } };
}

function withVoiceFromQueue(request, world) {
  const talkOf = QUEUE_TALKS[request.id]?.[world.next?.id];
  const talk = TALK_FORMS.queue && talkOf ? talkOf(world) : null;
  if (!talk) return request;
  const own = bubblesOf(request);
  const others = talk.bubbles.map(({ words }) => words);
  const speakers = [...own.map(() => ''), ...talk.bubbles.map(({ by }) => by)];
  return { ...request, bubbles: [...own, ...others], speakers, offer: talk.offer };
}

function withMemory(request, { audience }) {
  const memoryOf = MEMORY_TALKS[request.id];
  const wasYes = audience.lastAnswers[request.id];
  if (!TALK_FORMS.remembers || !memoryOf || wasYes === undefined) return request;
  const visit = audience.guestBook.planner.visitIndexOf(request.id);
  const memory = memoryOf({ request, wasYes, visit });
  if (!memory) return request;
  const { words, ...changed } = memory;
  return { ...request, ...changed, ...spokenWords(words) };
}

// "next" is the request of the one behind the guest, or null when nobody else comes today.
function withTalk(request, { audience, amounts, next }) {
  const story = isLateVisitor(request) ? audience.late.storyOfVisitor(request.id) : undefined;
  const own = story && audience.late.running[story.id];
  const world = { request, own, amounts, audience, next };
  const withKing = withQuestions(request, world);
  const withOther = withVoiceFromQueue(withKing, world);
  return withMemory(withOther, world);
}

// The king has asked. After that there is only the yes and the no.
function afterQuestion(request, index) {
  const { talk, ...others } = request;
  const { change = request.change } = talk.questions[index];
  return { ...others, change };
}

// Only of those who can speak about it later: { id: true } after a yes.
function rememberAnswer(audience, { id }, accepted) {
  const isRemembered = TALK_FORMS.remembers && id in MEMORY_TALKS;
  if (isRemembered) audience.lastAnswers[id] = accepted;
}
