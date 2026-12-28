// The evenings of the beautiful statue, see late/statues.js: visitors around it, and the evening on which it lies on the ground.
// They are drawn for 96 x 52 squares.
{
  // The beautiful statue of the king: statueStands() has ten evenings on which the people are proud of it, statueFell() ten of the
  // evening on which they have pulled it down. The statue is the king of the game himself, in white marble. Every picture is
  // draw(layer) for 96 x 52 squares. All helpers start with "marble", and the file needs nothing but the files of the game.
  const MARBLE_WIDE = 96;

  const MARBLE_TALL = 52;
  const MARBLE_GLAD = { isSmiling: true };
  const MARBLE_GLAD_LEFT = { isSmiling: true, isFlipped: true };
  const MARBLE_SAD_LEFT = { isTired: true, isFlipped: true };

  function marbleSky(layer, bands) {
    bands.forEach(([top, color], index) => {
      layer.rect(0, top, MARBLE_WIDE, MARBLE_TALL - top, color);
      if (index === 0) return;
      for (let x = 0; x < MARBLE_WIDE; x += 2) layer.dot(x, top - 1, color);
    });
  }

  const marbleKing = () => ({
    id: 'marble-king', hair: 'brown', beard: 'brown', top: 'red', legs: 'white', hat: 'lateGoldCrown', back: LATE_TOOLS.cloak(PALETTE.red),
    front: (brush) => {
      brush(3, 12, 6, 1, PALETTE.gold[2]);
      brush(5, 13, 2, 2, PALETTE.gold[4]);
    },
  });

  function marblePut(layer, look, x, floor, { isFlipped = false, isSmiling = false, isTired = false, legs = 'stand' } = {}) {
    const pose = { ...STANDING, legs, smiling: isSmiling, eyesClosed: isTired };
    const parts = personSprite(look, pose, isFlipped, 1);
    const pieces = [parts.legs, parts.body, parts.head];
    pieces.forEach((part) => layer.stamp(part, x - SPRITE.footX, floor - SPRITE.footY));
    forgetDrawings(look);
  }

  function marbleFloor(layer, top, [edge, usual, line]) {
    layer.rect(0, top, MARBLE_WIDE, MARBLE_TALL - top, usual);
    layer.rect(0, top, MARBLE_WIDE, 1, edge);
    [[6, 3, 14], [40, 4, 18], [72, 3, 12], [22, 7, 16], [60, 7, 20]].forEach(([x, down, wide]) => layer.rect(x, top + down, wide, 1, line));
  }

  // From the lines around it to the brightest light.
  const MARBLE_TONES = {
    day: ['#5a5878', '#a9a6bd', '#cbc8d6', '#e6e3ea', '#f6f3f4', '#ffffff'],
    gold: ['#6a4e64', '#b99a9c', '#d8bcb0', '#f0dac4', '#fdeed8', '#fffaf0'],
    night: ['#2f3060', '#6a6f9e', '#8f96c0', '#b4bcdc', '#d3daf0', '#f0f4ff'],
  };

  // The king of the game, turned into marble: only how bright a square is counts, not its colour.
  function marbleFigure(tone = 'day', isFlipped = false) {
    const [, shade, , light] = MARBLE_TONES[tone];
    const figure = new PixelLayer(SPRITE.width, SPRITE.height);
    marblePut(figure, marbleKing(), SPRITE.footX, SPRITE.footY, { isFlipped });
    const image = figure.context.getImageData(0, 0, SPRITE.width, SPRITE.height);
    const tones = MARBLE_TONES[tone].map((color) => [1, 3, 5].map((from) => parseInt(color.slice(from, from + 2), 16)));
    const { data } = image;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      const bright = (data[i] * 0.45 + data[i + 1] * 0.4 + data[i + 2] * 0.15) / 255;
      const steps = [0.16, 0.27, 0.4, 0.56, 0.76];
      const step = steps.filter((limit) => bright > limit).length;
      [data[i], data[i + 1], data[i + 2]] = tones[step];
    }
    figure.context.putImageData(image, 0, 0);
    const chisel = (x, y, wide, tall, color) => figure.rect(isFlipped ? SPRITE.width - x - wide : x, y, wide, tall, color);
    chisel(19, 26, 10, 1, shade); // below the crown
    chisel(22, 30, 5, 1, light); // his brows
    chisel(23, 35, 4, 1, shade);
    [[20, 34, 4], [22, 37, 2], [25, 37, 2], [28, 34, 3]].forEach(([x, y, tall]) => chisel(x, y, 1, tall, shade));
    return figure;
  }

  // lean: how many squares the crown is beside the feet
  function marbleStatue(layer, x, floor, { tone = 'day', isFlipped = false, lean = 0 } = {}) {
    const figure = marbleFigure(tone, isFlipped);
    const left = x - SPRITE.footX;
    const top = floor - SPRITE.footY;
    for (let row = 0; row < SPRITE.height; row += 1) {
      const share = clamp((SPRITE.footY - row) / 29, 0, 1);
      const aside = Math.round(share * lean);
      layer.context.drawImage(figure.canvas, 0, row, SPRITE.width, 1, left + aside, top + row, SPRITE.width, 1);
    }
  }

  // The whole statue on its back, seen from the side: 38 wide, the shoes left and the crown right. gap: the head has come off.
  function marbleLying(layer, x, floor, tone = 'day', gap = 0) {
    const [line, shade, usual, light, bright, shine] = MARBLE_TONES[tone];
    layer.outlined((part) => {
      part.rect(x + 3, floor - 3, 20, 3, usual); // the cloak under him
      part.rect(x + 3, floor - 1, 20, 1, shade);
      part.rect(x, floor - 9, 3, 8, light); // the shoes
      part.rect(x, floor - 9, 3, 1, bright);
      part.rect(x + 3, floor - 7, 9, 5, light); // the legs
      part.rect(x + 3, floor - 7, 9, 1, shine);
      part.rect(x + 3, floor - 4, 9, 1, shade);
      part.rect(x + 11, floor - 9, 11, 7, usual); // the body
      part.rect(x + 11, floor - 9, 11, 1, bright);
      part.rect(x + 11, floor - 9, 1, 7, shade);
      part.rect(x + 14, floor - 7, 8, 3, light); // the arm, the hand rests on him
      part.rect(x + 14, floor - 4, 8, 1, shade);
      part.rect(x + 13, floor - 10, 4, 3, bright);
    }, line);
    const head = x + 22 + gap;
    layer.outlined((part) => {
      part.rect(head, floor - 11, 3, 6, usual); // the beard
      part.rect(head, floor - 9, 3, 1, shade);
      part.rect(head, floor - 7, 3, 1, shade);
      part.rect(head + 2, floor - 12, 9, 10, usual); // the hair
      part.rect(head + 3, floor - 12, 7, 6, bright); // the face looks up
      part.rect(head + 3, floor - 12, 7, 1, shine);
      part.rect(head + 5, floor - 13, 2, 1, shine);
      part.rect(head + 3, floor - 4, 8, 1, shade);
      part.rect(head + 11, floor - 13, 3, 11, light); // the crown
      part.rect(head + 11, floor - 13, 1, 11, shade);
      [13, 8, 4].forEach((up) => part.rect(head + 14, floor - up, 3, 2, bright));
    }, line);
    layer.rect(head + 8, floor - 11, 1, 2, line); // a closed eye
    layer.rect(head + 3, floor - 10, 1, 2, shade);
  }

  // The stone it stands on, with a golden crown on the front. x is its middle.
  function marbleBase(layer, x, floor, { tall = 13, half = 12, tone = 'day' } = {}) {
    const [line, shade, usual, light, bright] = MARBLE_TONES[tone];
    layer.outlined((part) => {
      part.rect(x - half + 2, floor - tall, half * 2 - 4, tall, usual);
      part.rect(x - half + 2, floor - tall, 3, tall, light);
      part.rect(x + half - 5, floor - tall, 3, tall, shade);
      part.rect(x - half, floor - tall, half * 2, 3, light);
      part.rect(x - half, floor - tall, half * 2, 1, bright);
      part.rect(x - half, floor - 3, half * 2, 3, usual);
      part.rect(x - half, floor - 3, half * 2, 1, light);
    }, line);
    if (tall < 12) return;
    const { gold } = PALETTE;
    layer.rect(x - 3, floor - 6, 6, 2, gold[2]);
    [-3, 0, 2].forEach((right) => layer.rect(x + right, floor - 8, 1, 2, gold[2]));
  }

  const MARBLE_PEOPLE = {
    farmer: { hair: 'orange', top: 'green', legs: 'brown', hat: 'straw' },
    lady: { hair: 'black', top: 'purple', skirt: true },
    lass: { hair: 'gold', top: 'teal', skirt: true },
    grandpa: { hair: 'white', beard: 'white', top: 'blue', legs: 'brown' },
    smith: { hair: 'black', beard: 'black', top: 'orange', legs: 'black', skin: 'tan' },
    boy: { hair: 'brown', top: 'gold', legs: 'brown', build: 'child' },
    girl: { hair: 'gold', top: 'pink', skirt: true, build: 'child' },
  };

  const marbleSomebody = (name, more = {}) => ({ ...MARBLE_PEOPLE[name], ...more, id: `marble-${name}-${Object.keys(more).join('-')}` });

  const marbleHolds = (name, thing, drawThing) => {
    const person = MARBLE_PEOPLE[name];
    const cloth = PALETTE[person.top];
    const skin = SKIN_TONES[person.skin ?? 'light'];
    const front = (brush) => {
      drawThing(brush);
      brush(10, 11, 3, 3, cloth[2]);
      brush(10, 11, 3, 1, cloth[3]);
      brush(12, 12, 2, 2, cloth[2]);
      brush(14, 12, 2, 2, skin[3]);
    };
    return { ...person, id: `marble-${name}-with-${thing}`, raised: 'right', front };
  };

  const marbleFlowers = (brush) => {
    brush(14, 9, 2, 6, PALETTE.green[2]);
    brush(12, 7, 7, 3, PALETTE.green[2]);
    [[12, 5, '#ff7f9c'], [15, 4, '#ffffff'], [17, 6, '#ffd35e'], [14, 7, '#ff7f9c']].forEach(([x, y, color]) => brush(x, y, 2, 2, color));
  };

  // Plain houses at the end of the square: [x, wide, height of the wall]
  function marbleHouses(layer, floor, houses, [wall, roof, window]) {
    houses.forEach(([x, wide, tall]) => {
      const roofTall = Math.round(wide * 0.45);
      layer.rect(x, floor - tall, wide, tall, wall);
      for (let row = 0; row < roofTall; row += 1) {
        const inset = Math.round((row / roofTall) * (wide / 2));
        layer.rect(x - 1 + inset, floor - tall - row - 1, wide + 2 - inset * 2, 1, roof);
      }
      if (!window) return;
      [Math.round(wide * 0.22), Math.round(wide * 0.62)].forEach((right) => layer.rect(x + right, floor - tall + 3, 2, 3, window));
    });
  }

  const MARBLE_SKIES = {
    gold: [[0, '#6a5aa4'], [7, '#a870a4'], [14, '#e48c84'], [21, '#ffb870'], [28, '#ffd894']],
    day: [[0, '#6cb0e0'], [9, '#94c8e4'], [18, '#c8dcd8'], [26, '#f4e0b0']],
    night: [[0, '#1b1f52'], [11, '#2a3070'], [22, '#434a92']],
    dusk: [[0, '#2c2c64'], [9, '#514680'], [18, '#8a5c88'], [26, '#c87c7c']],
  };

  const rope = '#c89a5c';

  LATE_PICTURES['statue-fine-good'] = (layer) => {
    marbleSky(layer, MARBLE_SKIES.gold);
    marbleHouses(layer, 41, [[-5, 20, 13], [16, 15, 10], [66, 15, 11], [82, 20, 14]], ['#a8646c', '#7c4660', '#ffe08c']);
    marbleFloor(layer, 41, ['#e8b488', '#c48c74', '#b47c68']);
    drawGlow(layer, 48, 17, 24, '255, 246, 214', 0.12);
    marbleBase(layer, 48, 46, { tone: 'gold' });
    marbleStatue(layer, 48, 33, { tone: 'gold' });
    marblePut(layer, marbleHolds('lady', 'flowers', marbleFlowers), 25, 49, MARBLE_GLAD);
    marblePut(layer, marbleSomebody('farmer', { item: 'sack' }), 9, 50, MARBLE_GLAD);
    marblePut(layer, marbleSomebody('grandpa'), 72, 49, MARBLE_GLAD_LEFT);
    marblePut(layer, marbleSomebody('girl'), 87, 50, MARBLE_GLAD_LEFT);
  };

  LATE_PICTURES['statue-fine-bad'] = (layer) => {
    marbleSky(layer, MARBLE_SKIES.dusk);
    marbleHouses(layer, 41, [[-5, 18, 12], [34, 15, 10], [52, 17, 12], [82, 18, 13]], ['#6c4a70', '#4c3458', null]);
    marbleFloor(layer, 41, ['#a87c80', '#7c5c70', '#6c5064']);
    marbleBase(layer, 18, 45, { tone: 'gold' });
    layer.rect(35, 48, 38, 2, 'rgba(30, 16, 44, .3)');
    marbleLying(layer, 34, 48, 'gold');
    layer.rect(48, 37, 1, 11, rope); // the rope is still around him
    layer.line(48, 48, 54, 51, rope);
    layer.line(54, 51, 30, 50, rope);
    marblePut(layer, marbleKing(), 84, 49, MARBLE_SAD_LEFT);
  };
}
