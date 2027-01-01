// Decides who comes on which day. Every guest has his own number of days between two visits, and whoever is the most overdue, measured
// by that number, comes first. So a friend of every day is there every week, and a rare one stays rare.
const NEW_FACES_A_DAY = 2; // as long as there are any; they do not have to wait for their turn
const LUCK_OF_TURN = 0.2; // so the same guests do not always come together
// On the first day of a new kingdom somebody early brings so much gold: a player sees at once that a yes can pay as well.
const FIRST_GOLD = { least: 20, most: 100, places: { first: 1, last: 3 } }; // the second to the fourth guest
// A new kingdom has little wood, so whoever needs a lot of it to build something comes a few days later.
// Only a day that somebody has planned by hand stays as it is.
const EARLY_DAYS = { last: 4, mostWood: 24 };
const DECISIONS_BEFORE_PLANNING = 2;
const NEVER_SEEN = -9; // a day

// Older kingdoms do not know which visits have got a yes, but the first one always came first.
const yesFromBefore = (visitsDone) => (visitsDone > 0 ? [0] : []);

// Once through the whole list, and then round and round from "again" to the end.
function placeInRounds(timesHeard, length, again) {
  if (timesHeard < length) return timesHeard;
  const roundLength = length - again;
  const stepsInRounds = timesHeard - length;
  const step = stepsInRounds % roundLength;
  return again + step;
}

class DayPlanner {
  // members: ids; settingsOf(id) gives { kind, days, visits, movesOn, beginsAgain, order, isRare, comesToCourt, wordsAfterNo }
  // isRare: never before his "nextDay"; isAttacking: not soon after another one; order: which visits have to wait, see VISIT_ORDER in
  // guest-book.js
  // random: like Math.random; the admin page has one that can be repeated
  constructor(members, settingsOf, random = Math.random) {
    this.random = random;
    this.members = members;
    this.settingsOf = settingsOf;
    this.isGone = () => false; // the kingdom knows who has left for ever, see audience.js
    this.isBusy = () => false; // and who cannot come now, also when somebody has planned it
    this.isUrgent = () => false; // and who is needed right now
    this.history = new Map(members.map((id) => [id, DayPlanner.newHistory()]));
  }

  // "lastBefore" is the last planned day before the last one, for a day that is planned again. "nextDay" says when he would like to come
  // again. Until "awayUntil", which is only there sometimes, he does not come at all. Whoever has an order of his visits also has
  // "lastVisit", the place of the last one in his list, and "yesTo", the places of those that have got a yes. "saidNo" counts the
  // refusals since the last yes, for those who have other words after a no.
  static newHistory() {
    return { visitsDone: 0, refused: 0, nextDay: 1, lastPlanned: NEVER_SEEN, lastBefore: NEVER_SEEN, isFinished: false, ending: 1 };
  }

  // Whether somebody belongs to the guests of today and has not left for ever.
  mayCome(id) {
    const { comesToCourt = true } = this.settingsOf(id);
    return comesToCourt && !this.isGone(id) && !this.isBusy(id);
  }

  isTooEarlyFor(id, day) {
    const { visits } = this.settingsOf(id);
    const { change = {} } = visits[this.visitIndexOf(id)];
    const { wood = 0 } = change;
    return day <= EARLY_DAYS.last && -wood > EARLY_DAYS.mostWood;
  }

  // Whoever has told everything begins again. Most of them leave out their first visit then, because they have said who they are.
  visitIndexOf(id) {
    const { visitsDone, refused = 0, ending } = this.history.get(id); // older kingdoms have not counted the refusals
    const { kind, visits, beginsAgain = false, order } = this.settingsOf(id);
    if (order) return this.visitInOrder(id);
    if (kind === 'gamble' && visitsDone > 0) return Math.min(ending, visits.length - 1);
    if (kind === 'same') return Math.min(visitsDone, visits.length - 1);
    const timesHeard = visitsDone + refused;
    if (timesHeard < visits.length) return timesHeard;
    if (beginsAgain) return timesHeard % visits.length;
    const laterVisits = visits.length - 1;
    return laterVisits > 0 ? 1 + ((timesHeard - 1) % laterVisits) : 0;
  }

  // The next visit in his list that can come now: what can happen only once does not come again after a yes, and some visits need
  // the yes to an earlier one.
  visitInOrder(id) {
    const { visitsDone, refused = 0, lastVisit, yesTo } = this.history.get(id);
    const { visits, order: { once = [], needs = {}, again } } = this.settingsOf(id);
    const timesHeard = visitsDone + refused;
    if (again !== undefined) return placeInRounds(timesHeard, visits.length, again);
    const granted = yesTo ?? yesFromBefore(visitsDone);
    const before = lastVisit ?? (timesHeard - 1) % visits.length; // older kingdoms have only counted
    const inTurn = visits.map((visit, step) => (before + 1 + step) % visits.length);
    const isPossible = (index) => {
      const isOver = once.includes(index) && granted.includes(index);
      const isWaiting = index in needs && !granted.includes(needs[index]);
      return !isOver && !isWaiting;
    };
    return inTurn.find(isPossible);
  }

  noteVisit(id, accepted) {
    const { order } = this.settingsOf(id);
    if (!order) return;
    const past = this.history.get(id);
    const index = this.visitInOrder(id);
    const granted = past.yesTo ?? yesFromBefore(past.visitsDone);
    past.lastVisit = index;
    past.yesTo = accepted && !granted.includes(index) ? [...granted, index] : granted;
  }

  // After a no "nextDay" is one day later, so that everybody can see what it was, see saidYesOn().
  record(id, day, accepted) {
    const past = this.history.get(id);
    const { days, movesOn, wordsAfterNo } = this.settingsOf(id);
    this.noteVisit(id, accepted);
    if (!accepted) {
      past.nextDay = day + days + 1;
      if (movesOn) past.refused = (past.refused ?? 0) + 1; // nobody has to hear the same words again
      if (wordsAfterNo) past.saidNo = (past.saidNo ?? 0) + 1;
      return;
    }
    past.visitsDone += 1;
    delete past.saidNo;
    past.nextDay = day + days;
    past.ending = this.random() < 0.5 ? 1 : 2; // a gamble ends well or badly
    past.isFinished = this.isStoryTold(id, past.visitsDone);
  }

  isStoryTold(id, visitsDone) {
    const { kind, visits } = this.settingsOf(id);
    const comesForever = COMES_FOREVER.includes(kind);
    const lastVisit = kind === 'gamble' ? Math.min(2, visits.length) : visits.length;
    return !comesForever && visitsDone >= lastVisit;
  }

  // ---- planning a day
  get dayLength() {
    return GUEST_SETTINGS.guestsPerDay;
  }

  // "away" are people who cannot come on this day.
  buildDay(day, away = []) {
    const guests = this.fillDay(day, [], away);
    const inAnyOrder = this.shuffle(guests);
    return this.withMagicEarlier(inAnyOrder);
  }

  // The magic of a guest ends in the evening, so after the last guest of the day nobody would see it. He changes places with the one
  // before him.
  withMagicEarlier(ids) {
    const last = ids.at(-1);
    const isMagicLast = last in MAGIC_OF_GUESTS;
    if (!isMagicLast || ids.length < 2) return ids;
    const beforeLast = ids.at(-2);
    const others = ids.slice(0, -2);
    return [...others, last, beforeLast];
  }

  // The first day of a new kingdom.
  buildFirstDay(day) {
    const { first, last } = FIRST_GOLD.places;
    const payer = this.pick(this.members.filter((id) => this.bringsFirstGold(id, day)));
    if (!payer) return this.buildDay(day);
    const guests = this.fillDay(day, [payer], []);
    const others = this.shuffle(guests.filter((id) => id !== payer));
    const place = first + Math.floor(this.random() * (last - first + 1));
    return [...others.slice(0, place), payer, ...others.slice(place)];
  }

  bringsFirstGold(id, day) {
    if (this.isStillUnknown(id, day)) return false;
    const { visits } = this.settingsOf(id);
    const [{ change, isIll, mission, prizes }] = visits;
    if (isIll || mission || prizes) return false; // a new kingdom should not begin with an illness, a deal that makes the people sad, or a riddle
    const gold = change?.gold ?? 0;
    return this.mayCome(id) && gold >= FIRST_GOLD.least && gold <= FIRST_GOLD.most;
  }

  // Adds to the guests of a day whoever is missing: first new faces, then those whose turn it is.
  fillDay(day, present, away) {
    const guests = [...present];
    const add = (id) => {
      this.markPlanned(id, day);
      guests.push(id);
    };
    guests.forEach((id) => this.markPlanned(id, day));
    const isFull = () => guests.length >= this.dayLength;
    for (let count = 0; count < NEW_FACES_A_DAY && !isFull(); count += 1) {
      const newFaces = this.newFacesOf(this.freeOnes(day, [...away, ...guests]));
      const newFace = this.pick(newFaces);
      if (newFace) add(newFace);
    }
    while (!isFull()) {
      const next = this.nextGuest(day, [...away, ...guests]);
      if (!next) break;
      add(next);
    }
    return guests;
  }

  // Whose turn it is.
  nextGuest(day, away) {
    const free = this.freeOnes(day, away);
    const urgent = free.find((id) => this.isUrgent(id) && this.turnOf(id, day) >= 1);
    return urgent ?? this.mostOverdue(free, day) ?? this.anybodyFor(day, away);
  }

  // 1 on the day when he would like to come again, 2 when he has waited twice as long.
  turnOf(id, day) {
    const daysAway = day - this.history.get(id).lastPlanned;
    return daysAway / this.daysOf(id);
  }

  daysOf(id) {
    const { days } = this.settingsOf(id);
    return this.isUrgent(id) ? Math.min(days, GUEST_SETTINGS.daysWhenUrgent) : days;
  }

  mostOverdue(ids, day) {
    const turns = ids.map((id) => {
      const luck = 1 + this.random() * LUCK_OF_TURN;
      return { id, turn: this.turnOf(id, day) * luck };
    });
    turns.sort((one, other) => other.turn - one.turn);
    return turns[0]?.id;
  }

  // Everybody who can come on a day.
  freeOnes(day, away) {
    return this.possibleOn(day, away).filter((id) => this.isRested(id, day));
  }

  // One guest a day is enough whose yes and whose no cost nothing, because there is nothing to think about.
  possibleOn(day, away) {
    const isForFree = (id) => this.asksForNothing(id);
    const isQuiet = this.isQuietSince(day);
    const hasOneForFree = this.members.some((id) => this.history.get(id).lastPlanned === day && isForFree(id));
    return this.members.filter((id) => {
      if (away.includes(id) || !this.canComeOn(id, day)) return false;
      if (this.settingsOf(id).isAttacking && !isQuiet) return false;
      return !hasOneForFree || !isForFree(id);
    });
  }

  // Whether the last attack is some days ago.
  isQuietSince(day) {
    const attackers = this.members.filter((id) => this.settingsOf(id).isAttacking);
    const lastDays = attackers.map((id) => this.history.get(id).lastPlanned);
    const lastAttack = Math.max(NEVER_SEEN, ...lastDays);
    return day - lastAttack >= GUEST_SETTINGS.daysBetweenAttacks;
  }

  asksForNothing(id) {
    const { visits } = this.settingsOf(id);
    return visits[this.visitIndexOf(id)].isForFree === true;
  }

  canComeOn(id, day) {
    const { awayUntil = 0, nextDay, isFinished } = this.history.get(id);
    const { isRare = false } = this.settingsOf(id);
    const isTooSoon = isRare && day < nextDay;
    const isAway = day < awayUntil || isTooSoon || isFinished || this.isStillUnknown(id, day);
    return !isAway && this.mayCome(id) && !this.isTooEarlyFor(id, day);
  }

  // Some rare ones come for the first time only when the kingdom is older.
  isStillUnknown(id, day) {
    const { [id]: firstDay = 1 } = GUEST_SETTINGS.firstDays;
    return day < firstDay && !this.hasBeenHere(id);
  }

  // Most guests may come before their time when a day needs somebody, but never so soon.
  isRested(id, day) {
    const { lastPlanned } = this.history.get(id);
    return day - lastPlanned >= GUEST_SETTINGS.leastRest;
  }

  // ---- who comes first
  hasBeenHere(id) {
    const { visitsDone, lastPlanned } = this.history.get(id);
    return visitsDone > 0 || lastPlanned > NEVER_SEEN;
  }

  newFacesOf(ids) {
    return ids.filter((id) => !this.hasBeenHere(id));
  }

  longestAgoFirst(ids) {
    return [...ids].sort((one, other) => this.history.get(one).lastPlanned - this.history.get(other).lastPlanned);
  }

  pick(ids) {
    const index = Math.floor(this.random() * ids.length);
    return ids[index];
  }

  shuffle(ids) {
    const keyed = ids.map((id) => ({ id, key: this.random() }));
    keyed.sort((a, b) => a.key - b.key);
    return keyed.map(({ id }) => id);
  }

  // ---- days that somebody else has chosen, and days that are planned again
  markPlanned(id, day) {
    const past = this.history.get(id);
    if (past.lastPlanned >= day) return;
    past.lastBefore = past.lastPlanned;
    past.lastPlanned = day;
  }

  // A day that is too short is filled, also when somebody cannot come.
  useDay(day, ids) {
    const coming = ids.filter((id) => !this.isBusy(id));
    const planned = coming.slice(0, this.dayLength);
    return this.fillDay(day, planned, planned);
  }

  standIn(day, away) {
    const guest = this.nextGuest(day, away);
    if (guest) this.markPlanned(guest, day);
    return guest;
  }

  // When nobody has rested for long enough, somebody comes sooner, so that no day is too short.
  anybodyFor(day, away) {
    const free = this.possibleOn(day, away);
    const notOfToday = free.filter((id) => this.history.get(id).lastPlanned < day);
    const possible = notOfToday.length > 0 ? notOfToday : free;
    return this.mostOverdue(possible, day);
  }

  // Forgets who was planned after a day, because these days are planned again.
  forgetAfter(day, plannedDay) {
    this.history.forEach((past, id) => {
      const isForgotten = past.lastPlanned > day && past.lastPlanned <= plannedDay;
      if (isForgotten) this.forget(id, day + 1);
    });
  }

  // Nobody stays away for ever any more, see goesOnElsewhere in audience.js.
  comeBackAll(day) {
    this.history.forEach((past) => {
      const isAwayForEver = past.lastPlanned > day + 1;
      if (isAwayForEver) past.lastPlanned = day - 1;
    });
  }

  // This guest stays at home for so many days, as long as after a yes when nothing else is said.
  rest(id, day, days = this.settingsOf(id).days) {
    const past = this.history.get(id);
    if (!past) return; // the sculptor and others of a late story, who have days of their own
    past.awayUntil = Math.max(past.awayUntil ?? 0, day + days);
  }

  // This guest does not come on this day after all.
  forget(id, day) {
    const past = this.history.get(id);
    past.lastPlanned = Math.min(past.lastBefore, day - 1);
  }
}
