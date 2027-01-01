// What came of a yes that is only seen in the evening: Kingsley and three feasts. The brushes for
// figures, rooms and coins are in pictures.js, those for the light of candles in evening-places.js.

// ==== brushes ====
function drawBandedSky(layer, colors, tall = 8) {
  colors.forEach((color, i) => layer.rect(0, i * tall, DEAL_PICTURE.width, DEAL_PICTURE.height, color));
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

function drawWoodenBox(part, x, y, wide, floor) {
  const { wood } = PALETTE;
  part.rect(x, y, wide, floor - y, wood[2]);
  part.rect(x, y, wide, 2, wood[4]);
  part.rect(x + 1, Math.round((y + floor) / 2) + 1, wide - 2, 1, wood[1]);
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

// Everything that she has wished for is there: the golden carriage, the rose garden and the ring with its stone.
const WEDDING_PLACES = { arch: 54, king: 48, bride: 65, guest: 89, hen: 36, ring: { x: 59, y: 33 }, floor: 47 }; // "ring" is its stone

function drawGoldenCarriage(part, x, floor) {
  const { gold, blue, red, wood } = PALETTE;
  const rows = ['.....yyyyyy.....', '...yyGGGGGGyy...', '..yGGGGGGGGGGy..', '.yGbbbbbbGooGGo.', '.yGbBBBBbGoyGGo.', '.yGbBBBBbGoyGGo.', '.yGbbbbbbGoyGGo.', '..yGGrGGGGooGo..', '...oooooooooo...'];
  part.map(rows, { y: gold[4], G: gold[3], o: gold[2], b: blue[4], B: blue[3], r: red[3] }, x, floor - 15);
  part.rect(x + 7, floor - 17, 2, 2, gold[3]);
  [x + 3, x + 12].forEach((middle) => {
    fillDisc(part, middle, floor - 4, 3, gold[1]);
    fillDisc(part, middle, floor - 4, 2, wood[4]);
    part.rect(middle, floor - 4, 1, 1, gold[1]);
  });
}

function drawRoseBush(layer, x, floor, wide) {
  const { leaf, red, pink, white } = PALETTE;
  const colors = [red[3], pink[3], red[3], white[4]];
  layer.outlined((part) => {
    part.rect(x + 1, floor - 6, wide - 2, 7, leaf[2]);
    part.rect(x, floor - 4, wide, 5, leaf[2]);
    part.rect(x + 2, floor - 7, wide - 5, 1, leaf[3]);
  });
  for (let i = 0; i < Math.floor(wide / 3); i += 1) layer.rect(x + 1 + i * 3, floor - 5 + ((i * 2) % 5), 2, 2, colors[i % 4]);
}

// The place without the people, also for the picture that moves.
function drawWeddingGarden(layer) {
  const { arch, floor } = WEDDING_PLACES;
  drawBandedSky(layer, SUNSET);
  drawMeadow(layer, 40);
  layer.outlined((part) => drawGoldenCarriage(part, 6, 45));
  drawFlowerArch(layer, arch, floor);
}

// In front of everybody.
function drawRoseGarden(layer) {
  drawRoseBush(layer, -2, 51, 15);
  drawRoseBush(layer, 14, 52, 12);
  drawRoseBush(layer, 72, 52, 11);
  drawRoseBush(layer, 84, 51, 15);
}

function drawIsabellaWedding(layer) {
  const { king, bride, guest, hen, floor } = WEDDING_PLACES;
  const [dancer] = DANCERS;
  drawWeddingGarden(layer);
  putFigure(layer, withArmsUp(dancer), guest, floor, { isFlipped: true, isSmiling: true });
  putFigure(layer, TODAYS_LOOKS['kingsley-knockoff'], king, floor); // the only drawing of the king on his feet
  putFigure(layer, TODAYS_LOOKS['florian-holdstill bride'], bride, floor, { isFlipped: true, isSmiling: true });
  putHen(layer, hen, 51);
  drawRoseGarden(layer);
}
