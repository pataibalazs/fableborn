// Conversations: a few guests say more than one sentence to the king. There are two ways, and each of them is off until the owner of
// the game has chosen it: so far only the queue. A talk is never a decision of its own: the seven of a day stay seven.
// queue: whoever stands behind the guest joins in, and the guest has to answer him.
// remembers: the guest comes back and knows what the king said last time.
const TALK_FORMS = { queue: true, remembers: false };
const FROM_QUEUE = 'next'; // who says a bubble: the guest himself (''), or the one behind him

// ---- queue: { bubbles: [{ by, words }] } between a guest and the one behind him, or null.
// The liar has only ever been at the other place, and his answer tells it.
const BROTHERS_TALK = {
  mountain: {
    doubt: 'You were never on that mountain, brother! You are even afraid of our stairs.',
    honest: 'I was up there all day! A goat ate my hat. My map costs {price} gold, Your Majesty. Do you want it?',
    liar: 'I was up there all night! The frogs sang so nicely. My map costs {price} gold, Your Majesty. Do you want it?',
  },
  lake: {
    doubt: 'You were never at that lake, brother! You do not even wash.',
    honest: 'I was there all night! The frogs sang so nicely. My map costs {price} gold, Your Majesty. Do you want it?',
    liar: 'I was there all day! A goat ate my hat. My map costs {price} gold, Your Majesty. Do you want it?',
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
  return { bubbles: [{ by: FROM_QUEUE, words: doubt }, { by: '', words: filled(answer, { price }) }] };
}

// The watchman is awake when all the others sleep, so he knows what this guest really wants.
const WATCHMAN_TALK = {
  warning: 'I saw this lord here last night, Your Majesty. He measured your throne with a string!',
  answer: 'I just like beautiful chairs, Your Majesty. You get {gold} gold now, and for twenty evenings I get a third of your taxes. Do we agree?',
};

function talkAboutNoble({ request, own }) {
  const isFirstVisit = own.rights.length === 0;
  if (!isFirstVisit) return null;
  const { warning, answer } = WATCHMAN_TALK;
  const { gold } = request.change;
  return { bubbles: [{ by: FROM_QUEUE, words: warning }, { by: '', words: filled(answer, { gold }) }] };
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
function withVoiceFromQueue(request, world) {
  const talkOf = QUEUE_TALKS[request.id]?.[world.next?.id];
  const talk = TALK_FORMS.queue && talkOf ? talkOf(world) : null;
  if (!talk) return request;
  const own = bubblesOf(request);
  const others = talk.bubbles.map(({ words }) => words);
  const speakers = [...own.map(() => ''), ...talk.bubbles.map(({ by }) => by)];
  return { ...request, bubbles: [...own, ...others], speakers };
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
  const withOther = withVoiceFromQueue(request, world);
  return withMemory(withOther, world);
}

// Only of those who can speak about it later: { id: true } after a yes.
function rememberAnswer(audience, { id }, accepted) {
  const isRemembered = TALK_FORMS.remembers && id in MEMORY_TALKS;
  if (isRemembered) audience.lastAnswers[id] = accepted;
}
