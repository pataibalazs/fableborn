// The half of the game that decides: what an answer changes, who comes next, and what the evening and the night bring. Nothing here
// draws, plays a sound or needs the page. The hall in game.js uses it, and so does the server, see lib/kingdom/server-kingdom.js.

// Two parties and a wedding take place in the evening after the yes, each with a picture of its own, see deals/outcome-pictures.js.
const PARTY_GUESTS = ['bridget-again', 'sir-rave-of-the-crab', WEDDING.guest];

// Whether the yes to this request comes with the picture 'yes'. That of Isabella Rose is only for her wedding.
function hasPictureOfYes({ id, isWedding }) {
  const isOtherVisit = id === WEDDING.guest && !isWedding;
  return !isOtherVisit && PARTY_GUESTS.includes(id);
}

// How somebody looks who waits in the hall. A villager is made by chance, so nobody knows it of him: then it is undefined.
function usualLookOf({ guestBook }, { id, carries }) {
  return isOfTheRealm({ id }) ? REALM_LOOKS[id] : guestBook.lookOf(id, carries);
}

// ---- before an answer
// What the first one in the queue says now. "next" is the request of the one behind him, or null when nobody else comes today.
function askedRequest(audience, { request, next, day, amounts }) {
  const ready = audience.readyRequest(request, day, amounts);
  const talking = withTalk(ready, { audience, amounts, next });
  const asked = withWhisper(talking, audience, day);
  const coins = coinsOf(asked);
  return coins > 0 ? { ...asked, coins } : asked;
}

// Whoever only speaks of "a few coins" has one, two or three drawn coins behind his words: cheap, middle or dear. 0 when he wants no gold,
// when he says the number himself, or when it is about something else than one price.
const DEARER_COINS_FROM = [16, 31]; // gold

function coinsOf(request) {
  const { change = {}, sells, questions, isForced } = request;
  const price = -(change.gold ?? 0);
  const words = bubblesOf(request).join(' ');
  const saysNumber = /\d/.test(words);
  const hasOnePrice = !sells && !questions && !isForced;
  if (price <= 0 || saysNumber || !hasOnePrice) return 0;
  const steps = DEARER_COINS_FROM.filter((from) => price >= from).length;
  return 1 + steps;
}

// Which answers are possible. Refusing always is, only the tax collector leaves no choice.
function choiceOf(request, amounts) {
  const whyNoYes = whyNotPayable(request.change, amounts);
  const canAccept = whyNoYes === '';
  const canRefuse = !request.isForced;
  const whyNot = canRefuse ? whyNoYes : REALM_WORDS.forced;
  return { canAccept, canRefuse, whyNot };
}

// When only bread is missing for the yes, the baker can make it at once: how many loaves, or 0 when he cannot, or when the people would
// find too little bread at the supper then.
function loavesForGuest(audience, request, amounts) {
  const { bakery } = audience;
  const { change = {} } = request;
  const { bread = 0 } = change;
  const missing = -(amounts.bread + bread);
  const isPossible = bakery.isOpen && missing > 0 && missing <= bakery.mostToBake(amounts);
  if (!isPossible) return 0;
  const loaves = { bread: missing, gold: -missing * BAKERY_RULES.loafPrice };
  const afterBaking = amountsAfter(amounts, loaves);
  if (missingGoodFor(change, afterBaking) !== undefined) return 0;
  const afterYes = amountsAfter(afterBaking, change);
  const { isFed } = audience.planOfEvening(afterYes, missing);
  return isFed ? missing : 0;
}

// The same as choiceOf(), with what the baker can do about it.
function choiceWithBaker(audience, request, amounts) {
  const choice = choiceOf(request, amounts);
  const toBake = choice.canAccept ? 0 : loavesForGuest(audience, request, amounts);
  return { ...choice, toBake };
}

// ---- an answer
// "decisions" counts this one as well. Returns { now, promise }: what it changes at once, and what the guest promises for later.
function settleAnswer(audience, { request, accepted, day, decisions, amounts }) {
  const role = audience.roleOf(request.id);
  const change = changeOfAnswer(request, accepted, role, amounts);
  const { now, later } = partsOfAnswer(request, accepted, change);
  const promise = accepted ? promiseOf(request, later) : null;
  audience.effects.begin(request.id, later);
  if (accepted) audience.begin(request, day);
  else if (request.afterNo && !request.isThird) audience.effects.begin(request.id, effectOfLuck(request.afterNo));
  if (request.isThird) audience.beginThird(request);
  audience.beginMagic(request, accepted);
  audience.record(request, day, accepted, decisions);
  return { now, promise };
}

// Keeps what the evening needs: { id, accepted, gold } with the gold of the answer, isForced when the king had no choice, and only for something that takes place
// in the evening also the line for it.
function answeredGuest({ request, accepted, isForced, now }) {
  const { id } = request;
  const { gold = 0 } = now;
  const answered = { id, accepted, gold };
  if (request.carries) answered.carries = request.carries;
  if (isForced) answered.isForced = true;
  if (!accepted || !hasPictureOfYes(request)) return answered;
  return { ...answered, news: request.news.yes, outcome: 'yes' };
}

// ---- ending a deal
// It rests at once, and its owner comes angrily and wants to sign it again. If nobody can come any more, it is simply over.
// requests: everybody in the queue; from: the first place that somebody can take; placesToday: so many of them come today.
// Returns { requests, loss }: who stands in the queue now, and what the end costs at once, or null.
function endDeal(audience, guestId, { requests, from, placesToday, day }) {
  const { effects } = audience;
  if (effects.missionOf(guestId)?.isCollapsed) {
    const loss = closeFallenMine(effects, guestId, requests);
    return { requests, loss };
  }
  effects.askToStop(guestId);
  if (guestId === DIPLOMAT) audience.sendEnvoysHome();
  const next = withVisitorNext(requests, `${STOP_VISIT}${guestId}`, from);
  if (!next) {
    effects.stop(guestId);
    return { requests, loss: null };
  }
  const { place, leaving } = next;
  const { planner, guests } = audience.guestBook;
  const isTomorrow = place >= placesToday;
  if (guests.has(leaving.id)) planner.forget(leaving.id, isTomorrow ? day + 1 : day);
  return { requests: next.requests, loss: null };
}

// Whoever is still inside is lost at once. When nobody is there any more, the deal is simply over.
function closeFallenMine(effects, guestId, requests) {
  const isMinerComing = requests.some(isRescue);
  const loss = effects.closeMineOnPeople(isMinerComing);
  if (!loss) effects.stop(guestId);
  return loss;
}

// ---- the night
// Debts bring the tax collector, unrest brings angry villagers, and Al Liance brings friends. They stand in the queue before it is saved as the one
// of tomorrow, so nobody gets rid of them by closing the page. Returns who stands in the queue from now on.
function inviteForTomorrow(audience, { requests, day, amounts }) {
  const { effects } = audience;
  const tomorrow = day + 1;
  const becauseOfState = realmVisitorsAfter(amounts);
  const visitors = [...becauseOfState, ...effects.angryOwnersOfTomorrow(), ...effects.minersOfTomorrow(), ...effects.envoysOfTomorrow(audience.places)];
  const guestCount = audience.countOf(tomorrow);
  const ofTomorrow = requests.slice(0, guestCount);
  const later = requests.slice(guestCount);
  const coming = audience.prepareDay(visitors, ofTomorrow, tomorrow);
  return [...coming, ...later];
}
