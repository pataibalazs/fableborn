// The kingdom of whoever is signed in lives on the server: it counts, and it knows what comes next. This page only shows what the
// server has told, and sends what the king does, see lib/kingdom/server-kingdom.js. A game on one's own computer without a server
// still counts here in the browser, with the classes that these ones are made from.
const TURN_PATH = '/api/turn';
const MESSENGER_TIMES = { patience: 12000, tellsAfter: 4000, pauses: [1000, 2000, 4000, 8000], looksAgainAfter: 5000 }; // milliseconds
const MESSENGER_WORDS = {
  slow: 'The messenger is on his way. One moment.',
  lost: 'No answer from the castle. We try again.',
  fast: 'That was too fast. One moment.',
};
const OLD_KINGDOM_WORDS = { title: 'Your kingdom does not open', words: 'We could not read your old kingdom. It is still there. You can try again, or start a new one.' };
const START_ANEW = 'Start a new one';
const UNKNOWN_GUEST = { id: 'nobody', name: '', voice: '' }; // stands outside where nobody sees him: who comes later only the server knows
const NEVER_ANSWERED = new Promise(() => {}); // the page begins again, so nothing here goes on

// ---- the way to the server. One message after the other, and each of them until there is an answer: the server counts no turn twice,
// so it can always be sent again.
class Messenger {
  // tell: shows a line, or nothing with ''. signIn: ends when somebody is signed in again, or cannot be now.
  constructor({ tell, signIn }) {
    this.tell = tell;
    this.signIn = signIn;
    this.turn = null;
    this.king = undefined; // whose kingdom this page shows, see markOf() in lib/kingdom.mjs
    this.last = Promise.resolve(); // the message that is on its way
    this.waiting = 0; // how many are on their way or wait for it
    this.lookedAt = 0;
    this.wakeUp = () => {};
    window.addEventListener('online', () => this.wakeUp());
  }

  // The kingdom as it is now: { turn, view, album }, or { trouble } when it cannot be read.
  open() {
    return this.inLine(() => this.deliver({}, { isOpening: true }));
  }

  // What the king does. Returns { turn, view, reply }.
  send(action) {
    return this.inLine(() => this.deliver({ turn: this.turn, king: this.king, action }));
  }

  inLine(run) {
    this.waiting += 1;
    const answered = this.last.then(run);
    this.last = answered.catch(() => {}).then(() => { this.waiting -= 1; }); // only the admin panel can fail
    return answered;
  }

  async deliver(message, { isOpening = false } = {}) {
    const slowly = setTimeout(() => this.tell(MESSENGER_WORDS.slow), MESSENGER_TIMES.tellsAfter);
    for (let tries = 0; ; tries += 1) {
      const { status, body } = await this.ask(message);
      const isAnswered = status === 200;
      const isUnreadable = isOpening && body?.trouble === 'unreadable';
      if (isAnswered || isUnreadable) {
        clearTimeout(slowly);
        this.tell('');
        this.turn = body.turn ?? 0;
        this.king = body.king ?? this.king;
        this.lookedAt = Date.now();
        return body;
      }
      const isRefused = status >= 400 && status < 500 && ![401, 408, 429].includes(status);
      if (isRefused && !isOpening) {
        location.reload(); // another window or another device has played on, or somebody else has signed in
        return NEVER_ANSWERED;
      }
      clearTimeout(slowly);
      if (status === 401) await this.signIn();
      this.tell(status === 429 ? MESSENGER_WORDS.fast : MESSENGER_WORDS.lost);
      await this.pause(tries);
    }
  }

  // Never fails. Without an answer the status is 0.
  async ask(message, path = TURN_PATH) {
    const giveUp = new AbortController();
    const timer = setTimeout(() => giveUp.abort(), MESSENGER_TIMES.patience);
    const headers = { 'Content-Type': 'application/json' };
    try {
      return await askServer(path, { method: 'POST', headers, body: JSON.stringify(message), keepalive: true, signal: giveUp.signal });
    } catch {
      return { status: 0, body: null };
    } finally {
      clearTimeout(timer);
    }
  }

  // Longer after every try, but not when the network has just come back.
  pause(tries) {
    const { pauses } = MESSENGER_TIMES;
    const wanted = pauses[tries] ?? pauses.at(-1);
    return new Promise((resolve) => {
      const timer = setTimeout(resolve, wanted);
      this.wakeUp = () => {
        clearTimeout(timer);
        resolve();
      };
    });
  }

  // Somebody can have played on in another window or on another device, or a new date has begun. Then the page begins again.
  async lookAgain() {
    const isRecent = Date.now() - this.lookedAt < MESSENGER_TIMES.looksAgainAfter;
    if (isRecent || this.waiting > 0) return;
    this.lookedAt = Date.now();
    const { turn } = this;
    const { status, body } = await this.ask({});
    const isSame = status !== 200 || (body.turn === turn && body.king === this.king);
    if (!isSame && this.waiting === 0 && this.turn === turn) location.reload();
  }
}

// ---- the kingdom as the server tells it, in the place of the one that counts. Whatever the windows ask it, it knows from the view.
class DistantAudience extends Audience {
  constructor(view) {
    super();
    this.late = {};
    this.coming = []; // who walks into the hall next
    this.take(view);
    this.coming = this.requestsOf(view.queue);
  }

  // "view" is what view() on the server has returned.
  take(view) {
    this.view = view;
    view.guest?.retold?.forEach(retell); // from now on the language knows the sentences that are only said in this town
    this.late = { announcement: view.herald };
    this.magic = view.magic ?? null;
    this.bakery.unpack(view.bakery);
    this.yard.unpack(view.yard);
    this.effects.running = view.deals.map((deal) => ({ ...deal }));
    this.effects.arrived = view.evening?.arrived ?? [];
    this.storybook.facts = new Set(view.facts);
    this.guestBook.guestCounts.set(view.day, view.guestsToday);
    this.takeVisits(view.visits);
  }

  takeVisits(visits) {
    const { planner } = this.guestBook;
    planner.history.forEach((past, id) => {
      const [visitsDone = 0, lastDay = null] = visits[id] ?? [];
      past.visitsDone = visitsDone;
      past.lastPlanned = lastDay ?? NEVER_SEEN;
      past.nextDay = lastDay === null ? 0 : lastDay + planner.settingsOf(id).days; // see saidYesOn()
    });
  }

  requestOf(waiting) {
    const look = waiting.look ?? usualLookOf(this, waiting);
    return { ...waiting, look };
  }

  requestsOf(queue) {
    return queue.map((waiting) => this.requestOf(waiting));
  }

  next() {
    return this.coming.shift() ?? DistantAudience.nobody();
  }

  static nobody() {
    const [look] = Object.values(REALM_LOOKS);
    return { ...UNKNOWN_GUEST, look };
  }

  // The first one with everything that he says now.
  get asked() {
    const { guest } = this.view;
    if (!guest.questions) return guest;
    const { answers } = guest.questions;
    return { ...guest, questions: { asks: [guest.words], answers: [answers], done: 0 } };
  }

  get breadToCome() {
    return this.view.breadToCome;
  }

  goldToCome() {
    return this.view.goldToCome;
  }

  personOf(id, carries) {
    const person = super.personOf(id, carries);
    const name = this.view.evening?.names[id];
    return person && name ? { ...person, name } : person;
  }

  rivalsOf() {
    return (this.view.guest?.rivals ?? []).map((id) => ({ id }));
  }

  questPapers() {
    return this.view.papers;
  }

  get isExpectingPlan() {
    return false;
  }
}

// ---- the hall. Between an answer of the king and the word of the server the state is "sending": the guest stands there, and nothing
// can be pressed.
class DistantGame extends Game {
  constructor(canvas, { messenger, ...parts }) {
    const { view } = parts.audience;
    const { day, decisions, morning, leastTown } = view;
    super(canvas, { ...parts, saved: { day, decisions, morning, leastTown, today: [] } });
    this.messenger = messenger;
    this.view = view;
    this.wasOpenedInEvening = view.evening !== undefined; // then the evening is in the amounts already
    this.isEveningTold = this.wasOpenedInEvening;
    this.newDay = null; // what the server has said about the night
    this.newsOfMorning = view.morningNews ?? '';
    this.purchases = 0; // how many of them the server has not answered yet
    this.onDealsChanged = () => {};
    this.onBakeryChanged = () => {};
  }

  get choice() {
    return this.audience.view.guest.choice;
  }

  startAsking() {
    const { audience, queue } = this;
    const { first, second } = queue;
    first.request = { ...first.request, ...audience.asked };
    this.questionsDone = 0;
    this.state = 'asking';
    this.raiseBubbleOver(first);
    this.bubble.ask(first, this.choice.whyNot, second);
    this.shownChoice = null;
    this.showChoice();
    this.shows.prepare();
    this.shows.beginWhileAsking();
  }

  // ---- answers
  answerThird() {
    const { bubble, queue } = this;
    const isPossible = this.state === 'asking' && !bubble.hasMore && !bubble.isCounting && queue.first.request.third;
    if (isPossible) this.ask({ type: 'third' }, { button: 'third' });
  }

  guess(index) {
    const isPossible = this.state === 'asking' && !this.bubble.hasMore && isGuessing(this.queue.first.request);
    if (isPossible) this.ask({ type: 'guess', index }, { guess: index });
  }

  // The checks before this one are those of the usual hall, see answer(). The server makes them again.
  decide(accepted) {
    if (this.state !== 'asking') return;
    const { bubble, queue } = this;
    const isBuying = accepted && queue.first.request.sells !== undefined;
    const isConfirmed = this.audience.rivalsOf().length > 0; // the window about it was open before
    const action = isBuying ? { type: 'buy', count: bubble.count } : { type: 'answer', accepted, isConfirmed };
    this.ask(action, { button: accepted ? 'accept' : 'refuse' });
  }

  async ask(action, { button = null, guess = null }) {
    this.state = 'sending';
    this.bubble.press(button, guess);
    const { view, reply } = await this.messenger.send(action);
    if (reply.isRightGuess) this.askNextQuestion(view);
    else this.hearReply(view, reply, guess);
  }

  askNextQuestion(view) {
    this.audience.take(view);
    const { first } = this.queue;
    first.request = { ...first.request, ...this.audience.asked };
    this.state = 'asking';
    this.timedSeconds = 0;
    this.bubble.release();
    this.bubble.askNext(view.guest.words, view.guest.questions.answers, () => this.greetRightGuess());
  }

  // After the last answer the server has counted the evening already. The boards in the other rooms hear of it when the evening comes.
  take(view) {
    const { audience } = this;
    const isEveningNew = view.evening !== undefined && !this.isEveningTold;
    const { papers, bakery, yard, breadToCome, goldToCome, facts } = audience.view;
    const deals = this.dealsUntilEvening;
    const untilEvening = { ...view, facts, deals, papers, bakery, yard, breadToCome, goldToCome, evening: undefined };
    this.view = view;
    audience.take(isEveningNew ? untilEvening : view);
  }

  // As they were before the last answer. But what the king has ended since then stays ended.
  get dealsUntilEvening() {
    const { audience } = this;
    const ended = audience.effects.missions.filter(({ isStopping }) => isStopping);
    const endedIds = ended.map(({ id }) => id);
    return audience.view.deals.map((deal) => (endedIds.includes(deal.id) ? { ...deal, isStopping: true } : deal));
  }

  hearReply(view, { accepted, said, now, promise, visit }, guess) {
    const { first } = this.queue;
    first.request = { ...first.request, ...said };
    this.take(view);
    this.showAnswer({ accepted, guess, now, promise });
    this.onAnswer(first.request, accepted, visit);
    this.setWaiting(view, { withFirst: true });
  }

  // Who waits behind the first one now. Somebody who has stood in the hall is only changed where everybody can see it.
  setWaiting(view, { withFirst }) {
    const { audience, queue } = this;
    const [first, ...others] = queue.visitors;
    const before = withFirst ? others : queue.visitors;
    const isSame = (request, waiting) => request.id === waiting.id && request.name === waiting.name;
    const coming = view.queue.map((waiting) => {
      const known = before.find(({ request }) => isSame(request, waiting));
      return known?.request ?? audience.requestOf(waiting);
    });
    while (coming.length < before.length) coming.push(DistantAudience.nobody());
    const mostSeen = Math.max(0, Math.min(SEEN_IN_QUEUE, queue.guestsLeft) - (withFirst ? 1 : 0));
    const seen = before.slice(0, mostSeen);
    const isSomebodyGone = seen.some(({ request }) => !coming.includes(request));
    if (isSomebodyGone && withFirst) queue.replaceWaiting(coming);
    else queue.replaceRequests(withFirst ? [first.request, ...coming] : coming);
  }

  // ---- ending a deal
  get isMinerHere() {
    const isAskedNow = this.state === 'sending' && isRescue(this.queue.first.request);
    return isAskedNow || super.isMinerHere;
  }

  // The paper says at once that it is over, and the server what comes of it.
  async stopMission(guestId) {
    const deal = this.audience.effects.missionOf(guestId);
    if (!deal) return;
    deal.isStopping = true;
    const { view, reply } = await this.messenger.send({ type: 'stop', deal: guestId });
    const { words } = this.audience.view.guest ?? {};
    this.take(view);
    if (reply.loss) {
      const differences = this.stock.apply(reply.loss);
      this.stock.showChanges(differences);
    }
    this.onDealsChanged();
    if (!view.evening) this.takeQueueAfterDeal(view, words); // in the evening they are all from tomorrow
  }

  async growDeal(guestId) {
    if (!this.payForDeal(guestId)) return;
    await this.tellBaker({ type: 'growDeal', deal: guestId });
    this.onDealsChanged();
  }

  // ---- the bakery. An answer that is still on its way can end the day, so the baker waits for it.
  get canVisitBaker() {
    return super.canVisitBaker && this.state !== 'sending';
  }

  async bakeBread(count) {
    const { bakery } = this.audience;
    if (!this.canVisitBaker || count < 1 || count > bakery.mostToBake(this.stock.amounts())) return;
    this.changeAtBaker(bakery.bake(count));
    await this.tellBaker({ type: 'bake', count });
  }

  // Until the server has answered, the bubble still asks for the same loaves.
  bakeForGuest() {
    if (this.purchases === 0) super.bakeForGuest();
  }

  async setAutomaticBaker(isAutomatic) {
    if (!this.canVisitBaker) return;
    this.audience.bakery.isAutomatic = isAutomatic;
    await this.tellBaker({ type: 'bakeAlone', isAutomatic });
  }

  async growBakery(part) {
    const { bakery } = this.audience;
    if (!this.canVisitBaker || !bakery.canBuy(part, this.stock.amounts())) return;
    this.changeAtBaker(bakery.buy(part));
    await this.tellBaker({ type: 'grow', part });
  }

  async cutWood(count) {
    const { yard } = this.audience;
    if (!this.canVisitBaker || count < 1 || count > yard.mostToCut(this.stock.amounts())) return;
    this.changeAtBaker(yard.cut(count));
    await this.tellBaker({ type: 'cut', count });
  }

  async growYard(part) {
    const { yard } = this.audience;
    if (!this.canVisitBaker || !yard.canBuy(part, this.stock.amounts())) return;
    this.changeAtBaker(yard.buy(part));
    await this.tellBaker({ type: 'growYard', part });
  }

  // The page has shown it already. With another amount of gold or bread the guest can say something else. When the king buys faster than
  // the server answers, only the last answer knows everything, and all the others would take back what he has bought since.
  async tellBaker(action) {
    const { words } = this.audience.view.guest ?? {};
    this.purchases += 1;
    const { view } = await this.messenger.send(action);
    this.purchases -= 1;
    if (this.purchases > 0) return;
    this.take(view);
    if (!view.evening) this.stock.changeTo(view.stock);
    this.onBakeryChanged();
    if (!view.evening) this.takeQueueAfterDeal(view, words);
  }

  takeQueueAfterDeal(view, wordsBefore) {
    this.setWaiting(view, { withFirst: this.state === 'reacting' });
    if (this.state === 'arriving') this.queue.stepForward();
    const saysSomethingElse = this.state === 'asking' && view.guest.words !== wordsBefore;
    if (saysSomethingElse) this.startAsking();
  }

  // ---- the evening and the night
  receiveLateGifts() {
    const { stock, view } = this;
    this.isEveningTold = true;
    this.take(view);
    this.today = view.evening.today;
    if (this.wasOpenedInEvening) {
      const changesOfEvening = view.evening.arrived.flatMap(({ change }) => this.changesOf(change));
      stock.hideChanges(changesOfEvening);
    }
    this.wasOpenedInEvening = false;
    stock.changeTo(view.stock);
  }

  hideDeal() {
    const { deal } = this.newsCards.current;
    const isPossible = this.state === 'news' && deal && !deal.isOnce;
    if (isPossible) this.messenger.send({ type: 'hide', deal: deal.id });
    super.hideDeal();
  }

  // The night begins at once. When the server needs longer, it is dark a bit longer.
  async prepareTomorrow() {
    this.newDay = null;
    this.newDay = await this.messenger.send({ type: 'sleep', release: GAME_RELEASE });
  }

  updateNight(delta) {
    this.nightLeft -= delta;
    if (this.nightLeft <= 0 && this.newDay) this.wakeUp();
  }

  wakeUp() {
    const { view, reply } = this.newDay;
    Object.assign(this, { newDay: null, isEveningTold: false });
    this.take(view);
    this.setWaiting(view, { withFirst: false });
    this.newsOfMorning = reply.morningNews;
    this.state = 'morning';
    this.startDay(view.day, view.morning, view.decisions);
    this.morningGoods = this.stock.changeTo(view.stock); // the joy of yesterday is smaller
    sound.breakDay();
  }

  // The server has invited everybody already.
  inviteLate() {}
}

// ---- the beginning. Null when this browser counts by itself.
let distantKingdom = null;

function makeMessengerLine() {
  const line = makeElement('p', 'messenger-line');
  line.setAttribute('role', 'status');
  document.querySelector('.stage').append(line);
  return (words) => {
    line.textContent = words && translated(words);
    line.classList.toggle('is-open', words !== '');
  };
}

// "gate" lets the player in, and it can ask him to sign in again.
async function openDistantKingdom(gate) {
  const tell = makeMessengerLine();
  const signIn = async () => {
    const who = await gate.pass({ isPlaying: true });
    if (who?.user) location.reload(); // it can be somebody else now, with another kingdom
  };
  const messenger = new Messenger({ tell, signIn });
  let opened = await messenger.open();
  while (opened.trouble) {
    const isNewWanted = await gate.askAboutOldKingdom(OLD_KINGDOM_WORDS, START_ANEW);
    if (isNewWanted) await messenger.send({ type: 'restart' });
    opened = await messenger.open();
  }
  const lookAgain = () => { if (!document.hidden) messenger.lookAgain(); };
  window.addEventListener('focus', lookAgain);
  document.addEventListener('visibilitychange', lookAgain);
  distantKingdom = { messenger, view: opened.view, album: opened.album };
}
