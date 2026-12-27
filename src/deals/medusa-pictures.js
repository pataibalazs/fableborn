// The evening after a yes to Madame Dusa: her people are gold and stand in the treasury. It has the size and the floor of the
// pictures in deals/pictures.js.
const STATUE_TONES = [{ from: 0.9, tone: 4 }, { from: 0.55, tone: 3 }, { from: 0.2, tone: 2 }, { from: 0, tone: 1 }];

// He was in the middle of something.
const SCRATCHING_MAN = {
  id: 'picture-scratching-man', hair: 'black', top: 'green', raised: 'right',
  face: (brush) => { // drawn after the head, so the arm is in front of it
    const { green, skin } = PALETTE;
    brush(10, 10, 4, 2, green[3]);
    brush(13, 3, 2, 9, green[3]);
    brush(9, 0, 6, 3, skin[4]);
  },
};

// A finished figure as a golden statue: the lightness stays, the colour goes.
function asGoldenStatue(layer) {
  const { gold } = PALETTE;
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
      statue.dot(x, y, isOutline ? OUTLINE : gold[tone]);
    }
  }
  return statue;
}

function putGoldenStatue(layer, look, x, floor) {
  const figure = standingFigure(look, { isFlipped: true });
  const statue = asGoldenStatue(figure);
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

// The last one was just scratching his head.
function drawGoldenPeople(layer, { look }) {
  const { purple, wood } = PALETTE;
  const [first, second] = TOWNSPEOPLE;
  const places = [[44, first], [62, second], [81, SCRATCHING_MAN]];
  drawEveningRoom(layer, purple);
  places.forEach(([x]) => drawStand(layer, x, 46, wood));
  places.forEach(([x, townsman]) => putGoldenStatue(layer, townsman, x, 43));
  [[37, 22], [68, 32], [91, 26]].forEach(([x, y]) => drawShine(layer, x, y));
  putFigure(layer, look, 19, 48, { isSmiling: true });
}

EVENT_PICTURES[MEDUSA] = { draw: drawGoldenPeople };
