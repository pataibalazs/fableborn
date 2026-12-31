// What the server tells the page so that the king has less to do: the bread that is missing for a yes, the news of the morning also
// after loading again, and which pages of the album are read.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadRules } from '../../lib/kingdom/rules.mjs';
import { Chance, chooseAction } from './quiet-game.mjs';

const NOW = Date.parse('2027-01-10T12:00:00Z');
const today = { date: '2027-01-10', guests: null };
const rules = loadRules();

// Plays on until something is true about what the page sees. "prepare" may change the kingdom before every turn.
function playUntil(isReached, { prepare = () => {}, most = 1500 } = {}) {
  const seed = 'd'.repeat(64);
  const roll = new Chance(5).next;
  let { state, view } = rules.begin({ seed, today, now: NOW });
  for (let turn = 0; turn < most; turn += 1) {
    prepare(state);
    view = rules.look({ state, seed, turn, today, now: NOW }).view;
    if (isReached(view)) return { state, view, turn, seed };
    ({ state, view } = rules.play({ state, seed, turn, action: chooseAction(view, roll), today, now: NOW }));
  }
  throw new Error('it has never happened');
}

test('the page hears how many loaves are missing for a yes, and after baking them the yes is possible', () => {
  const withoutBread = (state) => {
    Object.assign(state.stock, { gold: 200, bread: 0, wood: 100, people: 20 });
    state.bakery.isOpen = true;
  };
  const { state, view, turn, seed } = playUntil(({ guest }) => guest?.choice.toBake > 0, { prepare: withoutBread });
  const { toBake, canAccept } = view.guest.choice;
  assert.equal(canAccept, false);
  const baked = rules.play({ state, seed, turn, action: { type: 'bake', count: toBake }, today, now: NOW }).view;
  assert.deepEqual([baked.guest.choice.canAccept, baked.guest.choice.toBake], [true, 0]);
  assert.deepEqual([baked.stock.bread, baked.stock.gold], [toBake, 200 - toBake]);
});

test('the news of the morning are still there when the page is loaded again, until the first answer', () => {
  const happy = (state) => { state.stock.happiness = 90; };
  const { state, view, turn, seed } = playUntil(({ morningNews, decisions }) => Boolean(morningNews) && decisions === 0, { prepare: happy });
  assert.equal(rules.look({ state, seed, turn, today, now: NOW }).view.morningNews, view.morningNews);
  const { guest } = view;
  const action = guest.questions ? { type: 'guess', index: 0 } : { type: 'answer', accepted: !guest.choice.canRefuse, isConfirmed: true };
  const after = rules.play({ state, seed, turn, action, today, now: NOW });
  const isAnswered = after.view.decisions > 0;
  assert.equal(after.view.morningNews, isAnswered ? undefined : view.morningNews);
});

test('only the opened pages of the album are read', () => {
  const { state, turn, seed } = playUntil(({ day, guest }) => day === 4 && guest !== undefined && guest !== null);
  const newOnes = (album) => JSON.stringify(album).split('"isNew":true').length;
  const nothing = rules.play({ state, seed, turn, action: { type: 'readAlbum', pages: 'no-such-page' }, today, now: NOW });
  assert.equal(newOnes(nothing.state.album), newOnes(state.album));
  const all = rules.play({ state, seed, turn, action: { type: 'readAlbum' }, today, now: NOW });
  assert.equal(newOnes(all.state.album), 1);
  assert.ok(newOnes(state.album) > 1, 'there was something new');
});
