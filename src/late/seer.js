// Blind Odile sees who comes tomorrow. For her price she says one half-hidden sentence, and on the next day somebody comes who is
// never here without her. Everybody of seer-guests.js has two truths, and her sentence tells which one it is this time.
const SEER = 'late-seer';
const SEER_RULES = { price: 60, leastGold: 200, restDays: 8 };
const SEER_GUEST = 'late-seen-'; // before the id of somebody whom she has seen
const SEER_KNOWS = 'seer-has-seen-'; // among the facts: who has been here already

// Only these can come. Without anybody she stays at home. The owner of the game decides about each of them.
const SEER_APPROVED = ['well', 'prisoner', 'cup', 'oak', 'field', 'bread'];

const SEER_WORDS = {
  name: 'Blind Odile',
  words: [
    'I see nothing, Your Majesty, and still I know who comes tomorrow. For {price} gold I tell you, but only once. Do you want to hear it?',
    'Somebody is on the way to you, Your Majesty, and will be here tomorrow. For {price} gold I tell you what I saw in the smoke. Shall I?',
  ],
  thanks: 'Then listen, and think of it tomorrow.',
  sorry: 'Then tomorrow stays dark, Your Majesty.',
};

const seenVisitor = (guest) => `${SEER_GUEST}${guest}`;
const FALSE_TWIN = '-false'; // behind the id and the look of somebody who only looks like the real one

function visitorOfTruth({ guest, truth }) {
  const { hasTwin = false } = SEEN_GUESTS[guest];
  const isTwin = hasTwin && truth === 1;
  return isTwin ? `${seenVisitor(guest)}${FALSE_TWIN}` : seenVisitor(guest);
}

// Nobody comes a second time before all the others were here. Then it begins again.
function chooseSeenGuest(facts) {
  const fresh = SEER_APPROVED.filter((guest) => !facts.has(`${SEER_KNOWS}${guest}`));
  if (fresh.length === 0) SEER_APPROVED.forEach((guest) => facts.delete(`${SEER_KNOWS}${guest}`));
  const possible = fresh.length > 0 ? fresh : SEER_APPROVED;
  const index = Math.floor(Math.random() * possible.length);
  return possible[index];
}

function beginSeer({ facts }) {
  const guest = chooseSeenGuest(facts);
  const truth = Math.random() < 0.5 ? 0 : 1;
  const visit = Math.floor(Math.random() * SEER_WORDS.words.length);
  return { guest, truth, visit };
}

function seerRequest({ guest, truth, visit }) {
  const { words, thanks, sorry } = SEER_WORDS;
  const { price } = SEER_RULES;
  const { prophecy } = SEEN_GUESTS[guest].truths[truth];
  return { words: filled(words[visit], { price }), thanks, sorry, riddle: prophecy, change: { gold: -price }, changeIfRefused: {} };
}

function seenRequest({ guest }) {
  const { words, thanks, sorry, change } = SEEN_GUESTS[guest];
  return { words, thanks, sorry, change: { ...change }, changeIfRefused: {} };
}

function answerOfSeer({ visitorId, accepted, day, own, facts }) {
  if (visitorId !== SEER) return { ...own, isAccepted: accepted };
  if (!accepted) return null;
  facts.add(`${SEER_KNOWS}${own.guest}`);
  return { ...own, comesDay: day + 1 };
}

function visitorsOfSeer({ day, own }) {
  if (own.comesDay === undefined) return [SEER];
  const isDecided = own.isAccepted !== undefined;
  return !isDecided && day >= own.comesDay ? [visitorOfTruth(own)] : [];
}

// In the evening everybody sees what the sentence has meant. What a guest takes is never more than there is.
function eveningOfSeer({ day, amounts, own }) {
  const { guest, truth, isAccepted, comesDay } = own;
  if (isAccepted === undefined) return null;
  const { truths, waits = 0 } = SEEN_GUESTS[guest];
  const isTooEarly = !isAccepted && day < comesDay + waits;
  if (isTooEarly) return { own, change: {} };
  const { yes, no } = truths[truth];
  const { change = {}, share, line, picture = `seen-${guest}-${truth + 1}` } = isAccepted ? yes : no;
  const shared = Object.entries(share ?? {}).map(([key, { part, most }]) => [key, -Math.min(most, Math.round(Math.max(0, amounts[key]) * part))]);
  const whole = { ...change, ...Object.fromEntries(shared) };
  const isThere = ([key, amount]) => key === 'happiness' || amount > 0 || amounts[key] > 0;
  const possible = Object.entries(whole).filter(isThere).map(([key, amount]) => {
    const isTaken = amount < 0 && key !== 'happiness';
    return [key, isTaken ? Math.max(amount, -amounts[key]) : amount];
  });
  const visitorId = visitorOfTruth(own);
  return { own: null, visitorId, change: Object.fromEntries(possible), line, picture };
}

addLateVisitor(SEER, { name: SEER_WORDS.name, voice: { voice: 'tilda', tone: -3 }, look: lateLook('seer') });
Object.entries(SEEN_GUESTS).forEach(([guest, { name, rank, voice, hasTwin = false }]) => {
  addLateVisitor(seenVisitor(guest), { name, rank, voice, look: lateLook(`seen-${guest}`) });
  if (hasTwin) addLateVisitor(`${seenVisitor(guest)}${FALSE_TWIN}`, { name, rank, voice, look: lateLook(`seen-${guest}${FALSE_TWIN}`) });
});
addLateStory({
  id: 'seer',
  face: SEER,
  isForEverybody: true,
  most: { gold: 400, people: 15 },
  restDays: SEER_RULES.restDays,
  words: { ...SEER_WORDS, guests: Object.values(SEEN_GUESTS).map(textsOfSeenGuest) },
  isReady: ({ amounts }) => SEER_APPROVED.length > 0 && amounts.gold >= SEER_RULES.leastGold,
  begin: beginSeer,
  visitorsOf: visitorsOfSeer,
  requestOf: ({ visitorId, own }) => (visitorId === SEER ? seerRequest(own) : seenRequest(own)),
  answer: answerOfSeer,
  evening: eveningOfSeer,
});
