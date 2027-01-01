// What a king has can be seen at once, before anybody reads a number: a richer king has a richer crown. It follows every answer. The hall
// and the throne follow in the morning, see prosperity.js, and they have nothing new to show above 400 gold, so there the crown goes on.
const CROWN_STARTS = [1000, 3000, 8000]; // gold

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
