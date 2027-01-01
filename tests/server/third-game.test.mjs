// What is new in 3.0 on the server: cutting wood, a better yard, larger deals, and kingdoms of 2.0 that go on.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadRules } from '../../lib/kingdom/rules.mjs';

const rules = loadRules();
const NOW = Date.parse('2027-01-10T12:00:00Z');
const seed = 'c'.repeat(64);
const today = { date: '2027-01-10', guests: null };
const RICH = { gold: 900, bread: 300, wood: 300, people: 250, happiness: 60 };

const begin = () => rules.begin({ seed, today, now: NOW }).state;
const play = (state, action) => rules.play({ state, seed, turn: 1, action, today, now: NOW });
const look = (state) => rules.look({ state, seed, turn: 1, today, now: NOW });
const isRefused = (state, action) => assert.throws(() => play(state, action), rules.RefusedAction, JSON.stringify(action));

// A kingdom of today with both places open.
function richKingdom({ deals = [], ...others } = {}) {
  const state = begin();
  const running = deals.map((id) => JSON.parse(rules.run(`JSON.stringify({ id: '${id}', ...effectOfMission(missionOf('${id}')) })`)));
  return { ...state, day: 9, stock: { ...RICH }, morning: { ...RICH }, yard: { ...state.yard, isOpen: true }, bakery: { ...state.bakery, isOpen: true }, effects: { ...state.effects, running }, ...others };
}

test('a new kingdom has neither a yard nor a bakery', () => {
  const state = begin();
  const { view } = look(state);
  assert.deepEqual([view.yard.isOpen, view.bakery.isOpen], [false, false]);
  isRefused(state, { type: 'cut', count: 1 });
  isRefused(state, { type: 'bake', count: 1 });
  isRefused(state, { type: 'growYard', part: 'axe' });
});

test('wood is cut for gold, but only so much as the yard can cut in a day', () => {
  const state = richKingdom();
  const cut = play(state, { type: 'cut', count: 6 });
  assert.deepEqual([cut.state.stock.gold, cut.state.stock.wood, cut.view.yard.cutToday], [894, 306, 6]);
  isRefused(cut.state, { type: 'cut', count: 5 });
  [0, -3, 2.5, '4', null].forEach((count) => isRefused(state, { type: 'cut', count }));
  assert.equal(play(cut.state, { type: 'cut', count: 4 }).state.yard.cutToday, 10);
});

test('the yard grows for gold and wood, and only by what there is', () => {
  const state = richKingdom();
  const grown = play(state, { type: 'growYard', part: 'axe' });
  assert.deepEqual([grown.state.stock.gold, grown.state.stock.wood, grown.state.yard.bought.axe], [820, 280, 1]);
  ['constructor', 'oven', ''].forEach((part) => isRefused(state, { type: 'growYard', part }));
  isRefused({ ...state, stock: { ...RICH, wood: 19 } }, { type: 'growYard', part: 'axe' });
});

test('a deal grows for gold and wood when the town is large enough', () => {
  const state = richKingdom({ deals: ['shady-sid', 'doctor-downside'] });
  const grown = play(state, { type: 'growDeal', deal: 'shady-sid' });
  assert.deepEqual([grown.state.stock.gold, grown.state.stock.wood], [800, 250]);
  const deal = grown.view.deals.find(({ id }) => id === 'shady-sid');
  assert.deepEqual([deal.level, deal.works], [2, 2]);
  isRefused(grown.state, { type: 'growDeal', deal: 'shady-sid' });
  isRefused(state, { type: 'growDeal', deal: 'doctor-downside' });
  isRefused(state, { type: 'growDeal', deal: 'telon-pusk' });
  isRefused({ ...state, stock: { ...RICH, people: 199 } }, { type: 'growDeal', deal: 'shady-sid' });
});

test('after the last guest nobody works any more', () => {
  const state = richKingdom({ deals: ['shady-sid'], day: 1, decisions: 7 });
  [{ type: 'cut', count: 1 }, { type: 'growYard', part: 'axe' }, { type: 'growDeal', deal: 'shady-sid' }].forEach((action) => isRefused(state, action));
});

// ---- kingdoms of 2.0
function kingdomOfSecondGame({ day = 30, people = 1200, deals = ['shady-sid'] } = {}) {
  const { yard, founders, ...state } = richKingdom({ deals, day });
  const { isOpen, ...bakery } = state.bakery;
  const running = state.effects.running.map(({ level, works, goldShare, ...deal }) => ({ ...deal, factor: 1.7, left: {}, cost: { gold: 25, happiness: -2 }, lived: 6 }));
  const stock = { ...state.stock, people };
  return { ...state, stock, bakery: { ...bakery, bought: { oven: 2, worker: 1, shelf: 0 } }, effects: { ...state.effects, running }, tribute: { isNoticed: true, isPaying: true, askedDay: 20, paid: 300 } };
}

test('a kingdom of 2.0 keeps its bakery and is asked for a yard, and its deals have the level that the town can fill', () => {
  const { state, view } = look(kingdomOfSecondGame());
  assert.deepEqual([state.bakery.isOpen, state.bakery.bought, state.yard.isOpen], [true, { oven: 2, worker: 1, shelf: 0 }, false]);
  const [deal] = state.effects.running;
  assert.deepEqual([deal.level, deal.factor, deal.left, deal.cost, deal.lived], [3, undefined, {}, { gold: 20, happiness: -3 }, 6]);
  assert.equal(view.queue.some(({ id }) => id.startsWith('founder-')), false);
  assert.deepEqual(state.founders.yard, { refused: 0, day: 31 }, 'the woodcutter comes tomorrow');
  assert.deepEqual(look(state).state, state, 'and only once');
});

test('whoever still pays the Great Kingdom is asked again, in the rhythm that he knows', () => {
  const { state } = look(kingdomOfSecondGame());
  const { tribute } = state;
  assert.deepEqual([tribute.isPaying, tribute.isWar, tribute.askedDay, tribute.paid], [true, false, 20, 300]);
  assert.equal(rules.run('isEnvoyDue')(tribute, state.stock, 27), true);
});

test('a kingdom of 2.0 on its very first day has its bakery, and the woodcutter still comes', () => {
  const { state } = look(kingdomOfSecondGame({ day: 1, people: 15, deals: [] }));
  assert.deepEqual([state.bakery.isOpen, state.yard.isOpen], [true, false]);
  const { founders } = state;
  assert.equal(founders.yard.refused, 0);
});

test('what 3.0 gave without a question is taken back, and the two founders come and ask', () => {
  const state = begin();
  const unasked = { ...state, day: 36, stock: { ...RICH, people: 613, wood: -7 }, yard: { ...state.yard, isOpen: true }, bakery: { ...state.bakery, isOpen: true, ownBakers: 613 } };
  const { state: repaired } = look(unasked);
  assert.deepEqual([repaired.yard.isOpen, repaired.bakery.isOpen, repaired.stock.wood], [false, false, 0]);
  assert.deepEqual([repaired.founders.yard.day, repaired.founders.bakery.day], [37, 38]);
  assert.deepEqual(look(repaired).state, repaired, 'and only once');
  const larger = { ...unasked, yard: { ...unasked.yard, bought: { ...unasked.yard.bought, axe: 1 } }, bakery: { ...unasked.bakery, bought: { oven: 1, worker: 0, shelf: 0 } } };
  const { state: kept } = look(larger);
  assert.deepEqual([kept.yard.isOpen, kept.bakery.isOpen, kept.bakery.ownBakers], [true, true, 0], 'what he has made larger stays');
});
