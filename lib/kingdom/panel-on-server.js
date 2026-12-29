// The admin panel on the server: what it does to a kingdom is what src/panel/kingdom.js does in a game without a server, only without a
// hall. The browser sends the names of the changes, and nothing but the ones in PANEL_COMMANDS is done. See lib/panel.mjs.
const isYesOrNo = (value) => typeof value === 'boolean';

// Every command checks what comes along before it changes anything.
const PANEL_COMMANDS = {
  setGood(panel, key, amount) {
    const isKnown = STOCK_ITEMS.some((item) => item.key === key);
    refuseUnless(isKnown, 'There is no such good');
    const { least, most } = panelLimitsOf(key);
    refuseUnless(wholeNumber(amount, least, most), 'No such amount');
    panel.setGood(key, amount);
  },
  setDay(panel, day) {
    refuseUnless(wholeNumber(day, 1, PANEL_LIMITS.day), 'No such day');
    panel.setDay(day);
  },
  switchThing(panel, guest, visit, isOn) {
    const visits = panel.guests.get(guest)?.visits.length ?? 0;
    refuseUnless(wholeNumber(visit, 1, visits) && isYesOrNo(isOn), 'There is no such thing');
    panel.switchThing({ guest, visit }, isOn);
  },
  setFace(panel, id, isMet) {
    refuseUnless(album.ids.has(id) && isYesOrNo(isMet), 'There is no such face');
    panel.setFace(id, isMet);
  },
  setSeal(panel, id, isGiven) {
    const isKnown = ROYAL_SEALS.some((seal) => seal.id === id);
    refuseUnless(isKnown && isYesOrNo(isGiven), 'There is no such seal');
    panel.setSeal(id, isGiven);
  },
  callNext(panel, id, index) {
    const visits = panel.guests.get(id)?.visits.length ?? 0;
    refuseUnless(wholeNumber(index, 0, visits - 1), 'There is no such visit');
    refuseUnless(panel.whyNotNext(id, index) === '', 'This guest cannot come next');
    panel.callNext(id, index);
  },
};

// The queue of src/visitors.js, as far as the panel knows it.
class QuietQueue {
  constructor(kingdom) {
    this.kingdom = kingdom;
    this.visitors = kingdom.queue.map((request) => ({ request }));
    this.leaving = [];
  }

  get first() {
    return this.visitors[0];
  }

  get guestsLeft() {
    return Math.max(0, this.kingdom.guestsToday - this.kingdom.decisions);
  }

  everyone() {
    return this.visitors;
  }

  sendHome() {}

  stepForward() {}
}

class ServerPanel extends PanelKingdom {
  constructor(kingdom) {
    const hall = { day: kingdom.day, state: 'asking', queue: new QuietQueue(kingdom), showDay() {} };
    super({ game: hall, places: null, audience: kingdom.audience, stockBar: null });
    this.kingdom = kingdom;
  }

  get isEvening() {
    return this.kingdom.isEvening;
  }

  amounts() {
    return this.kingdom.stock;
  }

  setGood(key, amount) {
    this.kingdom.stock = { ...this.kingdom.stock, [key]: amount };
  }

  setDay(day) {
    super.setDay(day);
    this.kingdom.day = day;
  }

  newVisitor(id) {
    return { request: this.requestOf(id) };
  }

  // commands: [[name, ...values]]. When one of them is refused nothing of this kingdom is kept.
  run(commands) {
    commands.forEach(([name, ...values]) => {
      const isKnown = Object.hasOwn(PANEL_COMMANDS, name);
      refuseUnless(isKnown, 'There is no such change');
      PANEL_COMMANDS[name](this, ...values);
    });
    this.refreshWaiting();
    this.kingdom.queue = this.game.queue.visitors.map(({ request }) => request);
    this.kingdom.panelChanges += 1;
    this.kingdom.beginAsking();
  }

  // What the window shows; src/panel/distant-kingdom.js reads it.
  view() {
    const { day, stock, panelChanges } = this.kingdom;
    const { name, words } = this.nextRequest;
    const history = [...this.planner.history.keys()];
    const yesCounts = history.map((id) => [id, this.yesCountOf(id)]).filter(([, count]) => count > 0);
    const nextVisits = history.map((id) => [id, this.nextVisitOf(id)]).filter(([, index]) => index > 0);
    return {
      day, stock, panelChanges, speaker: this.speaker?.id ?? null, next: { name, words, isTomorrow: this.isNextTomorrow },
      yesCounts: Object.fromEntries(yesCounts), nextVisits: Object.fromEntries(nextVisits),
    };
  }
}
