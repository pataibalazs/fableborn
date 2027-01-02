// Remembers the kingdom in this browser: the stock, the day, the queue, the stories and everything in the harbour.
const SAVE_KEY = 'king-game-kingdom';
const DAMAGED_KEY = 'king-game-damaged'; // a kingdom that could not be read any more
const GAME_RELEASE = 10; // goes up with every release, so a page that was left open loads the new game before its next night, see playTurn() in lib/kingdom.mjs
const SAVE_VERSION = 2; // goes up when older saves cannot be used any more; they are left out then
const SAVE_EVERY = 5; // seconds

// An example of a save. Whatever is damaged does not fit it, and the kingdom begins again instead of breaking.
// A function in it decides itself what is right.
const wholeFrom = (least, most = Number.MAX_SAFE_INTEGER) => (value) => Number.isInteger(value) && value >= least && value <= most;
const maybe = (example) => (value) => value === undefined || fits(value, example);
const listed = (example) => (value) => isObject(value) && Object.values(value).every((entry) => fits(entry, example));
const STOCK_EXAMPLE = { gold: 0, bread: 0, wood: 0, people: 0 };
// Debts are allowed as far as realm-rules.js says. Older kingdoms do not know happiness, or measure it
// in another way, see withHappiness().
const isAmountOf = (key) => (value) => typeof value === 'number' && value >= STOCK_LIMITS[key] && value <= Number.MAX_SAFE_INTEGER;
const LEAST_OLD_HAPPINESS = -20;
const LEAST_OLD_BREAD = -20; // before the bakery the king could owe bread, see withBakery()
const LEAST_OLD_WOOD = -20; // and wood for some more days, see withoutWoodDebt()
const isFrom = (least) => (value) => typeof value === 'number' && value >= least && value <= Number.MAX_SAFE_INTEGER;
const isHappiness = (value) => typeof value === 'number' && value >= LEAST_OLD_HAPPINESS && value <= Number.MAX_SAFE_INTEGER;
const AMOUNTS_EXAMPLE = {
  gold: isAmountOf('gold'), bread: isFrom(LEAST_OLD_BREAD), wood: isFrom(LEAST_OLD_WOOD), people: isAmountOf('people'), happiness: maybe(isHappiness),
};
const VILLAGER_EXAMPLE = { name: '', words: '', thanks: '', sorry: '', voice: '', tone: wholeFrom(-9, 9), look: {}, change: {} };
const isWaiting = (request) => fits(request, { id: '' }) && (!isVillager(request) || fits(request, VILLAGER_EXAMPLE));
const isGift = (gifts) => fits({ ...STOCK_EXAMPLE, ...gifts }, STOCK_EXAMPLE) && Object.keys(gifts).every((key) => key in STOCK_EXAMPLE);
// What a decision has changed, for the evening news.
const isDifference = (change) => isObject(change) && Object.entries(change).every(([key, value]) => key in AMOUNTS_EXAMPLE && Number.isInteger(value));
// What guests still bring, see quests/effects.js.
const isGain = (change) => isDifference(change) && Object.values(change).every((amount) => amount > 0);
const isOutcome = (outcome) => typeof outcome === 'string' || Number.isInteger(outcome); // see drawLuck()
const EFFECTS_EXAMPLE = {
  running: [{ id: '', left: isGain, evenings: wholeFrom(1, 999), line: maybe(''), cost: maybe(isDifference), isMission: maybe(false), isStopping: maybe(false), isCutOff: maybe(false), isCollapsed: maybe(false), isBuried: maybe(false), eveningsInside: maybe(wholeFrom(0)), inside: maybe(wholeFrom(0)), isShaken: maybe(false), isAsking: maybe(false), askIn: maybe(wholeFrom(0)), safe: maybe(wholeFrom(0)), reopened: maybe(''), isQuiet: maybe(false), illShare: maybe(0), outcome: maybe(isOutcome), isMourning: maybe(false), isOpen: maybe(false), factor: maybe(0), level: maybe(wholeFrom(1, MOST_DEAL_LEVEL)), works: maybe(wholeFrom(1, MOST_DEAL_LEVEL)), goldShare: maybe(0), lived: maybe(wholeFrom(0)), title: maybe(''), isSecret: maybe(false), nights: maybe(''), goodNight: maybe(isDifference), badNight: maybe(isDifference), ahead: maybe([isDifference]), diary: maybe([{ change: isDifference, line: '', friends: 0 }]), friends: maybe(0), keepsCalm: maybe(false), strike: maybe(wholeFrom(1, 99)), wage: maybe(wholeFrom(1, 999)), atOnce: maybe(isDifference), soFar: maybe(isDifference) }], paidOn: wholeFrom(0), arrived: [{ id: '', change: isDifference, evenings: maybe(wholeFrom(0, 999)), line: maybe(''), isDeal: maybe(false), isBad: maybe(false), title: maybe(''), isUnpaid: maybe(false), isQuiet: maybe(false), outcome: maybe(isOutcome), isLate: maybe(false), look: maybe(''), picture: maybe(''), wanted: maybe(wholeFrom(1)) }],
  heard: maybe(listed(wholeFrom(0))),
  metOn: maybe(listed(wholeFrom(0))),
};
// What the Dark One asks today, see quests/riddles.js.
const isPlaceIn = (list) => (value) => Number.isInteger(value) && list[value] !== undefined;
function isRiddle(riddle) {
  if (!fits(riddle, { day: 0, questions: [0], right: [0], done: wholeFrom(0, 2) })) return false;
  const { questions: [first, second], right } = riddle;
  const areQuestionsKnown = isPlaceIn(RIDDLES.first)(first) && isPlaceIn(RIDDLES.second)(second);
  const isAnswer = wholeFrom(0, RIDDLE_ANSWERS - 1);
  return areQuestionsKnown && right.length === 2 && right.every(isAnswer);
}
// The traps and quests of a rich king, see late/late-stories.js. What a story remembers is its own matter.
const LATE_EXAMPLE = {
  running: listed(isObject), ended: listed(Number.isInteger), begun: listed(wholeFrom(1)), lastBegin: maybe(Number.isInteger), lastGuestBegin: maybe(Number.isInteger), lastId: '',
  expected: listed(''), waiting: [''], first: [''], fights: maybe([{ id: '', day: Number.isInteger, isWon: false, isDead: maybe(false) }]),
};
const countOfGuests = wholeFrom(0, 999);
const isMix = (mix) => fits(mix, { villager: countOfGuests, funny: countOfGuests, trade: countOfGuests, lasting: countOfGuests }) || fits(mix, { plain: countOfGuests, odd: countOfGuests }); // the second one is older
const countOfPart = (part) => wholeFrom(0, BAKERY_PARTS[part].length);
const BOUGHT_EXAMPLE = { oven: countOfPart('oven'), worker: countOfPart('worker'), shelf: countOfPart('shelf') };
const countOfYardPart = (part) => wholeFrom(0, YARD_PARTS[part].length);
const YARD_BOUGHT_EXAMPLE = { cart: countOfYardPart('cart'), axe: countOfYardPart('axe'), cutter: countOfYardPart('cutter') };
const FOUNDER_EXAMPLE = { refused: wholeFrom(0), day: wholeFrom(1) };
const SAVE_EXAMPLE = {
  savedAt: 0, day: wholeFrom(1), decisions: 0, today: maybe([{ id: '', accepted: false, gold: maybe(Number.isInteger), isForced: maybe(false), carries: maybe(''), news: maybe(''), change: maybe(isDifference), outcome: maybe(isOutcome) }]), stock: AMOUNTS_EXAMPLE, morning: AMOUNTS_EXAMPLE, queue: [isWaiting], known: [''], shown: [''],
  stories: {
    nextIndex: 0, sinceVillager: 0, wasChapter: false, answers: 0, regulars: [''], waiting: [''], later: [{ id: '', at: 0 }], jobs: [''], facts: [''], news: [''],
    toldAt: listed(0), refusals: listed(wholeFrom(1)),
  },
  guests: {
    day: wholeFrom(1), place: wholeFrom(0), plannedDay: wholeFrom(1), mix: isMix, bigDays: maybe([wholeFrom(1)]), coming: [''], planDate: maybe(''),
    history: listed({ visitsDone: wholeFrom(0), refused: maybe(wholeFrom(0)), saidNo: maybe(wholeFrom(0)), nextDay: wholeFrom(0), lastPlanned: wholeFrom(-9), lastBefore: maybe(wholeFrom(-9)), lastVisit: maybe(wholeFrom(0)), yesTo: maybe([wholeFrom(0)]), awayUntil: maybe(wholeFrom(0)), beast: maybe(''), isFinished: false, ending: wholeFrom(1, 2) }),
    counts: listed(wholeFrom(0, 999)), morningGifts: isGift, brothers: maybe(listed({ count: wholeFrom(1), isNew: false })),
  },
  fleet: {
    ships: [0], isNew: maybe([false]), levels: { sails: wholeFrom(0), hold: wholeFrom(0), chest: wholeFrom(0) }, hasMaster: false, gold: 0, worked: maybe(0), workedAway: maybe(0), worms: 0, wormDay: 0, festivals: maybe(wholeFrom(0)), guests: maybe(wholeFrom(0)),
  },
  paid: { kitchen: 0, forest: 0, inn: 0 },
  effects: maybe(EFFECTS_EXAMPLE), // older kingdoms have none
  late: maybe(LATE_EXAMPLE), // and no traps
  bakery: maybe({ isOpen: maybe(false), bought: BOUGHT_EXAMPLE, bakedToday: wholeFrom(0), isAutomatic: false, ownBakers: wholeFrom(0), hungryEvenings: wholeFrom(0), isHungry: false, areFewHungry: maybe(false), isFull: false, fullEvenings: maybe(wholeFrom(0)) }), // and no bakery
  tribute: maybe({ isNoticed: false, isPaying: false, askedDay: wholeFrom(0), isWar: maybe(false), sinceDay: maybe(wholeFrom(0)), size: maybe(wholeFrom(0)), paid: maybe(wholeFrom(0)) }), // and the Great Kingdom does not know them
  yard: maybe({ isOpen: false, bought: YARD_BOUGHT_EXAMPLE, cutToday: wholeFrom(0) }), // older kingdoms have none, see withThirdGame()
  founders: maybe({ yard: FOUNDER_EXAMPLE, bakery: FOUNDER_EXAMPLE }),
  magic: maybe({ effect: '' }), // only while the picture is strange
  riddle: (value) => value === undefined || isRiddle(value), // only while the Dark One stands there
  whenAsked: maybe({ ...AMOUNTS_EXAMPLE, id: '', day: wholeFrom(1), chance: 0 }), // only while somebody stands there, see amountsWhenAsked()
  lastAnswers: maybe(listed(false)), // only of guests who remember them, see quests/talks.js
  called: maybe(['']), // only while somebody waits whom an admin has called, see src/panel/kingdom.js
  taxDays: maybe([wholeFrom(1)]), // older kingdoms do not have these two
  angryDay: maybe(wholeFrom(0)),
  happinessScale: maybe(wholeFrom(1)), // where the scale of the happiness ends; older kingdoms have none, see withHappiness()
  leastTown: maybe(wholeFrom(0)), // older kingdoms have none, see withTown()
  morningNews: maybe(''), // from before January 2, 2027, when the happiness still changed in the night
  panelChanges: maybe(wholeFrom(1)), // only in a kingdom that the admin panel has changed, see src/panel; a ranking leaves it out
};

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function fits(value, example) {
  if (typeof example === 'function') return example(value);
  if (typeof example === 'number') return value >= 0 && value <= Number.MAX_SAFE_INTEGER && typeof value === 'number';
  if (typeof example !== 'object') return typeof value === typeof example;
  if (Array.isArray(example)) return Array.isArray(value) && value.every((entry) => fits(entry, example[0]));
  return isObject(value) && Object.keys(example).every((key) => fits(value[key], example[key]));
}

// Without the number of guests a day would never end.
function isKingdom(saved) {
  if (!fits(saved, SAVE_EXAMPLE) || saved.version !== SAVE_VERSION) return false;
  const { day, plannedDay, counts } = saved.guests;
  return [saved.day, day, plannedDay].every((number) => number in counts);
}

const happinessFromSave = ({ happiness = HAPPINESS_RULES.average }) => happinessOnScale(happiness);

// Everybody in a kingdom from before the happiness is content, and an older happiness is converted once.
function withHappiness(saved) {
  const isConverted = saved.happinessScale === HAPPINESS_RULES.most;
  const happinessOf = isConverted ? happinessFromSave : happinessFromOldScale;
  const complete = (amounts) => ({ ...amounts, happiness: happinessOf(amounts) });
  const stock = complete(saved.stock);
  const morning = complete(saved.morning);
  return { ...saved, stock, morning };
}

// The town once needed fewer people. A kingdom from then keeps every house, also when it has fewer people one day.
function withTown(saved) {
  if (saved.leastTown !== undefined) return saved;
  const mostPeople = Math.max(saved.stock.people, saved.morning.people);
  const leastTown = townPeopleFromOldScale(mostPeople);
  return { ...saved, leastTown };
}

// A kingdom from before the lumber yard and the bakery gets neither of them for nothing: the woodcutter and the baker come on the
// next day, and they ask, see quests/founders.js. Its deals have grown with the town by themselves, so they begin with
// the level that this town can fill.
function withThirdGame(packed) {
  const saved = withoutWoodDebt(packed);
  if (saved.yard !== undefined) {
    const asked = withoutUnaskedPlaces(saved);
    return withBreadForAll(asked);
  }
  const hadBakery = saved.bakery !== undefined;
  const converted = withBakery(saved);
  const bakery = { ...converted.bakery, isOpen: hadBakery };
  const yard = new Yard().pack();
  const founders = foundersForOlderKingdom(saved.day);
  const effects = withDealLevels(converted.effects, converted.stock);
  const stories = withKeptRose(converted);
  const complete = { ...converted, bakery, yard, founders, effects, stories };
  return withBreadForAll(complete);
}

// Nobody can owe wood any more, and old debts are forgotten.
function withoutWoodDebt(saved) {
  const withoutDebt = (amounts) => ({ ...amounts, wood: Math.max(0, amounts.wood) });
  const stock = withoutDebt(saved.stock);
  const morning = withoutDebt(saved.morning);
  return { ...saved, stock, morning };
}

function foundersForOlderKingdom(day) {
  const isNew = day === 1;
  if (isNew) return createFounderPlans();
  const tomorrow = { refused: 0, day: day + 1 };
  return { yard: { ...tomorrow }, bakery: { ...tomorrow } };
}

// In its first hours 3.0 gave both places to older kingdoms, and nobody had asked the king. Such a kingdom is known by its people who
// needed no bread and by founders who still wait for the first days. What the king has made larger since then stays his.
function withoutUnaskedPlaces(saved) {
  const { bakery, yard, founders, day } = saved;
  const first = createFounderPlans();
  const isUntouched = (place) => founders?.[place].refused === 0 && founders[place].day === first[place].day;
  const wasGiven = day > 1 && bakery?.ownBakers > 0 && isUntouched('yard') && isUntouched('bakery');
  if (!wasGiven) return saved;
  const hasGrown = ({ bought }) => Object.values(bought).some((level) => level > 0);
  const closed = (place) => ({ ...place, isOpen: place.isOpen && hasGrown(place) });
  return { ...saved, yard: closed(yard), bakery: closed(bakery), founders: foundersForOlderKingdom(day) };
}

// Isabella Rose once brought her rose with the second yes. Her wishes of then count as wishes of now, and the rose stays on the shelf.
function withKeptRose({ stories, guests }) {
  const { visitsDone = 0 } = guests.history[WEDDING.guest] ?? {};
  const ROSE_OF_THEN = 2;
  const isLost = visitsDone >= ROSE_OF_THEN && visitsDone < WEDDING.rose;
  return isLost ? { ...stories, facts: [...stories.facts, ROSE_IS_KEPT] } : stories;
}

// After "Start a new kingdom" only the book of faces is there, see startOver().
function isOnlyBook(text) {
  try {
    const saved = JSON.parse(text);
    return isObject(saved) && saved.day === undefined && saved.stock === undefined;
  } catch {
    return false;
  }
}

// A new kingdom is written over this text soon. Somebody may still be able to repair it, so it is kept, and of two the longer one:
// more has happened in it.
function putAside(text) {
  if (text === null || isOnlyBook(text)) return;
  try {
    const known = localStorage.getItem(DAMAGED_KEY) ?? '';
    if (text.length > known.length) localStorage.setItem(DAMAGED_KEY, text);
  } catch {
    // there is no room for it
  }
}

const kingdomSave = {
  isOff: false, // no saving, for example while a demo plays
  text: null, // what this window has read or written last
  panelChanges: 0, // how often the admin panel has changed this kingdom

  read() {
    try {
      this.text = localStorage.getItem(SAVE_KEY);
      const saved = JSON.parse(this.text);
      album.open(saved); // also when the kingdom itself cannot be used any more
      if (!isKingdom(saved)) {
        putAside(this.text);
        return null;
      }
      this.panelChanges = saved.panelChanges ?? 0;
      const converted = withHappiness(saved);
      const withHouses = withTown(converted);
      return withThirdGame(withHouses);
    } catch {
      putAside(this.text);
      return null;
    }
  },

  // The game can be open twice. When another window has saved since, this one must not write over it.
  get isOutdated() {
    try {
      return !this.isOff && localStorage.getItem(SAVE_KEY) !== this.text;
    } catch {
      return false;
    }
  },

  textOf(kingdom) {
    const mark = this.panelChanges > 0 ? { panelChanges: this.panelChanges } : {};
    return JSON.stringify({ version: SAVE_VERSION, happinessScale: HAPPINESS_RULES.most, ...kingdom, ...mark, album: album.pack() });
  },

  write(kingdom) {
    if (this.isOff || this.isOutdated) return;
    const text = this.textOf(kingdom);
    try {
      localStorage.setItem(SAVE_KEY, text);
      this.text = text;
    } catch {
      // without storage the kingdom lasts until the page is closed
    }
  },

  // Forgets the kingdom and begins again with the first day. The book of faces is kept as it is now, see start-over.js: without a kingdom around it
  // the save fits nothing, so read() opens the book and the game begins anew.
  startOver() {
    this.isOff = true;
    const text = JSON.stringify({ version: SAVE_VERSION, album: album.pack() });
    try {
      localStorage.setItem(SAVE_KEY, text);
    } catch {
      // there was nothing to forget
    }
    location.reload();
  },
};

// ---- everybody who comes. Requests are saved by their names; only villagers are saved whole, because they are made by chance.
const isVillager = ({ id }) => id === 'villager';
const nameOf = ({ id }) => id;

function packWaiting(request) {
  if (isVillager(request)) return request;
  const { id } = request;
  return { id };
}

function packAudience({ guestBook, storybook, effects, late, bakery, yard, founders, tribute, magic, riddle, whenAsked, lastAnswers, called, day, place, taxDays, angryDay }, queue) {
  const stillCalled = [...new Set(called)].filter((calledId) => queue.some(({ id }) => id === calledId));
  const { planner, requests, guestCounts, plannedDay, morningGifts } = guestBook;
  return {
    queue: queue.map(packWaiting),
    stories: packStories(storybook),
    effects: effects.pack(),
    late: late.pack(),
    bakery: bakery.pack(),
    yard: yard.pack(),
    founders: { ...founders },
    tribute: { ...tribute },
    ...(magic && { magic }),
    ...(riddle && { riddle }),
    ...(whenAsked && { whenAsked }),
    ...(stillCalled.length > 0 && { called: stillCalled }),
    ...(Object.keys(lastAnswers).length > 0 && { lastAnswers }),
    taxDays, angryDay,
    guests: {
      day, place, plannedDay, morningGifts, mix: { ...DAY_MIX }, coming: requests.map(nameOf), planDate: guestBook.planDate, brothers: guestBook.brothers,
      history: Object.fromEntries(planner.history), counts: Object.fromEntries([...guestCounts].slice(-3)),
    },
  };
}

function packStories(book) {
  return {
    nextIndex: book.nextIndex, sinceVillager: book.sinceVillager, wasChapter: book.wasChapter, answers: book.answers,
    regulars: book.regulars.map(nameOf),
    waiting: book.waiting.map(nameOf),
    later: book.later.map(({ chapter, at }) => ({ id: chapter.id, at })),
    jobs: book.jobs.map(({ job }) => job),
    facts: [...book.facts],
    news: book.news,
    toldAt: Object.fromEntries([...book.toldAt].filter(([{ id }]) => book.chapters.has(id)).map(([{ id }, at]) => [id, at])),
    refusals: Object.fromEntries([...book.chapters].filter(([, { refusals }]) => refusals).map(([id, { refusals }]) => [id, refusals])),
  };
}

// Older kingdoms can have somebody in the queue who comes about a deal that is none any more. Then the guest himself stands there.
const VISITS_ABOUT_DEALS = /^(stop|revenge|plea)-/;
const guestOfOldVisit = ({ id = '' }) => id.replace(VISITS_ABOUT_DEALS, '');
const isAboutOldDeal = ({ id = '' }) => VISITS_ABOUT_DEALS.test(id) && !isKnownDeal({ id: guestOfOldVisit({ id }) });

function unpackAudience(audience, { queue, stories, guests, effects, late, bakery, yard, founders = {}, tribute = createTribute(), magic = null, riddle = null, whenAsked = null, lastAnswers = {}, called = [], taxDays = [], angryDay = NO_EVENING, day, decisions, today = [], stock }) {
  const { guestBook, storybook } = audience;
  const known = unpackStories(storybook, stories);
  unpackGuests(audience, guests);
  audience.effects.unpack(effects);
  audience.late.unpack(late);
  audience.bakery.unpack(bakery);
  audience.yard.unpack(yard);
  audience.founders = { ...createFounderPlans(), ...founders };
  audience.tribute = { ...createTribute(), ...tribute };
  Object.assign(audience, { magic, riddle, whenAsked, lastAnswers: { ...lastAnswers }, called: [...called], taxDays, angryDay, people: stock?.people, amounts: stock ?? {} });
  const wasCollectorHere = today.some(({ id }) => id === TAX_COLLECTOR);
  if (wasCollectorHere) audience.collectorDay = day;
  const requestOf = (request) => {
    if (isVillager(request)) return request;
    if (audience.late.isForgotten(request)) return undefined; // somebody else comes
    if (isOfTheRealm(request) && !isAboutOldDeal(request)) return realmRequest(request);
    const guestId = guestOfOldVisit(request);
    return guestBook.guests.has(guestId) ? audience.introduce(guestBook.requestOf(guestId)) : known.get(request.id);
  };
  audience.returning = queue.map(requestOf).filter(Boolean); // they come first, in the same order
  const isFromBeforeTheRoles = isOldMix(guests.mix);
  if (isFromBeforeTheRoles || audience.isExpectingOthers) audience.leaveOthersOut(day, decisions);
  audience.beginDate(day, decisions);
  audience.endForgottenDeals();
}

function unpackGuests(audience, { day, place, plannedDay, morningGifts, coming, history, counts, planDate = '', brothers = {} }) {
  const { guestBook } = audience;
  const { planner } = guestBook;
  Object.assign(audience, { day, place });
  guestBook.brothers = { ...brothers }; // before the first request is made
  planner.history.forEach((past, id) => {
    Object.assign(past, history[id]);
    past.isFinished = planner.isStoryTold(id, past.visitsDone); // he may have got new words since then
  });
  Object.assign(guestBook, {
    plannedDay, morningGifts, planDate,
    guestCounts: new Map(Object.entries(counts).map(([number, count]) => [Number(number), count])),
    requests: coming.map((id) => expectedRequest(guestBook, id)).filter(Boolean),
  });
}

// Somebody who was on the way, but not in the queue yet: a guest, or a visitor of the realm. Undefined for all others.
function expectedRequest(guestBook, id) {
  const isVisitor = isOfTheRealm({ id }) && !isAboutOldDeal({ id });
  if (isVisitor) return realmRequest({ id });
  return guestBook.guests.has(id) ? guestBook.requestOf(id) : undefined;
}

// Returns all requests by their names.
function unpackStories(book, { refusals, ...stories }) {
  const known = new Map([...book.regulars.map((request) => [request.id, request]), ...book.chapters]);
  const requestsOf = (ids) => ids.map((id) => known.get(id)).filter(Boolean);
  const isLeft = new Set(stories.regulars);
  const turnOf = ({ job }) => stories.jobs.indexOf(job);
  Object.assign(book, stories, {
    regulars: book.regulars.filter(({ once, id }) => !once || isLeft.has(id)),
    waiting: requestsOf(stories.waiting),
    later: stories.later.map(({ id, at }) => ({ chapter: known.get(id), at })).filter(({ chapter }) => chapter),
    jobs: book.jobs.sort((one, other) => turnOf(one) - turnOf(other)),
    facts: new Set(stories.facts),
    toldAt: new Map(Object.entries(stories.toldAt).filter(([id]) => known.has(id)).map(([id, at]) => [known.get(id), at])),
  });
  // Whoever was refused has other words the next time, see record() in stories.js.
  const refused = Object.entries(refusals).filter(([id]) => book.chapters.get(id)?.comesBack);
  refused.forEach(([id, times]) => {
    const chapter = book.chapters.get(id);
    Object.assign(chapter, { words: chapter.comesBack, refusals: times });
  });
  return known;
}
