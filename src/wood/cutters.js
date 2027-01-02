// The woodcutters. Everybody has his own tree, his own pace and began at another moment, so they never move together: he walks to the tree,
// chops, the tree falls and a new one grows, and he carries the log to the cart. Where everybody is follows from the time alone.
const CUTTER_SPEED = 21; // squares in a second
const CUTTER_AT_TREE = { x: 16, y: 1 }; // he stands at the right of it
const CUTTER_SECONDS = { fall: 1, load: 0.7 };
const CUTTER_WORK = [ // hits: for one tree, head: how many seconds ahead
  { pace: 1, head: 3.4, hits: 5 }, // the woodcutter himself
  { pace: 0.82, head: 12, hits: 4 },
  { pace: 1.12, head: 8, hits: 6 },
  { pace: 0.92, head: 17, hits: 5 },
  { pace: 1.05, head: 1, hits: 4 },
];
// The places of the trees, and of the cart. On an upright phone the room is narrower and more of its left side is cut off.
const YARD_PLACES = {
  wide: { trees: [73, 21, 39, 55, 5], cart: 97 },
  narrow: { trees: [89, 41, 57, 73, 25], cart: 110 },
};
const YARD_TREES = [{ y: 95, kind: 0 }, { y: 88, kind: 1 }, { y: 95, kind: 0 }, { y: 88, kind: 1 }, { y: 95, kind: 0 }]; // from the front and from the back
const CART_FLOOR = 107; // where its wheels stand
const CUTTER_LOOKS = [
  { top: 'red', legs: 'blue', hair: 'orange', beard: 'orange', hat: 'woolen', capColor: 'red' }, // the one who came first
  { top: 'green', legs: 'brown', hair: 'black', skin: 'ebony', hat: 'woolen', capColor: 'orange' },
  { top: 'orange', legs: 'blue', hair: 'gold', hat: 'woolen', capColor: 'green' },
  { top: 'blue', legs: 'brown', hair: 'brown', beard: 'brown', hat: 'woolen', capColor: 'purple' },
  { top: 'purple', legs: 'brown', hair: 'grey', beard: 'grey', skin: 'tan', hat: 'woolen', capColor: 'teal' },
];
// One hit of the axe. angle: 0 points to the left, a quarter turn is up. hands: from his feet, body: how far he leans back.
const AXE_IN_TREE = { angle: 0.7, handsX: -4, handsY: -9, body: 0 };
const AXE_UP = { angle: 2.2, handsX: -1, handsY: -16, body: 1 };
const CHOP = { seconds: 0.8, liftFrom: 0.08, upAt: 0.32, hitAt: 0.42 };
const TREE_SHAKES = 0.3; // seconds after a hit
const TREE_LANDS = 0.9; // the share of its fall after which the tree hits the ground
const WOOD_INKS = ['#f8e3b2', '#e5aa56', '#c0783a'];

HATS.woolen = (brush, { capColor }) => {
  const wool = PALETTE[capColor] ?? PALETTE.green;
  brush(2, -3, 7, 1, wool[2]);
  brush(1, -2, 9, 2, wool[2]);
  brush(2, -2, 3, 1, wool[3]);
  brush(0, 0, 11, 2, wool[1]);
  [2, 5, 8].forEach((x) => brush(x, 0, 1, 2, wool[0]));
};

// ---- who does what now
function walkOfCutter(name, from, to) {
  const way = Math.hypot(to.x - from.x, (to.y - from.y) * 1.5);
  return { name, from, to, way, seconds: Math.max(0.3, way / CUTTER_SPEED) };
}

const stayOfCutter = (name, place, seconds) => ({ name, from: place, to: place, way: 0, seconds });

function cutterSteps(index, { trees, cart }) {
  const { hits } = CUTTER_WORK[index];
  const atTree = { x: trees[index] + CUTTER_AT_TREE.x, y: YARD_TREES[index].y + CUTTER_AT_TREE.y };
  const atCart = { x: cart - 4 - (index % 3) * 4, y: CART_FLOOR - 9 + index };
  return [
    walkOfCutter('go', atCart, atTree),
    stayOfCutter('chop', atTree, hits * CHOP.seconds),
    stayOfCutter('fall', atTree, CUTTER_SECONDS.fall),
    walkOfCutter('carry', atTree, atCart),
    stayOfCutter('load', atCart, CUTTER_SECONDS.load),
  ];
}

const secondsOfSteps = (steps) => steps.reduce((sum, { seconds }) => sum + seconds, 0);

// The step of this moment, and how much of it is over. afterFall: seconds since his tree was gone, or a lot of them.
function cutterStepAt(index, places, time) {
  const steps = cutterSteps(index, places);
  const { pace, head } = CUTTER_WORK[index];
  const round = secondsOfSteps(steps);
  const fallen = secondsOfSteps(steps.slice(0, 3));
  const moment = (time * pace + head) % round;
  let over = moment;
  let current = steps[0];
  for (const step of steps) {
    current = step;
    if (over < step.seconds) break;
    over -= step.seconds;
  }
  const isStillThere = moment < fallen;
  const afterFall = isStillThere ? moment + round - fallen : moment - fallen;
  return { ...current, over, share: over / current.seconds, afterFall };
}

// How many logs somebody has brought to the cart until now.
function logsBroughtBy(index, places, time) {
  const round = secondsOfSteps(cutterSteps(index, places));
  const { pace, head } = CUTTER_WORK[index];
  return Math.floor((time * pace + head) / round);
}

// What is heard of somebody in one round: every hit of his axe, and his tree, see work-sounds.js.
function cutterRound(index, places) {
  const steps = cutterSteps(index, places);
  const { pace, head, hits } = CUTTER_WORK[index];
  const firstSwing = startOfStep(steps, 'chop');
  const blows = Array.from({ length: hits }, (_, hit) => ({ name: 'chop', at: firstSwing + hit * CHOP.seconds + CHOP.hitAt }));
  const tree = { name: 'tree', at: startOfStep(steps, 'fall') + CUTTER_SECONDS.fall * TREE_LANDS };
  return { pace, head, seconds: secondsOfSteps(steps), moments: [...blows, tree] };
}

function mixOfPoses(from, to, share) {
  const between = (key) => from[key] + (to[key] - from[key]) * share;
  return { angle: between('angle'), handsX: between('handsX'), handsY: between('handsY'), body: between('body') };
}

// Slowly up, fast down, and then the axe rests in the tree. sinceHit is less than 0 as long as it has not hit.
function chopPoseAt(over) {
  const { seconds, liftFrom, upAt, hitAt } = CHOP;
  const moment = over % seconds;
  const lifted = smooth(shareOf(moment, liftFrom, upAt - liftFrom));
  const struck = shareOf(moment, upAt, hitAt - upAt) ** 2;
  const pose = mixOfPoses(AXE_IN_TREE, AXE_UP, lifted * (1 - struck));
  return { ...pose, sinceHit: moment - hitAt };
}

// ---- drawing
// Every other square of a shirt is darker, so it is a checked one.
function drawCheckedShirt(layer, ramp) {
  const { width, height } = layer;
  const inkOf = (color) => [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));
  const usual = inkOf(ramp[2]);
  const dark = inkOf(ramp[0]);
  const image = layer.context.getImageData(0, 0, width, height);
  const { data } = image;
  for (let start = 0; start < data.length; start += 4) {
    const x = (start / 4) % width;
    const y = Math.floor(start / 4 / width);
    const isShirt = usual.every((value, i) => data[start + i] === value);
    const isDark = (x % 3 === 0) !== (y % 3 === 0);
    if (isShirt && isDark) data.set(dark, start);
  }
  layer.context.putImageData(image, 0, 0);
}

const cutterSprites = new Map();
function cutterSprite(index, legs, isFlipped, armsHidden) {
  const key = `${index} ${legs} ${isFlipped} ${armsHidden}`;
  if (!cutterSprites.has(key)) {
    const look = CUTTER_LOOKS[index];
    const pose = { ...STANDING, legs, armsHidden, smiling: true };
    const parts = personSprite(look, pose, isFlipped, 1);
    const shirt = new PixelLayer(SPRITE.width, SPRITE.height);
    shirt.stamp(parts.body);
    drawCheckedShirt(shirt, PALETTE[look.top]);
    cutterSprites.set(key, { ...parts, body: shirt });
  }
  return cutterSprites.get(key);
}

function stampCutter(painter, index, { x, y, legs = 'stand', sink = 0, isFlipped = false, armsHidden = false }) {
  const parts = cutterSprite(index, legs, isFlipped, armsHidden);
  const left = x - SPRITE.footX;
  const top = y - SPRITE.footY;
  painter.stamp(parts.legs, left, top);
  painter.stamp(parts.body, left, top + sink);
  painter.stamp(parts.head, left, top + sink);
}

// A sleeve from the shoulder to the hand.
function drawSleeve(painter, from, to, ink) {
  const wide = Math.abs(to.x - from.x);
  const high = Math.abs(to.y - from.y);
  const long = Math.max(1, Math.ceil(Math.max(wide, high)));
  const spots = Array.from({ length: long + 1 }, (_, i) => {
    const share = i / long;
    return { x: Math.round(from.x + (to.x - from.x) * share) - 1, y: Math.round(from.y + (to.y - from.y) * share) - 1 };
  });
  spots.forEach(({ x, y }) => painter.rect(x - 1, y - 1, 5, 5, OUTLINE));
  spots.forEach(({ x, y }) => painter.rect(x, y, 3, 3, ink));
}

// With both hands at the handle. One arm is behind the axe and one in front of it.
function drawChoppingCutter(painter, index, { x, y }, over, axeLevel) {
  const { top: cloth, skin = 'skin' } = CUTTER_LOOKS[index];
  const { angle, handsX, handsY, body, sinceHit } = chopPoseAt(over);
  const sink = sinceHit >= 0 && sinceHit < 0.12 ? 1 : 0;
  const middle = x + body;
  const shoulders = y - 13 + sink;
  const firstHand = { x: x + handsX, y: y + handsY };
  const secondHand = { x: firstHand.x - Math.cos(angle) * 4, y: firstHand.y - Math.sin(angle) * 4 };
  const axe = axePicture(axeLevel, angle);
  stampCutter(painter, index, { x: middle, y, sink, isFlipped: true, armsHidden: true });
  drawSleeve(painter, { x: middle - 4, y: shoulders }, secondHand, PALETTE[cloth][1]);
  painter.stamp(axe, firstHand.x - AXE_PICTURE.middle, firstHand.y - AXE_PICTURE.middle);
  drawSleeve(painter, { x: middle + 3, y: shoulders }, firstHand, PALETTE[cloth][3]);
  [secondHand, firstHand].forEach((hand) => painter.rect(Math.round(hand.x) - 1, Math.round(hand.y) - 1, 3, 3, PALETTE[skin][3]));
}

function drawWalkingCutter(painter, index, { x, y }, { name, way, share, from, to }) {
  const distanceLeft = way * (1 - share);
  const sink = walkingSink(distanceLeft);
  const isFlipped = to.x < from.x;
  stampCutter(painter, index, { x, y, legs: walkingLegs(distanceLeft), sink, isFlipped });
  if (name === 'carry') painter.stamp(forestThing('log'), x - 9, y - 20 + sink);
}

// He turns the log round and puts it on the pile.
function drawLoadingCutter(painter, index, { x, y }, share) {
  const onItsWay = smooth(share);
  const thing = share < 0.3 ? 'log' : 'logEnd';
  stampCutter(painter, index, { x, y });
  if (share < 0.8) painter.stamp(forestThing(thing), x - 4 + onItsWay * 14, y - 18 - arch(onItsWay) * 8);
}

function drawCutter(painter, index, step, axeLevel) {
  const { name, from, to, share, over, way } = step;
  const place = { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
  painter.rect(place.x - 6, place.y - 1, 12, 2, 'rgba(20, 12, 40, .28)');
  if (way > 0) drawWalkingCutter(painter, index, place, step);
  else if (name === 'chop') drawChoppingCutter(painter, index, place, over, axeLevel);
  else if (name === 'load') drawLoadingCutter(painter, index, place, share);
  else stampCutter(painter, index, { ...place, isFlipped: true }); // he looks at the falling tree
}

// The tree of somebody shakes with every hit and gets a notch, and then it falls to the left from its stump.
function drawTreeOf(painter, tree, step) {
  if (!step) {
    putPine(painter, tree);
    return;
  }
  const { name, over, share, afterFall } = step;
  if (name === 'chop') {
    const { sinceHit } = chopPoseAt(over);
    const isShaking = sinceHit >= 0 && sinceHit < TREE_SHAKES;
    const turn = isShaking ? Math.sin(sinceHit * 50) * 0.012 * (1 - sinceHit / TREE_SHAKES) : 0;
    const deep = over > CHOP.hitAt ? Math.min(4, Math.ceil(share * 4)) : 0;
    putPine(painter, tree, { turn });
    for (let i = 0; i < deep; i += 1) painter.rect(tree.x + 2 - i, tree.y - 12 + Math.round(i * 0.5), 1, 5 - i, PALETTE.wood[4]);
    drawFlyingChips(painter, tree.x + 5, tree.y - 9, sinceHit * 2, WOOD_INKS);
  } else if (name === 'fall') {
    const opacity = share > 0.75 ? (1 - share) * 4 : 1;
    drawStump(painter, tree);
    putPine(painter, tree, { cut: STUMP_HIGH, turn: -(share ** 2) * 1.5, opacity });
  } else drawNewPine(painter, tree, afterFall);
}
