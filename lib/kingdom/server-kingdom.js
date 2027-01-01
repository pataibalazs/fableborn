// One kingdom on the server. It runs in the same namespace as the game's own rules, see rules.mjs, so it decides with exactly what
// the game decides with; src/court.js has the steps. The browser sends one action, this class applies it, and view() tells only what
// the player may know. What the browser does with it stands in src/distant-court.js.
const SEEN_BY_PLAYER = 3; // of the queue, as many as SEEN_IN_QUEUE in src/visitors.js

class RefusedAction extends Error {}

function refuseUnless(isFine, reason) {
  if (!isFine) throw new RefusedAction(reason);
}

function onlyKeys(source, keys) {
  const known = keys.filter((key) => source[key] !== undefined);
  return Object.fromEntries(known.map((key) => [key, source[key]]));
}

// ---- what may be known: lists of what is allowed, never the state with something taken out. A new key of the game is a secret until
// somebody writes it down here.
const WAITING_KEYS = ['id', 'name', 'rank', 'carries', 'voice', 'tone', 'volume', 'givesItem'];
const GUEST_KEYS = [...WAITING_KEYS, 'words', 'bubbles', 'speakers', 'mark', 'isForced', 'coins', 'whisper'];
const YES_KEYS = ['thanks', 'wisdom', 'riddle', 'dice', 'isLast'];
const NO_KEYS = ['sorry', 'isThird', 'moodOfThird', 'diceOfThird'];
const DEAL_KEYS = ['id', 'evenings', 'isMission', 'isOpen', 'lived', 'isStopping', 'isCutOff', 'isCollapsed', 'isBuried', 'isAsking', 'isQuiet', 'strike', 'wage', 'atOnce', 'soFar', 'isSecret', 'level', 'works', 'goldShare'];
const OPEN_DEAL_KEYS = ['title', 'left', 'cost'];
const ROW_KEYS = ['id', 'change', 'evenings', 'line', 'isDeal', 'isQuiet', 'isUnpaid', 'title', 'outcome', 'isLate', 'look', 'picture', 'wanted'];
const PAPER_KEYS = ['id', 'look', 'title', 'goal', 'rows', 'bar', 'bars'];
const KNOWN_FACTS = ['pip-lives-here', DEBT_IS_KNOWN, TREASURE_IS_FOUND, ROSE_IS_KEPT]; // all the others stay here: "gone-..." tells already at noon how the evening ends

// An invention is a surprise until its first evening, and what tomorrow's gold is nobody knows either.
function knownDeal(deal) {
  const known = onlyKeys(deal, DEAL_KEYS);
  const open = deal.isSecret ? { left: {} } : onlyKeys(deal, OPEN_DEAL_KEYS);
  const ahead = deal.ahead ? { ahead: [] } : {}; // that it is not the same every evening
  return { ...known, ...open, ...ahead };
}

const wholeNumber = (value, least, most) => Number.isInteger(value) && value >= least && value <= most;

class ServerKingdom {
  // saved: what pack() has returned, or null for a new kingdom. startChance(part, moment) begins the chance for one part of the game.
  // The same part of the same moment always has the same luck; without a moment it is that of this turn.
  constructor(packed = null, startChance = () => {}) {
    const saved = packed && withThirdGame(packed);
    this.startChance = startChance;
    startChance('open');
    this.audience = new Audience();
    const start = ServerKingdom.beginning();
    const { day, decisions, today = [], leastTown = 0, stock, morning, morningNews = '', savedAt, panelChanges = 0 } = saved ?? start;
    Object.assign(this, { day, decisions, today: [...today], leastTown, stock: { ...stock }, morning: { ...morning }, morningNews, savedAt, panelChanges });
    this.oldPlaces = new OldPlaces(saved);
    this.queue = [];
    this.reply = null; // what the last action has done, only for the next view
    album.open(saved);
    if (saved) unpackAudience(this.audience, saved);
    this.fillQueue();
    this.beginAsking();
  }

  static beginning() {
    const amounts = Object.fromEntries(STOCK_ITEMS.map(({ key, amount }) => [key, amount]));
    return { day: 1, decisions: 0, stock: amounts, morning: amounts, savedAt: 1 };
  }

  // A kingdom that the first game has saved, or null when it cannot be one. What still waited in its harbour moves to the castle.
  static fromFirstGame(saved, startChance) {
    if (!isKingdom(saved)) return null;
    const converted = withTown(withHappiness(saved));
    const kingdom = new ServerKingdom(converted, startChance);
    const rest = kingdom.oldPlaces.takeRest();
    kingdom.stock = amountsAfter(kingdom.stock, rest);
    kingdom.beginAsking();
    return kingdom;
  }

  get guestsToday() {
    return this.audience.countOf(this.day);
  }

  get isEvening() {
    return this.decisions >= this.guestsToday;
  }

  fillQueue(alsoPresent = []) {
    while (this.queue.length < QUEUE_LENGTH) {
      const present = [...this.queue.map(({ name }) => name), ...alsoPresent];
      const request = this.audience.next(present);
      this.queue.push(request);
    }
  }

  // Asked again after every action, because an ended deal can change a price. As long as the same guest stands there he has the same
  // luck, whatever else the king does meanwhile.
  beginAsking() {
    this.startChance('ask', `${this.day}.${this.decisions}`);
    this.asked = null;
    if (this.isEvening) return;
    const [first, second] = this.queue;
    const isLastGuest = this.guestsToday - this.decisions <= 1;
    const next = isLastGuest ? null : second;
    this.asked = askedRequest(this.audience, { request: first, next, day: this.day, amounts: this.stock });
  }

  // ---- the actions. Whatever is not possible is refused, and then nothing of this kingdom is kept.
  act(action) {
    const actions = {
      answer: () => this.answer(action.accepted, action.isConfirmed === true),
      third: () => this.answerThird(),
      guess: () => this.guess(action.index),
      buy: () => this.buy(action.count),
      stop: () => this.stopDeal(action.deal),
      hide: () => this.hideDeal(action.deal),
      growDeal: () => this.growDeal(action.deal),
      bake: () => this.bakeBread(action.count),
      bakeAlone: () => this.setAutomaticBaker(action.isAutomatic),
      grow: () => this.growBakery(action.part),
      cut: () => this.cutWood(action.count),
      growYard: () => this.growYard(action.part),
      sleep: () => this.sleep(),
      welcome: () => this.welcomeGuestsOfDate(),
      readAlbum: () => this.readAlbum(action.pages),
    };
    const isKnown = Object.hasOwn(actions, action.type);
    refuseUnless(isKnown, 'There is no such action');
    this.startChance('act');
    this.reply = null;
    actions[action.type]();
    this.beginAsking();
  }

  // "pages" are the names of those that were open, with commas between them. An older page of the game does not say it.
  readAlbum(pages) {
    if (pages === undefined) album.markAllSeen();
    else album.markSeen(String(pages).split(','));
  }

  requireGuest() {
    refuseUnless(this.asked !== null, 'Nobody is asking');
  }

  // "isConfirmed": the king knows that this yes ends other deals.
  answer(accepted, isConfirmed) {
    this.requireGuest();
    refuseUnless(typeof accepted === 'boolean', 'An answer is yes or no');
    refuseUnless(!isGuessing(this.asked), 'This guest wants a guess');
    refuseUnless(!accepted || !this.asked.sells, 'This guest wants a number');
    const isFree = !accepted || isConfirmed || this.audience.rivalsOf(this.asked).length === 0;
    refuseUnless(isFree, 'This yes ends other deals');
    this.decide(accepted);
  }

  answerThird() {
    this.requireGuest();
    refuseUnless(this.asked.third !== undefined, 'There is no third button');
    this.asked = withThird(this.asked);
    this.decide(false);
  }

  // As Game.guess(): the whole game is one decision.
  guess(index) {
    this.requireGuest();
    refuseUnless(isGuessing(this.asked), 'There is nothing to guess');
    const { answers, done } = this.asked.questions;
    refuseUnless(wholeNumber(index, 0, answers[done].length - 1), 'There is no such button');
    const { goesOn, accepted, gold } = resultOfGuess(this.asked, done, index);
    if (!goesOn) {
      if (accepted) this.asked = withPrize(this.asked, gold);
      this.decide(accepted);
      return;
    }
    this.audience.noteRightGuess();
    this.reply = { isRightGuess: true };
  }

  buy(count) {
    this.requireGuest();
    refuseUnless(this.asked.sells !== undefined, 'This guest sells nothing by the piece');
    const most = mostPiecesOf(this.asked, this.stock);
    refuseUnless(wholeNumber(count, 1, most), 'Not so many');
    this.asked = withPieces(this.asked, count);
    this.decide(true);
  }

  // The same steps in the same order as Game.decide(). After the last answer the evening is counted at once.
  decide(accepted) {
    const { audience, day, asked: request } = this;
    const { canAccept, canRefuse } = choiceOf(request, this.stock);
    refuseUnless(accepted ? canAccept : canRefuse, 'This answer is not possible');
    this.decisions += 1;
    this.morningNews = '';
    const { now, promise } = settleAnswer(audience, { request, accepted, day, decisions: this.decisions, amounts: this.stock });
    this.stock = amountsAfter(this.stock, now);
    const visit = { id: request.id, day, accepted, isStoryOver: isStoryOver(request, accepted, audience.guestBook) };
    album.meet(visit);
    const answered = answeredGuest({ request, accepted, isForced: !canRefuse, now });
    this.today.push(answered);
    const said = onlyKeys(request, accepted ? YES_KEYS : NO_KEYS);
    this.reply = { accepted, said, now, promise, visit };
    const [, ...waiting] = this.queue;
    const stillToday = this.guestsToday - this.decisions;
    this.queue = audience.callCollector(waiting, stillToday, day, this.stock);
    const sentHome = waiting.filter(({ id }) => !this.queue.some((coming) => coming.id === id)); // they are still on their way out
    const onTheirWayOut = [request, ...sentHome].map(({ name }) => name);
    this.fillQueue(onTheirWayOut);
    if (this.isEvening) this.stock = audience.endDay(day, this.stock);
  }

  stopDeal(id) {
    const { audience, day, queue: requests } = this;
    const deal = audience.effects.missionOf(id);
    const mayEnd = deal !== undefined && !deal.isStopping;
    refuseUnless(mayEnd, 'There is no such deal');
    const placesToday = this.guestsToday - this.decisions;
    const from = this.isEvening ? 0 : 1; // the first one stands before the king already
    const { requests: coming, loss } = endDeal(audience, id, { requests, from, placesToday, day });
    this.queue = coming;
    this.reply = { loss };
    if (loss) this.stock = amountsAfter(this.stock, loss);
  }

  growDeal(id) {
    const { effects } = this.audience;
    const deal = effects.missionOf(id);
    refuseUnless(!this.isEvening, 'The day is over');
    refuseUnless(deal !== undefined && canGrowDeal(deal, this.stock), 'This deal cannot grow now');
    this.stock = amountsAfter(this.stock, effects.growDeal(id));
    effects.followTown(this.stock);
  }

  bakeBread(count) {
    const { bakery } = this.audience;
    refuseUnless(!this.isEvening, 'The baker sleeps already');
    refuseUnless(wholeNumber(count, 1, bakery.mostToBake(this.stock)), 'Not so many');
    this.stock = amountsAfter(this.stock, bakery.bake(count));
  }

  setAutomaticBaker(isAutomatic) {
    refuseUnless(!this.isEvening, 'The baker sleeps already');
    refuseUnless(typeof isAutomatic === 'boolean', 'Automatic is yes or no');
    this.audience.bakery.isAutomatic = isAutomatic;
  }

  growBakery(part) {
    const { bakery } = this.audience;
    refuseUnless(!this.isEvening, 'The baker sleeps already');
    refuseUnless(Object.hasOwn(BAKERY_PARTS, part), 'There is no such part');
    refuseUnless(bakery.canBuy(part, this.stock), 'The bakery cannot grow now');
    this.stock = amountsAfter(this.stock, bakery.buy(part));
  }

  cutWood(count) {
    const { yard } = this.audience;
    refuseUnless(!this.isEvening, 'The woodcutter sleeps already');
    refuseUnless(wholeNumber(count, 1, yard.mostToCut(this.stock)), 'Not so many');
    this.stock = amountsAfter(this.stock, yard.cut(count));
  }

  growYard(part) {
    const { yard } = this.audience;
    refuseUnless(!this.isEvening, 'The woodcutter sleeps already');
    refuseUnless(Object.hasOwn(YARD_PARTS, part), 'There is no such part');
    refuseUnless(yard.canBuy(part, this.stock), 'The yard cannot grow now');
    this.stock = amountsAfter(this.stock, yard.buy(part));
  }

  hideDeal(id) {
    const { effects } = this.audience;
    const isShown = this.isEvening && effects.missionOf(id) !== undefined;
    refuseUnless(isShown, 'There is no such picture');
    effects.hidePicture(id);
  }

  // As Game.goToSleep(), wakeUp() and openDoors().
  sleep() {
    refuseUnless(this.isEvening, 'The day is not over');
    const { audience, day, stock: evening, queue: requests } = this;
    const { facts } = audience.storybook;
    if (firstDebtLine(evening, facts)) facts.add(DEBT_IS_KNOWN);
    const coming = inviteForTomorrow(audience, { requests, day, amounts: evening });
    audience.storybook.takeNews();
    const { hunger } = audience.bakery;
    const morningNews = morningLine(evening, hunger);
    this.reply = { morningNews };
    const stock = amountsOfMorning(evening, hunger);
    const tomorrow = day + 1;
    Object.assign(this, { day: tomorrow, decisions: 0, today: [], morning: stock, morningNews, stock, queue: coming });
    this.welcomeGuestsOfDate();
  }

  // The guests of today's date come on the first day that has not begun yet, instead of those whom chance has chosen.
  get isWelcoming() {
    return this.decisions === 0 && this.audience.guestBook.guestsOfDate() !== null;
  }

  welcomeGuestsOfDate() {
    refuseUnless(this.decisions === 0, 'The day has begun');
    this.queue = this.audience.inviteLate(this.queue, this.day);
  }

  // ---- what stays on the server, in the form that src/save.js knows
  pack() {
    const { day, decisions, today, leastTown, stock, morning, morningNews, savedAt, panelChanges } = this;
    const mark = panelChanges > 0 ? { panelChanges } : {};
    const news = morningNews ? { morningNews } : {};
    const people = packAudience(this.audience, this.queue);
    return {
      version: SAVE_VERSION, happinessScale: HAPPINESS_RULES.most, savedAt, day, decisions, today, leastTown, stock, morning, ...people, ...this.oldPlaces.pack(), ...news, ...mark, album: album.pack(),
    };
  }

  // ---- what the browser gets
  view() {
    const { audience, day, decisions, stock, morning, leastTown } = this;
    const { effects, late, magic, storybook } = audience;
    const { asked } = this;
    const placesLeft = Math.max(0, this.guestsToday - decisions);
    const seen = this.queue.slice(0, Math.min(placesLeft, SEEN_BY_PLAYER));
    return {
      day, decisions, guestsToday: this.guestsToday, leastTown, stock, morning,
      queue: seen.map((request) => this.viewOfWaiting(request)),
      guest: asked && this.viewOfGuest(asked),
      deals: effects.missions.map(knownDeal),
      bakery: audience.bakery.pack(),
      yard: audience.yard.pack(),
      breadToCome: audience.breadToCome,
      goldToCome: audience.goldToCome(stock),
      papers: audience.questPapers(day, stock).map((paper) => onlyKeys(paper, PAPER_KEYS)),
      morningNews: this.morningNews || undefined, // until the first answer, so a page that is loaded again can still say it
      herald: decisions === 0 ? late.announcement : undefined,
      magic: magic ?? undefined,
      facts: KNOWN_FACTS.filter((fact) => storybook.facts.has(fact)),
      visits: this.viewOfVisits(),
      evening: this.isEvening ? this.viewOfEvening() : undefined,
    };
  }

  // The browser knows how everybody looks, only a villager brings his look with him.
  viewOfWaiting(request) {
    const known = onlyKeys(request, WAITING_KEYS);
    const isUsual = request.look === usualLookOf(this.audience, request);
    return isUsual ? known : { ...known, look: request.look };
  }

  viewOfGuest(request) {
    const { sells, third, questions } = request;
    const { audience, stock } = this;
    const guest = onlyKeys(request, GUEST_KEYS);
    if (sells) guest.sells = { ...onlyKeys(sells, ['good', 'price', 'ask']), most: mostPiecesOf(request, stock) };
    if (third) guest.third = { label: third.label };
    if (questions) guest.questions = { answers: questions.answers[questions.done] };
    const retold = bubblesOf(request).flatMap(stepsTo);
    if (retold.length > 0) guest.retold = retold;
    const rivals = audience.rivalsOf(request).map(({ id }) => id);
    return { ...guest, rivals, choice: choiceWithBaker(audience, request, stock) };
  }

  // Which yes has left something behind, for the trophies and the hall: id -> how many, and the day of the last one while it is new.
  viewOfVisits() {
    const { planner } = this.audience.guestBook;
    const visited = [...planner.history].filter(([, { visitsDone }]) => visitsDone > 0);
    const shown = visited.map(([id, { visitsDone }]) => {
      const lastDay = [this.day, this.day - 1].find((day) => saidYesOn(planner, id, day));
      return [id, lastDay === undefined ? [visitsDone] : [visitsDone, lastDay]];
    });
    return Object.fromEntries(shown);
  }

  // The names, because the brother of a dead knight has another one.
  viewOfEvening() {
    const { audience, today } = this;
    const { arrived } = audience.effects;
    const nameOf = ({ id, carries, isLate }) => (isLate ? undefined : audience.personOf(id, carries)?.name);
    const names = [...today, ...arrived].map((one) => [one.id, nameOf(one)]);
    const known = names.filter(([, name]) => name !== undefined);
    return { today, arrived: arrived.map((row) => onlyKeys(row, ROW_KEYS)), names: Object.fromEntries(known) };
  }
}
