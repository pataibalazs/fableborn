// Which kingdom wins after signing in. The browser script is read into an empty world of its own.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const file = new URL('../../src/account.js', import.meta.url);
const script = await readFile(file, 'utf8');
const world = createContext({});
runInContext(script, world);
const { chooseKingdom, workOf } = world;

function makeSave(day, savedAt, { decisions = 3, gold = 10, bread = 5 } = {}) {
  const fleet = { ships: [savedAt], gold, levels: { sails: 1 }, hasMaster: false };
  const kingdom = { day, decisions, stock: { gold, bread, wood: 1, people: 1 }, fleet, paid: { inn: 0 } };
  return { kingdom, savedAt };
}

const linkTo = ({ kingdom, savedAt }, isSameOwner = true) => ({ base: savedAt, work: workOf(kingdom), isSameOwner });
const choose = (local, remote, link = null) => chooseKingdom({ local, remote, link });

test('the first sign-in: the newer one wins, but a kingdom that is further along is never lost silently', () => {
  assert.equal(choose(makeSave(5, 200), null), 'upload');
  assert.equal(choose(null, makeSave(5, 100)), 'adopt');
  assert.equal(choose(null, null), 'nothing');
  assert.equal(choose(makeSave(9, 200), makeSave(5, 100)), 'upload');
  assert.equal(choose(makeSave(5, 100), makeSave(9, 200)), 'adopt');
  assert.equal(choose(makeSave(5, 200), makeSave(9, 100)), 'ask');
  assert.equal(choose(makeSave(9, 100), makeSave(5, 200)), 'ask');
  assert.equal(choose(makeSave(5, 200, { decisions: 1 }), makeSave(5, 100, { decisions: 2 })), 'ask');
});

test('a new device, where nothing was done yet, simply takes the kingdom of the account', () => {
  assert.equal(choose(makeSave(1, 900, { decisions: 0 }), makeSave(5, 100)), 'adopt');
});

test('playing on after the last common save is sent', () => {
  const common = makeSave(5, 100);
  assert.equal(choose(makeSave(6, 200), common, linkTo(common)), 'upload');
  assert.equal(choose(makeSave(5, 200, { bread: 99 }), common, linkTo(common)), 'upload', 'the same moment, but something is different');
  assert.equal(choose(makeSave(5, 200, { gold: 99 }), common, linkTo(common)), 'nothing');
  const firstDay = makeSave(1, 100, { decisions: 0 });
  assert.equal(choose(makeSave(1, 200, { decisions: 1 }), firstDay, linkTo(firstDay)), 'upload');
  assert.equal(choose(makeSave(1, 200, { decisions: 0 }), firstDay, linkTo(firstDay)), 'nothing');
});

test('a kingdom that is suddenly less far than the common one never goes over it silently', () => {
  const common = makeSave(5, 100);
  const link = linkTo(common);
  const fresh = makeSave(1, 200, { decisions: 0 });
  assert.equal(choose(fresh, common, link), 'adopt', 'the save here was damaged, and nobody has played since');
  assert.equal(choose(makeSave(1, 200, { decisions: 2 }), common, link), 'ask', 'somebody has played on without a connection');
  assert.equal(choose(makeSave(5, 200, { decisions: 1 }), common, link), 'ask');
  const early = makeSave(1, 100);
  assert.equal(choose(fresh, early, linkTo(early)), 'adopt', 'also on the first day');
});

test('the admin panel may move a kingdom back, and put an earlier one back', () => {
  const common = makeSave(5, 100);
  const moved = makeSave(2, 200);
  moved.kingdom.panelChanges = 1;
  assert.equal(choose(moved, common, linkTo(common)), 'upload');
  const movedTwice = makeSave(1, 300, { decisions: 0 });
  movedTwice.kingdom.panelChanges = 2;
  assert.equal(choose(movedTwice, moved, linkTo(moved)), 'upload');
  const further = makeSave(50, 400);
  further.kingdom.panelChanges = 3;
  const wayBack = makeSave(5, 500);
  assert.equal(choose(wayBack, further, { ...linkTo(further), isPutBack: true }), 'upload');
  assert.equal(choose(wayBack, further, linkTo(further)), 'ask', 'nobody has pressed the button for it');
});

test('crews who only went on sailing are no new work, also beside a save that knows nothing about them', () => {
  const common = makeSave(5, 100);
  const later = makeSave(5, 200);
  Object.assign(later.kingdom.fleet, { worked: 91.5, workedAway: 180 });
  assert.equal(choose(later, common, linkTo(common)), 'nothing');
  assert.equal(workOf(later.kingdom), workOf(common.kingdom));
});

test('a page that only stood open takes what another device has played', () => {
  const common = makeSave(5, 100);
  const idle = makeSave(5, 999, { gold: 70 });
  assert.equal(choose(idle, makeSave(7, 300), linkTo(common)), 'adopt');
  assert.equal(choose(idle, makeSave(2, 300), linkTo(common)), 'ask', 'the other device has begun again');
});

test('when both devices have played on the player decides', () => {
  const common = makeSave(5, 100);
  assert.equal(choose(makeSave(6, 400), makeSave(7, 300), linkTo(common)), 'ask');
  assert.equal(choose(makeSave(8, 400), makeSave(7, 300), linkTo(common)), 'ask');
});

test('the kingdom of another player on the same computer is not mixed up', () => {
  const common = makeSave(5, 100);
  const link = linkTo(common, false);
  assert.equal(choose(makeSave(5, 200), makeSave(2, 50), link), 'adopt', 'it is safe in the account of the other');
  assert.equal(choose(makeSave(6, 200), makeSave(2, 50), link), 'ask');
  assert.equal(choose(makeSave(6, 200), null, link), 'ask');
  assert.equal(choose(makeSave(1, 200, { decisions: 0 }), null, link), 'upload');
});
