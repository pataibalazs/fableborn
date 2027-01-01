// The Great Kingdom next door. As soon as the king has once had a lot of gold or people, its envoy comes and asks for a tribute. After a
// yes a part of the gold goes there on this evening and on every second one after it. The king cannot end that by himself, so it has a
// paper on the board of the quests. After a no there is war on the same evening, and it takes half of the gold and a quarter of the
// people. To somebody who pays the envoy comes back every week, after a war some days later, and always when the town has become larger
// or smaller, and he asks whether the king agrees. What the king has answered is saved as "tribute" with the audience.
const TRIBUTE_RULES = {
  visitor: 'mighty-envoy',
  gold: 1000, people: 500, // whoever has once had one of them is noticed
  share: 0.05, // of the gold ...
  everyDays: 2, // ... on every second evening
  asksAgain: RARE_DAYS.tribute,
  war: { gold: 0.5, people: 0.25 }, // the shares that it takes
  takesPlaceOf: 'trade',
};
const NEVER_ASKED = 0; // a day
const UNKNOWN_SIZE = 0; // of the town
const createTribute = () => ({ isNoticed: false, isPaying: false, isWar: false, askedDay: NEVER_ASKED, sinceDay: NEVER_ASKED, size: UNKNOWN_SIZE, paid: 0 });

// What he says: the first time, every week to somebody who pays, again after a no, and when the size of the town has changed.
const TRIBUTE_VISITS = {
  first: {
    words: 'The Great Kingdom wants its share. You are rich now, so you pay us, too: every second evening 5 of every 100 gold. If not, *there is war tonight*. Do you pay?',
    thanks: 'A wise answer. Our soldiers leave your town alone.', sorry: 'Then our soldiers come tonight. They take half of your gold and a quarter of your people.',
  },
  goesOn: {
    words: 'A week is over. Every second evening you pay us 5 of every 100 gold. Do we still agree? If you rebel, there is war tonight. Do you go on paying?',
    thanks: 'Good. Then we stay friends.', sorry: 'You rebel? Then our soldiers come tonight.',
  },
  again: {
    words: 'The Great Kingdom asks you once more: every second evening 5 of every 100 gold. If not, there is war again tonight. Do you pay now?',
    thanks: 'Good. Then our soldiers go home.', sorry: 'Then the soldiers come back. And so do I.',
  },
  larger: {
    words: 'Your town is larger now. We see that from far away. You pay every second evening 5 of every 100 gold. If not, there is war tonight. Do you agree?',
    thanks: 'Good. We write that down in our big book.', sorry: 'Then our soldiers come tonight and make your town smaller.',
  },
  smaller: {
    words: 'Your town is smaller now, but we still want our share: every second evening 5 of every 100 gold. If not, there is war tonight. Do you agree?',
    thanks: 'Good. A small town, but a wise king.', sorry: 'Then our soldiers come tonight. They know the way.',
  },
};
Object.values(TRIBUTE_VISITS).forEach((visit) => Object.assign(visit, spokenWords(visit.words)));

// He stands beside the tax collector: nobody plans him.
REALM_VISITORS.push({
  id: TRIBUTE_RULES.visitor, name: 'Envoy of the Great Kingdom', rank: 'court', voice: { voice: 'basil', tone: -2 }, visits: Object.values(TRIBUTE_VISITS),
});
REALM_LOOKS[TRIBUTE_RULES.visitor] = LATE_LOOKS.envoy; // see cast/crest-looks.js
IDS_OF_THE_REALM.add(TRIBUTE_RULES.visitor);

const isTributeEnvoy = ({ id }) => id === TRIBUTE_RULES.visitor;

// Once noticed is always noticed, also when the gold is spent.
function noticeWealth(tribute, { gold, people }) {
  const isRich = gold >= TRIBUTE_RULES.gold;
  const isLarge = people >= TRIBUTE_RULES.people;
  if (isRich || isLarge) tribute.isNoticed = true;
}

// The size of a town is the level of the deals that it can fill, see deal-levels.js. An older kingdom has not heard of it yet.
const hasNewSize = ({ size }, amounts) => size !== UNKNOWN_SIZE && size !== levelForTown(amounts);

function isEnvoyDue(tribute, amounts, day) {
  const { isNoticed, askedDay, isPaying } = tribute;
  if (!isNoticed) return false;
  if (askedDay === NEVER_ASKED) return true;
  const { afterYes, afterNo } = TRIBUTE_RULES.asksAgain;
  const isTime = day - askedDay >= (isPaying ? afterYes : afterNo);
  return isTime || hasNewSize(tribute, amounts);
}

function visitOfTribute(tribute, amounts) {
  const { askedDay, isPaying, size } = tribute;
  if (askedDay === NEVER_ASKED) return TRIBUTE_VISITS.first;
  if (hasNewSize(tribute, amounts)) return levelForTown(amounts) > size ? TRIBUTE_VISITS.larger : TRIBUTE_VISITS.smaller;
  return isPaying ? TRIBUTE_VISITS.goesOn : TRIBUTE_VISITS.again;
}

function tributeRequest(request, amounts, tribute) {
  const { words, bubbles, thanks, sorry } = visitOfTribute(tribute, amounts);
  return { ...request, words, bubbles, thanks, sorry, change: {}, changeIfRefused: {} };
}

// Whoever pays already goes on in the same rhythm.
function tributeAfterAnswer(tribute, { accepted, day, amounts }) {
  const { isPaying } = tribute;
  const sinceDay = isPaying && accepted ? firstDayOfTribute(tribute) : day;
  return { ...tribute, askedDay: day, sinceDay, isPaying: accepted, isWar: !accepted, size: levelForTown(amounts) };
}

// Older kingdoms only know when they have been asked.
const firstDayOfTribute = ({ sinceDay, askedDay }) => (sinceDay === NEVER_ASKED ? askedDay : sinceDay);

// How many days it is until the next evening with a payment: 0 is this evening. The first one is that of the yes.
function daysToTribute(tribute, day) {
  const { everyDays } = TRIBUTE_RULES;
  const firstDay = firstDayOfTribute(tribute);
  const daysSince = Math.max(0, day - firstDay);
  const over = daysSince % everyDays;
  return over === 0 ? 0 : everyDays - over;
}

function shareOfPurse(gold, share) {
  const inPurse = Math.max(0, gold);
  return Math.round(inPurse * share);
}

// What goes to the Great Kingdom this evening, as a list with one gift or none, like those of giftsOfRealm().
function tributeOfEvening(tribute, { gold }, day) {
  const isDue = tribute.isPaying && daysToTribute(tribute, day) === 0;
  const part = isDue ? shareOfPurse(gold, TRIBUTE_RULES.share) : 0;
  return part > 0 ? [{ id: TRIBUTE, change: { gold: -part }, evenings: 0 }] : [];
}

// The same for a war. "gold" is what the soldiers find. The last people always stay, see leastOf() in realm-rules.js.
function warOfEvening({ isWar }, { gold, people }) {
  if (!isWar) return [];
  const { war } = TRIBUTE_RULES;
  const takenGold = shareOfPurse(gold, war.gold);
  const takenPeople = Math.round(people * war.people);
  return [{ id: WAR, change: { gold: -takenGold, people: -takenPeople }, evenings: 0 }];
}

// The paper on the board of the quests, see late/quest-place.js. Nobody can end this quest.
const TRIBUTE_PAPER = {
  title: 'Tribute to the Great Kingdom',
  goal: 'You have promised to pay the Great Kingdom. Every week its envoy asks whether you go on.',
  rows: { next: 'Next payment', price: 'With the gold of today', paid: 'Paid so far' },
  tonight: 'tonight', tomorrow: 'tomorrow',
};

function tributePapers(tribute, { gold }, day) {
  if (!tribute.isPaying) return [];
  const { title, goal, rows: labels, tonight, tomorrow } = TRIBUTE_PAPER;
  const isTonight = daysToTribute(tribute, day) === 0;
  const rows = [
    [labels.next, isTonight ? tonight : tomorrow],
    [labels.price, shareOfPurse(gold, TRIBUTE_RULES.share)],
    [labels.paid, tribute.paid],
  ];
  return [{ id: TRIBUTE, look: TRIBUTE_RULES.visitor, title, goal, rows }];
}
