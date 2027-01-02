// The cart of the lumber yard. When it is full the horse comes from the left, turns round and pulls it away, brings the empty one back
// from the right and walks home. Meanwhile the logs wait in a small pile on the grass.
const CART_LOADS = [{ wide: 3, rows: 1 }, { wide: 3, rows: 2 }, { wide: 3, rows: 3 }, { wide: 4, rows: 3 }, { wide: 4, rows: 4 }]; // logs beside and above each other, for every level
const CART_PICTURE = { height: 54, floor: 40, wheel: 48, loadBottom: 29 };
const LOG_SPACE = { x: 8, y: 8 }; // a log is one square larger, so they share their outlines
const HORSE_VISIT = [ // one after the other, in seconds
  { name: 'wait', seconds: 0.6 }, { name: 'come', seconds: 2.8 }, { name: 'turn', seconds: 0.45 }, { name: 'hitch', seconds: 0.4 }, { name: 'pull', seconds: 4.2 },
  { name: 'gone', seconds: 0.6 }, { name: 'bring', seconds: 4.8 }, { name: 'unhitch', seconds: 0.5 }, { name: 'leave', seconds: 2.8 },
];
const HORSE_SECONDS = HORSE_VISIT.reduce((sum, { seconds }) => sum + seconds, 0);
const HORSE = { width: 64, height: 56, middle: 29, footY: 50, beforeCart: 33, far: 150, brings: 175 };
const HORSE_WALKS = ['come', 'pull', 'bring', 'leave'];
const CART_IS_HOME = ['none', 'unhitch', 'leave'];
const HORSE_TURN = [1, 0.6, -0.6, -1]; // how wide it is while it turns round
const MOST_WAITING_LOGS = 6;
const NEXT_LOG_AFTER = 0.25; // seconds

function drawWheel(part, x, y, radius) {
  const { wood, stone } = PALETTE;
  for (let i = 0; i < 40; i += 1) {
    const angle = (i / 40) * Math.PI * 2;
    part.rect(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 1, 1, wood[1]);
    part.rect(x + Math.cos(angle) * (radius - 1), y + Math.sin(angle) * (radius - 1), 1, 1, wood[3]);
  }
  part.rect(x - radius + 1, y, radius * 2 - 1, 1, wood[2]);
  part.rect(x, y - radius + 1, 1, radius * 2 - 1, wood[2]);
  part.dot(x, y, stone[3]);
}

const cartWidth = ({ wide }) => wide * LOG_SPACE.x + 12;

function drawCartPicture(load) {
  const { wood } = PALETTE;
  const { height, floor, wheel } = CART_PICTURE;
  const width = cartWidth(load);
  const postTop = floor - 1 - load.rows * LOG_SPACE.y;
  return outlinedThing(width, height, (part) => {
    [2, width - 5].forEach((x) => {
      part.rect(x, postTop, 2, floor - postTop, wood[2]);
      part.rect(x, postTop, 1, floor - postTop, wood[3]);
    });
    part.rect(4, floor - 2, width - 9, 2, wood[2]); // the low board in front of the logs
    part.rect(1, floor, width - 3, 4, wood[3]);
    part.rect(1, floor, width - 3, 1, wood[4]);
    part.rect(1, floor + 3, width - 3, 1, wood[1]);
    drawWheel(part, 9, wheel, 4);
    drawWheel(part, width - 10, wheel, 4);
  });
}

// The horse is Chestnut from the queue, in one picture for every way to put its legs.
function drawHorsePictures(look) {
  const poses = ['stand', ...STEP_DRAWINGS];
  const pictures = poses.map((legs) => {
    const layer = new PixelLayer(HORSE.width, HORSE.height);
    const parts = personSprite(look, { ...STANDING, legs }, false, 1);
    [parts.legs, parts.body, parts.head].forEach((part) => layer.stamp(part));
    return [legs, layer];
  });
  return Object.fromEntries(pictures);
}

// All rows but the highest one are full when the king comes.
const firstLoadOf = ({ wide, rows }) => Math.max(wide - 1, wide * (rows - 1));

// Where a log lies, from the left end of the cart: the highest row is always in the middle.
function placeOfLog(index, count, wide) {
  const row = Math.floor(index / wide);
  const inRow = Math.min(wide, count - row * wide);
  const free = (wide - inRow) * LOG_SPACE.x;
  return { row, x: 5 + Math.round(free / 2) + (index % wide) * LOG_SPACE.x };
}

// What is on the cart, what waits beside it, and where the horse is.
class CartLoad {
  constructor() {
    this.crew = ''; // as long as it stays the same, the logs are counted
    this.seen = 0;
    this.load = null; // until it is known how large the cart is
    this.waiting = 0;
    this.calledAt = null; // when the horse was called, null while it is at home
    this.lastLogAt = 0;
  }

  // The visit of the horse: its step, and which share of it is over.
  visitAt(time) {
    if (this.calledAt === null) return { name: 'none', share: 0 };
    let over = time - this.calledAt;
    for (const { name, seconds } of HORSE_VISIT) {
      if (over < seconds) return { name, share: over / seconds };
      over -= seconds;
    }
    return { name: 'none', share: 0 };
  }

  // Whether the last log came to rest on the others since the picture before this one.
  hasLogLanded(before, time) {
    const landsAt = this.lastLogAt + NEXT_LOG_AFTER;
    return before < landsAt && landsAt <= time;
  }

  // brought: how many logs the woodcutters have carried here until now.
  update(brought, { level, crew }, time) {
    const { wide, rows } = CART_LOADS[level - 1];
    const room = wide * rows;
    if (this.crew !== crew) {
      this.crew = crew;
      this.seen = brought;
      this.load = Math.min(this.load ?? firstLoadOf({ wide, rows }), room - 1);
      this.waiting = 0;
      this.calledAt = null;
    }
    this.waiting = Math.min(MOST_WAITING_LOGS, this.waiting + brought - this.seen);
    this.seen = brought;
    const isOver = this.calledAt !== null && time - this.calledAt >= HORSE_SECONDS;
    if (isOver) this.calledAt = null;
    const { name } = this.visitAt(time);
    if (name === 'gone') this.load = 0;
    const isHome = CART_IS_HOME.includes(name);
    const isNextOne = time - this.lastLogAt > NEXT_LOG_AFTER;
    if (isHome && isNextOne && this.waiting > 0 && this.load < room) {
      this.load += 1;
      this.waiting -= 1;
      this.lastLogAt = time;
    }
    if (name === 'none' && this.load >= room) this.calledAt = time;
  }
}

// How far the cart is from its place, and the horse from the cart.
function cartWays({ name, share }) {
  const moved = smooth(share);
  const cart = { pull: -moved * HORSE.far, gone: -HORSE.far, bring: (1 - moved) * HORSE.brings }[name] ?? 0;
  const horse = { none: 1, wait: 1, come: 1 - moved, leave: moved }[name] ?? 0;
  return { cart, horse: horse * HORSE.far };
}

function drawWaitingLogs(painter, cartX, count) {
  for (let i = 0; i < count; i += 1) {
    const isAbove = i > 2;
    const x = cartX + 2 + (i % 3) * LOG_SPACE.x + (isAbove ? 4 : 0);
    const y = CART_FLOOR - 9 - (isAbove ? LOG_SPACE.y : 0);
    painter.stamp(forestThing('logEnd'), x, y);
  }
}

// It is dark between the logs. count: without the one that is still falling.
function drawLogShadows(painter, { x, bottom, wide }, count) {
  const rows = Math.ceil(count / wide);
  for (let row = 0; row < rows; row += 1) {
    const inRow = Math.min(wide, count - row * wide);
    const first = placeOfLog(row * wide, count, wide);
    const isHighest = row === rows - 1;
    const notch = isHighest ? 2 : 0;
    painter.rect(x + first.x + 4, bottom - row * LOG_SPACE.y + notch, (inRow - 1) * LOG_SPACE.x + 1, LOG_SPACE.y + 1 - notch, OUTLINE);
  }
}

// Up between the cart and the horse, or with its end on the ground.
function drawShaft(painter, x, isUp) {
  const { wood } = PALETTE;
  const spots = Array.from({ length: 15 }, (_, i) => ({ left: x + 2 - i, top: CART_FLOOR - 11 + (isUp ? 0 : Math.round(i * 0.62)) }));
  spots.forEach(({ left, top }) => painter.rect(left - 1, top - 1, 4, 4, OUTLINE));
  spots.forEach(({ left, top }) => painter.rect(left, top, 2, 2, wood[3]));
}

function drawHorse(painter, pictures, x, { name, share }) {
  const { context } = painter;
  const isWalking = HORSE_WALKS.includes(name);
  const isTurning = name === 'turn';
  const drawing = Math.abs(Math.floor(x / 3)) % STEP_DRAWINGS.length;
  const picture = pictures[isWalking ? STEP_DRAWINGS[drawing] : 'stand'];
  const turned = HORSE_TURN[Math.min(HORSE_TURN.length - 1, Math.floor(share * HORSE_TURN.length))];
  const side = name === 'come' ? 1 : -1;
  const hop = isTurning ? Math.round(arch(share) * 2) : 0;
  context.save();
  context.translate(Math.round(x * ROOM_SCALE), 0);
  context.scale(isTurning ? turned : side, 1);
  painter.stamp(picture, -HORSE.middle, CART_FLOOR - HORSE.footY - hop);
  context.restore();
}

function drawCart(painter, { cartLoad, pictures, level, cartX }, time) {
  const visit = cartLoad.visitAt(time);
  const load = CART_LOADS[level - 1];
  const ways = cartWays(visit);
  const x = cartX + ways.cart;
  const isRolling = ways.cart !== 0;
  const bump = isRolling ? Math.round(Math.sin(x / 3) * 0.6) : 0;
  const isHitched = ways.horse === 0 && visit.name !== 'turn';
  const top = CART_FLOOR + 2 - CART_PICTURE.height + bump;
  const isNew = time - cartLoad.lastLogAt < NEXT_LOG_AFTER;
  drawWaitingLogs(painter, cartX, cartLoad.waiting);
  drawShaft(painter, x, isHitched);
  const lying = isNew ? cartLoad.load - 1 : cartLoad.load;
  drawLogShadows(painter, { x, bottom: top + CART_PICTURE.loadBottom, wide: load.wide }, lying);
  for (let i = 0; i < cartLoad.load; i += 1) {
    const place = placeOfLog(i, cartLoad.load, load.wide);
    const falling = isNew && i === cartLoad.load - 1 ? 3 : 0;
    painter.stamp(forestThing('logEnd'), x + place.x, top + CART_PICTURE.loadBottom - place.row * LOG_SPACE.y - falling);
  }
  painter.stamp(pictures.cart, x, top);
  if (ways.horse < HORSE.far) drawHorse(painter, pictures.horse, x - HORSE.beforeCart - ways.horse, visit);
}
