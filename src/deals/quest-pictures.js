// What came of a yes that is only seen in the evening: the two knights and their dragon, Kingsley, and three feasts. The brushes for
// figures, rooms and coins are in pictures.js, those for the light of candles in evening-places.js.

// ==== brushes ====
function drawBandedSky(layer, colors, tall = 8) {
  colors.forEach((color, i) => layer.rect(0, i * tall, DEAL_PICTURE.width, DEAL_PICTURE.height, color));
}

function drawFewStars(layer, places) {
  places.forEach(([x, y]) => layer.dot(x, y, PALETTE.white[2]));
}

function drawMeadow(layer, top, ramp = PALETTE.grass) {
  layer.rect(0, top, DEAL_PICTURE.width, DEAL_PICTURE.height, ramp[1]);
  layer.rect(0, top, DEAL_PICTURE.width, 1, ramp[2]);
}

const SUNSET = [PALETTE.purple[1], PALETTE.purple[2], PALETTE.orange[1], PALETTE.orange[2], PALETTE.orange[3]];

// Somebody in the middle of a step.
function putStriding(layer, look, x, floor, isFlipped = false) {
  const { legs, body, head } = personSprite(look, { ...STANDING, legs: 'stride' }, isFlipped, 1);
  [legs, body, head].forEach((part) => layer.stamp(part, x - SPRITE.footX, floor - SPRITE.footY));
  forgetDrawings(look);
}

// Somebody with both arms up in the air. onHead(brush) draws a hat or a mask.
function withArmsUp({ id, skin = 'light', hair, top, legs, onHead }) {
  const { figure, chest, headOf, shortHair } = LOOK_TOOLS;
  const tone = SKIN_TONES[skin];
  const cloth = PALETTE[top];
  const look = figure((brush, pose, drawLegsOf) => {
    drawLegsOf(PALETTE[legs]);
    chest(brush, cloth, tone, { left: 'none', right: 'none', long: 8 });
    brush(-1, 10, 3, 3, cloth[3]);
    brush(-2, 6, 2, 5, cloth[3]);
    brush(-2, 4, 2, 2, tone[3]);
    brush(10, 10, 3, 3, cloth[2]);
    brush(12, 6, 2, 5, cloth[2]);
    brush(12, 4, 2, 2, tone[3]);
    headOf(brush, pose, { skin: tone });
    shortHair(brush, PALETTE[hair]);
    onHead?.(brush);
  });
  return { ...look, id };
}

// A sack that stands on the floor, open and full of gold.
function drawGoldSack(part, x, floor) {
  const { dirt, gold, red } = PALETTE;
  part.rect(x + 1, floor - 8, 9, 8, dirt[4]);
  part.rect(x, floor - 6, 11, 5, dirt[4]);
  part.rect(x + 8, floor - 7, 3, 6, dirt[3]);
  part.rect(x + 2, floor - 9, 7, 2, red[2]);
  part.rect(x + 2, floor - 11, 7, 2, gold[3]);
  part.rect(x + 3, floor - 12, 4, 1, gold[4]);
  part.rect(x + 7, floor - 10, 2, 1, gold[1]);
}

function drawOpenChest(part, x, floor, isFull = true) {
  const { wood, gold, black } = PALETTE;
  part.rect(x, floor - 15, 18, 5, wood[2]);
  part.rect(x, floor - 15, 18, 1, wood[4]);
  part.rect(x + 1, floor - 11, 16, 2, black[1]);
  part.rect(x, floor - 9, 18, 9, wood[3]);
  part.rect(x + 14, floor - 9, 4, 9, wood[2]);
  part.rect(x, floor - 9, 18, 1, gold[2]);
  part.rect(x + 7, floor - 9, 4, 4, gold[3]);
  part.rect(x + 8, floor - 7, 2, 1, gold[1]);
  if (!isFull) return;
  part.rect(x + 2, floor - 11, 14, 2, gold[3]);
  part.rect(x + 4, floor - 13, 9, 2, gold[3]);
  part.rect(x + 5, floor - 13, 3, 1, gold[4]);
  part.rect(x + 11, floor - 11, 2, 1, gold[1]);
}

function drawWoodenBox(part, x, y, wide, floor) {
  const { wood } = PALETTE;
  part.rect(x, y, wide, floor - y, wood[2]);
  part.rect(x, y, wide, 2, wood[4]);
  part.rect(x + 1, Math.round((y + floor) / 2) + 1, wide - 2, 1, wood[1]);
}

// ==== the dragon of the two knights ====
// g, G and d are its skin from light to dark, y the spikes and the belly, h the horns, o and O the wing.
const DRAGON_COLORS = { g: PALETTE.green[3], G: PALETTE.green[2], d: PALETTE.green[1], l: PALETTE.green[4], y: PALETTE.gold[3], h: PALETTE.plaster[3], e: OUTLINE, o: PALETTE.orange[2], O: PALETTE.orange[3] };
// It lies on the ground with the head to the left.
const SLEEPING_DRAGON = [
  '......................y.....................',
  '....................y.gg..y.................',
  '..................gggggggggg..y.............',
  '................gggllllgggggggg.............',
  '...h..h.......ggglllggggggggggggg...........',
  '...hh.hh.....ggglggggggggggggggggg..........',
  '....gggggg..gggggggggggggggggggggGg.........',
  '..gggggggggggggggggggggggggggggggGGg........',
  '.gglggggggggggggg.ggggggggggggggggGG........',
  'ggggeeegggggggggggggggggggggggggggGGG.......',
  'gGgggggggggggggggggggggggggggggggGGGG....y..',
  'ggggggggggGyyyyyyyyyygggggggggggGGGGG...yy..',
  '.dddddddGGyyyyyyyyyyyyGGgggggggGGGGGgggggg..',
  '..GGGGGG..gggGGyyyyyGGggggGGGGGGGGGgggggg...',
];
const FOLDED_WING = ['...ooooooooo...', '.ooOOOoOOOoOoo.', 'oOOOOoOOOoOOOOo', 'oOOOoOOOoOOOoo.', 'oOo.oOOoOOo....', '.o...oo.oo.....'];
const DRAGON_HEAD = [ // a large one, full and happy
  '........h...h.......', '........hh..hh......', '.........gggggg.....', '.......gggggggggy...', '..ggg.ggglgggggggy..', '.ggggggggeegggggg...', 'gdgggggegggeggggggy.',
  'gggggggggggggggggg..', 'gggggggggggggggggG..', 'gegggggggegggggggGy.', '.geeeeeeeggggggGGG..', '..dddddddggggGGGG...', '........ggggggGGG...',
];
const Z_ROWS = ['zzzz', '..z.', '.z..', 'zzzz'];

// The eye of somebody who has lost.
function drawCross(layer, x, y) {
  [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]].forEach(([right, down]) => layer.dot(x + right, y + down, OUTLINE));
}

function fillOval(part, centerX, centerY, wide, high, color) {
  for (let row = -high; row <= high; row += 1) {
    const half = Math.round(wide * Math.sqrt(1 - (row / (high + 0.5)) ** 2));
    part.rect(centerX - half, centerY + row, half * 2 + 1, 1, color);
  }
}

// The helmet of a knight, and nobody in it.
function drawEmptyHelmet(layer, { hat }, x, floor) {
  layer.outlined((part) => {
    const brush = gridBrush(part, x - 6, floor - 10, false);
    HATS[hat](brush);
    brush(4, 4, 8, 2, OUTLINE);
  });
}

function drawSmoke(layer, x, y) {
  const puffs = [[0, 0], [1, -2], [0, -4], [-1, -6], [0, -8]];
  puffs.forEach(([right, up], i) => layer.rect(x + right, y + up, i < 2 ? 2 : 1, 2, PALETTE.white[1]));
}

const NIGHT_OF_EVENFALL = [PALETTE.blue[0], PALETTE.blue[0], '#24296b', '#24296b', PALETTE.blue[1]];

// ==== Sir Evenfall ====
// Good: he stands on the dragon, and there are two sacks of gold.
function drawEvenfallVictory(layer, { look }) {
  const { green, red } = PALETTE;
  drawBandedSky(layer, NIGHT_OF_EVENFALL);
  drawFewStars(layer, [[5, 6], [20, 3], [14, 17], [52, 5], [90, 8], [84, 22]]);
  drawPictureMoon(layer, 36, 14, 9);
  drawMeadow(layer, 41);
  layer.outlined((part) => {
    part.map(SLEEPING_DRAGON, DRAGON_COLORS, 42, 34);
    part.rect(41, 46, 3, 3, red[3]); // the tongue
  });
  layer.map(FOLDED_WING, DRAGON_COLORS, 57, 37);
  layer.rect(46, 43, 3, 1, green[3]);
  drawCross(layer, 46, 42);
  putFigure(layer, look, 65, 35);
  layer.outlined((part) => [7, 21].forEach((x) => drawGoldSack(part, x, 48)));
}

// Bad: his helmet hangs on a gravestone, and the dragon sleeps on.
function drawEvenfallGrave(layer, { look }) {
  const { stone, white, leaf, dirt } = PALETTE;
  const moonSign = ['.mm.', 'mm..', 'mm..', '.mm.'];
  drawBandedSky(layer, NIGHT_OF_EVENFALL);
  drawFewStars(layer, [[5, 6], [36, 4], [44, 12], [66, 5], [90, 8], [78, 16]]);
  drawMeadow(layer, 41, leaf);
  layer.outlined((part) => {
    part.rect(12, 26, 18, 21, stone[3]);
    part.rect(14, 24, 14, 2, stone[3]);
    part.rect(27, 26, 3, 21, stone[2]);
    part.rect(12, 26, 1, 21, stone[4]);
  });
  layer.map(moonSign, { m: stone[1] }, 19, 33);
  layer.outlined((part) => {
    part.rect(8, 46, 26, 3, dirt[2]);
    part.rect(10, 45, 22, 1, dirt[3]);
  });
  drawEmptyHelmet(layer, look, 21, 26);
  layer.outlined((part) => part.map(SLEEPING_DRAGON, DRAGON_COLORS, 46, 34));
  layer.map(FOLDED_WING, DRAGON_COLORS, 61, 37);
  layer.map(Z_ROWS, { z: white[4] }, 49, 27);
  layer.map(Z_ROWS, { z: white[1] }, 55, 19);
}

// ==== Sir Oddbright ====
// Good: the dragon lies on its back, and he shows the chest.
function drawOddbrightVictory(layer, { look }) {
  const { green, gold, orange, plaster, red } = PALETTE;
  drawBandedSky(layer, SUNSET);
  drawMeadow(layer, 40);
  layer.outlined((part) => fillCorners(part, [[22, 46], [40, 38], [56, 46], [48, 50], [28, 50]], orange[2])); // a wing under it
  layer.outlined((part) => {
    part.line(50, 44, 58, 47, green[3]);
    part.line(50, 45, 58, 48, green[2]);
    fillOval(part, 37, 40, 16, 7, green[3]);
    fillOval(part, 37, 37, 13, 4, gold[3]);
    [28, 33, 38, 43].forEach((x) => part.rect(x, 35, 1, 5, gold[2]));
    [[24, 28], [31, 26], [41, 26], [48, 28]].forEach(([x, y]) => {
      part.rect(x, y, 4, 9, green[3]);
      part.rect(x + 3, y, 1, 9, green[2]);
      [0, 2].forEach((claw) => part.rect(x + claw, y - 1, 1, 1, plaster[4]));
    });
  });
  layer.outlined((part) => part.map([...DRAGON_HEAD].reverse(), { ...DRAGON_COLORS, e: green[3] }, 5, 36));
  layer.rect(21, 39, 4, 6, green[3]); // the neck
  layer.outlined((part) => { // the tongue
    part.rect(4, 36, 4, 2, red[3]);
    part.rect(3, 37, 2, 6, red[3]);
  });
  drawCross(layer, 13, 41);
  layer.outlined((part) => drawOpenChest(part, 58, 49));
  putFigure(layer, look, 84, 48, { isFlipped: true });
}

// Bad: lunch is over.
function drawOddbrightLunch(layer, { look }) {
  const { green, gold, orange, plaster, brown, black, wood, blue } = PALETTE;
  drawBandedSky(layer, SUNSET);
  drawMeadow(layer, 40);
  layer.outlined((part) => fillCorners(part, [[74, 28], [88, 12], [94, 18], [93, 30], [84, 34]], orange[2])); // a wing
  [[88, 14, 79, 30], [89, 15, 87, 32]].forEach((rib) => layer.line(...rib, orange[1]));
  layer.outlined((part) => {
    part.rect(76, 45, 18, 4, green[2]); // the tail
    fillOval(part, 66, 34, 17, 14, green[3]);
    fillOval(part, 64, 36, 12, 11, gold[3]);
    [30, 34, 38, 42].forEach((y) => part.rect(54, y, 18, 1, gold[2]));
    [48, 72].forEach((x) => {
      part.rect(x, 45, 11, 4, green[3]);
      [1, 4, 7].forEach((claw) => part.rect(x + claw, 47, 2, 2, plaster[4]));
    });
  });
  layer.outlined((part) => part.map(DRAGON_HEAD, DRAGON_COLORS, 52, 9));
  layer.outlined((part) => { // his sword is a good toothpick
    part.line(45, 31, 54, 19, black[3]);
    part.line(46, 31, 55, 19, black[2]);
    part.rect(43, 31, 6, 2, blue[3]);
    part.rect(43, 33, 3, 6, wood[2]);
  });
  layer.outlined((part) => { // the arm that holds it
    part.rect(47, 34, 12, 4, green[3]);
    part.rect(47, 37, 12, 1, green[2]);
    part.rect(43, 33, 4, 5, green[3]);
    [34, 36].forEach((y) => part.rect(42, y, 2, 1, plaster[4]));
  });
  layer.rect(58, 34, 1, 4, green[3]);
  layer.outlined((part) => drawGoldSack(part, 83, 50));
  drawEmptyHelmet(layer, look, 14, 48);
  layer.outlined((part) => [28, 35].forEach((x) => {
    part.rect(x, 42, 4, 6, brown[2]);
    part.rect(x, 46, 6, 2, brown[1]);
  }));
  drawSmoke(layer, 14, 34);
  [29, 36].forEach((x) => drawSmoke(layer, x, 38));
}

// ==== Kingsley Knockoff ====
const crossFace = (browColor, skinTone = 'light') => (brush) => {
  const skin = SKIN_TONES[skinTone];
  brush(4, 7, 5, 2, skin[3]);
  brush(4, 3, 2, 1, browColor);
  brush(5, 4, 2, 1, browColor);
  brush(8, 4, 1, 1, browColor);
  brush(9, 3, 1, 1, browColor);
  brush(6, 8, 3, 1, '#7a1f2e');
};

const CROSS_PEOPLE = {
  strong: { id: 'quest-strong-cross', build: 'round', skin: 'tan', hair: 'black', style: 'bald', top: 'brown', legs: 'black', hat: 'tall', face: crossFace(PALETTE.black[0], 'tan') },
  redhead: { id: 'quest-redhead-cross', hair: 'orange', top: 'green', legs: 'brown', hat: 'pointed', capColor: 'purple', face: crossFace(PALETTE.orange[1]) },
  woman: { id: 'quest-woman-cross', skin: 'brown', hair: 'black', style: 'braids', top: 'gold', skirt: true, apron: true, hat: 'straw', face: crossFace(PALETTE.black[0], 'brown') },
};

const withFront = (look, name, drawMore) => {
  const front = (brush, pose) => {
    look.front?.(brush, pose);
    drawMore(brush, pose);
  };
  return { ...look, id: `${look.id}-${name}`, front };
};

// One arm reaches out to the front.
const withArmOut = (look, name = 'arm-out', drawThing = () => {}) => {
  const cloth = PALETTE[look.top];
  const skin = SKIN_TONES[look.skin ?? 'light'];
  const drawArm = (brush) => {
    drawThing(brush);
    brush(10, 12, 4, 2, cloth[2]);
    brush(10, 14, 4, 1, cloth[1]);
    brush(14, 12, 2, 2, skin[3]);
  };
  return withFront({ ...look, raised: 'right' }, name, drawArm);
};

const splatOf = (part, x, y, [dark, light]) => {
  part.rect(x, y, 4, 3, dark);
  part.rect(x + 1, y - 1, 2, 5, dark);
  part.rect(x + 1, y, 2, 2, light);
};

// He has told them what the king thinks of their hats.
function drawKingsleyHats(layer, { look }) {
  const { red, white, gold, green } = PALETTE;
  const egg = [white[4], gold[3]];
  const tomato = [red[3], red[4]];
  const thrower = (brush) => { brush(14, 9, 3, 3, red[3]); brush(15, 8, 1, 1, green[3]); };
  const animal = (sprite, pose) => {
    look.animal(sprite, pose);
    splatOf(sprite, 18, 38, egg);
    splatOf(sprite, 24, 35, tomato);
    splatOf(sprite, 28, 42, egg);
  };
  const dirtyKingsley = { ...look, id: `${look.id}-dirty`, animal };
  const crowd = [withArmOut(CROSS_PEOPLE.redhead, 'thrower', thrower), CROSS_PEOPLE.woman, CROSS_PEOPLE.strong];
  drawEveningOutside(layer);
  layer.outlined((part) => drawWoodenBox(part, 8, 41, 20, 49));
  putFigure(layer, dirtyKingsley, 18, 41);
  crowd.forEach((person, i) => putFigure(layer, person, 53 + i * 17, 48, { isFlipped: true }));
  layer.outlined((part) => {
    [[34, 21], [36, 47]].forEach(([x, y]) => {
      fillDisc(part, x, y, 1, red[3]);
      part.dot(x, y - 2, green[3]);
    });
  });
}

// ==== Bridget Again ====
function drawWeddingCake(part, x, floor) {
  const { white, pink, red } = PALETTE;
  for (let row = 0; row < 7; row += 1) { // seven floors
    const half = 13 - row * 1.5;
    const y = floor - 5 * (row + 1);
    part.rect(x - half, y, half * 2, 5, white[3]);
    part.rect(x + half - 3, y, 3, 5, white[1]);
    part.rect(x - half, y, half * 2, 1, pink[3]);
    for (let left = -half + 1; left < half - 1; left += 3) part.rect(x + left, y + 1, 1, 1, pink[3]);
  }
  part.rect(x - 1, floor - 38, 3, 3, red[3]);
}

// The cake has seven floors, and the groom of today stands beside it.
function drawBridgetCake(layer, { look }) {
  const { purple, wood, gold, white, red } = PALETTE;
  const shirt = (brush) => {
    brush(4, 10, 3, 6, white[4]);
    brush(4, 10, 3, 1, red[2]);
  };
  const groom = { id: 'quest-groom', hair: 'brown', top: 'black', legs: 'black', hat: 'tall', front: shirt };
  drawEveningRoom(layer, [purple[0], purple[1]]);
  [22, 74].forEach((x) => drawGlow(layer, x, 9, 11));
  [22, 74].forEach((x) => layer.outlined((part) => { // candles on the wall
    part.rect(x - 2, 13, 5, 2, gold[2]);
    part.rect(x, 9, 1, 4, white[4]);
    part.rect(x, 6, 1, 3, gold[4]);
  }));
  putFigure(layer, look, 17, 47);
  putFigure(layer, groom, 80, 47, { isFlipped: true, isSmiling: true });
  layer.outlined((part) => {
    part.rect(33, 43, 30, 2, wood[4]);
    [36, 57].forEach((x) => part.rect(x, 45, 3, 5, wood[2]));
  });
  layer.outlined((part) => drawWeddingCake(part, 48, 43));
}

// ==== Sir Rave of the Crab ====
const DANCERS = [
  { id: 'quest-dancer-one', hair: 'orange', top: 'green', legs: 'brown' },
  { id: 'quest-dancer-two', skin: 'tan', hair: 'black', top: 'gold', legs: 'blue' },
];

const putHen = (layer, x, floor, side = 1) => {
  const { body, head } = drawHen(side);
  [body, head].forEach((part) => layer.stamp(part, x - HEN_SPRITE.width / 2, floor - HEN_SPRITE.floor));
};

// The town dances, and so do the hens. The crab dances on a box in the middle.
function drawRaveNight(layer, { look }) {
  const { wood, red, gold, green, blue } = PALETTE;
  const lights = [red[3], gold[3], green[3], blue[3]];
  const [one, two] = DANCERS.map((dancer) => withArmsUp(dancer));
  drawEveningOutside(layer);
  for (let x = 0; x < DEAL_PICTURE.width; x += 1) layer.dot(x, 2 + Math.round(Math.sin((x / 48) * Math.PI) ** 2 * 3), wood[1]);
  for (let i = 0; i < 12; i += 1) {
    const x = 4 + i * 8;
    const y = 3 + Math.round(Math.sin((x / 48) * Math.PI) ** 2 * 3);
    layer.rect(x, y, 2, 3, lights[i % 4]);
  }
  layer.outlined((part) => drawWoodenBox(part, 27, 39, 42, 48));
  putFigure(layer, look, 48, 39);
  putStriding(layer, one, 9, 46);
  putStriding(layer, two, 87, 46, true);
  putHen(layer, 20, 51, 1);
  putHen(layer, 76, 51, -1);
}

// ==== Isabella Rose ====
function drawFlowerArch(layer, x, floor) {
  const { leaf, red, pink, white } = PALETTE;
  const flowers = [red[3], pink[3], white[4]];
  layer.outlined((part) => {
    for (let angle = 0; angle <= 180; angle += 3) {
      const turn = (angle * Math.PI) / 180;
      part.rect(x - Math.cos(turn) * 23 - 1, 23 - Math.sin(turn) * 19, 4, 4, leaf[2]);
    }
    [x - 24, x + 22].forEach((left) => part.rect(left, 23, 4, floor - 23, leaf[2]));
  });
  for (let i = 0; i <= 12; i += 1) {
    const turn = (i * 15 * Math.PI) / 180;
    layer.rect(x - Math.cos(turn) * 23, 23 - Math.sin(turn) * 19 + 1, 2, 2, flowers[i % 3]);
  }
  [28, 34, 40].forEach((y, i) => [x - 23, x + 23].forEach((left) => layer.rect(left, y, 2, 2, flowers[i % 3])));
}

const RICE = [[19, 23], [17, 18], [22, 17], [20, 12], [27, 13], [30, 18], [24, 9]]; // the same on the other side

function drawIsabellaWedding(layer, { look }) {
  const { white } = PALETTE;
  const [one, two] = DANCERS.map((dancer) => withArmsUp(dancer));
  const king = TODAYS_LOOKS['kingsley-knockoff']; // the only drawing of the king on his feet
  drawBandedSky(layer, SUNSET);
  drawMeadow(layer, 40);
  drawFlowerArch(layer, 47, 47);
  putFigure(layer, one, 10, 47, { isSmiling: true });
  putFigure(layer, two, 86, 47, { isFlipped: true, isSmiling: true });
  putFigure(layer, king, 39, 47);
  putFigure(layer, look, 58, 47, { isFlipped: true });
  RICE.forEach(([x, y]) => [x, 95 - x].forEach((left) => layer.rect(left, y, 1, 2, white[4])));
  putHen(layer, 24, 51);
}
