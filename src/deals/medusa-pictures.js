// What the evening looks like after a yes to Madame Dusa: two pictures for "it worked" and two for "it did not work". Every one
// of them takes her look, see cast/medusa-looks.js. They have the size and the floor of the pictures in deals/pictures.js.
const GOLD_OF_STATUES = PALETTE.gold;
const STONE_OF_STATUES = PALETTE.stone;
const STATUE_TONES = [{ from: 0.9, tone: 4 }, { from: 0.55, tone: 3 }, { from: 0.2, tone: 2 }, { from: 0, tone: 1 }];

// Two of the townspeople, caught in the middle of something.
const SCRATCHING_MAN = {
  id: 'picture-scratching-man', hair: 'black', top: 'green', raised: 'right',
  face: (brush) => { // drawn after the head, so the arm is in front of it
    const { green, skin } = PALETTE;
    brush(10, 10, 4, 2, green[3]);
    brush(13, 3, 2, 9, green[3]);
    brush(9, 0, 6, 3, skin[4]);
  },
};
// Somebody who carries something above his head, with one hand.
const carrierWith = (hair) => ({
  id: `picture-carrier-${hair}`, hair, top: 'purple', raised: 'right',
  face: (brush) => {
    const { purple, skin } = PALETTE;
    brush(10, 10, 4, 2, purple[3]);
    brush(12, 1, 2, 10, purple[3]);
    brush(12, -2, 3, 3, skin[3]);
  },
});
const YAWNING_MAN = {
  id: 'picture-yawning-man', hair: 'black', top: 'green',
  face: (brush) => {
    const { skin, red } = PALETTE;
    brush(4, 3, 6, 6, skin[3]);
    brush(4, 4, 2, 1, red[0]);
    brush(8, 4, 2, 1, red[0]);
    brush(6, 6, 3, 3, red[0]);
  },
};

// A finished figure in the colours of a statue: the lightness stays, the colour goes.
function asStatue(layer, ramp) {
  const { width, height } = layer;
  const statue = new PixelLayer(width, height);
  const { data } = layer.context.getImageData(0, 0, width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const place = (y * width + x) * 4;
      const [red, green, blue, alpha] = data.slice(place, place + 4);
      if (alpha === 0) continue;
      const lightness = (red * 0.3 + green * 0.59 + blue * 0.11) / 255;
      const isOutline = lightness < 0.12;
      const { tone } = STATUE_TONES.find(({ from }) => lightness >= from);
      statue.dot(x, y, isOutline ? OUTLINE : ramp[tone]);
    }
  }
  return statue;
}

function putStatue(layer, look, ramp, x, floor, options = {}) {
  const figure = standingFigure(look, options);
  const statue = asStatue(figure, ramp);
  layer.stamp(statue, x - SPRITE.footX, floor - SPRITE.footY);
}

function drawStand(layer, x, floor, ramp) {
  layer.outlined((part) => {
    part.rect(x - 7, floor - 3, 14, 4, ramp[2]);
    part.rect(x - 7, floor - 3, 14, 1, ramp[4]);
    part.rect(x + 4, floor - 2, 3, 3, ramp[1]);
  });
}

function drawShine(layer, x, y) {
  const { white } = PALETTE;
  layer.rect(x - 1, y, 3, 1, white[4]);
  layer.rect(x, y - 1, 1, 3, white[4]);
}

// Somebody who lies on his back: the standing figure, turned to its side. The head is at the left.
function lyingFigure({ canvas, width, height }) {
  const lying = new PixelLayer(height, width);
  const { context } = lying;
  context.translate(0, width);
  context.rotate(-Math.PI / 2);
  context.drawImage(canvas, 0, 0);
  return lying;
}

// ---- it worked, 1: they stand in the treasury, and the last one was just scratching his head
function drawGoldenPeople(layer, { look }) {
  const { purple, wood } = PALETTE;
  const [first, second] = TOWNSPEOPLE;
  const places = [[44, first], [62, second], [81, SCRATCHING_MAN]];
  drawEveningRoom(layer, purple);
  places.forEach(([x]) => drawStand(layer, x, 46, wood));
  places.forEach(([x, townsman]) => putStatue(layer, townsman, GOLD_OF_STATUES, x, 43, { isFlipped: true }));
  [[37, 22], [68, 32], [91, 26]].forEach(([x, y]) => drawShine(layer, x, y));
  putFigure(layer, look, 19, 48, { isSmiling: true });
}

// ---- it worked, 2: two servants carry one of them to the treasury. He was yawning.
function drawGoldenYawn(layer, { look }) {
  const golden = asStatue(standingFigure(YAWNING_MAN), GOLD_OF_STATUES);
  const lying = lyingFigure(golden);
  const middle = 18; // the row through the middle of the golden man
  drawEveningRoom(layer);
  layer.stamp(lying, 27, middle - SPRITE.width / 2);
  [[60, 'brown'], [82, 'red']].forEach(([x, hair]) => putFigure(layer, carrierWith(hair), x, 48, { isFlipped: true }));
  [[50, 11], [79, 15]].forEach(([x, y]) => drawShine(layer, x, y));
  putFigure(layer, look, 19, 48, { isSmiling: true });
}

// ---- it did not work, 1: she has looked into a mirror. Two of her people are still waiting.
function drawMedusaInTheMirror(layer, { look }) {
  const { gold, blue, white } = PALETTE;
  const [first, second] = TOWNSPEOPLE;
  const glass = new PixelLayer(14, 29);
  const reflection = standingFigure(look, { isFlipped: true });
  drawEveningRoom(layer);
  layer.outlined((part) => {
    part.rect(40, 11, 18, 33, gold[2]);
    part.rect(40, 11, 18, 1, gold[4]);
    part.rect(37, 43, 24, 4, gold[1]);
  });
  glass.rect(0, 0, 14, 29, blue[4]);
  glass.stamp(reflection, 7 - SPRITE.footX, 32 - SPRITE.footY);
  [[1, 5, 5, 1], [1, 8, 8, 1]].forEach(([fromX, fromY, toX, toY]) => glass.line(fromX, fromY, toX, toY, white[4]));
  layer.stamp(glass, 42, 13);
  putStatue(layer, look, STONE_OF_STATUES, 19, 48);
  putFigure(layer, first, 70, 48, { isFlipped: true });
  putFigure(layer, second, 86, 48, { isFlipped: true, isTired: true });
}

// ---- it did not work, 2: they have become stone, and the pigeons love them
function drawPigeon(layer, x, y, looks) {
  const { stone, white, orange } = PALETTE;
  const at = (from, wide) => (looks > 0 ? x + from : x + 6 - from - wide);
  layer.outlined((part) => {
    part.rect(at(-2, 3), y - 4, 3, 1, stone[2]); // the tail
    part.rect(at(0, 6), y - 4, 6, 3, white[2]);
    part.rect(at(1, 4), y - 1, 4, 1, white[1]);
    part.rect(at(1, 3), y - 4, 3, 2, white[1]);
    part.rect(at(4, 3), y - 7, 3, 3, white[0]);
    part.rect(at(7, 1), y - 6, 1, 1, orange[3]);
  });
  layer.dot(at(5, 1), y - 6, OUTLINE);
}

function drawStonePeople(layer, { look }) {
  const [first, second, third] = TOWNSPEOPLE;
  const places = [[46, first], [64, second], [82, third]];
  drawEveningOutside(layer);
  drawPictureMoon(layer, 64, 8, 5);
  places.forEach(([x, townsman]) => putStatue(layer, townsman, STONE_OF_STATUES, x, 48, { isFlipped: true }));
  [[43, 22, 1], [79, 22, -1], [70, 48, 1]].forEach(([x, y, looks]) => drawPigeon(layer, x, y, looks));
  putFigure(layer, look, 19, 48);
}

const MEDUSA_EVENINGS = [
  { outcome: 'worked', version: 1, draw: drawGoldenPeople },
  { outcome: 'worked', version: 2, draw: drawGoldenYawn },
  { outcome: 'failed', version: 1, draw: drawMedusaInTheMirror },
  { outcome: 'failed', version: 2, draw: drawStonePeople },
];
