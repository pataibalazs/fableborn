// The room of the lumber yard: who does what at which moment, and what is on the cart. Nothing of it changes a kingdom.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadGame } from './load-game.mjs';

const SECONDS = 400;
const EVERY = 1 / 20;
const moments = Array.from({ length: SECONDS / EVERY }, (_, i) => i * EVERY);
const MORE = ['src/wood/axes.js', 'src/wood/forest.js', 'src/wood/cutters.js', 'src/wood/cart.js'];
const game = loadGame({ without: ['src/day-plan.js'], more: MORE });
const places = game('YARD_PLACES.wide');
const work = game('CUTTER_WORK');
const crew = work.map((_, index) => index);
const stepAt = game('cutterStepAt');

test('there are as many woodcutters, trees, looks and axes as the yard has levels', () => {
  const levels = game('1 + YARD_PARTS.cutter.length');
  assert.equal(levels, 5);
  const lists = ['CUTTER_WORK', 'YARD_TREES', 'CUTTER_LOOKS', 'YARD_PLACES.wide.trees', 'YARD_PLACES.narrow.trees'];
  lists.forEach((name) => assert.equal(game(name).length, levels, name));
  assert.equal(game('AXE_LOOKS').length, game('1 + YARD_PARTS.axe.length'));
  assert.equal(game('CART_LOADS').length, game('1 + YARD_PARTS.cart.length'));
});

test('every woodcutter goes, chops, lets the tree fall, carries the log and puts it on the cart', () => {
  crew.forEach((index) => {
    const names = moments.map((time) => stepAt(index, places, time).name);
    const changes = names.filter((name, i) => name !== names[i - 1]);
    const usual = ['go', 'chop', 'fall', 'carry', 'load'];
    const start = usual.indexOf(changes[0]);
    changes.forEach((name, i) => assert.equal(name, usual[(start + i) % usual.length]));
  });
});

test('nobody jumps from one place to another', () => {
  const placeOf = ({ from, to, share }) => ({ x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share });
  crew.forEach((index) => {
    const way = moments.map((time) => placeOf(stepAt(index, places, time)));
    way.slice(1).forEach(({ x, y }, i) => assert.ok(Math.hypot(x - way[i].x, y - way[i].y) < 2, `woodcutter ${index} at ${moments[i]}`));
  });
});

test('some of them walk behind a tree that stands farther in front', () => {
  const trees = game('YARD_TREES').map(({ y }, i) => ({ x: places.trees[i], y }));
  const isBehindOne = crew.some((index) => moments.some((time) => {
    const { from, to, share, way } = stepAt(index, places, time);
    const x = from.x + (to.x - from.x) * share;
    const y = from.y + (to.y - from.y) * share;
    return way > 0 && trees.some((tree, i) => i !== index && Math.abs(tree.x - x) < 4 && y < tree.y);
  }));
  assert.equal(isBehindOne, true);
});

test('the next tree jumps out of the ground only after the last one has fallen, and stands when he is back', () => {
  const { waits, seconds } = game('NEW_TREE');
  crew.forEach((index) => moments.forEach((time) => {
    const { name, over, afterFall } = stepAt(index, places, time);
    assert.ok(afterFall >= 0);
    if (name === 'carry') assert.ok(Math.abs(afterFall - over) < 1e-6);
    if (name === 'chop') assert.ok(afterFall >= waits + seconds);
  }));
});

test('the axe goes up slowly and comes down fast, and no hit begins in the middle of a swing', () => {
  const pose = game('chopPoseAt');
  const chop = game('CHOP');
  const [rest, up] = [game('AXE_IN_TREE'), game('AXE_UP')];
  assert.equal(pose(0).angle, rest.angle);
  assert.equal(pose(chop.upAt).angle, up.angle);
  assert.equal(pose(chop.hitAt).angle, rest.angle);
  assert.ok(chop.hitAt - chop.upAt < chop.upAt - chop.liftFrom);
  crew.forEach((index) => assert.equal(stepAt(index, places, 0).seconds > 0, true));
});

test('the horse takes a full cart away and brings an empty one, and no log is lost', () => {
  [1, 3, 5].forEach((level) => {
    const cart = game('new CartLoad()');
    const { wide, rows } = game('CART_LOADS')[level - 1];
    const seen = new Set();
    let taken = 0;
    let most = 0;
    let before = cart.load;
    moments.forEach((time) => {
      const brought = crew.reduce((sum, index) => sum + game('logsBroughtBy')(index, places, time), 0);
      cart.update(brought, { level, crew: `5 ${level}` }, time);
      const { name, share } = cart.visitAt(time);
      assert.ok(share >= 0 && share <= 1);
      seen.add(name);
      if (cart.load < before) taken += 1;
      before = cart.load;
      most = Math.max(most, cart.load);
    });
    assert.equal(most, wide * rows, `level ${level}`);
    assert.ok(taken > 1);
    game('HORSE_VISIT').forEach(({ name }) => assert.ok(seen.has(name), name));
  });
});

test('the axe has a clean picture at every level, and only the first has a plain handle', () => {
  const inkAt = game('axeInkAt');
  const looks = game('AXE_LOOKS');
  const column = game('AXE_HANDLE')[0];
  const handles = looks.map((look) => inkAt(look, 12, column));
  assert.equal(new Set(handles.slice(1)).size, 4);
  looks.forEach((look) => {
    const rows = Array.from({ length: 20 }, (_, row) => inkAt(look, row, column));
    assert.ok(rows.every(Boolean), 'the handle has no gap');
    assert.equal(inkAt(look, 3, 11), null, 'it has one edge, not two');
  });
});
