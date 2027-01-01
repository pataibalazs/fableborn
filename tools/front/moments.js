// Runs inside the opened game, for pictures.mjs. It sets up a moment with the game's own state, through the admin panel's
// PanelKingdom, so a picture always shows what a player could really see.
const FrontMoments = {
  kingdom: null,

  // The clock of the game, faster than on the screen.
  step(seconds) {
    const delta = 1 / 20;
    const count = Math.round(seconds / delta);
    for (let i = 0; i < count; i += 1) places.update(delta);
  },

  stepUntil(isReached, limit = 120) {
    for (let seconds = 0; seconds < limit; seconds += 0.25) {
      if (isReached()) return;
      if (game.state === 'news') game.skipNews(); // the film shows the results
      this.step(0.25);
    }
    throw new Error(`The game stayed in the state ${game.state}`);
  },

  // yeses: guest id -> how often the king has said yes
  begin({ day = 1, stock = {}, yeses = {} }) {
    this.kingdom = new PanelKingdom({ game, places, audience, stockBar });
    const { kingdom } = this;
    kingdom.change(() => {
      kingdom.setDay(day);
      Object.entries(stock).forEach(([key, amount]) => { if (this.hasGood(key)) kingdom.setGood(key, amount); });
      Object.entries(yeses).forEach(([id, count]) => kingdom.setYesCount(id, count));
    });
    const { bakery, yard } = audience; // both are open, as in every town of this age
    Object.assign(bakery, { isOpen: true, bought: { oven: 1, worker: 1, shelf: 1 } });
    yard.isOpen = true;
    kingdom.showChanges();
    game.startDay(day, stockBar.amounts(), 0); // the hall as it is on the morning after
    game.room = game.nextRoom ?? game.room;
    game.nextRoom = null;
    this.quiet();
  },

  hasGood(key) {
    return STOCK_ITEMS.some((item) => item.key === key);
  },

  // Nothing pops up over a picture.
  quiet() {
    places.messages = [];
    places.toast.classList.remove('is-open');
    document.querySelectorAll('.stock-change').forEach((badge) => badge.remove());
  },

  // The first of the guests stands before the king and has said everything, the others wait. Who has no place in the queue yet
  // comes later on the same day.
  hall(guests) {
    const { kingdom } = this;
    const { queue } = game;
    guests.forEach(({ id, visit = 0 }) => kingdom.prepareVisit(id, visit));
    const others = queue.visitors.filter(({ request }) => !guests.some(({ id }) => id === request.id));
    const placesInQueue = queue.visitors.length;
    const chosen = guests.slice(0, placesInQueue).map(({ id }) => kingdom.newVisitor(id));
    this.sendLater(guests.slice(placesInQueue));
    queue.leaving = [];
    queue.visitors = [...chosen, ...others].slice(0, placesInQueue);
    const spots = queue.places();
    queue.visitors.forEach((visitor, i) => Object.assign(visitor, { x: spots[i].x, y: spots[i].y ?? visitor.y, path: [] }));
    queue.stepForward();
    game.lasting.sendVisitorsAway();
    game.state = 'arriving';
    this.stepUntil(() => game.state === 'asking');
    this.step(3);
    game.finishTalk();
    while (game.bubble.hasMore) { // the picture shows the two answers
      game.goOn();
      this.step(1);
      game.finishTalk();
    }
    this.quiet();
  },

  sendLater(guests) {
    const requests = guests.map(({ id }) => this.kingdom.requestOf(id));
    const usualNext = audience.next.bind(audience);
    audience.next = (present) => requests.shift() ?? usualNext(present);
  },

  // Plays the whole day: yes and no in turn, then the evening with its real numbers and news.
  evening(answers) {
    let given = 0;
    while (game.state !== 'summary') {
      this.stepUntil(() => game.state === 'asking' || game.state === 'summary');
      if (game.state === 'summary') break;
      const isYes = answers[given % answers.length];
      const { request } = game.queue.first;
      if (isGuessing(request)) game.guess(0); // he has three answers and no yes
      else game.answer(isYes);
      given += 1;
      this.step(0.5);
    }
    this.step(6);
    this.quiet();
  },
};
