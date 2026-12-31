// What a yes brings later: this evening, or in whole parts every evening for some days, see timings.js. Only calculates, so
// the simulators use it as well. "change" is always like { gold: 20, people: 1 }.
const TIMING_WITHOUT_ENTRY = { timing: 'now' };
const NO_EVENING = 0; // before the first day

const timingOf = (id) => GUEST_TIMINGS[id] ?? TIMING_WITHOUT_ENTRY;
const isEmptyChange = (change) => Object.keys(change).length === 0;

function partOfChange(change, isWanted) {
  const entries = Object.entries(change).filter(([key, amount]) => isWanted(key, amount));
  return Object.fromEntries(entries);
}

// So many evenings bring something. Whoever helps for ever brings what the visit itself gives in one evening.
function eveningsOf({ timing, lasts }) {
  const isForSomeDays = timing === 'daily' && lasts !== FOR_EVER;
  return isForSomeDays ? lasts : 1;
}

// Splits what an answer changes into { now, later }. The king pays at once and gets the goods later. The people are glad at
// once, but when there are no goods to wait for, their happiness is what comes later. "later" is null or { left, evenings }.
// What luck brings at once comes with it, see withLuckAtOnce().
function partsOfAnswer(request, accepted, change) {
  const { luckChange } = request;
  const parts = partsByTiming(request, accepted, change);
  if (!accepted || !luckChange) return parts;
  const now = sumOfChanges(parts.now, luckChange);
  return { ...parts, now };
}

function partsByTiming(request, accepted, change) {
  const timing = timingOf(request.id);
  const comesAtOnce = !accepted || timing.timing === 'now';
  if (comesAtOnce) return { now: change, later: null };
  const isGoods = (key, amount) => amount > 0 && key !== 'happiness';
  const goods = partOfChange(change, isGoods);
  const isGain = (key, amount) => amount > 0;
  const left = isEmptyChange(goods) ? partOfChange(change, isGain) : goods;
  if (isEmptyChange(left)) return { now: change, later: null };
  const now = partOfChange(change, (key) => !(key in left));
  return { now, later: { left, evenings: eveningsOf(timing) } };
}

// ---- missions that do not bring the same every evening
// The next evening is always decided already, so the save knows it: "ahead" is a list with this one change.
function changeOfEvening({ everyEvening, mostGold }) {
  const { gold: leastGold } = everyEvening;
  const choices = mostGold - leastGold + 1;
  const extra = Math.floor(Math.random() * choices);
  return { ...everyEvening, gold: leastGold + extra };
}

function aheadOf({ everyEvening, mostGold }) {
  const tonight = changeOfEvening({ everyEvening, mostGold });
  return [tonight];
}

// What its owner says in the evening. "heard" are the envoys who have been here, "lastGifts" is what came the evening before: nobody
// says the same again on the next evening.
function lineOfEvening({ id, line, isMission, reopened }, heard, lastGifts) {
  if (reopened) return RESCUE_WORDS[reopened];
  const everyEvening = isMission ? EVENING_LINES_OF_MISSIONS[id] : undefined;
  if (isFriendship({ id, isMission })) return nextEnvoy(heard).announced;
  if (!everyEvening) return line;
  const lastGift = lastGifts.find((gift) => gift.isDeal && gift.id === id);
  const otherLines = everyEvening.filter((one) => one !== lastGift?.line);
  return pickLine(otherLines.length > 0 ? otherLines : everyEvening);
}

// How it went, for the picture of the evening: what luck has decided, or whom Al Liance brings tomorrow.
function outcomeOfEvening(effect, heard) {
  if (effect.reopened) return 'good'; // the mine
  return isFriendship(effect) ? nextEnvoy(heard).look : effect.outcome;
}

// The deal with Al Liance. Only on some evenings there is something to tell about it.
const isFriendship = ({ id, isMission }) => isMission === true && id === DIPLOMAT;
const isSilentEvening = (effect) => isFriendship(effect) && !isNewsEvening((effect.lived ?? 0) + 1);

// The part of this evening: whole numbers, the larger ones first, and all of them together are what was left.
function partOfEvening(effect) {
  const part = partBeforeWage(effect);
  return withoutWage(part, effect);
}

// The owner of a deal can keep more of the gold for himself, see late/strike.js.
function withoutWage(change, { wage = 0 }) {
  return wage > 0 ? sumOfChanges(change, { gold: -wage }) : change;
}

function partBeforeWage(effect) {
  const { left, evenings, cost = {}, ahead, factor } = effect;
  if (ahead) return grownPart(ahead[0], factor);
  const parts = Object.entries(left).map(([key, amount]) => [key, Math.ceil(amount / evenings)]);
  const part = { ...Object.fromEntries(parts), ...cost };
  return grownPart(part, factor);
}

// What a deal brings in a larger town: "factor" times as much gold and bread. What it costs stays the same.
function grownPart(part, factor = 1) {
  const grows = (key, amount) => amount > 0 && (key === 'gold' || key === 'bread');
  const entries = Object.entries(part).map(([key, amount]) => [key, grows(key, amount) ? Math.round(amount * factor) : amount]);
  return Object.fromEntries(entries);
}

function afterEvening(effect) {
  const { left, evenings } = effect;
  const part = partBeforeWage(effect);
  const rest = Object.entries(left).map(([key, amount]) => [key, amount - (part[key] ?? 0)]);
  const stillLeft = rest.filter(([, amount]) => amount > 0);
  const next = { ...effect, left: Object.fromEntries(stillLeft), evenings: evenings - 1 };
  if (effect.ahead) next.ahead = aheadOf(missionOf(effect.id, 0)); // all its visits have the same gold
  if (effect.isOpen) Object.assign(next, { evenings, lived: (effect.lived ?? 0) + 1 });
  if (!effect.isMission) return next;
  const { line, isSecret, ...known } = next; // after the first evening everybody has seen what it is
  return known;
}

// What the card of a mission has to know in the evening, see cardsOfDeals() in game.js. Nothing for all the others.
function dealOfEvening({ isMission, title, isQuiet, reopened }) {
  if (!isMission) return {};
  const deal = { isDeal: true };
  if (title) deal.title = title;
  if (isQuiet && !reopened) deal.isQuiet = true;
  return deal;
}

// ---- deals that cost something
const UNPAID_WORDS = {
  card: 'There is not enough to pay for this. It rests tonight.', // instead of what its owner says
  row: 'not paid, it rests', // in the list of the evening, when the king does not want to see the picture
};

const isPrice = ({ change }) => PRICE_GOODS.some((key) => (change[key] ?? 0) < 0);

// What brings something comes first, and the deals that cost something are the last ones, so the king can pay for them with all he has.
function inOrderOfPaying(parts) {
  const placeOf = (part) => {
    if (!isPrice(part) && !part.isUnpaid) return 0;
    return part.isDeal ? 2 : 1;
  };
  return [...parts].sort((one, other) => placeOf(one) - placeOf(other));
}

// The deals that rest on this evening because the king cannot pay all that they cost, as in the hall. "parts" are in the order of paying.
function unpaidDeals(parts, amounts) {
  const unpaid = [];
  parts.reduce((before, part) => {
    const isMissing = part.isDeal && missingGoodFor(part.change, before) !== undefined;
    if (isMissing) unpaid.push(part.id);
    return isMissing ? before : amountsAfter(before, part.change);
  }, amounts);
  return unpaid;
}

function unpaidPart(effect) {
  const deal = dealOfEvening(effect);
  return { id: effect.id, change: {}, evenings: eveningsLeftOf(effect), ...deal, isUnpaid: true, line: UNPAID_WORDS.card };
}

// What costs something goes on until its last evening, and a deal without an end until the king ends it.
function isStillRunning({ left, evenings, cost, isOpen }) {
  const hasMore = !isEmptyChange(left) || cost !== undefined || isOpen === true;
  return evenings > 0 && hasMore;
}

// A long mission as an effect. One without an end has nothing that is left: "cost" is all that it does on every evening, also
// what it brings.
function effectOfMission({ evenings, everyEvening, mostGold, isOpen = false }) {
  if (isOpen) return openEffect({ evenings, everyEvening, mostGold });
  const brings = partOfChange(everyEvening, (key, amount) => amount > 0);
  const cost = partOfChange(everyEvening, (key, amount) => amount < 0);
  const wholes = Object.entries(brings).map(([key, amount]) => [key, amount * evenings]);
  const effect = { left: Object.fromEntries(wholes), evenings, isMission: true };
  return isEmptyChange(cost) ? effect : { ...effect, cost };
}

function openEffect({ evenings, everyEvening, mostGold }) {
  const effect = { left: {}, evenings, isMission: true, isOpen: true };
  if (mostGold) return { ...effect, ahead: aheadOf({ everyEvening, mostGold }) };
  return isEmptyChange(everyEvening) ? effect : { ...effect, cost: { ...everyEvening } };
}

// What luck has decided for this evening, or what happens then in any case, as an effect: what it brings, and what it takes.
// "outcome" is only there when it could have ended in another way.
function effectOfLuck({ change, line, outcome }) {
  const left = partOfChange(change, (key, amount) => amount > 0);
  const cost = partOfChange(change, (key, amount) => amount < 0);
  const effect = { left, evenings: 1, line };
  if (outcome !== undefined) effect.outcome = outcome;
  return isEmptyChange(cost) ? effect : { ...effect, cost };
}

// How many die of an illness, but the last ones never do.
function thoseWhoDie({ people }, share) {
  const count = Math.max(1, Math.round(people * share));
  const mayDie = Math.max(0, people - UNREST_RULES.peopleWhoStay);
  return Math.min(count, mayDie);
}

function withIllness(effect, amounts) {
  const { illShare, ...others } = effect;
  if (illShare === undefined) return effect;
  const count = thoseWhoDie(amounts, illShare);
  return count > 0 ? { ...others, cost: { people: -count } } : others;
}

// On how many evenings something really comes: 2 loaves for a week are there after two evenings.
function eveningsLeftOf({ left, evenings, cost, ahead, isOpen }) {
  if (isOpen) return undefined; // it never ends by itself
  if (cost || ahead) return evenings;
  const mostParts = Math.max(0, ...Object.values(left));
  return Math.min(evenings, mostParts);
}

// Two changes together, without what comes out as nothing.
function sumOfChanges(one, other) {
  const keys = new Set([...Object.keys(one), ...Object.keys(other)]);
  const entries = [...keys].map((key) => [key, (one[key] ?? 0) + (other[key] ?? 0)]);
  const changed = entries.filter(([, amount]) => amount !== 0);
  return Object.fromEntries(changed);
}

// What a mission has done to the kingdom since the yes: what was paid or given at once, and every evening since then.
const sumOfMission = ({ atOnce = {}, soFar = {} }) => sumOfChanges(atOnce, soFar);

// What has really changed between two amounts, in whole numbers.
function differenceBetween(before, after) {
  const entries = Object.keys(after).map((key) => [key, Math.round(after[key] - before[key])]);
  const changed = entries.filter(([, difference]) => difference !== 0);
  return Object.fromEntries(changed);
}

// A deal brings its goods until the king ends it. Nothing is promised when it only costs something.
function promiseOfMission({ everyEvening }) {
  const brings = partOfChange(everyEvening, (key, amount) => amount > 0);
  return isEmptyChange(brings) ? null : { keys: Object.keys(brings), evenings: null };
}

// Which goods a yes still brings, and when, for the short line in the bubble: { keys, evenings }, or null. "evenings" is
// null when it never ends.
function promiseOf(request, later) {
  if (request.isWedding) return { keys: Object.keys(WEDDING.everyEvening), evenings: null };
  if (request.isLucky || request.isInvention) return { keys: [], evenings: 1, isUnsure: true };
  if (request.event) return { keys: ['gold'], evenings: 1 };
  if (request.mission) return promiseOfMission(request.mission);
  const isEveryEvening = MORNING_EFFECTS.includes(request.effect);
  if (isEveryEvening) return { keys: [request.effect], evenings: null };
  if (!later) return null;
  return { keys: Object.keys(later.left), evenings: eveningsLeftOf(later) };
}

// Older kingdoms can have deals that are none any more, or one with somebody who does not come now. They end quietly.
function isKnownDeal({ id, title }) {
  const { good, bad } = INVENTIONS;
  const namedDeals = [...good, ...bad];
  const isNameKnown = title === undefined || namedDeals.some((deal) => deal.title === title);
  return id in MISSIONS && !COMING_SOON.has(id) && isNameKnown;
}

// In older kingdoms most deals ended by themselves after so many evenings.
const EVENINGS_OF_OLD_DEALS = { 'telon-pusk': 14, 'shady-sid': 4, 'adam-wondra': 12, 'barnaby-bugg': 12, 'zark-muckerberg': 14 };

// What such a deal has brought every evening. Of several visits it is the one with the nearest gold.
function visitOfOldDeal({ id, left = {}, evenings }) {
  const { everyEvening } = MISSIONS[id];
  const goldPerEvening = (left.gold ?? 0) / evenings;
  const distances = everyEvening.map(({ gold = 0 }) => Math.abs(gold - goldPerEvening));
  const nearest = Math.min(...distances);
  return distances.indexOf(nearest);
}

// Now it goes on until the king ends it, and it counts its evenings from the day of the yes.
function withoutEnd(effect) {
  const isOldDeal = effect.isMission && !effect.isOpen && MISSIONS[effect.id]?.isOpen;
  if (!isOldDeal) return effect;
  const { id, evenings, isStopping, isQuiet, atOnce, soFar } = effect;
  const allEvenings = EVENINGS_OF_OLD_DEALS[id] ?? evenings;
  const lived = Math.max(0, allEvenings - evenings);
  const visit = visitOfOldDeal(effect);
  const deal = { id, ...effectOfMission(missionOf(id, visit)), lived, atOnce, soFar, isStopping, isQuiet };
  const known = Object.entries(deal).filter(([, value]) => value !== undefined);
  return Object.fromEntries(known);
}

// The evening that is still shown: how many more would come is not true any more.
function withoutCountdown(gift) {
  const isOpenDeal = gift.isDeal && MISSIONS[gift.id]?.isOpen;
  if (!isOpenDeal) return gift;
  const { evenings, ...others } = gift;
  return others;
}

// A deal rests when the king has ended it, and during a strike. Then it brings nothing and costs nothing.
const isResting = ({ isStopping, isCollapsed, strike = 0 }) => Boolean(isStopping || isCollapsed || strike > 0);

function afterRest(effect) {
  const { strike, ...others } = effect;
  if (strike === undefined) return effect;
  const evenings = strike - 1;
  return evenings > 0 ? { ...others, strike: evenings } : others;
}

// Everything that is still to come. It is saved with the kingdom, together with the day whose evening has been paid, so
// nothing comes twice when the page is opened again in the evening.
class RunningEffects {
  constructor() {
    this.running = []; // { id, left, evenings }, "line" and "outcome" when luck has decided about it, "cost", "isMission", "isStopping" and "isQuiet" of a mission, "illShare" of an illness, "isOpen" and "lived" when it never ends by itself, "title" when one guest has several deals, "isSecret" of an invention, "ahead" is the next evening when they are not all the same, "keepsCalm" while the angry villagers stay at home, "isMourning" while nobody comes from the family of a dead knight, "strike" for how many evenings a mission still rests, "wage" the gold that its owner keeps for himself on every evening, "atOnce" and "soFar" what a mission has changed on the first day and on all evenings
    this.paidOn = NO_EVENING;
    this.isRoadClosed = false; // on this evening nobody new can come, see late/blocker.js
    this.turnedAway = 0; // how many wanted to come on such an evening
    this.arrived = []; // what came on that evening: { id, change, evenings, line }, how many are still to come, none when it never ends; { isDeal, title, isQuiet, isUnpaid } of a mission, and "outcome" of what could end in several ways
    this.heard = {}; // how often each envoy has been here, see envoys.js; the ranking counts what they brought
  }

  noteEnvoy({ id }) {
    this.heard[id] = (this.heard[id] ?? 0) + 1;
  }

  // Who comes with Al Liance on the morning after his news: a list with one of them, or with nobody.
  envoysOfTomorrow() {
    const friendship = this.missionOf(DIPLOMAT);
    const isComing = friendship !== undefined && !friendship.isStopping && isNewsEvening(friendship.lived);
    if (!isComing) return [];
    const hasAnnounced = this.arrived.some(({ isDeal, id }) => isDeal && id === DIPLOMAT); // not during a strike
    if (!hasAnnounced) return [];
    const { id } = nextEnvoy(this.heard);
    return [{ id }];
  }

  begin(id, later) {
    if (later) this.running.push({ id, ...later });
  }

  get missions() {
    return this.running.filter(({ isMission }) => isMission);
  }

  missionOf(id) {
    return this.missions.find((mission) => mission.id === id);
  }

  // The king has ended it. It rests, with everything that is still to come, until its owner has been there.
  askToStop(id) {
    const mission = this.missionOf(id);
    if (mission) mission.isStopping = true;
  }

  get workingMissions() {
    return this.missions.filter((mission) => !isResting(mission));
  }

  // All deals of today stand still for so many evenings, see late/strike.js. Whoever signs one later is not part of it.
  beginStrike(evenings) {
    this.workingMissions.forEach((mission) => { mission.strike = evenings; });
  }

  raiseWage(id, gold) {
    const mission = this.missionOf(id);
    if (mission) mission.wage = (mission.wage ?? 0) + gold;
  }

  // Which deals would have to stop when this one starts, see POWER_SIDES.
  rivalsOf(id) {
    const rivals = rivalsInPower(id);
    return this.missions.filter((mission) => rivals.includes(mission.id) && !mission.isStopping);
  }

  // There is no power left for it. It rests like one that the king has ended, but its owner only comes tomorrow.
  cutOff(id) {
    this.askToStop(id);
    const mission = this.missionOf(id);
    if (mission) mission.isCutOff = true;
  }

  // Whoever has lost his power stands before the king on the next morning, and on the one after that if nobody made room for him.
  angryOwnersOfTomorrow() {
    const cutOff = this.missions.filter(({ isCutOff }) => isCutOff);
    return cutOff.map(({ id }) => ({ id: `${POWER_VISIT}${id}` }));
  }

  // The miner comes for help, and on the next day again when there was no place for him.
  minersOfTomorrow() {
    const asking = this.missions.filter(({ isAsking, isStopping }) => isAsking && !isStopping);
    return asking.map(({ id }) => ({ id: `${RESCUE_VISIT}${id}` }));
  }

  // After the explosion of Doc Tremor.
  shakeMine() {
    const mine = this.missionOf(MINE.guest);
    if (mine) mine.isShaken = true;
  }

  // The king has closed the mine while people are inside. Returns what that costs him at once, or null when nobody is there.
  // "isMinerComing": he stands in the queue of today, and he asks for the mine then.
  closeMineOnPeople(isMinerComing) {
    const mine = this.missionOf(MINE.guest);
    if (!mine?.isBuried) return null;
    const closed = mineWithoutPeople(mine);
    if (isMinerComing) closed.isAsking = true;
    this.running = this.running.map((effect) => (effect === mine ? closed : effect));
    return changeWhenLost();
  }

  settleRescue(accepted) {
    const mine = this.missionOf(MINE.guest);
    if (mine?.isCollapsed) settleMine(mine, accepted);
  }

  goOnWith(id) {
    const mission = this.missionOf(id);
    if (!mission?.isStopping) return;
    delete mission.isStopping;
    delete mission.isCutOff;
    delete mission.isQuiet; // signed again, so its picture comes again as well
  }

  // The king does not want to see its picture every evening. What it brings is still in the list of the evening.
  hidePicture(id) {
    const mission = this.missionOf(id); // none after its last evening
    const tonight = this.arrived.find((gift) => gift.isDeal && gift.id === id);
    [mission, tonight].filter(Boolean).forEach((deal) => { deal.isQuiet = true; });
  }

  // The family of a dead knight, see BROTHERS.
  isMourning(id) {
    return this.running.some((effect) => effect.isMourning && effect.id === id);
  }

  endMourning(id) {
    this.running = this.running.filter((effect) => !(effect.isMourning && effect.id === id));
  }

  stop(id) {
    this.running = this.running.filter((effect) => !(effect.isMission && effect.id === id));
  }

  // What a deal has brought this evening stands only in the list, without a card of its own.
  showInList(id) {
    const row = this.arrived.find((gift) => gift.isDeal && gift.id === id);
    if (row) row.isQuiet = true;
  }

  isPaid(day) {
    return this.paidOn === day;
  }

  // Before every evening. "waiting" are the new people whom the town itself would have had.
  closeRoad(isRoadClosed, waiting = 0) {
    this.isRoadClosed = isRoadClosed;
    this.turnedAway = isRoadClosed ? waiting : 0;
  }

  // Nobody can bring people on a closed road, but the rest of his goods arrives.
  throughRoad(change) {
    const { people = 0, ...others } = change;
    if (!this.isRoadClosed || people <= 0) return change;
    this.turnedAway += people;
    return others;
  }

  // Only the deals that never end grow with the town.
  growDeals(factor) {
    const open = this.missions.filter(({ isOpen }) => isOpen);
    open.forEach((mission) => {
      if (factor > 1) mission.factor = factor;
      else delete mission.factor;
    });
  }

  // More of what stands in the list of this evening, or the first of it. Returns the amounts after it.
  takeMore(id, before, change) {
    const after = amountsAfter(before, change);
    const taken = differenceBetween(before, after);
    const row = this.arrived.find((gift) => gift.id === id);
    if (row) row.change = sumOfChanges(row.change, taken);
    else this.arrived.push({ id, change: taken, evenings: 0 });
    return after;
  }

  // How much bread guests bring this evening, or take: they may still save the supper.
  get breadTonight() {
    const working = this.running.filter((effect) => !isResting(effect));
    const loaves = working.map((effect) => partOfEvening(effect).bread ?? 0);
    return loaves.reduce((sum, count) => sum + count, 0);
  }

  // Returns the amounts after the evening of this day. "presents" are those that never end: [{ id, change }]. They come first.
  endDay(day, amounts, presents) {
    if (this.isPaid(day)) return amounts;
    const lastGifts = this.arrived;
    this.paidOn = day;
    this.arrived = [];
    const withPresents = presents.reduce((before, gift) => this.receive(before, gift), amounts);
    const resting = this.running.filter(isResting);
    const open = this.running.filter((effect) => !isResting(effect));
    const badEvenings = open.filter((effect) => fallsIn(effect, withPresents)).map(mineOnBadEvening);
    const fallen = badEvenings.map(({ next }) => next);
    const isFallen = ({ id }) => fallen.some((mine) => mine.id === id);
    const working = open.filter((effect) => !(effect.isMission && isFallen(effect)));
    const today = working.map((effect) => withIllness(effect, withPresents));
    const partsWhenPaid = today.map((effect) => {
      const next = afterEvening(effect);
      const deal = dealOfEvening(effect);
      const part = { id: effect.id, change: partOfEvening(effect), evenings: eveningsLeftOf(next), ...deal };
      const outcome = outcomeOfEvening(effect, this.heard);
      if (outcome !== undefined) part.outcome = outcome;
      const line = lineOfEvening(effect, this.heard, lastGifts);
      return line ? { ...part, line } : part;
    });
    const partsOfMine = badEvenings.map(({ part }) => part);
    const inOrder = inOrderOfPaying([...partsWhenPaid, ...partsOfMine]);
    const unpaid = unpaidDeals(inOrder, withPresents);
    const isUnpaid = ({ id, isMission }) => isMission === true && unpaid.includes(id);
    const parts = partsWhenPaid.map((part, index) => (isUnpaid(today[index]) ? unpaidPart(today[index]) : part));
    const nextOnes = today.map((effect, index) => {
      if (isUnpaid(effect)) return effect;
      const next = afterEvening(effect);
      const { change } = parts[index];
      return effect.isMission ? { ...next, soFar: sumOfChanges(effect.soFar ?? {}, change) } : next;
    });
    const goingOn = nextOnes.filter(isStillRunning);
    const stillResting = resting.map((effect) => {
      const standsStill = effect.isCollapsed && !effect.isStopping;
      return standsStill ? mineStandingStill(effect) : { next: afterRest(effect) };
    });
    const restingOnes = stillResting.map(({ next }) => next);
    const partsOfRest = stillResting.flatMap(({ part }) => (part ? [part] : []));
    this.running = [...goingOn.map(withSafeEvenings), ...fallen, ...restingOnes];
    const usualParts = parts.filter((part, index) => !isSilentEvening(today[index]));
    const told = inOrderOfPaying([...usualParts, ...partsOfMine, ...partsOfRest]);
    return told.reduce((before, gift) => this.receive(before, gift), withPresents);
  }

  receive(before, gift) {
    const arriving = this.throughRoad(gift.change);
    const after = amountsAfter(before, arriving);
    const change = differenceBetween(before, after);
    if (!isEmptyChange(change) || gift.line || gift.isDeal) this.arrived.push({ ...gift, change });
    return after;
  }

  // The admin panel can move the day.
  moveDay(difference) {
    if (this.paidOn === NO_EVENING) return;
    this.paidOn = Math.max(NO_EVENING, this.paidOn + difference);
  }

  pack() {
    const { running, paidOn, arrived, heard } = this;
    return { running, paidOn, arrived, heard };
  }

  // Older kingdoms have nothing that is still to come.
  unpack({ running = [], paidOn = NO_EVENING, arrived = [], heard = {} } = {}) {
    const ofToday = running.map(withoutEnd);
    const stillRunning = ofToday.filter((effect) => !effect.isMission || isKnownDeal(effect));
    const knownGifts = arrived.filter((gift) => !gift.isDeal || isKnownDeal(gift));
    const stillShown = knownGifts.map(withoutCountdown);
    Object.assign(this, { running: stillRunning, paidOn, arrived: stillShown, heard: { ...heard } });
  }
}

// ---- the list of the evening
const WORTH_IN_GOLD = { gold: 1, bread: 2, wood: 2, people: 10, happiness: 1 }; // about, for one of them

function weightOf({ change = {} }) {
  const parts = Object.entries(change).map(([key, difference]) => Math.abs(difference) * WORTH_IN_GOLD[key]);
  return parts.reduce((sum, part) => sum + part, 0);
}

const largestFirst = (gifts) => [...gifts].sort((one, other) => weightOf(other) - weightOf(one));
