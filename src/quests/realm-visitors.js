// The tax collector, the angry villagers, whoever comes about a mission (missions.js) and the envoys (envoys.js) take the places of guests who were planned for a day. They never add a
// decision, and whoever loses his place has not been seen and comes on a later day.
const realmVisitorsById = new Map(REALM_VISITORS.map((visitor) => [visitor.id, visitor]));

const inTurn = (list, day) => list[day % list.length];

function filled(text = '', numbers = {}) {
  const parts = Object.entries(numbers);
  return parts.reduce((words, [name, number]) => words.replaceAll(`{${name}}`, String(number)), text);
}

// Everything that is said on a visit, with the numbers of now.
function saidWithNumbers({ words, bubbles, thanks, sorry }, numbers) {
  return {
    words: filled(words, numbers), bubbles: bubbles.map((bubble) => filled(bubble, numbers)),
    thanks: filled(thanks, numbers), sorry: filled(sorry, numbers),
  };
}

// Somebody of the realm in the queue. What he says and takes is decided when he stands before the king, see readyRequest().
function realmRequest({ id }) {
  const { name, rank, voice, visits } = realmVisitorsById.get(id);
  const look = REALM_LOOKS[id];
  const [{ words, bubbles, thanks, sorry }] = visits;
  return { id, name, rank, look, ...voice, words, bubbles, thanks, sorry, change: {}, changeIfRefused: {} };
}

// The king never has a choice here.
function taxRequest(request, day, amounts, taxDays = []) {
  const { visits } = realmVisitorsById.get(TAX_COLLECTOR);
  const visit = inTurn(visits, day);
  const { change, changeIfRefused } = offerOfCollector(amounts, taxDays, day);
  const hasJustPaid = countOfLateTaxes(taxDays, day) > 0;
  const words = hasJustPaid ? spokenWords(visit.again) : {}; // then the people get angry, and he says so
  const said = saidWithNumbers({ ...visit, ...words }, { gold: change.gold });
  return { ...request, ...said, change, changeIfRefused, isForced: true };
}

function angryRequest(request, day, amounts) {
  const { visits } = realmVisitorsById.get(ANGRY_VILLAGERS);
  const possible = visits.filter(({ pays }) => isTheirTurn(pays, amounts));
  const visit = inTurn(possible, day);
  const { pays } = visit;
  const { change, changeIfRefused } = calmingFor(pays, amounts);
  const numbers = { price: Math.abs(change[pays] ?? 0) };
  const said = saidWithNumbers(visit, numbers);
  return { ...request, ...said, change, changeIfRefused };
}

// Whoever sells by the piece can have more of it for a large town, see SELLERS.
function sellingRequest(request, { people }) {
  const { inLargeTown, ...usual } = request.sells;
  const isLarge = inLargeTown !== undefined && people > inLargeTown.above;
  if (!isLarge) return { ...request, sells: usual };
  const { most, ask } = inLargeTown;
  return { ...request, sells: { ...usual, most, ask } };
}

// The request as it is asked now, before anybody has looked at the size of the town. All the others are ready already.
function requestOfNow(request, day, amounts, taxDays) {
  if (request.id === TAX_COLLECTOR) return taxRequest(request, day, amounts, taxDays);
  if (request.id === ANGRY_VILLAGERS) return angryRequest(request, day, amounts);
  if (isAboutMission(request)) return missionRequest(request, amounts);
  if (isEnvoy(request)) return envoyRequest(request);
  if (request.takesAll) return requestForAll(request, amounts);
  if (request.givesShare) return giftForAnswers(request, amounts);
  if (request.eats) return hungryRequest(request, amounts);
  if (request.sells) return sellingRequest(request, amounts);
  if (request.isLuckyAtOnce) return withLuckAtOnce(request, day);
  return request;
}

function readyRequest(request, day, amounts, taxDays) {
  const asked = requestOfNow(request, day, amounts, taxDays);
  const isOwnPrice = request.id === TAX_COLLECTOR || request.id === ANGRY_VILLAGERS;
  if (isOwnPrice) return asked;
  if (request.id === WEDDING.guest) return wishOfNow(asked, amounts);
  const priced = withTownPrices(asked, amounts, day);
  return asked.eats ? withBreadInStore(priced, asked, amounts) : priced;
}

// ---- why the king cannot say yes
// Gold and wood are named with their numbers, because the guests say them, too.
const REASONS_WITH_NUMBERS = { gold: ['gold', 'goldInDebt'], wood: ['wood', 'woodInDebt'] };

function whyTooMuch(good, price, amounts) {
  const { tooMuch } = REALM_WORDS;
  const [usual, inDebt] = REASONS_WITH_NUMBERS[good];
  const most = -STOCK_LIMITS[good];
  const needed = price - most;
  if (needed > 0) return filled(tooMuch[usual], { most, needed });
  return filled(tooMuch[inDebt], { most, debt: -amounts[good] }); // such a price can only be too much for somebody with debts
}

// The sentence beside the grey button, or '' when he can pay.
function whyNotPayable(change, amounts) {
  const missingGood = missingGoodFor(change, amounts);
  if (!missingGood) return '';
  const { tooMuch, blocked } = REALM_WORDS;
  const canBorrow = missingGood === 'gold' ? canStillBorrow(amounts) : amounts[missingGood] > leastOf(missingGood, amounts);
  const isTooMuch = canBorrow && missingGood in tooMuch; // nobody lends people
  if (!isTooMuch) return blocked[missingGood];
  const price = -change[missingGood];
  const hasNumbers = missingGood in REASONS_WITH_NUMBERS;
  return hasNumbers ? whyTooMuch(missingGood, price, amounts) : tooMuch[missingGood];
}

// ---- the places of a day
// Which of the guests goes: one with the wanted role, otherwise anybody who does not add something that stays.
function placeToTake(requests, wantedRole, roleOf) {
  const roles = requests.map((request) => (isOfTheRealm(request) ? 'taken' : roleOf(request.id)));
  const wanted = roles.lastIndexOf(wantedRole);
  if (wanted >= 0) return wanted;
  const others = roles.findLastIndex((role) => role !== 'taken' && role !== 'lasting');
  if (others >= 0) return others;
  return roles.findLastIndex((role) => role !== 'taken');
}

function roleToReplace(visitor) {
  if (visitor.id === TAX_COLLECTOR) return DEBT_RULES.takesPlaceOf;
  if (visitor.id in EATERS) return ATTACK_RULES.takesPlaceOf;
  if (isEnvoy(visitor) || isAboutMission(visitor) || isRescue(visitor)) return ENVOY_RULES.takesPlaceOf;
  if (isLateVisitor(visitor)) return LATE_RULES.takesPlaceOf;
  if (isTributeEnvoy(visitor)) return TRIBUTE_RULES.takesPlaceOf;
  if (isFounder(visitor)) return FOUNDER_RULES.takesPlaceOf;
  if (visitor.isHelp) return HELP_RULES.takesPlaceOf;
  return UNREST_RULES.takesPlaceOf;
}

// Puts the visitors into the guests who are still to come on a day. The tax collector is always the next one, before a trade can
// fill the purse that he calls empty. The others stand where the guest stood. A visitor who is a guest himself, see attackersFor() and
// helpersFor() in audience.js, has his request with him. Returns { requests, leaving }.
function withRealmVisitors(requests, visitors, roleOf) {
  let coming = [...requests];
  const leaving = [];
  visitors.forEach((visitor) => {
    const isCollector = visitor.id === TAX_COLLECTOR;
    const takesPlaceOf = roleToReplace(visitor);
    const index = placeToTake(coming, takesPlaceOf, roleOf);
    if (index < 0) return;
    const request = visitor.request ?? realmRequest(visitor);
    const [guest] = coming.splice(index, 1);
    const place = isCollector ? 0 : index;
    coming = [...coming.slice(0, place), request, ...coming.slice(place)];
    leaving.push(guest);
  });
  return { requests: coming, leaving };
}

// The guest who comes next stays away, and this visitor stands there instead. "from" is the first place that can be taken.
// Nobody stands directly behind himself, and an attacker cannot be sent away like this. When Al Liance's friendship ends, he comes instead of the envoy whom he has invited.
// Returns { requests, place, leaving }, or null when nobody can make room.
function withVisitorNext(requests, id, from) {
  const visitor = realmRequest({ id });
  const isBehindHimself = (index) => index > 0 && requests[index - 1].name === visitor.name;
  const canLeave = (request, index) => index >= from && !isOfTheRealm(request) && !(request.id in EATERS) && !isBehindHimself(index);
  const isEnvoyToo = id === `${STOP_VISIT}${DIPLOMAT}`;
  const envoyPlace = requests.findIndex((request, index) => isEnvoyToo && index >= from && isEnvoy(request));
  const place = envoyPlace >= 0 ? envoyPlace : requests.findIndex(canLeave);
  if (place < 0) return null;
  const coming = requests.with(place, visitor);
  return { requests: coming, place, leaving: requests[place] };
}

// ---- the rows of the evening for what comes by itself, see giftsOfRealm() in realm-rules.js
const ROWS_OF_REALM = new Map([
  [TAXES, { name: 'Taxes', look: REALM_LOOKS[TAX_COLLECTOR] }],
  [SUPPER, { name: 'Supper', look: REALM_LOOKS[SUPPER] }],
  [BAKERY, { name: 'Bakery', look: REALM_LOOKS[BAKERY] }],
  [NEWCOMERS, { name: 'New people', look: REALM_LOOKS[NEWCOMERS] }],
  [LEAVERS, { name: 'People who left', look: REALM_LOOKS[LEAVERS] }],
  [TRIBUTE, { name: 'Tribute to the Great Kingdom', look: REALM_LOOKS[TRIBUTE_RULES.visitor] }],
  [WAR, { name: 'War with the Great Kingdom', look: REALM_LOOKS[TRIBUTE_RULES.visitor] }],
]);
const isGiftOfRealm = ({ id }) => ROWS_OF_REALM.has(id);

// ---- the morning: why the people are less happy than in the evening
// One line, or '' when nothing has changed.
function morningLine(evening, hunger = 0) {
  const { melted, hungry } = sadnessOfNight(evening, hunger);
  const { faded, noBread, both } = REALM_WORDS.morning;
  const less = `\u2212${melted + hungry}`;
  if (melted > 0 && hungry > 0) return filled(both, { less });
  if (melted > 0) return filled(faded, { less });
  return hungry > 0 ? filled(noBread, { less }) : '';
}

// ---- lines about the bread and the mood
// Before the people get hungry the king hears it, and also when the town cannot grow any more.
function breadWarning(evening, bakery) {
  const { shortTomorrow, bakeryFull, noBakery } = REALM_WORDS;
  if (bakery.isShortFor(evening)) return shortTomorrow;
  if (!bakery.isFullNews) return null;
  return bakery.isOpen ? bakeryFull : noBakery;
}

// One line in the evening is enough. An unrest that goes on is told by those whom it drives away: "leftCount" is how many of them
// left this evening.
function eveningLineAbout(morning, evening, { day, bakery, leftCount = 0 }) {
  const { hungry, calm } = REALM_WORDS;
  const mood = moodOf(evening);
  const isOldUnrest = mood === 'unrest' && moodOf(morning) === 'unrest';
  if (isOldUnrest && leftCount > 0) return leavingLine(leftCount, day);
  if (mood === 'unrest') return inTurn(REALM_WORDS.unrest, day);
  if (bakery.isHungry) return inTurn(hungry, day);
  const warning = breadWarning(evening, bakery);
  if (warning) return warning;
  if (mood === 'grumbling') return inTurn(REALM_WORDS.grumbling, day);
  const wasCalm = moodOf(morning) === 'calm';
  return wasCalm ? null : inTurn(calm, day);
}

// On the first evening with a debt the king hears once how far it can go. "facts" are those of the stories, they are saved.
const DEBT_IS_KNOWN = 'debt-is-known';

function firstDebtLine({ gold }, facts) {
  if (gold >= 0 || facts.has(DEBT_IS_KNOWN)) return null;
  return filled(REALM_WORDS.firstDebt, { debt: -gold, most: -STOCK_LIMITS.gold });
}

function leavingLine(count, day) {
  const lines = count === 1 ? REALM_WORDS.leavingOne : REALM_WORDS.leaving;
  const line = inTurn(lines, day);
  return filled(line, { count });
}
