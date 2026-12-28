// What a king has can be seen at once, before anybody reads a number: a richer king has a richer crown, and with more wood the fire
// at the back of the hall is bigger. Both follow every answer. The hall and the throne follow in the morning, see prosperity.js,
// and they have nothing new to show above 400 gold, so there the crown goes on.
const CROWN_STARTS = [1000, 3000, 8000]; // gold
const FIRE_STARTS = [1, 30, 100, 250]; // wood

// How many of the starts are reached.
const stepOf = (amount, starts) => starts.filter((start) => amount >= start).length;

// ---- the crown. The lowest row lies on the hair; the columns are those of KING_ROWS.
const RICH_CROWNS = [
  [
    '....R...R...R.....', '....g...g...g.....', '....gg.ggg.gg.....', '....lgggggggG.....', '....gBggRggBG.....', '....gggggggGG.....', '....lllllllgG.....',
  ],
  [
    '........R.........', '.......ggg........', '........g.........', '......gglgg.......', '.....gRRgRRG......', '....gRRRgRRRG.....', '....ggRggGRgG.....',
    '....lgggggggG.....', '....gBggRggBG.....', '....lllllllgG.....',
  ],
  [
    '........B.........', '.......lgg........', '........g.........', '......gglgg.......', '.....gRRgRRG......', '....gRRRgRRRG.....', '...lggRggGRggG....',
    '...gBggBggBggG....', '...lllllllllgG....', '....lgggggggG.....', '....gRggRggRG.....', '....lllllllgG.....',
  ],
];
const CROWN_LAYER = { width: 24, height: 20, bottom: 18 };
const CROWN_ON_KING = { x: 3, bottom: 10 }; // where the crown of KING_ROWS is in the drawing of the king
const CROWN_BEAM = { x: 12, half: KING_BEAM.half, strength: LIGHT.king, hasRim: false };

const richCrownSprites = new Map();
function richCrownSprite(step) {
  if (!richCrownSprites.has(step)) {
    const rows = RICH_CROWNS[step - 1];
    const layer = new PixelLayer(CROWN_LAYER.width, CROWN_LAYER.height);
    const top = CROWN_LAYER.bottom - rows.length + 1;
    layer.outlined((part) => part.map(rows, kingColors(), CROWN_ON_KING.x, top));
    richCrownSprites.set(step, layer);
  }
  return richCrownSprites.get(step);
}

// left and top are the corner of the king's head, see King.draw(). With less gold he wears the crown of prosperity.js.
function drawRichCrown(stamp, left, top, gold, isLit) {
  const step = stepOf(gold, CROWN_STARTS);
  if (step === 0) return;
  const plain = richCrownSprite(step);
  const sprite = isLit ? litLayer(plain, CROWN_BEAM) : plain;
  stamp(sprite, left, top + CROWN_ON_KING.bottom - CROWN_LAYER.bottom);
}

// ---- the fire: an iron basket at the wall between two windows. It stands still, so it does not call the eye away from the guest.
const FIRE_PLACE = { x: 97, y: 82 }; // the middle of its feet
const FIRE_LAYER = { width: 26, height: 30, middle: 13, floor: 28 };
const FLAME_TINT = 0.25; // the basket is as pale as the hall behind the people, only the fire glows
const HALL_FLAMES = [
  null,
  ['..O..', '.OYO.', '.YYO.'],
  ['...O...', '..OO...', '..OYO..', '.OYYOO.', '.OYLYO.', '.OYLYO.'],
  ['....O....', '...OO....', '...OOO...', '..OOYO.O.', '..OYYOOO.', '.OOYLYOO.', '.OYLLYYO.', '.OYLLLYO.'],
  ['.....O.....', '....OO.....', '....OOO....', '.O..OYOO...', '.OO.OYYO.O.', '.OOOYYYOOO.', '.OOYYLYYOO.', '.OYYLLLYYO.', '.OYLLLLLYO.', '..OYLLLYO..'],
];
const FIRE_COLORS = { O: PALETTE.orange[3], Y: PALETTE.gold[3], L: PALETTE.gold[4] };
const LOGS_ON_FIRE = [0, 1, 2, 3, 3];

function drawLogs(part, count, y) {
  const { middle } = FIRE_LAYER;
  const places = [[middle - 5, y], [middle + 1, y], [middle - 2, y - 2]];
  places.slice(0, count).forEach(([x, top]) => {
    part.rect(x, top, 5, 2, PALETTE.wood[2]);
    part.rect(x, top, 2, 2, PALETTE.wood[4]);
  });
}

function drawIronBasket(part) {
  const { middle, floor } = FIRE_LAYER;
  const iron = PALETTE.black;
  part.rect(middle - 7, floor - 7, 14, 1, iron[4]);
  part.rect(middle - 7, floor - 6, 14, 1, iron[3]);
  part.rect(middle - 6, floor - 5, 12, 2, iron[2]);
  part.rect(middle - 5, floor - 3, 2, 3, iron[2]);
  part.rect(middle + 3, floor - 3, 2, 3, iron[2]);
}

const fireSprites = new Map();
function fireSprite(step) {
  if (!fireSprites.has(step)) {
    const { width, height, middle, floor } = FIRE_LAYER;
    const basket = new PixelLayer(width, height);
    basket.outlined((part) => {
      if (step === 0) part.rect(middle - 4, floor - 8, 8, 1, PALETTE.stone[1]); // only ash
      drawLogs(part, LOGS_ON_FIRE[step], floor - 9);
      drawIronBasket(part);
    });
    tintHall(basket);
    const layer = new PixelLayer(width, height);
    const flame = HALL_FLAMES[step];
    if (flame) layer.map(flame, FIRE_COLORS, middle - Math.ceil(flame[0].length / 2), floor - 8 - flame.length);
    tintLayer(layer, FLAME_TINT);
    layer.stamp(basket);
    fireSprites.set(step, layer);
  }
  return fireSprites.get(step);
}

function drawHallFire(painter, wood) {
  const step = stepOf(wood, FIRE_STARTS);
  const { middle, floor } = FIRE_LAYER;
  const { x, y } = FIRE_PLACE;
  drawShadow(painter, x, y, 7);
  painter.stamp(fireSprite(step), x - middle, y - floor);
}
