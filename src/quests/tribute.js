// The Great Kingdom next door. As soon as the king has once had a lot of gold or people, its envoy comes and asks for a tribute. It is a
// lot, and it is paid at once: also a king with little gold can say yes, but then he has debts. After a no there is war on the same
// evening, and it takes half of the gold and a quarter of the people. The envoy comes back every week, whatever the answer was, and the
// king cannot end that by himself, so it has a paper on the board of the quests. What he has answered is saved as "tribute".
const TRIBUTE_RULES = {
  visitor: 'mighty-envoy',
  gold: 1000, people: 500, // whoever has once had one of them is noticed
  price: 'g-25%g(120:300:500:1200:2000)', // in a village, a large village, a small town, a middle town and a city; see amounts.js
  asksAgain: RARE_DAYS.tribute,
  war: { gold: 0.5, people: 0.25 }, // the shares that it takes
  takesPlaceOf: 'trade',
};
const NEVER_ASKED = 0; // a day
const UNKNOWN_SIZE = 0; // of the town
const createTribute = () => ({ isNoticed: false, isPaying: false, isWar: false, askedDay: NEVER_ASKED, size: UNKNOWN_SIZE, paid: 0 });

// What he says: the first time, to somebody who has paid, again after a no, and when the town has another size than on his last visit.
const TRIBUTE_VISITS = {
  first: {
    words: 'The Great Kingdom wants its share. You are rich now, so you pay us, too: {gold} gold every week. If not, *there is war tonight*. Do you pay?',
    thanks: 'A wise answer. Our soldiers leave your town alone.', sorry: 'Then our soldiers come tonight. They take half of your gold and a quarter of your people.',
  },
  goesOn: {
    words: 'A week is over, and our soldiers are hungry again. Today it is {gold} gold. Do we still agree? If you rebel, there is war tonight. Do you go on paying?',
    thanks: 'Good. Then we stay friends.', sorry: 'You rebel? Then our soldiers come tonight.',
  },
  again: {
    words: 'The Great Kingdom asks you once more. Today it wants {gold} gold. If not, there is war again tonight. Do you pay now?',
    thanks: 'Good. Then our soldiers go home.', sorry: 'Then the soldiers come back. And so do I.',
  },
  larger: {
    words: 'Your town is larger now. We see that from far away. Today we want {gold} gold. If not, there is war tonight. Do you agree?',
    thanks: 'Good. We write that down in our big book.', sorry: 'Then our soldiers come tonight and make your town smaller.',
  },
  smaller: {
    words: 'Your town is smaller now, but we still want our share: {gold} gold. If not, there is war tonight. Do you agree?',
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

// He does not come as long as there is nothing to take.
function isEnvoyDue({ isNoticed, askedDay, isPaying }, { gold }, day) {
  if (!isNoticed || gold <= 0) return false;
  if (askedDay === NEVER_ASKED) return true;
  const { afterYes, afterNo } = TRIBUTE_RULES.asksAgain;
  const restDays = isPaying ? afterYes : afterNo;
  return day - askedDay >= restDays;
}

function visitOfTribute(tribute, amounts) {
  const { askedDay, isPaying, size } = tribute;
  if (askedDay === NEVER_ASKED) return TRIBUTE_VISITS.first;
  if (hasNewSize(tribute, amounts)) return levelForTown(amounts) > size ? TRIBUTE_VISITS.larger : TRIBUTE_VISITS.smaller;
  return isPaying ? TRIBUTE_VISITS.goesOn : TRIBUTE_VISITS.again;
}

// What the king has to pay, never more than he can borrow: so a yes is always possible. "asked" are the amounts from the moment when the
// envoy began to speak.
function priceOfTribute(asked, amounts) {
  const { gold } = changeOfText(TRIBUTE_RULES.price, asked);
  const mostHeCanPay = amounts.gold - STOCK_LIMITS.gold;
  return Math.min(-gold, mostHeCanPay);
}

function tributeRequest(request, { asked, amounts, tribute }) {
  const visit = visitOfTribute(tribute, asked);
  const price = priceOfTribute(asked, amounts);
  const said = saidWithNumbers(visit, { gold: price });
  return { ...request, ...said, change: { gold: -price }, changeIfRefused: {} };
}

function tributeAfterAnswer(tribute, { request, accepted, day, amounts }) {
  const price = accepted ? -request.change.gold : 0;
  const paid = tribute.paid + price;
  return { ...tribute, askedDay: day, isPaying: accepted, isWar: !accepted, size: levelForTown(amounts), paid };
}

const shareOfPurse = (gold, share) => Math.round(Math.max(0, gold) * share);

// What a war takes this evening, as a list with one gift or none, like those of giftsOfRealm(). "gold" is what the soldiers find. The last people always stay, see leastOf() in realm-rules.js.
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
  goal: 'You have promised to pay the Great Kingdom. Every week its envoy comes and takes a lot of gold.',
  rows: { next: 'Next payment', price: 'With the gold of today', paid: 'Paid so far' },
};

function tributePapers(tribute, amounts, day) {
  if (!tribute.isPaying) return [];
  const { title, goal, rows: labels } = TRIBUTE_PAPER;
  const nextDay = tribute.askedDay + TRIBUTE_RULES.asksAgain.afterYes;
  const rows = [
    [labels.next, dayOfNextVisit(nextDay, day)],
    [labels.price, priceOfTribute(amounts, amounts)],
    [labels.paid, tribute.paid],
  ];
  return [{ id: TRIBUTE, look: TRIBUTE_RULES.visitor, title, goal, rows }];
}
