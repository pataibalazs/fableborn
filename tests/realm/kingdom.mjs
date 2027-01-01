// A kingdom without its pictures: the guests, the amounts and the nights as in game.js and visitors.js. For the tests.
import { createRequire } from 'node:module';
import { loadGame, WITH_BOTH_PLACES } from '../load-game.mjs';

const require = createRequire(import.meta.url);
const { withUsefulPieces } = require('../../tools/balance/realm.js');

const QUEUE_LENGTH = 6;
const NO_SOUND = ['src/sound.js'];

// Chance that can be repeated.
export function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

// "after" is {} for a new kingdom without a lumber yard and a bakery.
export function loadRules(seed = 1, { after = WITH_BOTH_PLACES } = {}) {
  const run = loadGame({ last: 'src/save.js', without: ['src/day-plan.js', ...NO_SOUND], world: { chance: seededRandom(seed) }, before: 'Math.random = chance;', after });
  return run;
}

// What an evening brings by itself, whatever the guests do: the tax, the bread and the new people. Without it the rest can be compared.
// "bakery" is the one from before the evening, a new one when nobody says.
export function withoutRealm(run, before, after, bakery = run('new Bakery()')) {
  const rest = { ...after };
  const plan = bakery.planFor(before);
  run('giftsOfRealm')(before, plan).forEach(({ change }) => Object.entries(change).forEach(([key, amount]) => { rest[key] -= amount; }));
  return rest;
}

export class TestKingdom {
  constructor({ seed = 1, amounts, day = 1, run = loadRules(seed) }) {
    this.run = run;
    this.rules = run(`({
      partsOfAnswer, amountsAfter, amountsOfMorning, changeOfAnswer, missingGoodFor, moodOf, realmVisitorsAfter, readyRequest, countOfLeaving, isOfTheRealm, withPieces, mostPiecesOf,
    })`);
    this.random = seededRandom(seed + 77);
    this.audience = run('new Audience()');
    this.amounts = { gold: 50, bread: 40, wood: 20, people: 10, happiness: 50, ...amounts };
    this.day = day;
    this.queue = [];
    while (this.queue.length < QUEUE_LENGTH) this.callNext();
  }

  callNext() {
    const present = this.queue.map(({ name }) => name);
    const request = this.audience.next(present);
    this.queue.push(request);
  }

  // decide(request, { amounts, canAccept, canRefuse }) returns true for a yes. Returns everybody who was there.
  playDay(decide) {
    const { audience, rules } = this;
    const count = audience.countOf(this.day);
    const seen = [];
    for (let decisions = 1; decisions <= count; decisions += 1) {
      const { amounts } = this;
      const asked = audience.readyRequest(this.queue[0], this.day, amounts);
      const request = withUsefulPieces(rules, asked, amounts);
      const canAccept = !rules.missingGoodFor(request.change, amounts);
      const canRefuse = !request.isForced;
      const wanted = decide(request, { amounts, canAccept, canRefuse });
      const accepted = canRefuse ? wanted && canAccept : true;
      const role = audience.roleOf(request.id);
      const change = rules.changeOfAnswer(request, accepted, role, amounts);
      const { now, later } = rules.partsOfAnswer(request, accepted, change);
      this.amounts = rules.amountsAfter(amounts, now);
      audience.effects.begin(request.id, later);
      if (accepted) audience.begin(request, this.day);
      audience.beginMagic(request, accepted);
      audience.record(request, this.day, accepted, decisions);
      const [, ...waiting] = this.queue;
      this.queue = audience.callCollector(waiting, count - decisions, this.day, this.amounts);
      seen.push({ request, accepted, canAccept, canRefuse, role, before: amounts, after: this.amounts, later });
      this.callNext();
    }
    this.amounts = audience.endDay(this.day, this.amounts);
    return seen;
  }

  // Everything is written down and read again, as after closing the page.
  reopen() {
    const { run, day, amounts } = this;
    const fleet = { ships: [], levels: { sails: 0, hold: 0, chest: 0 }, hasMaster: false, gold: 0, worms: 0, wormDay: 0 };
    const people = run('packAudience')(this.audience, this.queue);
    const kingdom = { version: run('SAVE_VERSION'), happinessScale: 100, savedAt: 1, day, decisions: 0, stock: amounts, morning: amounts, known: [], shown: [], ...people, fleet, paid: { kitchen: 0, forest: 0, inn: 0 } };
    const text = JSON.stringify(kingdom);
    const saved = JSON.parse(text);
    if (!run('isKingdom')(saved)) throw new Error('the save is not accepted');
    this.audience = run('new Audience()');
    run('unpackAudience')(this.audience, saved);
    this.amounts = run('withHappiness')(saved).stock;
    this.queue = [];
    while (this.queue.length < QUEUE_LENGTH) this.callNext();
  }

  sleep() {
    const { audience, rules } = this;
    const evening = this.amounts;
    const visitors = [...rules.realmVisitorsAfter(evening), ...audience.effects.angryOwnersOfTomorrow(), ...audience.effects.minersOfTomorrow(), ...audience.effects.envoysOfTomorrow(audience.places)];
    this.queue = audience.prepareDay(visitors, this.queue, this.day + 1);
    this.amounts = rules.amountsOfMorning(evening, audience.bakery.hunger);
    audience.storybook.takeNews();
    this.day += 1;
  }
}

const SMALL_DEBT = 40; // gold

// A deal that never ends and brings nothing.
function onlyCosts(mission) {
  if (!mission?.isOpen) return false;
  const amounts = Object.values(mission.everyEvening);
  return amounts.length > 0 && amounts.every((amount) => amount < 0);
}

// Borrows only small sums, never bread or wood, and gives the angry villagers what they want.
export function sensibleKing(request, { amounts, canAccept }) {
  const costsForEver = onlyCosts(request.mission);
  if (request.isIll || costsForEver) return false; // a fifth of the people would die, or the king would pay for ever
  if (request.id === 'angry-villagers') return true;
  const { gold = 0, bread = 0, wood = 0, happiness = 0 } = request.change ?? {};
  const everyEvening = request.mission?.everyEvening?.happiness ?? 0;
  if (Math.min(happiness, everyEvening) < 0 && amounts.happiness < 50) return false; // not while the people are unhappy anyway
  const isGoldFine = gold >= 0 || amounts.gold + gold >= 0 || -gold <= SMALL_DEBT;
  const isBreadFine = bread >= 0 || amounts.bread + bread >= 0;
  const isWoodFine = wood >= 0 || amounts.wood + wood >= 0;
  return canAccept && isGoldFine && isBreadFine && isWoodFine;
}
export const alwaysYes = () => true;
export const alwaysNo = () => false;
