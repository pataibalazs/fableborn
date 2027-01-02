// The people and animals of the cast move like everybody else: feet, body and head are cut apart (see motion.js), so
// they can sink, hop and nod. The drawings themselves stay as they are in cast/kit.js.
const ANIMAL_FEET = 44; // from this row on an animal's drawing stays on the floor when the body sinks
const LOWER_FEET = { 'papa-waddle': 47 }; // his chicks are very small
const LAST_ROW = SPRITE.footY - 1;

// A whole figure is one drawing, so nobody knows what in it is a thing. Here is where the things are that reach below the feet row:
// without this they would be cut there and get shorter and longer with every step and every nod. Columns count as in the drawings
// (0 to 11 is the body, facing right), rows as in the sprite, and both ends belong to it.
const placeIn = (part) => (left, right, top = 0, bottom = SPRITE.height - 1) => ({ part, left, right, top, bottom });
const standing = placeIn('legs'); // heavy, or alive: it stands on the floor by itself and never moves with the body
const held = placeIn('body'); // a stick on the floor: it goes along with the steps, but not with the nods
const hanging = (left, right, bottom) => placeIn('head')(left, right, ANIMAL_FEET, bottom); // its lower end: all of it moves with the hand

const worldFlag = (x) => [held(x, x + 15, 0, 18), held(x, x + 2, 19)];
const FLAG_ALONE = worldFlag(-4);
const FLAG_BESIDE = worldFlag(-16);
const THINGS = {
  'goldie-the-wish-fish': [standing(-18, 29)], // the bowl stands on its cart, only the fish swims
  'today-sir-osbert-rustwick': [held(14, 17), hanging(-5, 0), hanging(12, 13)], // his stick and the cloak
  'today-telon-pusk': [standing(-14, -2), hanging(-1, 13, 45), hanging(10, 12, 46)], // his cupboard and the wire
  'today-dozy-dave': [hanging(12, 18, 46)],
  'today-shady-sid': [hanging(-1, 17, 46)],
  'today-coughing-carl': [held(13, 20, 36)],
  'today-brother-gabriel': [held(13, 18)],
  'today-timber-tom': [hanging(13, 15)],
  'today-doctor-pricey': [held(14, 16, 33)],
  'today-don-banana': [held(13, 17, 28)],
  'today-adam-wondra': [standing(15, 27)],
  'steam-sauna-1': [standing(12, 21, 41), standing(17, 21, 34)], // his arm lies on the bucket and may move
  'today-lumber-jill': [hanging(14, 17)],
  'today-ragnar-lothbrok': [hanging(-5, -2, 45), hanging(10, 12, 46), hanging(13, 23)],
  'today-monky': [held(14, 17)],
  'today-al-liance': FLAG_ALONE,
  'today-al-liance-desert-queen': FLAG_BESIDE,
  'today-al-liance-tea-master': [...FLAG_BESIDE, hanging(-2, 6, 45), hanging(-2, 2, 47)],
  'today-al-liance-highlander': [...FLAG_BESIDE, hanging(21, 23)],
  'today-al-liance-llama-trader': [...FLAG_BESIDE, standing(17, 28), standing(15, 16, 33)],
  'today-al-liance-hussar': [...FLAG_BESIDE, hanging(1, 6, 46), hanging(1, 4), hanging(16, 22, 46), hanging(18, 22)],
  'today-al-liance-mask-maker': FLAG_BESIDE,
  'today-al-liance-singer': [...FLAG_BESIDE, hanging(14, 20, 45), hanging(17, 19, 46)],
  'today-al-liance-drummer': [...FLAG_BESIDE, standing(17, 27, 36)],
  'today-al-liance-northerner': [...FLAG_BESIDE, standing(15, 28)],
  'picture-al-liance-tea-master': [hanging(-7, 1, 45), hanging(-7, -3, 47)], // Kenji alone
  'today-doctor-downside': [standing(-10, -1, 39)],
  'late-envoy': [held(-6, 20, 0, 13), held(16, 20, 14)],
  'late-macs': [hanging(12, 24, 47), hanging(-5, -1)], // the contract and the cape
  'late-exterminator': [hanging(14, 22, 47)],
  'late-sculptor-fine': [standing(14, 28), standing(12, 13, 44)],
  'late-ant-king': [standing(-17, -6), hanging(-4, 18, 44)], // the ant with the flag, and the leaf
  'late-herald': [hanging(16, 25, 45)],
};
const thingsOf = (look, { withoutRock = false } = {}) => (withoutRock ? [] : look.things ?? THINGS[look.id] ?? []); // without: see small-moves/adam-wondra.js

// The kit asks how much lower a body or a head is drawn. Here the parts move, so the drawing stays upright.
const bodyDropOf = () => 0;
const headDropOf = () => 0;

function blankSprite(draw) {
  const layer = new PixelLayer(SPRITE.width, SPRITE.height);
  draw?.(layer);
  return layer;
}

// The rows of a drawing from one of them down to the floor.
function rowsOf({ canvas }, from, to = SPRITE.height) {
  const { width } = SPRITE;
  const height = to - from;
  return blankSprite((layer) => layer.context.drawImage(canvas, 0, from, width, height, 0, from, width, height));
}

// Only what the drawing has in some places, see THINGS.
function placesOf({ canvas }, places, flipped) {
  return blankSprite(({ context }) => places.forEach(({ left, right, top, bottom }) => {
    const wide = right - left + 1;
    const high = bottom - top + 1;
    const firstColumn = SPRITE.footX - 6 + left;
    const x = flipped ? SPRITE.width - firstColumn - wide : firstColumn;
    context.drawImage(canvas, x, top, wide, high, x, top, wide, high);
  }));
}

// An animal nods with everything above its feet. Every thing is one piece, wherever its lower end is.
function animalPieces(look, pose, finished, flipped) {
  const firstFeetRow = LOWER_FEET[look.id] ?? ANIMAL_FEET;
  const feet = rowsOf(finished, firstFeetRow);
  const things = thingsOf(look, pose);
  const thingPieces = ['legs', 'body', 'head'].map((part) => {
    const places = things.filter((place) => place.part === part);
    return [placesOf(finished, places, flipped), part];
  });
  return [[finished, 'head'], [feet, 'legs'], ...thingPieces];
}

// The same places as in drawCastPerson(), from back to front. What somebody has is one piece and moves with the body, also when it
// stands on the floor.
function personPieces(look, pose, flipped) {
  const colors = castColors(look, pose);
  const isChild = look.build === 'child';
  const isOld = look.build === 'old';
  const isRound = look.build === 'round';
  const side = flipped ? -1 : 1;
  const left = SPRITE.footX - 6;
  const top = SPRITE.footY - 24 + (isChild ? 5 : 0);
  const headFlipped = pose.headTurned ? !flipped : flipped;
  const drawItem = pose.itemHidden ? null : ITEMS[look.item];
  let legRows = look.skirt ? SKIRT_ROWS[pose.legs] : TROUSER_ROWS[pose.legs];
  if (isChild) legRows = pickRows(legRows, [0, -3, -2, -1]);
  if (isRound) legRows = legRows.map(widenRow);
  const legTop = SPRITE.footY - legRows.length;
  const drawLegs = (layer) => {
    layer.map(legRows, colors, isRound ? left - 1 : left, legTop, flipped);
    const apronEnd = top + 12 + (isChild ? 5 : 9);
    if (look.apron) gridBrush(layer, left, legTop, flipped)(4, 0, isRound ? 6 : 5, apronEnd - legTop, OUTLINE); // only its place counts
  };
  const drawWith = (draw) => (layer) => {
    const brush = gridBrush(layer, left, top, flipped);
    draw?.(brush, pose);
  };
  const behind = blankSprite(drawWith(look.back));
  const before = blankSprite(drawWith(look.front));
  const inHand = blankSprite((layer) => drawItem?.(layer, flipped ? left : left + 12, top + (isChild ? 13 : 15), side));
  return [
    [behind, 'body'],
    [blankSprite(drawLegs), 'legs'],
    [before, 'body'],
    [blankSprite((layer) => drawCastHead(layer, look, pose, colors, left + (isOld ? 2 * side : 0), top + (isOld ? 2 : 0), headFlipped)), 'head'],
    [inHand, 'body'],
  ];
}

// Takes everything away from a layer that lies behind another one.
function cutOut(layer, { canvas }) {
  const { context } = layer;
  context.save();
  context.globalCompositeOperation = 'destination-out';
  context.drawImage(canvas, 0, 0);
  context.restore();
}

function outlinedBack(look, pose, flipped) {
  const left = SPRITE.footX - 6;
  const top = SPRITE.footY - 24 + (look.build === 'child' ? 5 : 0);
  return blankSprite((sprite) => sprite.outlined((layer) => look.back(gridBrush(layer, left, top, flipped), pose)));
}

// Everybody in a group is cut apart alone. The heads of a group are drawn last (see stampPerson), so whatever is behind
// the legs or the body of somebody in front has to go. What is behind a head stays: it is seen when the head sinks.
function groupParts({ members }, pose, flipped, breadLevel) {
  const group = { legs: blankSprite(), body: blankSprite(), head: blankSprite() };
  members.forEach(({ look, x, y }) => {
    const person = drawCharacter(look, pose, flipped, breadLevel);
    const own = splitDrawing(person, personPieces(look, pose, flipped), 'body');
    const inPlace = (layer) => blankSprite((place) => place.stamp(layer, flipped ? -x : x, y));
    const moved = { legs: inPlace(own.legs), body: inPlace(own.body), head: inPlace(own.head) };
    if (look.back) group.body.stamp(inPlace(outlinedBack(look, pose, flipped))); // also what the own head hides of it
    cutOut(group.body, moved.legs);
    cutOut(group.head, moved.legs);
    cutOut(group.head, moved.body);
    Object.entries(moved).forEach(([part, layer]) => group[part].stamp(layer));
  });
  return group;
}

function partsOf(look, pose, flipped, breadLevel, finished) {
  if (look.members) return groupParts(look, pose, flipped, breadLevel);
  const pieces = look.animal ? animalPieces(look, pose, finished, flipped) : personPieces(look, pose, flipped);
  return splitDrawing(finished, pieces, 'body');
}

const castPartsKnown = new WeakMap();
function castParts(look, pose, flipped, breadLevel) {
  const finished = castSprite(look, pose, flipped, breadLevel);
  if (!castPartsKnown.has(finished)) castPartsKnown.set(finished, partsOf(look, pose, flipped, breadLevel, finished));
  return castPartsKnown.get(finished);
}

// Whoever has left takes the drawings along: those of all the guests together would fill the memory of a phone.
function forgetDrawings({ id }) {
  if (!id) return;
  const start = `[${JSON.stringify(id)},`;
  [...castSprites.keys()].filter((key) => key.startsWith(start)).forEach((key) => castSprites.delete(key));
}

// ---- how much room somebody takes, in squares from the middle: { front, back, height, shadow: { x, radius } }.
// The front is where the face is.
const PERSON_SHADOW = { x: 0, radius: 7 };
const figuresKnown = new WeakMap();

function figureOf(look) {
  if (!figuresKnown.has(look)) figuresKnown.set(look, measureFigure(look));
  return figuresKnown.get(look);
}

function measureFigure(look) {
  const whole = blankSprite((layer) => Object.values(personSprite(look, STANDING, false, 1)).forEach((part) => layer.stamp(part)));
  const { left, right, top } = boundsOf(whole);
  const feet = boundsOf(whole, LAST_ROW - 2);
  const isWide = (look.animal || look.back || look.members) && feet.right > feet.left; // the bee has no feet on the floor
  const shadow = isWide ? { x: (feet.left + feet.right) / 2 - SPRITE.footX, radius: Math.max(7, (feet.right - feet.left) / 2 + 1) } : PERSON_SHADOW;
  return { front: right - SPRITE.footX, back: SPRITE.footX - left, height: SPRITE.footY - top, shadow };
}

// The edges of what is drawn from a row on; right is the first empty column behind it.
function boundsOf(layer, firstRow = 0) {
  const { width, height } = layer;
  const { data } = layer.context.getImageData(0, 0, width, height);
  const bounds = { left: width, right: 0, top: height };
  for (let i = firstRow * width; i < width * height; i += 1) {
    if (data[i * 4 + 3] === 0) continue;
    const x = i % width;
    bounds.left = Math.min(bounds.left, x);
    bounds.right = Math.max(bounds.right, x + 1);
    bounds.top = Math.min(bounds.top, Math.floor(i / width));
  }
  return bounds;
}

// ---- two guests never keep quite still: the bee hovers, and the fish swims from side to side in its bowl
const BEE = { id: 'bumbles', height: 1.3, speed: 4.4 };
const FISH = { id: 'goldie-the-wish-fish', turnEvery: 0.8 }; // seconds

const restingLegs = ({ id }, time) => (id === FISH.id ? STEP_DRAWINGS[Math.floor(time / FISH.turnEvery) % STEP_DRAWINGS.length] : 'stand');
const hoverOf = ({ id }, time) => (id === BEE.id ? BEE.height * (0.5 + 0.5 * Math.sin(time * BEE.speed)) : 0);
