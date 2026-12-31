// The room of the deals: a wall of planks with one large cork board, and beside it the king's secretary at a small, low desk. What hangs
// on the board belongs to the page, see place.js. She helps in the room of the quests as well, at a larger desk. Everything is measured from
// the top of the whole picture.
const DEAL_BOARD = { x: 42, y: 2, width: 163, height: 98, frame: 3 }; // deal-room.css knows where it is
const DEAL_ROOM = { floor: 102, plank: 13, corkDots: 260 };
const DEAL_FLOOR = 94; // in the rooms of the quests and of the food
const DEAL_DESK = { x: 56, y: 100, width: 54 };
const SECRETARY = {
  x: 82, footY: 106, blinkEvery: 5, blinkSeconds: 0.14,
  look: { hair: 'black', top: 'green', skirt: true, hat: 'dealsBun' },
};

// A tight knot of hair with a pencil in it.
HATS.dealsBun = (brush) => {
  const hair = PALETTE.black;
  brush(4, -3, 4, 3, hair[2]);
  brush(4, -3, 3, 1, hair[3]);
  brush(8, -3, 2, 1, PALETTE.gold[3]);
  brush(2, -1, 2, 1, PALETTE.gold[3]);
};

const DEALS_ICON = [
  '.UUUUUUUUUUU.', 'UTPPPPPPPPPTU', '.qPPPPPPPPPq.', '.qPttttttPPq.', '.qPPPPPPPPPq.', '.qPtttttttPq.', '.qPPPPPPPPPq.',
  '.qPttttPRRRq.', '.qPPPPPRRcRR.', 'UTPPPPPRcRRRU', '.UUUUUUURRRU.', '.......R...R.',
];
ICONS.deals = {
  size: [15, 14],
  draw(layer) {
    layer.outlined((part) => part.map(DEALS_ICON, TROPHY_INKS, 1, 1));
  },
};

// The floor of the rooms of the quests and of the food.
function drawDealFloor(layer) {
  drawPlanks(layer, 0, DEAL_FLOOR, VIEW.width, PLACE_HEIGHT - DEAL_FLOOR, 7);
  layer.rect(0, DEAL_FLOOR, VIEW.width, 1, PALETTE.wood[0]);
}

function drawDealDesk(part) {
  const { wood, plaster, blue, white, gold, red } = PALETTE;
  const { x, y, width } = DEAL_DESK;
  part.rect(x + 2, y + 3, width - 4, PLACE_HEIGHT - y - 5, wood[3]);
  part.rect(x + 2, y + 3, width - 4, 1, wood[1]);
  [x + 5, x + width - 19].forEach((left) => {
    part.rect(left, y + 6, 14, 6, wood[2]);
    part.rect(left + 5, y + 8, 4, 1, gold[3]);
  });
  part.rect(x, y, width, 3, wood[4]);
  part.rect(x, y + 2, width, 1, wood[2]);
  [0, 1, 2].forEach((sheet) => part.rect(x + 4 + (sheet % 2), y - 2 - sheet * 2, 11, 2, sheet === 1 ? plaster[3] : plaster[4]));
  part.rect(x + 7, y - 7, 2, 1, red[3]); // a seal on the topmost paper
  part.rect(x + 39, y - 4, 6, 4, blue[2]); // ink, with a feather in it
  part.rect(x + 40, y - 4, 3, 1, blue[4]);
  part.line(x + 43, y - 5, x + 48, y - 13, white[4]);
  part.line(x + 44, y - 5, x + 49, y - 12, white[2]);
}

// It is evening in all these rooms, so the papers stand out.
function dimDealRoom(layer) {
  tintLayer(layer, 0.42);
  layer.context.fillStyle = 'rgba(29, 18, 48, .3)';
  layer.context.fillRect(0, 0, VIEW.width, PLACE_HEIGHT);
}

function drawSecretary(eyesClosed) {
  return drawAtDesk(SECRETARY.look, eyesClosed, drawDealDesk);
}

// Whoever helps the king there is behind the desk, so the desk is drawn over them.
function drawAtDesk(look, eyesClosed, drawDesk) {
  const layer = new PixelLayer(VIEW.width, PLACE_HEIGHT);
  const pose = { ...STANDING, eyesClosed, smiling: true };
  const { legs, body, head } = personSprite(look, pose, false, 1);
  const left = SECRETARY.x - SPRITE.footX;
  const top = SECRETARY.footY - SPRITE.footY;
  [legs, body, head].forEach((part) => layer.stamp(part, left, top));
  layer.outlined(drawDesk);
  return layer;
}

// ---- the room itself
function drawCorkBoard(part) {
  const { wood, plaster } = PALETTE;
  const { x, y, width, height, frame } = DEAL_BOARD;
  const inside = { x: x + frame, y: y + frame, width: width - 2 * frame, height: height - 2 * frame };
  part.rect(x, y, width, height, wood[3]);
  part.rect(x, y, width, 1, wood[4]);
  part.rect(x, y + height - 1, width, 1, wood[1]);
  part.rect(inside.x, inside.y, inside.width, inside.height, plaster[1]);
  for (let i = 0; i < DEAL_ROOM.corkDots; i += 1) {
    const dotX = inside.x + Math.floor(noiseAt(i, 1) * inside.width);
    const dotY = inside.y + Math.floor(noiseAt(i, 2) * inside.height);
    part.dot(dotX, dotY, plaster[0]);
  }
}

function drawDealRoom() {
  const { wood } = PALETTE;
  const { floor, plank } = DEAL_ROOM;
  const layer = new PixelLayer(VIEW.width, PLACE_HEIGHT);
  for (let x = 0; x < VIEW.width; x += plank) {
    layer.rect(x, 0, plank, floor, wood[2]);
    layer.rect(x, 0, 1, floor, wood[1]);
  }
  drawPlanks(layer, 0, floor, VIEW.width, PLACE_HEIGHT - floor, 7);
  layer.rect(0, floor - 3, VIEW.width, 3, wood[3]);
  layer.rect(0, floor - 3, VIEW.width, 1, wood[4]);
  layer.rect(0, floor, VIEW.width, 1, wood[0]);
  layer.outlined(drawCorkBoard);
  tintLayer(layer, 0.36);
  layer.context.fillStyle = 'rgba(29, 18, 48, .2)';
  layer.context.fillRect(0, 0, VIEW.width, PLACE_HEIGHT);
  return layer;
}

// ---- the secretary at the small desk: the back of the chair is behind her, her arms lie on the desk, and below it are her skirt and her feet
const CLERK = { x: 2, y: 64, width: 38, height: 40, middle: 19, top: 27 }; // "top" is that of the desk
const CLERK_TIMES = { blinkEvery: 4.7, blinkSeconds: 0.14, writeEvery: 6, writeSeconds: 2.6, strokes: 5 }; // strokes in one second
const QUILL = [[0, 3], [1, 4], [1, 5], [2, 6], [2, 7], [3, 8]]; // above the desk

function drawClerkChair(part) {
  const { wood, red } = PALETTE;
  const { middle, top } = CLERK;
  part.rect(middle - 9, top - 16, 18, 20, wood[1]);
  part.rect(middle - 9, top - 16, 18, 1, wood[3]);
  part.rect(middle - 7, top - 13, 14, 16, red[1]);
  part.rect(middle - 7, top - 13, 14, 1, red[2]);
}

function drawBelowClerkDesk(part) {
  const { wood, green, skin, brown } = PALETTE;
  const { middle, top } = CLERK;
  part.rect(middle - 9, top + 6, 18, 2, wood[2]);
  [middle - 9, middle + 7].forEach((x) => part.rect(x, top + 8, 2, 4, wood[1]));
  part.rect(middle - 6, top + 5, 12, 3, green[2]);
  part.rect(middle - 6, top + 8, 12, 1, green[1]);
  part.rect(middle, top + 6, 1, 3, green[1]);
  [middle - 4, middle + 1].forEach((x) => part.rect(x, top + 9, 3, 1, skin[2]));
  [middle - 5, middle + 1].forEach((x) => part.rect(x, top + 10, 4, 2, brown[1]));
}

function drawClerkDesk(part) {
  const { wood, gold } = PALETTE;
  const { middle, top, width } = CLERK;
  part.rect(1, top, width - 2, 3, wood[4]);
  part.rect(1, top + 2, width - 2, 1, wood[2]);
  part.rect(3, top + 3, width - 6, 3, wood[3]);
  part.rect(3, top + 3, width - 6, 1, wood[1]);
  part.rect(middle - 2, top + 4, 4, 1, gold[3]);
  [3, width - 6].forEach((x) => {
    part.rect(x, top + 6, 3, 6, wood[3]);
    part.rect(x + 2, top + 6, 1, 6, wood[2]);
  });
}

function drawClerkPapers(part) {
  const { plaster, blue } = PALETTE;
  const { top } = CLERK;
  part.rect(3, top - 2, 7, 2, plaster[4]);
  part.rect(4, top - 4, 6, 2, plaster[3]);
  part.rect(31, top - 3, 4, 3, blue[2]); // ink
  part.rect(31, top - 3, 2, 1, blue[4]);
}

function drawClerkArms(part, handX) {
  const { green, skin } = PALETTE;
  const { middle, top } = CLERK;
  part.rect(middle - 8, top - 5, 3, 4, green[2]);
  part.rect(middle - 7, top - 2, 5, 2, green[2]);
  part.rect(middle - 2, top - 2, 2, 2, skin[3]);
  part.rect(middle + 5, top - 5, 3, 4, green[2]);
  part.rect(middle + 4, top - 2, 3, 2, green[2]);
  part.rect(middle + 2 + handX, top - 2, 2, 2, skin[3]);
}

function drawClerk({ isWriting = false, eyesClosed = false } = {}) {
  const { width, height, middle, top } = CLERK;
  const { white } = PALETTE;
  const layer = new PixelLayer(width, height);
  const handX = isWriting ? -1 : 0;
  const pose = { ...STANDING, smiling: true, armsHidden: true, handsHidden: true, eyesClosed };
  const { body, head } = personSprite(SECRETARY.look, pose, false, 1);
  layer.outlined(drawClerkChair);
  [body, head].forEach((part) => layer.stamp(part, middle - SPRITE.footX, top + 7 - SPRITE.footY));
  layer.context.clearRect(0, top + 1, width, height);
  layer.outlined(drawBelowClerkDesk);
  layer.outlined(drawClerkDesk);
  layer.outlined(drawClerkPapers);
  layer.outlined((part) => part.rect(middle - 4, top - 1, 9, 2, white[4])); // the paper that she writes on
  layer.outlined((part) => drawClerkArms(part, handX));
  QUILL.forEach(([x, y]) => layer.dot(middle + 3 + handX + x, top - y, white[4]));
  return layer;
}

const drawClerkFrames = () => ({ usual: drawClerk(), blinking: drawClerk({ eyesClosed: true }), writing: drawClerk({ isWriting: true }) });

// What she does at this moment: she writes for a while, then she rests her hand.
function clerkFrameAt(time) {
  const { blinkEvery, blinkSeconds, writeEvery, writeSeconds, strokes } = CLERK_TIMES;
  const isBlinking = time % blinkEvery < blinkSeconds;
  const isWriting = time % writeEvery < writeSeconds;
  const stroke = Math.floor(time * strokes) % 2;
  if (isBlinking) return 'blinking';
  return isWriting && stroke === 0 ? 'writing' : 'usual';
}
