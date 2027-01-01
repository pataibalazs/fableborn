// The real Game of src/game.js in Node: it runs with its own clock and everything that draws or sounds does nothing. So a test can
// play with it, and compare it with the kingdom on the server.
import { readFileSync } from 'node:fs';
import { gameFile, loadGame } from '../load-game.mjs';

// Chance that can be repeated, and that can go back to an earlier moment.
export class Chance {
  constructor(seed) {
    this.state = seed;
    this.next = () => {
      this.state = (this.state * 1664525 + 1013904223) % 4294967296;
      return this.state / 4294967296;
    };
  }
}

// Something that is there for every drawing and does nothing. As a number it is 0, as a list it is empty.
const nothing = new Proxy(function () {}, { // eslint-disable-line func-names
  get: (target, key) => {
    if (key === Symbol.toPrimitive) return () => 0;
    if (key === Symbol.iterator) return function* none() {};
    if (key === 'length') return 0;
    return nothing;
  },
  set: () => true, apply: () => nothing, construct: () => nothing, has: () => true,
});

const ONLY_FOR_THE_EYES = ['src/visitors.js', 'src/hen.js', 'src/lasting/parrot.js']; // their chance decides nothing
const DRAWINGS = ['buildRoomFor', 'buildSeatLayers', 'buildCeilingLayer', 'personSprite', 'drawShadow', 'forgetDrawings'];
const WITHOUT_DRAWINGS = `
  ${DRAWINGS.map((name) => `if (typeof ${name} === 'function') ${name} = () => nothing;`).join('\n')}
  figureOf = () => ({ front: 8, back: 8, height: 25 });
  isBetterHall = () => false;
  const doNothing = () => {};
  Object.assign(Town.prototype, { plan: doNothing, update: doNothing, build: doNothing });
  Object.defineProperty(Town.prototype, 'isGrowing', { get: () => false });
  Object.assign(Lasting.prototype, { renew: doNothing, furnish: doNothing, update: doNothing, showNightSky: doNothing });
  Hen.prototype.update = doNothing;
  Object.assign(Game.prototype, { buildRoom: () => ({ levels: {} }), showDay: doNothing });`;

const QUIET_PARTS = `
  class QuietStock {
    constructor(amounts = Object.fromEntries(STOCK_ITEMS.map(({ key, amount }) => [key, amount]))) { this.now = { ...amounts }; }
    amounts() { return { ...this.now }; }
    amountOf(key) { return this.now[key]; }
    apply(change = {}) { return this.changeTo(amountsAfter(this.now, change)); }
    changeTo(after) {
      const keys = Object.keys(this.now).filter((key) => after[key] !== this.now[key]);
      const differences = keys.map((key) => ({ key, difference: after[key] - this.now[key] }));
      this.now = { ...after };
      return differences;
    }
    hideChanges() {} showChanges() {} showEverything() {}
  }
  class QuietBubble {
    constructor() { Object.assign(this, { root: nothing, hasMore: false, isCounting: false, isWhole: true, count: null, said: [] }); }
    askHowMany(sells, most) { this.isCounting = true; this.most = most; }
    ask(visitor) { this.isCounting = false; this.asked = visitor.request; }
    reply(accepted, delay, promise, guess) { this.replied = { accepted, promise, guess }; }
    showChoice(choice) { this.choice = choice; }
    askNext(words, answers) { this.next = { words, answers }; }
    pointAtReason() {} pointAtCount() {} sayMore() {} sayRiddle() {} close() {} update() {} goOn() {}
    resized(change) { change(); }
  }
  class QuietCards {
    open(day, cards) { Object.assign(this, { cards, isLast: true, current: { changes: [] } }); }
    close() {} update() {} showNext() {}
  }
  class QuietSummary {
    constructor() { this.sky = nothing; }
    open(day, results, guests, news) { this.told = { day, results, guests, news }; }
    update() {} close() {} showSky() {}
  }
  const quietThing = { update() {}, open() {}, close() {}, carry() {}, finish() {}, isBusy: false, show() {} };
  var makeGame = (audience, options = {}) => new Game(nothing, {
    bubble: new QuietBubble(), stock: new QuietStock(options.saved?.stock), goods: quietThing, newsCards: new QuietCards(), summary: new QuietSummary(), dayView: quietThing, audience, ...options,
  });
  // Lets the time pass until the king is needed.
  var goOn = (game, wanted = ['asking', 'summary']) => {
    for (let i = 0; i < 4000 && !wanted.includes(game.state); i += 1) {
      game.update(0.1);
      if (game.state === 'announcing') game.goOn();
      if (game.state === 'reacting' && game.reactionLeft === Infinity) game.hurry();
      if (game.state === 'news') game.skipNews();
    }
    if (!wanted.includes(game.state)) throw new Error('the game stands still while ' + game.state);
    return game.state;
  };
  var doInGame = (game, action) => {
    if (action.type === 'answer') {
      if (action.isConfirmed) game.onConflict = (conflict, signAnyway) => signAnyway();
      game.answer(action.accepted);
    }
    if (action.type === 'third') game.answerThird();
    if (action.type === 'guess') game.guess(action.index);
    if (action.type === 'stop') game.stopMission(action.deal);
    if (action.type === 'sleep') game.goToSleep();
    if (action.type === 'buy') {
      game.answer(true);
      game.bubble.count = action.count;
      game.answer(true);
    }
  };`;

// Returns a function that runs code among the game's names; makeGame(), goOn() and doInGame() are there as well.
export function loadQuietGame(chance, { more = [] } = {}) {
  const readQuiet = (address) => readFileSync(gameFile(address), 'utf8').replaceAll('Math.random()', '0.5');
  const replace = new Map(ONLY_FOR_THE_EYES.map((address) => [address, readQuiet(address)]));
  const document = { createElement: () => nothing, addEventListener() {}, getElementById: () => nothing, querySelector: () => nothing, body: nothing, documentElement: nothing };
  const matchMedia = () => ({ matches: true, addEventListener() {} });
  const window = { matchMedia, addEventListener() {} };
  const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  const world = { chance, nothing, document, window, matchMedia, localStorage, Image: function Image() { return nothing; } };
  const before = 'Math.random = () => chance.next(); var sound = nothing; var BACKGROUND = {};';
  const run = loadGame({ last: 'src/deals/outcome-pictures.js', without: ['src/day-plan.js', 'src/sound.js'], more, replace, world, before });
  run(WITHOUT_DRAWINGS);
  run(QUIET_PARTS);
  return run;
}

const saveScript = readFileSync(gameFile('src/save.js'), 'utf8');
const [, release] = saveScript.match(/GAME_RELEASE = (\d+)/);
export const GAME_RELEASE = Number(release); // a page says before every night how new it is

// A king who does a bit of everything. Decides only by what the browser is told, see view() in lib/kingdom/server-kingdom.js.
export function chooseAction({ guest, deals }, roll) {
  const running = deals.filter(({ isStopping }) => !isStopping);
  if (running.length > 0 && roll() < 0.02) return { type: 'stop', deal: running[0].id };
  if (!guest) return { type: 'sleep', release: GAME_RELEASE };
  if (guest.questions) {
    return { type: 'guess', index: Math.floor(roll() * guest.questions.answers.length) };
  }
  if (guest.third && roll() < 0.4) return { type: 'third' };
  const { canAccept, canRefuse } = guest.choice;
  const wantsYes = !canRefuse || (canAccept && roll() < 0.75);
  if (!wantsYes || !guest.sells) return { type: 'answer', accepted: wantsYes, isConfirmed: true };
  const { most } = guest.sells;
  if (most === 0) return { type: 'answer', accepted: false, isConfirmed: true };
  const count = 1 + Math.floor(roll() * Math.min(30, most));
  return { type: 'buy', count };
}
