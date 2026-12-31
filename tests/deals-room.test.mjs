// What the paper on the board of the deals says, and what moves there. The room itself is in tests/browser/missions.test.mjs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadGame } from './load-game.mjs';

const run = loadGame({ last: 'src/deals/place.js', without: ['src/day-plan.js', 'src/sound.js', 'src/save.js'], before: 'var BACKGROUND = {};' });
const plain = (value) => JSON.parse(JSON.stringify(value ?? null));
const TOWN = { gold: 5000, wood: 2000, people: 5000, happiness: 60 };
const dealOf = (id, more = {}) => ({ id, isMission: true, isOpen: true, level: 1, ...more });
const evening = (deal, level, amounts = TOWN) => plain(run('eveningOnLevel')(deal, level, { ...TOWN, ...amounts }));

test('the paper says what the evening pays: on every level, in a sad town, and after a higher wage', () => {
  assert.deepEqual(evening(dealOf('shady-sid'), 1), { change: { gold: 20, happiness: -3 } });
  assert.deepEqual(evening(dealOf('shady-sid'), 3), { change: { gold: 60, happiness: -5 } });
  assert.deepEqual(evening(dealOf('shady-sid'), 3, { happiness: 20 }), { change: { gold: 30, happiness: -5 } });
  assert.deepEqual(evening(dealOf('shady-sid'), 3, { happiness: 5 }), { change: { gold: 0, happiness: -5 } });
  assert.deepEqual(evening(dealOf('shady-sid', { wage: 5 }), 1), { change: { gold: 15, happiness: -3 } });
  assert.deepEqual(evening(dealOf('adam-wondra'), 2), { change: { gold: 20, happiness: 2 }, mostGold: 30 });
  assert.deepEqual(evening(dealOf('doctor-downside'), 1, { happiness: 5 }), { change: { gold: -15 } }, 'what it costs stays the same');
  const ids = run('DEALS_WITH_LEVELS').filter((id) => run('MISSIONS')[id].mostGold === undefined);
  ids.forEach((id) => [1, 2, 3, 4].forEach((level) => [60, 20, 5].forEach((happiness) => {
    const goldShare = run('shareOfSadTown')({ happiness });
    const { cost } = run('effectOfMission')(run('missionOf')(id));
    const paid = plain(run('partOfEvening')(dealOf(id, { left: {}, evenings: 1, cost, level, works: level, goldShare })));
    assert.deepEqual(evening(dealOf(id), level, { happiness }).change, paid, `${id} on level ${level} with ${happiness}`);
  })));
});

test('after the end the king has the same with the other sign', () => {
  assert.deepEqual(plain(run('changeAfterEnd')({ change: { gold: 20, happiness: -3 }, mostGold: 30 })), { change: { gold: -20, happiness: 3 }, mostGold: -30 });
});

test('every level knows whether it works, comes next, rests or needs a larger town', () => {
  const levels = (deal, amounts, canBuy = true) => plain(run('levelsOf')(deal, { ...TOWN, ...amounts }, canBuy));
  const names = (list) => list.map(({ isNow, isNext, isAtRest, isReached, isTooSmall }) => (isNow && 'now') || (isNext && 'next') || (isAtRest && 'rests') || (isReached && 'reached') || (isTooSmall && 'far') || 'open');
  assert.deepEqual(names(levels(dealOf('sven-sweatson'), { people: 640 })), ['now', 'next', 'far', 'far']);
  assert.deepEqual(names(levels(dealOf('sven-sweatson'), { people: 640 }, false)), ['now', 'open', 'far', 'far'], 'not while an answer is on its way');
  assert.deepEqual(names(levels(dealOf('sven-sweatson', { level: 3 }), { people: 640 })), ['reached', 'now', 'rests', 'far']);
  assert.deepEqual(names(levels(dealOf('sven-sweatson', { level: 4 }), {})), ['reached', 'reached', 'reached', 'now']);
  assert.deepEqual(names(levels(dealOf('sven-sweatson', { isStopping: true }), {})), ['open', 'open', 'open', 'open']);
});

test('a deal that rests says why, and an ended one that lost its power is not called ended', () => {
  const rest = (deal) => run('restOfDeal')(deal);
  assert.equal(rest({}), undefined);
  assert.equal(rest({ isStopping: true }), 'ended');
  assert.equal(rest({ isStopping: true, isCutOff: true }), 'noPower');
  assert.equal(rest({ isCollapsed: true, isBuried: true }), 'collapsed');
  assert.equal(rest({ strike: 2 }), 'strike');
  Object.values(plain(run('RESTING_WORDS'))).forEach(({ sign }) => assert.ok(sign));
});

test('the secretary writes, blinks and rests her hand, and an owner talks only when he is called', () => {
  const moments = Array.from({ length: 1200 }, (_, i) => i / 100);
  const seen = moments.map((time) => run('clerkFrameAt')(time));
  assert.deepEqual([...new Set(seen)].sort(), ['blinking', 'usual', 'writing']);
  assert.ok(seen.filter((frame) => frame === 'usual').length > 500);
  const frames = (calledAgo) => new Set(moments.map((time) => run('ownerFrameAt')(time, 1, calledAgo)));
  assert.equal(frames(0.5).has('talking'), true);
  assert.equal(frames(Infinity).has('talking'), false);
});
