// Knows every guest, plans the days and remembers what each guest was told.
const TODAYS_PEOPLE = REQUESTS.map(({ name, rank, look, givesItem, words, thanks, sorry, change }) => {
  const quest = { words, thanks, sorry, change };
  return { id: idOf(name), name, group: 'today', rank, look, givesItem, quest };
});

const QUEEN_DRESS = 'queen'; // behind the id of Isabella Rose in TODAYS_LOOKS
const ROLE_WITHOUT_ENTRY = 'trade'; // for people who are not in roles.js

// Whose present still comes every evening in older kingdoms, although his new visits bring something else.
const FORMER_GIVERS = { bread: 'linus-hum' };

// They ask for the same again until they hear a yes: whoever offers a deal, see WORDS_AFTER_NO, and whoever tells a story from visit to visit.
const ASKS_AGAIN = ['mawrice', 'madame-dusa', WEDDING.guest];

// When they have said everything, they begin with their first words again. The others said who they are in those.
const BEGIN_AGAIN = [
  'chancellor-quillby', 'granny-purl', 'a-quiet-stranger', 'just-norman', 'nanette-slick', 'mawrice', 'sir-rave-of-the-crab', 'doctor-pricey',
  'linus-hum', 'old-nemo', 'chestnut', 'sir-osbert-rustwick', 'sir-cedric-clatterby',
];

// Places in their lists of visits. "once": what can happen only once does not come again after a yes. "needs": this visit only comes
// when that other one has got a yes. "again": whoever has said everything begins with this visit again, because those before it happen
// only once.
const VISIT_ORDER = {
  'timber-tom': { once: [1] }, // there is only one big tree in the market square
  'osmund-threeroof': { once: [0, 2, 3], needs: { 1: 0 } }, // the feast is for the two countries that are one now
  'bridget-again': { again: 4 }, // her first four husbands come only once
};
const movesOnAfterNo = (id) => !(id in MISSIONS) && !ASKS_AGAIN.includes(id);

// The guests of today have their own words, roles and days, and some of them a new look.
function guestOfToday(character) {
  const { id, rank, look } = character;
  const { name, group, rank: newRank = rank, role, days, visits, brother, wordsAfterNo } = TODAYS_CAST.get(id);
  const isStory = id === WEDDING.guest;
  const isAttacking = id in GUEST_SETTINGS.daysOfAttackers;
  const isRare = isStory || isAttacking; // never before the time
  const restDays = isStory ? WEDDING.days.next : days;
  const order = VISIT_ORDER[id];
  const beginsAgain = BEGIN_AGAIN.includes(id);
  const kind = isStory ? 'series' : 'varied';
  const todaysLook = TODAYS_LOOKS[id] ?? look;
  return { id, name, group, rank: newRank, look: todaysLook, givesItem: false, kind, days: restDays, type: 'odd', chance: 'often', role, size: '', isAnimal: false, isRare, isAttacking, beginsAgain, order, movesOn: movesOnAfterNo(id), comesToCourt: COMES_TO_COURT.has(id), visits, brother, wordsAfterNo };
}

function guestOf(character) {
  if (TODAYS_CAST.has(character.id)) return guestOfToday(character);
  const { kind, days, type, chance, gift, effect, later } = STORIES[character.id];
  const said = spokenWords(character.quest.words);
  const firstVisit = { ...character.quest, ...said, gift, effect };
  const isAnimal = character.group === 'animals';
  const role = GUEST_ROLES[character.id] ?? ROLE_WITHOUT_ENTRY;
  const size = LASTING_SIZES[character.id] ?? '';
  return { ...character, kind, days, type, chance, role, size, isAnimal, comesToCourt: COMES_TO_COURT.has(character.id), visits: [firstVisit, ...later] };
}

// Kingdoms from the time before the roles have the numbers of plain and odd guests.
const isOldMix = (mix) => 'odd' in mix;

class GuestBook {
  constructor() {
    const oldOnes = [...TODAYS_PEOPLE, ...CAST];
    const oldIds = oldOnes.map(({ id }) => id);
    const newOnes = [...TODAYS_CAST.values()].filter(({ id }) => !oldIds.includes(id));
    const everybody = [...oldOnes, ...newOnes];
    const guests = everybody.map(guestOf);
    this.guests = new Map(guests.map((guest) => [guest.id, guest]));
    this.planner = new DayPlanner([...this.guests.keys()], (id) => this.guests.get(id));
    this.planner.history.get(WEDDING.guest).nextDay = WEDDING.days.first; // a new king is too poor for her, see WEDDING
    this.requests = []; // everybody who comes, in order; the queue reads it
    this.guestCounts = new Map(); // day -> how many guests come
    this.plannedDay = 0;
    this.morningGifts = {}; // how much of a good comes every evening for ever; the name is that of the older saves
    this.brothers = {}; // of the knights, id -> { count, isNew }: how many have died, and whether the next one still has to say who he is
    this.planDate = ''; // the last date whose own guests have been given to a day
    this.planNextDay();
  }

  // The first day that is planned on a date gets the guests of this date, if it has any. All the others come by chance.
  planNextDay() {
    this.plannedDay += 1;
    const guestsOfDate = this.guestsOfDate();
    if (guestsOfDate) this.planDate = localDate();
    const ids = guestsOfDate ? this.planner.useDay(this.plannedDay, guestsOfDate) : this.idsByChance(this.plannedDay);
    const requests = ids.map((id) => this.requestOf(id));
    this.guestCounts.set(this.plannedDay, requests.length);
    this.requests.push(...requests);
  }

  idsByChance(day) {
    const isFirstDay = day === 1;
    return isFirstDay ? this.planner.buildFirstDay(day) : this.planner.buildDay(day);
  }

  // The guests of today's date, or null when nobody has planned it or they have been here already.
  // The simulators and the admin page work without day-plan.js.
  // Who does not come to the court any more is left out of an old plan. When nobody else is in it, chance decides.
  guestsOfDate() {
    if (typeof dayPlan === 'undefined') return null;
    const date = localDate();
    if (date === this.planDate) return null;
    const planned = dayPlan.guestsOn(date) ?? [];
    const coming = planned.filter((id) => this.guests.get(id)?.comesToCourt);
    return coming.length > 0 ? coming : null;
  }

  isExpectedAfter(day, id) {
    const past = this.planner.history.get(id); // visitors of the realm have none
    return past !== undefined && past.lastPlanned > day;
  }

  // Forgets what was planned for the days after this one, and plans the next one again.
  planAgainAfter(day) {
    this.requests = this.requests.filter(({ id }) => !this.isExpectedAfter(day, id));
    this.planner.forgetAfter(day, this.plannedDay);
    const daysToForget = [...this.guestCounts.keys()].filter((plannedDay) => plannedDay > day);
    daysToForget.forEach((plannedDay) => this.guestCounts.delete(plannedDay));
    this.plannedDay = day;
    this.planNextDay();
  }

  // Plans the rest of a day that has begun: "done" guests have been here, "waiting" are the ids that stay in the queue,
  // and "count" more are needed. Nobody else is expected any more.
  planRestOfDay(day, { done, waiting, count }) {
    const { planner } = this;
    const expected = this.requests.map(({ id }) => id);
    const stays = (id) => waiting.includes(id);
    const goHome = expected.filter((id) => !stays(id));
    [...goHome, ...waiting].forEach((id) => planner.forget(id, day));
    waiting.forEach((id) => planner.markPlanned(id, day));
    const wasHereToday = [...planner.history.keys()].filter((id) => planner.history.get(id).lastPlanned >= day);
    const wholeDay = planner.buildDay(day, wasHereToday);
    const coming = wholeDay.slice(0, count);
    wholeDay.slice(count).forEach((id) => planner.forget(id, day));
    this.requests = coming.map((id) => this.requestOf(id));
    this.plannedDay = day;
    this.guestCounts = new Map([[day, done + waiting.length + coming.length]]);
  }

  // Whoever had to wait since an earlier day does not come any more. Chance can choose him again.
  dropLateGuests() {
    const count = this.guestCountOf(this.plannedDay);
    this.requests = this.requests.slice(-count);
  }

  // Somebody else for a guest who cannot come, because he stands in the hall already.
  replacementFor(guest, away) {
    const awayIds = [...this.guests.keys()].filter((id) => away.includes(this.nameOf(id)));
    const guestsOnly = this.requests.filter(({ id }) => this.guests.has(id)); // without the visitors of the realm
    const expected = guestsOnly.map(({ id }) => id);
    const id = this.planner.standIn(this.plannedDay, [...awayIds, ...expected]);
    this.requests = this.requests.filter((request) => request !== guest);
    return this.requestOf(id);
  }

  // The same for somebody who is planned, and the new guest stands where the other one would have stood.
  replaceInPlace(guest, away) {
    const place = this.requests.indexOf(guest);
    const day = this.planner.history.get(guest.id).lastPlanned;
    const standIn = this.replacementFor(guest, away);
    if (day > 0) this.planner.forget(guest.id, day);
    this.requests.splice(place, 0, standIn);
  }

  requestOf(id) {
    const { rank, givesItem, visits, brother, wordsAfterNo } = this.guests.get(id);
    const visitIndex = this.planner.visitIndexOf(id);
    const isNewBrother = this.brothers[id]?.isNew === true;
    const usualVisit = isNewBrother ? brother : visits[visitIndex];
    const { beast, saidNo = 0 } = this.planner.history.get(id);
    const isBeast = id === REAL_BEAST.guest && beast === 'comes';
    const askedVisit = wordsAfterNo ? visitAfterNo(usualVisit, wordsAfterNo, saidNo) : usualVisit;
    const visit = isBeast ? asRealBeast(askedVisit) : askedVisit;
    const name = this.nameOf(id);
    const handsOver = givesItem && visitIndex === 0; // only the first request is about the thing in the hand
    return { ...visit, id, name, rank, look: this.lookOf(id, visit.carries), givesItem: handsOver };
  }

  // Decided when he comes into the hall, so nobody changes while he waits there.
  chooseBeast(id, amounts) {
    if (id !== REAL_BEAST.guest) return;
    const past = this.planner.history.get(id);
    if (isTimeForRealBeast(amounts)) past.beast = 'comes';
  }

  noteBeast({ id }) {
    if (id !== REAL_BEAST.guest) return;
    const past = this.planner.history.get(id);
    delete past.beast;
  }

  // One no, and the wishes of Isabella Rose begin again with the first one. Then she takes more time. Too little gold
  // is a no as well. See WEDDING.
  noteWish({ id }, day, accepted) {
    if (id !== WEDDING.guest || accepted) return;
    const { first } = WEDDING.days;
    const past = this.planner.history.get(id);
    Object.assign(past, { visitsDone: 0, refused: 0, nextDay: day + first });
  }

  // How many wishes of Isabella Rose the king has granted, one after the other. With the last one she is the queen.
  get wishesGranted() {
    return this.planner.history.get(WEDDING.guest).visitsDone;
  }

  get hasQueen() {
    return this.wishesGranted > WEDDING.visit;
  }

  // Everybody has one name, only the brothers of a dead knight are counted. In the book of faces they are one person.
  nameOf(id, isDeadOneMeant = false) {
    const { name } = this.guests.get(id);
    const { count = 0 } = this.brothers[id] ?? {};
    return nameOfBrother(name, isDeadOneMeant ? count - 1 : count);
  }

  settleKnight(id, isDead) {
    const { count = 0 } = this.brothers[id] ?? {};
    if (isDead) this.brothers[id] = { count: count + 1, isNew: true };
    else if (count > 0) this.brothers[id] = { count, isNew: false };
  }

  // Some guests do not always carry the same, see CARRIES. The queen has a dress of her own.
  lookOf(id, carries = '') {
    const isQueen = id === WEDDING.guest && this.hasQueen;
    const extra = isQueen ? QUEEN_DRESS : carries;
    const usualLook = this.guests.get(id)?.look;
    return extra ? TODAYS_LOOKS[`${id} ${extra}`] : usualLook;
  }

  guestCountOf(day) {
    return this.guestCounts.get(day);
  }

  // Tomorrow is planned before today ends, because its first guests are already waiting in the queue.
  record(request, day, accepted, decisionsToday) {
    const { visits } = this.guests.get(request.id);
    const isToldAgain = this.planner.history.get(request.id).visitsDone >= visits.length; // nothing is added twice
    this.planner.record(request.id, day, accepted);
    this.noteBeast(request);
    this.noteWish(request, day, accepted);
    if (accepted && !isToldAgain) this.applyLastingEffect(request.effect);
    const isTimeToPlan = decisionsToday >= DECISIONS_BEFORE_PLANNING && this.plannedDay === day;
    if (isTimeToPlan) this.planNextDay();
  }

  // What comes every evening for ever, and from whom: [{ id, change }]
  presentsOfEvening() {
    const { morningGifts } = this;
    const everybody = [...this.guests.values()];
    return Object.entries(morningGifts).map(([key, amount]) => {
      const giver = everybody.find(({ visits }) => visits.some(({ effect }) => effect === key));
      const giverId = giver?.id ?? FORMER_GIVERS[key];
      return { id: giverId, change: { [key]: amount } };
    });
  }

  applyLastingEffect(effect) {
    if (MORNING_EFFECTS.includes(effect)) this.morningGifts[effect] = (this.morningGifts[effect] || 0) + 1;
  }
}
