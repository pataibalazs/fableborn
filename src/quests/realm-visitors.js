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

// The king has no choice when nobody lends him anything any more.
function taxRequest(request, day, amounts, taxDays) {
  const { visits, forcedVisits } = realmVisitorsById.get(TAX_COLLECTOR);
  const isForced = !canStillBorrow(amounts);
  const list = isForced ? forcedVisits : visits;
  const visit = inTurn(list, day);
  const { change, changeIfRefused } = offerOfCollector(taxDays, day);
  const said = saidWithNumbers(visit, { gold: change.gold });
  return { ...request, ...said, change, changeIfRefused, isForced };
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

// The request as it is asked now. All the others are ready already.
function readyRequest(request, day, amounts, taxDays) {
  if (request.id === TAX_COLLECTOR) return taxRequest(request, day, amounts, taxDays);
  if (request.id === ANGRY_VILLAGERS) return angryRequest(request, day, amounts);
  if (isAboutMission(request)) return missionRequest(request, amounts);
  if (isEnvoy(request)) return envoyRequest(request);
  if (request.takesAll) return requestForAll(request, amounts);
  if (request.eats) return hungryRequest(request, amounts);
  if (request.isLuckyAtOnce) return withLuckAtOnce(request, day);
  return request;
}

// ---- why the king cannot say yes
function whyTooMuchGold(price, { gold }) {
  const { tooMuch, blocked } = REALM_WORDS;
  if (!canStillBorrow({ gold })) return blocked.gold;
  const most = -STOCK_LIMITS.gold;
  const needed = price - most;
  if (needed > 0) return filled(tooMuch.gold, { most, needed });
  return filled(tooMuch.goldInDebt, { most, debt: -gold }); // such a price can only be too much for somebody with debts
}

// The sentence beside the grey button, or '' when he can pay. Only gold is named with its number.
function whyNotPayable(change, amounts) {
  const missingGood = missingGoodFor(change, amounts);
  if (!missingGood) return '';
  if (missingGood === 'gold') return whyTooMuchGold(-change.gold, amounts);
  const { tooMuch, blocked } = REALM_WORDS;
  const canBorrow = amounts[missingGood] > leastOf(missingGood, amounts);
  const isTooMuch = canBorrow && missingGood in tooMuch; // nobody lends people
  return isTooMuch ? tooMuch[missingGood] : blocked[missingGood];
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
  if (isEnvoy(visitor)) return ENVOY_RULES.takesPlaceOf;
  return UNREST_RULES.takesPlaceOf;
}

// Puts the visitors into the guests who are still to come on a day. The tax collector is always the next one, before a trade can
// fill the purse that he calls empty. The others stand where the guest stood. Returns { requests, leaving }.
function withRealmVisitors(requests, visitors, roleOf) {
  let coming = [...requests];
  const leaving = [];
  visitors.forEach((visitor) => {
    const isCollector = visitor.id === TAX_COLLECTOR;
    const takesPlaceOf = roleToReplace(visitor);
    const index = placeToTake(coming, takesPlaceOf, roleOf);
    if (index < 0) return;
    const request = realmRequest(visitor);
    const [guest] = coming.splice(index, 1);
    const place = isCollector ? 0 : index;
    coming = [...coming.slice(0, place), request, ...coming.slice(place)];
    leaving.push(guest);
  });
  return { requests: coming, leaving };
}

// The guest who comes next stays away, and this visitor stands there instead. "from" is the first place that can be taken.
// Returns { requests, place, leaving }, or null when nobody can make room.
function withVisitorNext(requests, id, from) {
  const place = requests.findIndex((request, index) => index >= from && !isOfTheRealm(request));
  if (place < 0) return null;
  const visitor = realmRequest({ id });
  const coming = requests.with(place, visitor);
  return { requests: coming, place, leaving: requests[place] };
}

// ---- the rows of the evening for what comes by itself, see giftsOfRealm() in realm-rules.js
const ROWS_OF_REALM = new Map([
  [TAXES, { name: 'Taxes', look: REALM_LOOKS[TAX_COLLECTOR] }],
  [SUPPER, { name: 'Supper', look: REALM_LOOKS[SUPPER] }],
  [NEWCOMERS, { name: 'New people', look: REALM_LOOKS[NEWCOMERS] }],
  [LEAVERS, { name: 'People who left', look: REALM_LOOKS[LEAVERS] }],
]);
const isGiftOfRealm = ({ id }) => ROWS_OF_REALM.has(id);

// ---- the morning: why the people are less happy than in the evening
// One line, or '' when nothing has changed.
function morningLine(evening) {
  const { melted, hungry } = sadnessOfNight(evening);
  const { faded, noBread, both } = REALM_WORDS.morning;
  const less = `\u2212${melted + hungry}`;
  if (melted > 0 && hungry > 0) return filled(both, { less });
  if (melted > 0) return filled(faded, { less });
  return hungry > 0 ? filled(noBread, { less }) : '';
}

// ---- lines about the mood
// One line in the evening is enough. The line about the extra tax is in the news already when it was paid today. An unrest that
// goes on is told by those whom it drives away: "leftCount" is how many of them left this evening.
function eveningLineAbout(morning, evening, day, news = [], leftCount = 0) {
  const { hungry, calm, taxed } = REALM_WORDS;
  const mood = moodOf(evening);
  const wasTaxed = news.some((line) => taxed.includes(line));
  const isOldUnrest = mood === 'unrest' && moodOf(morning) === 'unrest';
  if (isOldUnrest && leftCount > 0) return leavingLine(leftCount, day);
  if (mood === 'unrest') return inTurn(REALM_WORDS.unrest, day);
  if (wasTaxed) return null;
  if (mood === 'grumbling') return inTurn(REALM_WORDS.grumbling, day);
  if (evening.bread < 0) return inTurn(hungry, day);
  const wasCalm = moodOf(morning) === 'calm';
  return wasCalm ? null : inTurn(calm, day);
}

// On the first evening with a debt the king hears once how far it can go. "facts" are those of the stories, they are saved.
const DEBT_IS_KNOWN = 'debt-is-known';

function firstDebtLine({ gold }, facts) {
  if (gold >= 0 || facts.has(DEBT_IS_KNOWN)) return null;
  return filled(REALM_WORDS.firstDebt, { debt: -gold, most: -STOCK_LIMITS.gold });
}

// What the evening tells: first what the guests of the day have started. Such a line never makes room for the mood.
// Three lines are enough, so the mood is only told beside two others. On the evening when it changes there may be four,
// and if that is still too much, the line about the taxes goes first.
const EVENING_LINES = { usual: 3, most: 4 };

function eveningNews(morning, evening, day, news, leftCount = 0) {
  const { hungry, taxed } = REALM_WORDS;
  const { usual, most } = EVENING_LINES;
  const lastLine = eveningLineAbout(morning, evening, day, news, leftCount);
  if (!lastLine) return news;
  const isAboutMood = !hungry.includes(lastLine);
  const isMoodNew = moodOf(morning) !== moodOf(evening);
  const room = isAboutMood && isMoodNew ? most : usual;
  if (news.length < room) return [...news, lastLine];
  if (room === usual) return news;
  const results = news.filter((line) => !taxed.includes(line));
  return results.length < room ? [...results, lastLine] : news;
}

function leavingLine(count, day) {
  const lines = count === 1 ? REALM_WORDS.leavingOne : REALM_WORDS.leaving;
  const line = inTurn(lines, day);
  return filled(line, { count });
}
