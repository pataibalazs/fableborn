// The Great Kingdom next door. As soon as the king has once had a lot of gold or people, its envoy comes and asks for a tribute.
// After a yes a part of the gold goes there at the end of every day, never more than there is. After a no its soldiers take more
// at once, and the envoy asks again some days later. What the king has answered is saved as "tribute" with the audience.
const TRIBUTE_RULES = {
  visitor: 'mighty-envoy',
  gold: 1000, people: 500, // whoever has once had one of them is noticed
  share: 0.05, least: 50, // of the gold, at the end of every day
  leastPurse: 200, // the envoy does not walk to a king who has less than this
  asksAgainAfter: 7, // days
  soldiers: { share: 0.25, least: 100, happiness: 8 }, // what a no costs
  takesPlaceOf: 'trade',
};
const NEVER_ASKED = 0; // a day
const createTribute = () => ({ isNoticed: false, isPaying: false, askedDay: NEVER_ASKED });

// The first thing he says, and what he says whenever he comes again.
const TRIBUTE_VISITS = [
  {
    words: 'The Great Kingdom wants its share. You are rich now, so you pay us, too: every evening 5 of every 100 gold, and at least 50. If not, *our soldiers come*. Do you pay?',
    thanks: 'A wise answer. Our soldiers leave your town alone.', sorry: 'Then our soldiers come today and take more.',
  },
  {
    words: 'The Great Kingdom asks you once more: every evening 5 of every 100 gold, and at least 50. If not, our soldiers take much more again. Do you pay now?',
    thanks: 'Good. Then our soldiers go home.', sorry: 'Then the soldiers come back. And so do I.',
  },
].map((visit) => ({ ...visit, ...spokenWords(visit.words) }));

// He stands beside the tax collector: nobody plans him.
REALM_VISITORS.push({
  id: TRIBUTE_RULES.visitor, name: 'Envoy of the Great Kingdom', rank: 'court', voice: { voice: 'basil', tone: -2 }, visits: TRIBUTE_VISITS,
});
REALM_LOOKS[TRIBUTE_RULES.visitor] = { hair: 'grey', top: 'blue', legs: 'stone', hat: 'cap', capColor: 'red', item: 'scroll' }; // until the owner has picked one
IDS_OF_THE_REALM.add(TRIBUTE_RULES.visitor);

const isTributeEnvoy = ({ id }) => id === TRIBUTE_RULES.visitor;

// Once noticed is always noticed, also when the gold is spent.
function noticeWealth(tribute, { gold, people }) {
  const isRich = gold >= TRIBUTE_RULES.gold;
  const isLarge = people >= TRIBUTE_RULES.people;
  if (isRich || isLarge) tribute.isNoticed = true;
}

function isEnvoyDue({ isNoticed, isPaying, askedDay }, { gold }, day) {
  if (!isNoticed || isPaying || gold < TRIBUTE_RULES.leastPurse) return false;
  const daysSince = day - askedDay;
  return askedDay === NEVER_ASKED || daysSince >= TRIBUTE_RULES.asksAgainAfter;
}

// A share of the gold, at least so much, and never more than there is.
function partOfPurse(gold, { share, least }) {
  const part = Math.round(gold * share);
  const wanted = Math.max(least, part);
  const inPurse = Math.max(0, gold);
  return Math.min(wanted, inPurse);
}

function tributeRequest(request, amounts, { askedDay }) {
  const { soldiers } = TRIBUTE_RULES;
  const [first, again] = TRIBUTE_VISITS;
  const { words, bubbles, thanks, sorry } = askedDay === NEVER_ASKED ? first : again;
  const taken = partOfPurse(amounts.gold, soldiers);
  const changeIfRefused = { gold: -taken, happiness: -soldiers.happiness };
  return { ...request, words, bubbles, thanks, sorry, change: {}, changeIfRefused };
}

// What goes to the Great Kingdom this evening, as a list with one gift or none, like those of giftsOfRealm().
function tributeOfEvening({ isPaying }, { gold }) {
  const part = isPaying ? partOfPurse(gold, TRIBUTE_RULES) : 0;
  return part > 0 ? [{ id: TRIBUTE, change: { gold: -part }, evenings: 0 }] : [];
}
