// Plays real kingdoms without a page: the game's own guests, amounts and way of saving, and a clock that is moved by
// hand. The player is as greedy as the game allows. The ranking must believe every save of it.
import { createRequire } from 'node:module';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const { loadGame } = require('../../tools/balance/load-game.js');

// Debts, taxes and happiness, in games that have them (src/realm-rules.js).
const REALM_NAMES = '{ readyRequest, missingGoodFor, changeOfAnswer, amountsOfMorning, realmVisitorsAfter }';
const SECOND = 1000;
// The judge only looks at the closed ranking of the first game. The taxes of the bakery and everything of 3.0 came later, so nobody there
// has them. The numbers of the judge are those of 2.0, the last game that they were written for.
const GOLD_OF_JUDGED_DEALS = { 'telon-pusk': 15, 'shady-sid': 30, 'zark-muckerberg': 15, 'cole-digwell': 25, 'sven-sweatson': 5, 'baron-bubbles': 5 };
const LAST_JUDGED_GAME = `{
  TAX_STEPS.splice(0, TAX_STEPS.length, { to: Infinity, gold: 50 });
  STOCK_LIMITS.gold = -200;
  offerOfCollector = () => ({ change: { gold: 200, happiness: -12 }, changeIfRefused: { happiness: 1 } });
  Object.values(FOUNDERS).forEach((founder) => { founder.first = 99999; });
  Object.entries(${JSON.stringify(GOLD_OF_JUDGED_DEALS)}).forEach(([id, gold]) => { MISSIONS[id].everyEvening.gold = gold; });
  ['shady-sid', 'zark-muckerberg'].forEach((id) => { TODAYS_CAST.get(id).visits.forEach(({ change }) => { delete change.gold; }); });
  ENVOYS.forEach((envoy) => { envoy.stays = false; });
  ENVOY_RULES.chance = 0.25;
}`;

export function openGame(seed) {
  const game = loadGame();
  vm.runInContext(LAST_JUDGED_GAME, game.sandbox);
  game.useSeed(seed);
  Object.assign(game, vm.runInContext('({ packAudience, unpackAudience, OldPlaces, SAVE_VERSION })', game.sandbox));
  game.realm = vm.runInContext(`typeof DEBT_RULES === 'undefined' ? null : (${REALM_NAMES})`, game.sandbox);
  game.withHappiness = vm.runInContext("typeof withHappiness === 'undefined' ? (saved) => saved : withHappiness", game.sandbox);
  return game;
}

export class HonestPlayer {
  // luck: the share of the best result with the answers; pause: seconds before every answer;
  // night: seconds from the last answer of a day to the next morning;
  // happiest: the people are as happy as they can be on every evening, whatever the king has said
  constructor(game, { now, luck = 1, pause = 3, says = () => true, night = 0, happiest = null }) {
    Object.assign(this, { game, now, luck, pause, says, night, happiest });
    this.stock = new game.StockBar(game.silent);
    this.audience = new game.Audience();
    this.oldPlaces = new game.OldPlaces(null);
    this.queue = game.QUEUE_PLACES.map(() => null);
    this.queue.forEach((_, i) => { this.queue[i] = this.audience.next(this.namesBefore(i)); });
    this.day = 1;
    this.decisions = 0;
    this.morning = this.stock.amounts();
  }

  // Goes on with a kingdom that was saved before, also in an older version of the game (as in main.js).
  static goOn(game, saved, values) {
    const kingdom = game.withHappiness(saved);
    const player = new HonestPlayer(game, values);
    const { stock, audience } = player;
    const { day, decisions, morning } = kingdom;
    stock.changeTo({ happiness: 50, ...kingdom.stock });
    const oldPlaces = new game.OldPlaces(kingdom);
    const restOfHarbour = oldPlaces.takeRest();
    stock.apply(restOfHarbour);
    game.unpackAudience(audience, kingdom);
    player.queue = game.QUEUE_PLACES.map(() => null);
    player.queue.forEach((_, i) => { player.queue[i] = audience.next(player.namesBefore(i)); });
    Object.assign(player, { day, decisions, morning, oldPlaces });
    return player;
  }

  namesBefore(count) {
    const present = this.queue.slice(0, count);
    return present.map(({ name }) => name);
  }

  // The game stands open.
  pass(seconds) {
    this.now += seconds * SECOND;
  }

  // The game is closed.
  stayAway(seconds) {
    this.now += seconds * SECOND;
  }

  answerOne() {
    this.pass(this.pause);
    const [waiting, ...others] = this.queue;
    const request = this.readRequest(waiting);
    const accepted = this.decideOn(request);
    const change = this.changeOf(request, accepted);
    this.applyAnswer(request, accepted, change);
    this.decisions += 1;
    this.audience.record(request, this.day, accepted, this.decisions);
    const stillToday = this.audience.countOf(this.day) - this.decisions;
    const coming = this.audience.callCollector(others, stillToday, this.day, this.stock.amounts());
    const present = [waiting, ...coming].map(({ name }) => name);
    this.queue = [...coming, this.audience.next(present)];
  }

  // Some guests bring a part of it later, in games that have it (src/quests/effects.js).
  applyAnswer(request, accepted, change) {
    const { game: { partsOfAnswer }, stock, audience } = this;
    if (!partsOfAnswer) {
      stock.apply(change);
      return;
    }
    const { now, later } = partsOfAnswer(request, accepted, change);
    stock.apply(now);
    audience.effects.begin(request.id, later);
    if (accepted && audience.begin) audience.begin(request, this.day); // luck and the wedding
  }

  receiveLateGifts() {
    const { stock, audience, day, happiest } = this;
    if (!audience.endDay) return;
    if (happiest !== null) stock.changeTo({ ...stock.amounts(), happiness: happiest });
    const amounts = stock.amounts();
    const afterGifts = audience.endDay(day, amounts);
    stock.changeTo(afterGifts);
  }

  // Whoever belongs to a trap or a quest gets his words and his price from his story (src/late).
  readRequest(request) {
    const { game: { realm }, audience } = this;
    const amounts = this.stock.amounts();
    if (audience.late) return audience.readyRequest(request, this.day, amounts);
    return realm ? realm.readyRequest(request, this.day, amounts) : request;
  }

  // As in game.js: the king cannot pay more than he can borrow, and sometimes he cannot refuse the tax collector.
  decideOn(request) {
    const { realm, random } = this.game;
    const wanted = this.says(request, random);
    if (!realm) return wanted;
    const amounts = this.stock.amounts();
    const canAccept = !realm.missingGoodFor(request.change, amounts);
    return request.isForced || (wanted && canAccept);
  }

  changeOf(request, accepted) {
    const { realm } = this.game;
    if (!realm) return accepted ? request.change : request.changeIfRefused;
    const role = this.audience.roleOf(request.id);
    const amounts = this.stock.amounts();
    return realm.changeOfAnswer(request, accepted, role, amounts);
  }

  // The debts and the mood of the evening bring visitors, and some people leave.
  sleep() {
    const { game: { realm }, audience, stock } = this;
    this.pass(this.night);
    const evening = stock.amounts();
    if (realm) {
      const envoys = audience.effects?.envoysOfTomorrow?.() ?? []; // whom Al Liance brings
      const angryOwners = audience.effects?.angryOwnersOfTomorrow?.() ?? []; // whose deals had to stop for others
      const miners = audience.effects?.minersOfTomorrow?.() ?? []; // whose mine has fallen in
      const visitors = [...realm.realmVisitorsAfter(evening), ...angryOwners, ...miners, ...envoys];
      const count = audience.countOf(this.day + 1);
      const ofTomorrow = this.queue.slice(0, count);
      const later = this.queue.slice(count);
      const tomorrow = this.day + 1;
      const coming = audience.late // then it is also decided who comes because of a trap or a quest
        ? audience.prepareDay(visitors, ofTomorrow, tomorrow)
        : audience.makeRoomFor(visitors, ofTomorrow, tomorrow);
      this.queue = [...coming, ...later];
    }
    audience.storybook.takeNews();
    this.day += 1;
    this.decisions = 0;
    if (realm) stock.changeTo(realm.amountsOfMorning(evening));
    else stock.apply(audience.morningGifts);
    this.morning = stock.amounts();
  }

  playDay() {
    const wanted = this.audience.countOf(this.day);
    while (this.decisions < wanted) this.answerOne();
    this.receiveLateGifts();
    this.sleep();
  }

  // Exactly what the browser would send, also through JSON.
  save() {
    const { game, day, decisions, morning, stock, audience, queue, oldPlaces } = this;
    const kingdom = {
      version: game.SAVE_VERSION, savedAt: this.now, day, decisions, morning, stock: stock.amounts(), ...game.packAudience(audience, queue), ...oldPlaces.pack(),
    };
    const text = JSON.stringify(kingdom);
    return JSON.parse(text);
  }
}
