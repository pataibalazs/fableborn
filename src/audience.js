// Everybody who comes before the king, in one queue: the guests of the guest book with their quests, and between them
// the people of stories.js, whose answers lead to news and next chapters.
const STORY_SLOTS = []; // places in a day for the people of stories.js, for example [2, 5]; now none of them comes
const HAS_STORY_PEOPLE = STORY_SLOTS.length > 0;
if (HAS_STORY_PEOPLE) TODAYS_PEOPLE.forEach(({ id }) => { STORIES[id].chance = 'often'; }); // stories begin with their first answers
const NEVER = 99999; // a day
const QUEUE_LENGTH = 6; // as many as QUEUE_PLACES in visitors.js
const goneFact = (id) => `gone-${id}`; // among the facts of the stories, because they are saved
const TREASURE_HUNTER = 'scarlet-the-pirate';
const TREASURE_IS_FOUND = 'treasure-is-found'; // the same
const ROSE_IS_KEPT = 'rose-is-kept'; // the rose of Isabella stays on the shelf when her wishes begin again
class Audience {
  constructor() {
    this.guestBook = new GuestBook();
    this.storybook = createStorybook();
    this.effects = new RunningEffects(); // what guests still bring
    this.late = new LateStories(this); // the traps and quests of a rich king
    this.bakery = new Bakery();
    this.yard = new Yard();
    this.founders = createFounderPlans(); // when the woodcutter and the baker come
    this.tribute = createTribute(); // what the Great Kingdom has heard from the king
    this.day = 1; // of the next one who joins the queue
    this.place = 0;
    this.returning = []; // those who stood in the queue when the game was closed
    this.called = []; // the ids of those whom an admin has called into the queue, although they do not come to the king any more
    this.magic = null; // { effect }: the picture is strange until the last decision of the day
    this.riddle = null; // what the Dark One asks today, until he has got his answer, see quests/riddles.js
    this.collectorDay = 0; // the last day on which the tax collector stood before the king
    this.taxDays = []; // the last days on which he has collected something
    this.lastAnswers = {}; // what the king said last time to those who remember it, see quests/talks.js
    this.angryDay = NO_EVENING; // the last day on which the angry villagers stood there
    this.people = undefined; // how many there are, as the last guest or the evening has seen it
    this.amounts = {}; // everything that the king had at that moment
    this.isRestless = false; // whether the people are unhappy, as the last guest or the evening has seen it
    const { planner } = this.guestBook;
    const isPeacemaker = (id) => id === PEACEMAKER.guest;
    planner.isUrgent = (id) => (isPeacemaker(id) && this.isRestless) || this.hasNextWish(id);
    planner.extraRestOf = (id) => (isPeacemaker(id) && !this.isRestless ? PEACEMAKER.restInGoodTimes : 0);
    planner.isBusy = (id) => this.isBusy(id);
    planner.isGone = (id) => this.storybook.facts.has(goneFact(id)) || this.effects.isMourning(id) || this.isQueen(id);
    this.inviteFirstFounder();
  }

  // The woodcutter comes on the very first day, which nobody has prepared the evening before.
  inviteFirstFounder() {
    const { guestBook, day } = this;
    const founders = this.foundersFor(day);
    guestBook.requests = this.withPlacesFor(founders, guestBook.requests, day);
  }

  foundersFor(day) {
    const isOpen = (place) => this[place].isOpen;
    return foundersOf(this.founders, day, isOpen);
  }

  // Who does not come now, also not when somebody has planned it for this date: nobody sells a second deal while the first one
  // runs, and nobody asks for more people than there are.
  isBusy(id) {
    const hasDeal = this.effects.missionOf(id) !== undefined;
    return hasDeal || this.asksForTooMany(id) || this.isStoppedOnRoad(id);
  }

  // While somebody blocks the road, nobody comes who brings people, and whoever can fight only thinks of him, see late/blocker.js.
  isStoppedOnRoad(id) {
    if (!this.late.isRoadBlocked) return false;
    const { people = 0 } = this.nextChangeOf(id);
    return people > 0 || isFighterOfRoad(id);
  }

  nextChangeOf(id) {
    const { guests, planner } = this.guestBook;
    const { visits } = guests.get(id);
    const { change = {} } = visits[planner.visitIndexOf(id)];
    return change;
  }

  asksForTooMany(id) {
    const { people = 0 } = this.nextChangeOf(id);
    const isKnown = this.people !== undefined;
    return isKnown && people < 0 && this.people + people < UNREST_RULES.peopleWhoStay;
  }

  // The day is over: what it brings by itself, and what earlier answers and those of today bring now. Returns the new amounts; the second time they stay as they are.
  endDay(day, amounts) {
    if (this.effects.isPaid(day)) return amounts;
    const presentsForEver = [...this.guestBook.presentsOfEvening(), ...this.presentsOfQueen()];
    this.effects.followTown(amounts);
    const plan = this.planOfEvening(amounts);
    this.yard.endDay();
    const giftsByThemselves = giftsOfRealm(amounts, plan);
    const giftsOnTheRoad = giftsByThemselves.filter(({ id }) => id !== NEWCOMERS);
    const isRoadBlocked = this.late.isRoadBlocked;
    const gifts = isRoadBlocked ? giftsOnTheRoad : giftsByThemselves;
    const presents = [...gifts, ...presentsForEver];
    const newcomers = giftsByThemselves.find(({ id }) => id === NEWCOMERS);
    this.effects.closeRoad(isRoadBlocked, newcomers?.change.people);
    const afterFirstBread = this.effects.endDay(day, amounts, presents, this.friendsWhoCanCome);
    const eatenAtOnce = Math.min(plan.loaves, amounts.bread + plan.baked);
    const afterGuests = this.eatLateBread(afterFirstBread, plan, plan.loaves - eatenAtOnce);
    const receive = (before, gift) => this.effects.receive(before, gift);
    const goldForTribute = Math.min(amounts.gold, afterGuests.gold); // the tax of this evening stays, and no debt begins
    const tribute = tributeOfEvening(this.tribute, { gold: goldForTribute }, day);
    const afterTribute = tribute.reduce(receive, afterGuests);
    this.tribute.paid += afterGuests.gold - afterTribute.gold;
    const afterWar = this.fightWar(afterTribute, receive);
    const evening = this.late.endDay({ day, amounts: afterWar, receive });
    this.noteMood(evening);
    this.noteTreasure();
    this.magic = null; // over with the day, so nobody wakes up in a strange hall
    return evening;
  }

  // The captain has found his treasure and never comes back, but he leaves his map, see trophies/gifts.js. Nobody hears of it before this evening.
  noteTreasure() {
    const { facts } = this.storybook;
    if (facts.has(goneFact(TREASURE_HUNTER))) facts.add(TREASURE_IS_FOUND);
  }

  // The soldiers of the Great Kingdom come on the evening after a no. A town that they have made smaller hears nothing about its size.
  fightWar(amounts, receive) {
    const war = warOfEvening(this.tribute, amounts);
    if (war.length === 0) return amounts;
    const afterWar = war.reduce(receive, amounts);
    Object.assign(this.tribute, { isWar: false, size: levelForTown(afterWar) });
    return afterWar;
  }

  get friendsWhoCanCome() {
    const places = { bakery: this.bakery, yard: this.yard };
    const hasKenji = this.storybook.facts.has(KENJI_LIVES_HERE);
    return envoysWhoCanCome({ places, hasKenji, isRoadBlocked: this.late.isRoadBlocked });
  }

  // The bread that guests bring every evening, or take.
  get breadToCome() {
    const presentsForEver = [...this.guestBook.presentsOfEvening(), ...this.presentsOfQueen()];
    const breadForEver = presentsForEver.reduce((sum, { change }) => sum + (change.bread ?? 0), 0);
    return breadForEver + this.effects.breadTonight;
  }

  // The gold of the deals, see goldTonight() in effects.js.
  goldToCome(amounts) {
    return this.effects.goldTonight(amounts);
  }

  // What this evening does with the bread when nothing changes any more before it.
  planOfEvening(amounts, alsoBaked = 0) {
    const { bakery, breadToCome } = this;
    const goldToCome = this.goldToCome(amounts);
    return bakery.planFor(amounts, breadToCome, goldToCome, alsoBaked);
  }

  // Whoever found nothing at the supper eats what the guests have brought after it. What is still missing makes the people hungry.
  eatLateBread(amounts, plan, missing) {
    const eaten = Math.min(missing, amounts.bread);
    const stillMissing = missing - eaten;
    this.bakery.endDay(plan, stillMissing);
    const after = eaten === 0 ? amounts : this.effects.takeMore(SUPPER, amounts, { bread: -eaten });
    if (stillMissing > 0) this.effects.noteShortSupper(plan.loaves);
    return after;
  }

  // Everything that goes on for some days and that the king cannot end, for the board of the quests.
  questPapers(day, amounts) {
    const ofStories = this.late.papers(day, amounts);
    const ofTribute = tributePapers(this.tribute, amounts, day);
    const ofWedding = weddingPapers(this.guestBook, amounts, day);
    return [...ofStories, ...ofWedding, ...ofTribute];
  }

  noteMood(amounts) {
    this.isRestless = moodOf(amounts) !== 'calm';
    this.people = amounts.people;
    this.amounts = amounts;
    this.effects.followTown(amounts);
    noticeWealth(this.tribute, amounts);
  }

  get isMarried() {
    return this.guestBook.hasQueen;
  }

  isQueen(id) {
    return id === WEDDING.guest && this.isMarried;
  }

  // Inside her quest Isabella Rose is the first one to get a place as soon as her days are over.
  hasNextWish(id) {
    const { wishesGranted, hasQueen } = this.guestBook;
    return id === WEDDING.guest && wishesGranted > 0 && !hasQueen;
  }

  presentsOfQueen() {
    const { guest, everyEvening } = WEDDING;
    return this.isMarried ? [{ id: guest, change: everyEvening }] : [];
  }

  // What a yes starts besides its change: luck, a mission, what happens this evening, an illness and the wedding.
  begin(request, day) {
    if (request.mission) this.effects.begin(request.id, { ...effectOfMission(request.mission), atOnce: request.change });
    if (request.isInvention) this.effects.begin(request.id, { ...inventionOf(request.id), atOnce: request.change });
    if (request.mission && this.people !== undefined) this.effects.followTown(this.amounts);
    if (request.event) this.effects.begin(request.id, effectOfLuck(request.event));
    if (request.isIll) this.effects.begin(request.id, illnessOf(request.id));
    const luck = drawLuck(request, day);
    if (luck) this.effects.begin(request.id, effectOfLuck(luck));
    if (request.id in BROTHERS) {
      const isDead = luck?.isDead === true;
      this.settleKnight(request.id, isDead);
      if (luck) this.late.noteFight({ id: request.id, day, isWon: luck.isGood, isDead });
    }
    if (request.keepsCalm) this.effects.begin(request.id, calmOf());
    if (request.teaches) this.learn(request.teaches);
    if (request.stays) this.storybook.facts.add(KENJI_LIVES_HERE);
    const leavesForEver = luck?.isLast || request.isWedding;
    if (leavesForEver) this.storybook.facts.add(goneFact(request.id));
  }

  // A friend has shown something. Since he was announced the king can have bought the last one of it.
  learn({ place, part }) {
    const own = this[place];
    if (own.canGetBetter(part)) own.addPart(part);
  }

  // What the third button starts for this evening, see quests/third-answer.js.
  beginThird({ id, eveningOfThird: evening }) {
    if (evening) this.effects.begin(id, effectOfLuck(evening));
  }

  // A yes to a knight: either he comes again, or he is dead and his brother comes when the family has mourned.
  settleKnight(id, isDead) {
    this.guestBook.settleKnight(id, isDead);
    if (isDead) this.effects.begin(id, mourningOf());
  }

  // What somebody says who stands before the king now, and the third button when he has one.
  readyRequest(request, day, amounts) {
    const ready = this.usualRequest(request, day, amounts);
    const own = this.late.ownOfVisitor(request.id);
    return withThirdIdea(ready, amounts, own);
  }

  // A plan for a date can bring a brother sooner.
  usualRequest(request, day, amounts) {
    this.effects.endMourning(request.id);
    this.noteMood(amounts);
    if (isLateVisitor(request)) return this.late.readyRequest(request, day, amounts);
    if (isTributeEnvoy(request)) return tributeRequest(request, amounts, this.tribute);
    if (isFounder(request)) return founderRequest(request, amounts, this.founders);
    if (isRescue(request)) return rescueRequest(request, this.effects.missionOf(MINE.guest), amounts);
    const ready = readyRequest(request, day, amounts, this.taxDays);
    const onOpenRoad = this.late.isRoadClosedToday ? withoutNewPeople(ready) : ready;
    if (request.id === WEDDING.guest) return withPatience(onOpenRoad, amounts);
    return request.id === RIDDLES.guest ? this.withRiddleOf(day, onOpenRoad) : onOpenRoad;
  }

  // The right answers are drawn when he stands there for the first time on this day, and they stay when the page is opened again.
  withRiddleOf(day, request) {
    const isKnown = this.riddle?.day === day;
    if (!isKnown) {
      const { visitsDone, refused = 0 } = this.guestBook.planner.history.get(request.id);
      this.riddle = drawRiddle(visitsDone + refused, day);
    }
    return withRiddle(request, this.riddle);
  }

  noteRightGuess() {
    this.riddle.done += 1;
  }

  // Magic stays for the rest of the day. A new one takes the place of the old one.
  beginMagic(request, accepted) {
    if (accepted && request.magic) this.magic = { effect: request.magic };
  }

  // Name and look of anybody who can stand before the king or in the list of the evening, or undefined.
  // carries: what the guest had with him on that visit, when it is not always the same
  personOf(id, carries) {
    const row = ROWS_OF_REALM.get(id);
    if (row) return row;
    const visitor = realmVisitorsById.get(id);
    if (visitor) return { ...visitor, look: REALM_LOOKS[id] };
    const guest = this.guestBook.guests.get(id);
    if (!guest) return undefined;
    const isDeadOneMeant = this.effects.isMourning(id); // his brother has not been here yet
    return { ...guest, name: this.guestBook.nameOf(id, isDeadOneMeant), look: this.guestBook.lookOf(id, carries) };
  }

  // The same for a row of the evening. That of a trap or a quest says itself who it is: "look" is somebody of the kingdom, or the
  // name of a look.
  personOfGift(gift) {
    if (!gift.isLate) return this.personOf(gift.id);
    const { title, look } = gift;
    const person = this.personOf(look) ?? { look: lateLook(look) };
    return { name: title, look: person.look };
  }

  roleOf(id) {
    return this.guestBook.guests.get(id)?.role;
  }

  // Lets the visitors of realm-visitors.js take places among the first requests of a day, and then the attackers of a large town:
  // one of the visitors may have taken the place of the attacker who was planned. Returns the new requests.
  makeRoomFor(visitors, requests, day) {
    const withVisitors = this.withPlacesFor(visitors, requests, day);
    const attackers = this.attackersFor(day);
    return this.withPlacesFor(attackers, withVisitors, day);
  }

  // The same for tomorrow, in the evening before: then it is also decided who comes because of a trap or a quest.
  prepareDay(visitors, requests, day) {
    const envoys = isEnvoyDue(this.tribute, this.amounts, day) ? [{ id: TRIBUTE_RULES.visitor }] : [];
    const founders = this.foundersFor(day);
    const coming = this.prepareWithHelp([...visitors, ...envoys, ...founders], requests, day);
    return this.withLateVisitors(coming, day);
  }

  withLateVisitors(requests, day) {
    const { late, amounts } = this;
    const ids = late.prepare(day, amounts);
    const visitors = ids.map((id) => this.lateVisitorNamed(id)).filter(Boolean);
    const withVisitors = this.withPlacesFor(visitors, requests, day);
    const attackers = this.attackersFor(day); // one of the visitors may have taken his place, as in makeRoomFor()
    const coming = this.withPlacesFor(attackers, withVisitors, day);
    const isComing = (visitorId) => coming.some(({ id }) => id === visitorId);
    const withoutPlace = visitors.filter(({ id }) => !isComing(id));
    late.comeLater(withoutPlace.map(({ id }) => id));
    return this.withFirstOnes(coming);
  }

  // A story can also ask for one of the usual guests. He has his own request with him, and he stays away when he cannot come now.
  lateVisitorNamed(id) {
    const { guests, planner } = this.guestBook;
    if (isLateVisitor({ id })) return { id };
    if (!guests.has(id) || !planner.mayCome(id)) return null;
    const request = this.introduce(this.guestBook.requestOf(id));
    return { id, request, isInvited: true };
  }

  withFirstOnes(requests) {
    const isFirst = ({ id }) => this.late.first.includes(id);
    const firstOnes = requests.filter(isFirst);
    const others = requests.filter((request) => !isFirst(request));
    return [...firstOnes, ...others];
  }

  // Whoever has little bread or wood in the morning finds somebody who brings it.
  prepareWithHelp(visitors, requests, day) {
    const withVisitors = this.makeRoomFor(visitors, requests, day);
    const helpers = this.helpersFor(withVisitors, day);
    const everybody = this.withPlacesFor(helpers, withVisitors, day);
    const rescuers = everybody.filter(isRescue); // the last ones, so the king can still buy wood before them
    const others = everybody.filter((request) => !isRescue(request));
    return [...others, ...rescuers];
  }

  // The miner needs so much wood that a king with too little of it could not even say yes.
  goodsNeededFor(requests) {
    const inNeed = goodsInNeed(this.amounts, this.bakery);
    const isMinerComing = requests.some(isRescue);
    const needsWood = isMinerComing && isWoodForMineMissing(this.amounts) && !inNeed.includes('wood');
    return needsWood ? [...inNeed, 'wood'] : inNeed;
  }

  withPlacesFor(visitors, requests, day) {
    const { planner, guests } = this.guestBook;
    const inNeed = this.goodsNeededFor(requests);
    const isHelping = (request) => inNeed.some((good) => bringsHelp(request, good));
    const newHelpers = visitors.filter(({ isHelp }) => isHelp);
    const helpingIds = [...requests.filter(isHelping), ...newHelpers].map(({ id }) => id);
    const invitedIds = visitors.filter(({ isInvited }) => isInvited).map(({ id }) => id);
    const usualRoleOf = (id) => (helpingIds.includes(id) ? 'lasting' : this.roleOf(id)); // whoever helps is the last one to go
    const roleOf = (id) => (invitedIds.includes(id) ? 'taken' : usualRoleOf(id));
    const isExpected = ({ id }) => requests.some((request) => request.id === id); // the admin panel can move somebody to the next day
    const isKeptCalm = this.effects.running.some(({ keepsCalm }) => keepsCalm);
    const daysSinceAnger = day - this.angryDay;
    const wereHereLately = this.angryDay !== NO_EVENING && daysSinceAnger < UNREST_RULES.restDays;
    const staysAtHome = ({ id }) => id === ANGRY_VILLAGERS && (isKeptCalm || wereHereLately);
    const newVisitors = visitors.filter((visitor) => !isExpected(visitor) && !staysAtHome(visitor));
    const { requests: coming, leaving } = withRealmVisitors(requests, newVisitors, roleOf);
    const guestsWhoLeave = leaving.filter(({ id }) => guests.has(id));
    guestsWhoLeave.forEach(({ id }) => planner.forget(id, day));
    const guestsWhoCome = newVisitors.filter(({ request }) => coming.includes(request)); // the attackers
    guestsWhoCome.forEach(({ id }) => planner.markPlanned(id, day));
    return coming;
  }

  // A large town is never safe for long: when no attacker has been planned for some days, the one who was here longest ago takes
  // the place of another guest on this day. A list with one visitor for withPlacesFor(), or with nobody. The history of the guests
  // knows it all, so nothing more is saved.
  attackersFor(day) {
    const { largeTown, restDays } = ATTACK_RULES;
    const isLarge = this.people !== undefined && this.people > largeTown;
    if (!isLarge) return [];
    const { planner } = this.guestBook;
    const attackers = Object.keys(EATERS);
    const lastDays = attackers.map((id) => planner.history.get(id).lastPlanned);
    const lastDay = Math.max(...lastDays);
    if (day - lastDay < restDays) return []; // also when one is expected already
    const free = attackers.filter((id) => planner.mayCome(id));
    const [id] = planner.longestAgoFirst(free);
    if (!id) return [];
    const request = this.introduce(this.guestBook.requestOf(id));
    return [{ id, request }];
  }

  // One guest for every good that is nearly gone, when nobody brings it on this day anyway. A list of visitors
  // for withPlacesFor().
  helpersFor(requests, day) {
    const helpers = [];
    this.goodsNeededFor(requests).forEach((good) => {
      const coming = [...requests, ...helpers.map(({ request }) => request)];
      const isHelpComing = coming.some((request) => bringsHelp(request, good));
      if (isHelpComing) return;
      const comingIds = coming.map(({ id }) => id);
      const helper = this.helperWith(good, day, comingIds, requests.some(isRescue));
      if (helper) helpers.push(helper);
    });
    return helpers;
  }

  // Of those who bring it whoever was here longest ago, but first those whom the king can pay, and nobody two days in a row when
  // there is somebody else.
  // For a mine it has to be somebody who sells as much of it as the king wants.
  helperWith(good, day, comingIds, isForMine) {
    const { guestBook } = this;
    const { planner } = guestBook;
    const free = planner.members.filter((id) => planner.mayCome(id) && !comingIds.includes(id));
    const inOrder = planner.longestAgoFirst(free);
    const requests = inOrder.map((id) => guestBook.requestOf(id));
    const isEnough = (request) => !isForMine || good !== 'wood' || request.sells !== undefined;
    const helping = requests.filter((request) => bringsHelp(request, good) && isEnough(request));
    const isPayable = (request) => {
      const { change } = withTownPrices(request, this.amounts, day);
      return missingGoodFor(change, this.amounts) === undefined;
    };
    const isRested = ({ id }) => planner.history.get(id).lastPlanned < day - 1;
    const payable = helping.filter(isPayable);
    const chosen = payable.find(isRested) ?? payable[0] ?? helping[0];
    if (!chosen) return null;
    const request = this.introduce(chosen);
    return { id: request.id, request, isHelp: true };
  }

  // As soon as the king owes gold, the tax collector is the very next one, but only once a day. "requests" are those who wait,
  // and the first "count" of them still come today. One of these stays away for him, so after the last answer he has to wait
  // for the evening, see realmVisitorsAfter(). Returns who waits now.
  callCollector(expected, count, day, amounts) {
    const requests = this.withoutForgotten(expected);
    const wasHere = this.collectorDay === day;
    if (wasHere || !isInDebt(amounts)) return requests;
    const ofToday = requests.slice(0, count);
    const later = requests.slice(count);
    const areOnlyFounders = count > 0 && ofToday.every(isFounder);
    if (areOnlyFounders) return [realmRequest({ id: TAX_COLLECTOR }), ...ofToday.slice(1), ...later]; // this founder comes tomorrow
    const coming = this.makeRoomFor([{ id: TAX_COLLECTOR }], ofToday, day);
    return [...coming, ...later];
  }

  // The story of a visitor can end with the answer to somebody before him. Then somebody else stands in his place.
  withoutForgotten(requests) {
    const names = requests.map(({ name }) => name);
    const isForgotten = (request) => this.late.isForgotten(request) || this.isAboutLostDeal(request);
    if (!requests.some(isForgotten)) return requests;
    return requests.map((request) => {
      if (!isForgotten(request)) return request;
      const standIn = this.guestBook.replacementFor(request, names);
      names.push(standIn.name);
      return this.introduce(standIn);
    });
  }

  // He is on his way because the king has ended his deal, but now it is over anyway, see late/deal-trouble.js.
  isAboutLostDeal(request) {
    if (!isAboutMission(request)) return false;
    const guestId = missionGuestOf(request);
    return this.effects.missionOf(guestId) === undefined;
  }

  countOf(day) {
    return this.guestBook.guestCountOf(day) + STORY_SLOTS.length;
  }

  // "present" are the names in the hall, so nobody stands there twice.
  next(present) {
    if (this.returning.length > 0) return this.returning.shift();
    if (this.place >= this.countOf(this.day)) {
      this.day += 1;
      this.place = 0;
      if (this.guestBook.plannedDay < this.day) this.guestBook.planNextDay();
    }
    const away = present;
    this.sendBusyOnesHome(away);
    const { requests } = this.guestBook;
    const free = requests.find(({ name }) => !away.includes(name));
    const guest = free || HAS_STORY_PEOPLE ? free : this.guestBook.replacementFor(requests[0], away);
    const isLate = requests.length > this.guestPlacesLeft; // a guest had to wait, because he stood in the hall already
    const isStory = !guest || (STORY_SLOTS.includes(this.place) && !isLate);
    this.place += 1;
    if (isStory) {
      const expected = requests.map(({ name }) => name); // some guests also play a part in a story, but first they come as guests
      return this.storybook.next([...away, ...expected]);
    }
    this.guestBook.requests = this.guestBook.requests.filter((request) => request !== guest);
    if (isOfTheRealm(guest)) return guest;
    this.guestBook.chooseBeast(guest.id, this.amounts, this.day);
    const latestRequest = this.guestBook.requestOf(guest.id); // he may have been here since he was planned
    return this.introduce(latestRequest);
  }

  // Who was planned some days ago and cannot come any more. Somebody else takes the same place.
  sendBusyOnesHome(away) {
    const { guestBook } = this;
    const { guests, requests } = guestBook;
    const busyOnes = requests.filter(({ id }) => guests.has(id) && this.isBusy(id));
    busyOnes.forEach((request) => guestBook.replaceInPlace(request, away));
  }

  // A saved kingdom is opened again. When today's date has guests of its own, they come on the first day that has not
  // begun yet. This happens before anybody can be seen; the others of that day go home and the stories wait.
  beginDate(day, decisions) {
    const { guestBook, storybook } = this;
    const hasBegun = decisions > 0;
    const lastDay = hasBegun ? day : day - 1; // the last one that stays as it is
    const isPlanned = guestBook.plannedDay > lastDay;
    if (!isPlanned || !guestBook.guestsOfDate()) return;
    const stillToCome = hasBegun ? Math.max(0, this.countOf(day) - decisions) : 0;
    const goingHome = this.returning.slice(stillToCome);
    const realmVisitors = goingHome.filter(isOfTheRealm);
    const storyPeople = goingHome.filter((request) => !guestBook.guests.has(request.id) && !isOfTheRealm(request));
    this.returning = this.returning.slice(0, stillToCome);
    storybook.waiting.unshift(...storyPeople);
    guestBook.planAgainAfter(lastDay);
    if (this.day <= lastDay) return; // nobody of the new day was in the queue yet
    Object.assign(this, { day: lastDay + 1, place: 0 });
    const waitingOutside = guestBook.requests.filter(isOfTheRealm);
    guestBook.dropLateGuests();
    const outsideOnly = waitingOutside.filter(({ id }) => !realmVisitors.some((visitor) => visitor.id === id));
    this.expectAgain([...realmVisitors, ...outsideOnly], this.day);
  }

  // A kingdom is opened again. The king has ended a deal, but its owner is not on his way to him any more. Then it is simply over.
  // Whoever has lost his power is invited again every evening, see angryOwnersOfTomorrow().
  endForgottenDeals() {
    const { effects, guestBook } = this;
    const expected = [...this.returning, ...guestBook.requests];
    const isExpected = (visitorId) => expected.some(({ id }) => id === visitorId);
    const ended = effects.missions.filter(({ isStopping, isCutOff }) => isStopping && !isCutOff);
    const forgotten = ended.filter(({ id }) => !isExpected(`${STOP_VISIT}${id}`));
    forgotten.forEach(({ id }) => effects.stop(id));
  }

  // Al Liance is a friend no more, so an envoy who is still outside does not come. Somebody else takes the same place.
  sendEnvoysHome() {
    const { guestBook } = this;
    const envoys = guestBook.requests.filter(isEnvoy);
    envoys.forEach((envoy) => {
      const place = guestBook.requests.indexOf(envoy);
      const standIn = guestBook.replacementFor(envoy, []);
      guestBook.requests.splice(place, 0, standIn);
    });
  }

  // Whether the guests of today's date are still on their way from the server, and nobody has seen them yet.
  get isExpectingPlan() {
    if (typeof dayPlan === 'undefined') return false;
    const date = localDate();
    const hadItsGuests = this.guestBook.planDate === date;
    return !hadItsGuests && dayPlan.isExpecting(date);
  }

  // Before the doors open for a new day. "requests" are those who wait outside, chosen by chance while nobody knew the
  // guests of the date. When these are known now, they come instead. Returns who waits outside from now on.
  inviteLate(requests, day) {
    if (!this.guestBook.guestsOfDate()) return requests;
    this.returning = [...requests];
    this.beginDate(day, 0);
    const coming = [];
    requests.forEach(() => {
      const present = coming.map(({ name }) => name);
      const request = this.next(present);
      coming.push(request);
    });
    return coming;
  }

  // The tax collector and the angry villagers come whatever the date is. They get their places before the queue is filled.
  expectAgain(realmVisitors, day) {
    const { guestBook } = this;
    const first = guestBook.requests.slice(0, QUEUE_LENGTH);
    const others = guestBook.requests.slice(QUEUE_LENGTH);
    const coming = this.prepareWithHelp(realmVisitors, first, day);
    guestBook.requests = [...this.withFirstOnes(coming), ...others];
  }

  // Whether somebody is on the way who does not belong to the guests of today.
  get isExpectingOthers() {
    const { guests, requests } = this.guestBook;
    const isOther = ({ id }) => !isOfTheRealm({ id }) && !this.called.includes(id) && !guests.get(id)?.comesToCourt;
    return this.returning.some(isOther) || requests.some(isOther);
  }

  // A kingdom from the time of other guests, who do not come any more. Whoever belongs to today and stood in the queue stays
  // there, and new guests take the other places of this day. All later days are planned anew.
  leaveOthersOut(day, decisions) {
    const { guestBook } = this;
    const placesLeft = Math.max(1, guestBook.planner.dayLength - decisions);
    guestBook.planner.comeBackAll(day);
    guestBook.requests = [];
    const known = this.returning.filter((request) => isOfTheRealm(request) || guestBook.guests.get(request.id)?.comesToCourt);
    const staying = known.slice(0, placesLeft);
    const fromTheRealm = staying.filter(isOfTheRealm);
    const waiting = staying.filter((request) => !isOfTheRealm(request)).map(({ id }) => id);
    guestBook.planRestOfDay(day, { done: decisions + fromTheRealm.length, waiting, count: placesLeft - staying.length });
    Object.assign(this, { returning: staying, day, place: decisions + staying.length });
  }

  // How many places the planned days still have for guests.
  get guestPlacesLeft() {
    const { guestBook, day, place } = this;
    const today = guestBook.guestCountOf(day) - place + STORY_SLOTS.filter((slot) => slot < place).length;
    return guestBook.plannedDay > day ? today + guestBook.guestCountOf(guestBook.plannedDay) : today;
  }

  // Gives a guest a voice, and the first eight what their first answer leads to.
  introduce(guest) {
    const firstTime = REQUESTS.find(({ words }) => words === guest.words);
    return { ...guest, ...CAST_VOICES[guest.id], ...(firstTime && STORY_STARTS[firstTime.voice]) };
  }

  record(request, day, accepted, decisionsToday) {
    if (this.guestBook.guests.has(request.id)) this.recordGuest(request, day, accepted, decisionsToday);
    if (isAboutMission(request)) this.settleMission(request, accepted);
    if (isRescue(request)) this.effects.settleRescue(accepted);
    if (accepted) this.cutOffRivals(request, day);
    if (isEnvoy(request)) this.effects.noteEnvoy(request);
    if (request.id === TAX_COLLECTOR) this.noteCollector(day, accepted);
    if (request.id === ANGRY_VILLAGERS) this.angryDay = day;
    if (isTributeEnvoy(request)) this.tribute = tributeAfterAnswer(this.tribute, { accepted, day, amounts: this.amounts });
    if (isFounder(request)) this.settleFounder(request, day, accepted);
    if (request.id === RIDDLES.guest) this.riddle = null;
    rememberAnswer(this, request, accepted);
    this.late.record(request, { day, accepted, amounts: this.amounts });
    this.storybook.record(request, accepted);
  }

  // With the yes the place is there. After a no he comes back some days later.
  settleFounder(request, day, accepted) {
    const place = placeOfFounder(request);
    if (accepted) this[place].isOpen = true;
    else this.founders[place] = planAfterNo(this.founders[place], day);
  }

  noteCollector(day, accepted) {
    this.collectorDay = day;
    if (!accepted) return;
    const stillCounted = this.taxDays.filter((taxDay) => day - taxDay < DEBT_RULES.lately);
    this.taxDays = [...stillCounted, day];
  }

  // The admin panel can move the day.
  moveDay(difference) {
    this.effects.moveDay(difference);
    this.late.moveDay(difference);
    if (this.riddle) this.riddle.day += difference;
    this.taxDays = this.taxDays.map((day) => day + difference).filter((day) => day > 0);
    if (this.angryDay !== NO_EVENING) this.angryDay = Math.max(NO_EVENING, this.angryDay + difference);
    const moved = (day) => Math.max(1, day + difference);
    const { askedDay, sinceDay } = this.tribute;
    if (askedDay !== NEVER_ASKED) this.tribute.askedDay = moved(askedDay);
    if (sinceDay !== NEVER_ASKED) this.tribute.sinceDay = moved(sinceDay);
    const plans = Object.entries(this.founders).map(([place, plan]) => [place, { ...plan, day: moved(plan.day) }]);
    this.founders = Object.fromEntries(plans);
  }

  // The deals that a yes to this request would end, because there is not enough power for both.
  rivalsOf(request) {
    const guestId = dealSignedBy(request);
    return guestId ? this.effects.rivalsOf(guestId) : [];
  }

  // Whoever has lost his power comes back angry only once. When he gets it again, the deal of the other one ends without a word.
  cutOffRivals(request, day) {
    const rivals = this.rivalsOf(request);
    const isQuiet = endsRivalsQuietly(request);
    rivals.forEach(({ id }) => {
      if (isQuiet) this.endQuietly(id, day);
      else this.effects.cutOff(id);
    });
  }

  // His owner can come with a new offer when he has rested as long as after every yes.
  endQuietly(id, day) {
    this.effects.stop(id);
    this.guestBook.planner.rest(id, day);
  }

  // The answer to somebody whose deal the king has ended. He asks for the opposite, so with a no it stays ended.
  settleMission(request, accepted) {
    const guestId = missionGuestOf(request);
    if (accepted) this.effects.goOnWith(guestId);
    else this.effects.stop(guestId);
  }

  recordGuest(request, day, accepted, decisionsToday) {
    const { wishesGranted } = this.guestBook;
    this.guestBook.record(request, day, accepted, decisionsToday);
    const isBeginningAgain = this.guestBook.wishesGranted < wishesGranted;
    if (isBeginningAgain && wishesGranted >= WEDDING.rose) this.storybook.facts.add(ROSE_IS_KEPT);
    const goesOnElsewhere = HAS_STORY_PEOPLE && !accepted && request.then?.no; // the story of a no is told in stories.js
    if (goesOnElsewhere) this.guestBook.planner.history.get(request.id).lastPlanned = NEVER; // so he is never free again
  }
}
