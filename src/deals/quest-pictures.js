// What came of a yes that is only seen in the evening: the three knights, the boy with the pot and Kingsley, who is not the king.
// Two pictures for every outcome, so that one of them can be chosen. These pictures are not in the game yet: no page loads this
// file. The brushes for figures, rooms and coins are in pictures.js.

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

// Somebody in any pose, see STANDING in people.js.
function posedFigure(look, { isFlipped = false, ...pose } = {}) {
  const { legs, body, head } = personSprite(look, { ...STANDING, ...pose }, isFlipped, 1);
  const whole = blankSprite();
  [legs, body, head].forEach((part) => whole.stamp(part));
  forgetDrawings(look);
  return whole;
}

function putPosed(layer, look, x, floor, pose) {
  const figure = posedFigure(look, pose);
  layer.stamp(figure, x - SPRITE.footX, floor - SPRITE.footY);
}

// On the back, with the head to the left and the face up. "floor" is where the back is.
function putLying(layer, look, x, floor, pose) {
  const figure = posedFigure(look, pose);
  const lying = new PixelLayer(SPRITE.height, SPRITE.width);
  lying.context.translate(0, SPRITE.width);
  lying.context.rotate(-Math.PI / 2);
  lying.context.drawImage(figure.canvas, 0, 0);
  const back = SPRITE.width - SPRITE.footX + 6;
  layer.stamp(lying, x, floor - back);
}

// A knight without the sword.
function emptyHanded(look) {
  const front = (brush, pose) => {
    const bodyOnly = (x, y, width, height, color) => { if (x < 12) brush(x, y, width, height, color); };
    look.front(bodyOnly, pose);
  };
  return { ...look, id: `${look.id}-empty-handed`, front };
}

const withFront = (look, name, drawMore) => {
  const front = (brush, pose) => {
    look.front?.(brush, pose);
    drawMore(brush, pose);
  };
  return { ...look, id: `${look.id}-${name}`, front };
};

// ---- the people of the town: the same as the angry villagers of the throne room
const crossFace = (browColor, skinTone = 'light') => (brush) => {
  const skin = SKIN_TONES[skinTone];
  brush(4, 7, 5, 2, skin[3]);
  brush(4, 3, 2, 1, browColor);
  brush(5, 4, 2, 1, browColor);
  brush(8, 4, 1, 1, browColor);
  brush(9, 3, 1, 1, browColor);
  brush(6, 8, 3, 1, '#7a1f2e');
};
const QUEST_PEOPLE = {
  strong: { id: 'quest-strong', build: 'round', skin: 'tan', hair: 'black', style: 'bald', top: 'brown', legs: 'black' },
  redhead: { id: 'quest-redhead', hair: 'orange', top: 'green', legs: 'brown' },
  woman: { id: 'quest-woman', skin: 'brown', hair: 'black', style: 'braids', top: 'gold', skirt: true, apron: true },
  boy: { id: 'quest-boy', build: 'child', hair: 'gold', top: 'blue', legs: 'brown' },
  mother: { id: 'quest-mother', hair: 'brown', style: 'bun', top: 'green', skirt: true, apron: true },
};
const CROSS_PEOPLE = {
  strong: { ...QUEST_PEOPLE.strong, id: 'quest-strong-cross', face: crossFace(PALETTE.black[0], 'tan') },
  redhead: { ...QUEST_PEOPLE.redhead, id: 'quest-redhead-cross', face: crossFace(PALETTE.orange[1]) },
  woman: { ...QUEST_PEOPLE.woman, id: 'quest-woman-cross', face: crossFace(PALETTE.black[0], 'brown') },
};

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

// ---- things
function drawPitchforkOnGround(layer, x, y) {
  const { wood, stone } = PALETTE;
  layer.outlined((part) => {
    part.rect(x, y, 15, 1, wood[3]);
    part.rect(x + 15, y - 2, 1, 5, stone[3]);
    [-2, 0, 2].forEach((shift) => part.rect(x + 16, y + shift, 4, 1, stone[4]));
  });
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

function drawCoinStack(part, x, floor, count) {
  const { gold } = PALETTE;
  for (let i = 0; i < count; i += 1) {
    const y = floor - 2 * (i + 1);
    part.rect(x, y, 5, 1, gold[i === count - 1 ? 4 : 3]);
    part.rect(x, y + 1, 5, 1, gold[1]);
  }
}

// A window with the night behind it.
function drawNightWindow(layer, x, y, hasMoon = true) {
  const { wood, blue, white, plaster } = PALETTE;
  layer.outlined((part) => part.rect(x, y, 16, 16, wood[3]));
  layer.rect(x + 2, y + 2, 12, 12, blue[0]);
  layer.dot(x + 4, y + 11, white[2]);
  if (hasMoon) fillDisc(layer, x + 11, y + 5, 2, plaster[4]);
  layer.rect(x + 7, y + 2, 1, 12, wood[2]);
  layer.rect(x + 2, y + 8, 12, 1, wood[2]);
}

// ---- the animals of the quests
const HORSE_HEAD = [
  '.....m.3.....', '....mm433....', '...mm44333...', '..mmm444e33..', '..mm4444e333.', '..mm444433333', '.mmm444332222', '.mm44443.222.',
  '.mm44443.....', 'mmm44433.....', 'mm444433.....', 'mm444433.....', 'm4444433.....',
];

// A horse that looks to the right. x is the middle of its back, "floor" is where it stands.
function drawQuestHorse(part, x, floor, { coat, mane, isGalloping = false }) {
  const { black, wood } = PALETTE;
  const at = (left, top, wide, tall, color) => part.rect(x + left, floor - 24 + top, wide, tall, color);
  const headColors = { m: mane[3], 4: coat[4], 3: coat[3], 2: coat[2], e: OUTLINE };
  if (isGalloping) {
    at(-18, 8, 7, 2, mane[3]); // the tail
    at(-20, 9, 5, 2, mane[2]);
    at(8, 15, 5, 3, coat[2]); at(12, 17, 5, 2, coat[2]); at(17, 17, 2, 3, black[2]);
    at(-11, 15, 4, 4, coat[2]); at(-15, 18, 5, 2, coat[2]); at(-17, 18, 2, 3, black[2]);
    at(5, 16, 4, 3, coat[3]); at(8, 18, 5, 2, coat[3]); at(13, 19, 2, 3, black[2]);
    at(-8, 16, 4, 4, coat[3]); at(-11, 20, 4, 2, coat[3]); at(-13, 20, 2, 3, black[2]);
  } else {
    at(-14, 8, 3, 11, mane[3]);
    [[-9, 2], [-5, 3], [6, 2], [10, 3]].forEach(([left, tone]) => {
      at(left, 15, 3, 7, coat[tone]);
      at(left, 22, 3, 2, black[2]);
    });
  }
  at(-10, 7, 21, 1, coat[4]);
  at(-11, 8, 23, 8, coat[3]);
  at(-11, 8, 9, 3, coat[4]);
  at(-10, 15, 21, 2, coat[2]);
  part.map(HORSE_HEAD, headColors, x + 6, floor - 28);
  at(15, 1, 1, 3, wood[2]); // the bridle
}

// The upper half of somebody in the saddle, and the leg on our side.
function putRider(layer, look, x, floor, legRamp) {
  const { blue, brown } = PALETTE;
  const hips = SPRITE.footY - 6;
  const upper = new PixelLayer(SPRITE.width, hips);
  upper.stamp(posedFigure(look));
  layer.outlined((part) => {
    part.rect(x - 7, floor - 18, 14, 4, blue[2]); // the saddle
    part.rect(x - 7, floor - 18, 14, 1, blue[3]);
  });
  layer.stamp(upper, x - SPRITE.footX, floor - 17 - hips);
  layer.outlined((part) => {
    part.rect(x - 1, floor - 17, 4, 7, legRamp[3]);
    part.rect(x + 2, floor - 17, 1, 7, legRamp[2]);
    part.rect(x - 1, floor - 10, 5, 2, brown[1]);
  });
}

const DRAGON_COLORS = { g: PALETTE.green[3], G: PALETTE.green[2], d: PALETTE.green[1], l: PALETTE.green[4], y: PALETTE.gold[3], Y: PALETTE.gold[4], h: PALETTE.plaster[3], e: OUTLINE, w: PALETTE.white[4], r: PALETTE.red[3], o: PALETTE.orange[2], O: PALETTE.orange[3] };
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

// It sits and looks to the left.
const SITTING_DRAGON = [
  '....h..h........',
  '....hh.hh.......',
  '....gggggy......',
  '..gggwegggy.....',
  '.gggggggggg.....',
  '.gdgggggggGy....',
  '.gggggggggG.....',
  '..dddgggGG..o...',
  '....lyygGGyoO...',
  '...gyyyygGoOO.o.',
  '..ggyyyygGOOoOO.',
  '..g.yyyyggGOOO..',
  '..ggyyyyggGGO...',
  '....yyyygGGGy...',
  '...gyyyygGGGG..y',
  '..gggyygggGGG.yg',
  '..gggg.ggggGGggg',
  '.ggggg.gggggGgg.',
];

// ==== Sir Evenfall ====
// Good: everything on the table stands in pairs.
function drawEvenfallPairs(layer, { look }) {
  const { black, blue, wood } = PALETTE;
  const pairs = [3, 5, 2, 4];
  drawEveningRoom(layer, [black[1], blue[0]]);
  drawNightWindow(layer, 39, 4);
  putFigure(layer, look, 16);
  layer.outlined((part) => {
    part.rect(33, 35, 61, 3, wood[4]);
    [36, 87].forEach((x) => part.rect(x, 38, 4, 10, wood[3]));
  });
  pairs.forEach((count, i) => {
    const x = 36 + i * 15;
    layer.outlined((part) => drawCoinStack(part, x, 35, count));
    layer.outlined((part) => drawCoinStack(part, x + 6, 35, count));
  });
}

// Good: two robbers ran away before he had started.
const robberMask = (brush) => {
  const { white, red } = PALETTE;
  brush(1, -2, 10, 3, red[2]); // a cloth around the head
  brush(2, -3, 7, 1, red[2]);
  brush(2, -2, 4, 1, red[3]);
  brush(1, 1, 10, 1, red[1]);
  brush(-1, 0, 2, 3, red[2]);
  brush(1, 3, 10, 3, OUTLINE);
  brush(5, 3, 1, 2, white[4]);
  brush(8, 3, 1, 2, white[4]);
  brush(6, 7, 2, 2, '#7a1f2e');
};

function drawEvenfallRobbers(layer, { look }) {
  const { blue } = PALETTE;
  const robber = withArmsUp({ id: 'quest-robber', hair: 'brown', top: 'stone', legs: 'black', onHead: robberMask });
  drawBandedSky(layer, [blue[0], blue[0], '#24296b', '#24296b', blue[1]]);
  drawFewStars(layer, [[5, 6], [40, 4], [56, 11], [66, 3], [88, 8], [76, 15], [48, 19]]);
  drawPictureMoon(layer, 22, 14, 10);
  drawMeadow(layer, 41);
  putFigure(layer, look, 18);
  layer.outlined((part) => drawGoldSack(part, 35, 47));
  layer.outlined((part) => drawGoldSack(part, 48, 47));
  putPosed(layer, robber, 68, 46, { legs: 'stride' });
  putPosed(layer, robber, 85, 46, { legs: 'stride' });
}

// He holds out one hand, and there is no glove on it. The sleeve is of metal like the rest of him.
const withBareHand = (look, name, drawThing = () => {}) => {
  const { black, skin } = PALETTE;
  const drawArm = (brush) => {
    drawThing(brush);
    brush(9, 12, 4, 3, black[3]);
    brush(9, 14, 4, 1, black[1]);
    brush(12, 11, 1, 5, black[4]); // the edge where the glove was
    brush(13, 12, 3, 2, skin[3]);
    brush(13, 14, 2, 1, skin[2]);
    brush(0, 16, 2, 2, black[4]); // the other hand still has one
  };
  return withFront({ ...emptyHanded(look), raised: 'right' }, name, drawArm);
};

// Bad: the dragon sleeps on, with the gold under it and his glove on its tail.
const DRAGON_GLOVE = ['k.k.k..', 'k.k.k..', 'kKkKk.k', 'kKKKkkk', 'kKKKkk.', '.kkkk..', '.rrrr..'];
const Z_ROWS = ['zzzz', '..z.', '.z..', 'zzzz'];

function drawEvenfallDragon(layer, { look }) {
  const { black, stone, blue, gold, red, white } = PALETTE;
  drawBandedSky(layer, [black[1]]);
  [[34, 8, 9], [58, 4, 12], [80, 10, 8], [44, 20, 7], [88, 24, 7]].forEach(([x, y, wide]) => layer.rect(x, y, wide, 1, black[2]));
  fillCorners(layer, [[0, 0], [22, 0], [28, 14], [31, 43], [0, 43]], stone[0]); // the way out of the cave
  fillCorners(layer, [[0, 0], [19, 0], [25, 14], [28, 43], [0, 43]], blue[1]);
  drawFewStars(layer, [[5, 5], [14, 9], [22, 18], [3, 20]]);
  layer.rect(0, 42, DEAL_PICTURE.width, 10, stone[1]);
  layer.rect(0, 42, DEAL_PICTURE.width, 1, stone[2]);
  layer.outlined((part) => {
    fillCorners(part, [[37, 48], [48, 36], [84, 36], [95, 48]], gold[2]);
    for (let i = 0; i < 9; i += 1) drawPictureCoin(part, 37 + i * 6, 43 - (i % 2) * 3);
  });
  layer.outlined((part) => part.map(SLEEPING_DRAGON, DRAGON_COLORS, 44, 24));
  layer.map(FOLDED_WING, DRAGON_COLORS, 59, 27);
  layer.outlined((part) => part.map(DRAGON_GLOVE, { k: black[4], K: black[3], r: red[3] }, 85, 27));
  layer.map(Z_ROWS, { z: white[4] }, 42, 17);
  layer.map(Z_ROWS, { z: white[1] }, 48, 9);
  putFigure(layer, withBareHand(look, 'bare-hand'), 14);
}

// Bad: home in the rain. The sack is empty, and somebody else lives in it now.
const emptySack = (brush) => {
  const { dirt, black, white } = PALETTE;
  brush(14, 14, 3, 2, dirt[4]);
  brush(13, 16, 5, 2, dirt[4]);
  brush(13, 18, 6, 3, dirt[4]);
  brush(12, 21, 8, 3, dirt[4]);
  [[14, 17, 5], [17, 19, 5]].forEach(([x, y, tall]) => brush(x, y, 1, tall, dirt[3])); // folds
  brush(13, 22, 6, 2, black[0]); // the open end
  brush(12, 22, 2, 1, dirt[3]);
  brush(16, 24, 1, 2, white[1]); // the thread
};

function drawEvenfallRain(layer, { look }) {
  const { blue, stone, black, gold, dirt } = PALETTE;
  drawBandedSky(layer, [stone[0], stone[0], stone[0], stone[1], stone[1]]);
  drawMeadow(layer, 40, PALETTE.leaf);
  fillCorners(layer, [[80, 40], [86, 40], [70, 52], [20, 52]], dirt[2]); // the way home
  drawSmallHouse(layer, 76, 30, gold[3]);
  for (let row = 0; row < 5; row += 1) {
    for (let column = 0; column < 9; column += 1) {
      const place = row * 9 + column;
      const x = column * 11 + (row % 2) * 5 + Math.floor(noiseAt(place, 1) * 4);
      const y = row * 10 + Math.floor(noiseAt(place, 2) * 5) - 2;
      layer.line(x, y, x - 1, y + 3, blue[3]);
    }
  }
  [[6, 45, 12], [60, 48, 14]].forEach(([x, y, wide]) => {
    layer.rect(x, y, wide, 1, blue[3]);
    layer.rect(x + 1, y + 1, wide - 2, 1, blue[2]);
  });
  putFigure(layer, withBareHand(look, 'empty-sack', emptySack), 36, 45);
  layer.outlined((part) => part.rect(45, 47, 3, 2, black[3])); // the spider
}

// ==== Sir Oddbright ====
const SUNSET = [PALETTE.purple[1], PALETTE.purple[2], PALETTE.orange[1], PALETTE.orange[2], PALETTE.orange[3]];
const WHITE_HORSE = { coat: [PALETTE.white[0], PALETTE.white[0], PALETTE.white[1], PALETTE.white[2], PALETTE.white[3]], mane: PALETTE.gold };

function drawQuestCastle(part, x, floor) {
  const { stone, roof, gold } = PALETTE;
  const tower = (left, wide, tall) => {
    part.rect(left, floor - tall, wide, tall, stone[3]);
    part.rect(left + wide - 2, floor - tall, 2, tall, stone[2]);
    for (let row = 0; row < 7; row += 1) {
      const half = Math.ceil(((row + 1) * (wide + 2)) / 14);
      part.rect(left + wide / 2 - half, floor - tall - 7 + row, half * 2, 1, roof[row > 4 ? 2 : 3]);
    }
    part.rect(left + wide / 2 - 1, floor - tall + 4, 2, 4, gold[3]);
  };
  part.rect(x - 14, floor - 13, 28, 13, stone[3]);
  for (let left = -14; left < 14; left += 4) part.rect(x + left, floor - 15, 2, 2, stone[3]);
  part.rect(x - 3, floor - 8, 6, 8, stone[0]);
  tower(x - 18, 8, 20);
  tower(x + 10, 8, 20);
}

// Good: three times around the castle, with the gold.
function drawOddbrightLaps(layer, { look }) {
  const { dirt, white } = PALETTE;
  drawBandedSky(layer, SUNSET, 7);
  drawMeadow(layer, 30);
  [[44, 17], [33, 11], [22, 5]].forEach(([wide, tall]) => {
    for (let angle = 0; angle < 360; angle += 1) {
      const turn = (angle * Math.PI) / 180;
      const x = 68 + Math.cos(turn) * wide;
      const y = 33 + Math.sin(turn) * tall;
      if (y > 31) layer.rect(x, y, 2, 2, dirt[4]);
    }
  });
  layer.outlined((part) => drawQuestCastle(part, 70, 34));
  layer.outlined((part) => drawQuestHorse(part, 23, 49, { ...WHITE_HORSE, isGalloping: true }));
  putRider(layer, look, 23, 49, white);
  layer.outlined((part) => drawGoldSack(part, 6, 33));
}

// Bad: he sits in the mud, and the horse runs off with the gold.
const MUD_ON_KNIGHT = [[3, 13, 3, 2], [7, 17, 2, 2], [3, 1, 2, 2], [8, -1, 2, 1], [9, 12, 2, 2], [2, 7, 2, 1]];
const muddy = (look) => {
  const { dirt } = PALETTE;
  const dirtyHat = (brush) => {
    HATS[look.hat](brush);
    MUD_ON_KNIGHT.forEach(([x, y, wide, tall]) => { if (y < 9) brush(x, y, wide, tall, dirt[3]); });
  };
  HATS.questMuddy = dirtyHat;
  const dirtyFront = (brush) => MUD_ON_KNIGHT.forEach(([x, y, wide, tall]) => { if (y > 9) brush(x, y, wide, tall, dirt[3]); });
  return { ...withFront(emptyHanded(look), 'muddy', dirtyFront), hat: 'questMuddy' };
};

// Somebody who sits on the ground with the legs to the front.
function putSitting(layer, look, x, floor, { legRamp, legRows = 6, pose }) {
  const { brown } = PALETTE;
  const hips = SPRITE.footY - legRows;
  const upper = new PixelLayer(SPRITE.width, hips);
  upper.stamp(posedFigure(look, pose));
  layer.stamp(upper, x - SPRITE.footX, floor - 3 - hips);
  layer.outlined((part) => {
    part.rect(x - 4, floor - 4, 13, 4, legRamp[3]);
    part.rect(x - 4, floor - 1, 13, 1, legRamp[2]);
    part.rect(x + 9, floor - 6, 3, 6, brown[1]);
  });
}

function drawOddbrightFall(layer, { look }) {
  const { dirt, white } = PALETTE;
  drawBandedSky(layer, SUNSET, 8);
  drawMeadow(layer, 38);
  layer.rect(3, 45, 34, 4, dirt[2]);
  layer.rect(6, 44, 28, 6, dirt[2]);
  layer.rect(8, 46, 24, 2, dirt[3]);
  putSitting(layer, muddy(look), 17, 47, { legRamp: white });
  layer.outlined((part) => drawQuestHorse(part, 72, 46, { ...WHITE_HORSE, isGalloping: true }));
  layer.outlined((part) => drawGoldSack(part, 65, 29));
  layer.outlined((part) => [[43, 44], [50, 38], [54, 45]].forEach(([x, y]) => drawPictureCoin(part, x, y)));
}

// ---- the winners stand on three steps
const PODIUM_STEPS = [
  { left: 0, wide: 21, tall: 9, digit: ['222', '..2', '222', '2..', '222'] },
  { left: 21, wide: 32, tall: 13, digit: ['.1.', '11.', '.1.', '.1.', '111'] },
  { left: 53, wide: 21, tall: 8, digit: ['333', '..3', '.33', '..3', '333'] },
];
const PODIUM = { x: 11, floor: 50 };

function drawPodium(layer) {
  const { stone, gold } = PALETTE;
  const { x, floor } = PODIUM;
  const ink = stone[0];
  layer.outlined((part) => PODIUM_STEPS.forEach(({ left, wide, tall }) => {
    part.rect(x + left, floor - tall, wide, tall, stone[3]);
    part.rect(x + left, floor - tall, wide, 1, stone[4]);
    part.rect(x + left + wide - 2, floor - tall + 1, 2, tall - 1, stone[2]);
  }));
  PODIUM_STEPS.forEach(({ left, wide, tall, digit }, i) => {
    const middle = x + left + Math.floor(wide / 2) - 2;
    const color = i === 1 ? gold[1] : ink;
    layer.map(digit, { 1: color, 2: color, 3: color }, middle, floor - tall + (i === 1 ? 5 : 3 - i / 2));
  });
}

// Good: he stands on the highest step. A dragon came second.
function drawOddbrightWinner(layer, { look }) {
  const robber = { id: 'quest-robber-third', hair: 'brown', top: 'stone', legs: 'black', hat: 'bandana', face: crossFace(OUTLINE) };
  drawBandedSky(layer, SUNSET);
  drawMeadow(layer, 40);
  drawPodium(layer);
  layer.outlined((part) => part.map(SITTING_DRAGON, DRAGON_COLORS, 13, 23, true));
  putFigure(layer, robber, 74, 42, { isFlipped: true });
  putFigure(layer, look, 43, 37);
  layer.outlined((part) => drawGoldSack(part, 53, 37));
}

// Bad: he came second. There were two of them.
function drawOddbrightSecond(layer, { look }) {
  drawEveningOutside(layer);
  drawPodium(layer);
  putFigure(layer, emptyHanded(look), 21, 41);
  layer.outlined((part) => part.map(SITTING_DRAGON, DRAGON_COLORS, 34, 19));
  layer.outlined((part) => drawGoldSack(part, 52, 37));
}

// ==== Sir Osbert Rustwick ====
const withoutStick = (look) => {
  const { animal } = look;
  const draw = (layer, pose) => {
    const own = blankSprite((sprite) => animal(sprite, pose));
    own.context.clearRect(32, 0, 16, SPRITE.height);
    layer.stamp(own);
  };
  return { ...look, id: `${look.id}-no-stick`, animal: draw };
};

function drawStandingFork(part, x, floor) {
  const { wood, stone } = PALETTE;
  part.rect(x, floor - 20, 1, 20, wood[3]);
  part.rect(x - 3, floor - 20, 7, 1, stone[3]);
  [-3, 0, 3].forEach((shift) => part.rect(x + shift, floor - 25, 1, 5, stone[4]));
}

// Good: they stopped shouting to help him up the hill.
function drawOsbertHill(layer, { look }) {
  const { grass } = PALETTE;
  const floorAt = (x) => Math.round(50 - x * 0.24);
  drawBandedSky(layer, SUNSET);
  fillCorners(layer, [[0, 48], [96, 25], [96, 52], [0, 52]], grass[1]);
  layer.line(0, 47, 95, 24, grass[3]);
  layer.outlined((part) => drawStandingFork(part, 6, 48));
  putFigure(layer, withArmOut(QUEST_PEOPLE.redhead), 72, floorAt(72), { isFlipped: true, isSmiling: true });
  putFigure(layer, look, 50, floorAt(50));
  putFigure(layer, withArmOut(QUEST_PEOPLE.strong), 29, floorAt(29), { isSmiling: true });
}

// Good: his knees sounded like an army, and everybody ran home.
function drawOsbertKnees(layer, { look }) {
  const { gold } = PALETTE;
  const redhead = withArmsUp({ id: 'quest-runner', hair: 'orange', top: 'green', legs: 'brown' });
  const neighbour = withArmsUp({ id: 'quest-runner-two', skin: 'tan', hair: 'black', top: 'gold', legs: 'blue' });
  const sounds = [[34, 36, 38, 34], [35, 40, 41, 40], [34, 44, 38, 46], [6, 36, 2, 34], [5, 40, 0, 40], [6, 44, 2, 46]];
  drawEveningOutside(layer);
  drawSmallHouse(layer, 83, 32, gold[4]);
  putFigure(layer, look, 20);
  sounds.forEach((line) => layer.line(...line, gold[4]));
  putPosed(layer, redhead, 55, 45, { legs: 'stride' });
  putPosed(layer, neighbour, 73, 45, { legs: 'stride' });
  drawPitchforkOnGround(layer, 42, 48);
}

// Bad: he fell asleep on the way, and the angry people have put a blanket on him.
function drawOsbertBlanket(layer, { look }) {
  const { red, plaster, gold, white, black } = PALETTE;
  const lying = new PixelLayer(DEAL_PICTURE.width, DEAL_PICTURE.height);
  const chin = 26;
  putLying(lying, withoutStick(look), -13, 44, { eyesClosed: true });
  lying.context.clearRect(chin, 0, DEAL_PICTURE.width, DEAL_PICTURE.height);
  lying.context.clearRect(22, 0, 8, 35);
  drawEveningOutside(layer);
  layer.outlined((part) => { // the hay under his head
    part.rect(4, 43, 24, 5, gold[2]);
    part.rect(6, 41, 18, 2, gold[3]);
    [[8, 44], [14, 46], [19, 43], [24, 45], [6, 46]].forEach(([x, y]) => part.rect(x, y, 3, 1, gold[1]));
  });
  layer.stamp(lying);
  layer.outlined((part) => { // the feet
    part.rect(47, 38, 4, 6, black[1]);
    part.rect(47, 38, 4, 1, black[3]);
  });
  layer.outlined((part) => {
    fillCorners(part, [[22, 34], [28, 32], [40, 32], [47, 36], [49, 48], [22, 48]], red[2]);
    [27, 34, 41].forEach((x) => part.rect(x, 33, 2, 15, plaster[3]));
    [36, 42].forEach((y) => part.rect(22, y, 26, 2, plaster[3]));
    [27, 34, 41].forEach((x) => [36, 42].forEach((y) => part.rect(x, y, 2, 2, plaster[4])));
  });
  layer.map(Z_ROWS, { z: white[4] }, 20, 23);
  layer.map(Z_ROWS, { z: white[1] }, 27, 15);
  putFigure(layer, QUEST_PEOPLE.woman, 63, 47, { isFlipped: true, isSmiling: true });
  putFigure(layer, QUEST_PEOPLE.strong, 80, 47, { isFlipped: true, isSmiling: true });
  layer.outlined((part) => drawStandingFork(part, 91, 47));
}

// Bad: he came a day late. Somebody sweeps up what is left.
const broom = (brush) => {
  const { wood, gold } = PALETTE;
  brush(13, 2, 1, 17, wood[3]);
  brush(12, 18, 3, 2, wood[1]);
  brush(11, 20, 5, 4, gold[2]);
  [11, 13, 15].forEach((x) => brush(x, 21, 1, 3, gold[1]));
};

function drawOsbertLate(layer, { look }) {
  const { blue, plaster, wood, stone } = PALETTE;
  drawBandedSky(layer, [blue[3], blue[3], blue[4], blue[4], plaster[4]]);
  drawMeadow(layer, 40);
  drawSmallHouse(layer, 36, 31, blue[2]);
  drawSmallHouse(layer, 54, 31, blue[2]);
  putFigure(layer, look, 17);
  layer.outlined((part) => { // the signs and the pitchforks of yesterday
    part.rect(38, 46, 16, 1, wood[3]);
    part.rect(34, 44, 4, 1, stone[4]);
    part.rect(34, 46, 4, 1, stone[4]);
    part.rect(34, 48, 4, 1, stone[4]);
    part.rect(37, 44, 1, 5, stone[3]);
    part.rect(56, 42, 2, 7, wood[2]);
    part.rect(50, 34, 14, 10, plaster[3]);
    part.rect(50, 43, 14, 1, plaster[1]);
  });
  [54, 59].forEach((x) => layer.rect(x, 36, 1, 2, OUTLINE)); // an angry face is painted on it
  [[53, 35], [60, 35], [54, 41], [59, 41]].forEach(([x, y]) => layer.dot(x, y, OUTLINE));
  layer.rect(55, 40, 4, 1, OUTLINE);
  putFigure(layer, withArmOut(QUEST_PEOPLE.woman, 'broom', broom), 82, 47, { isFlipped: true, isSmiling: true });
}

// ==== Sir Pip of the Pot ====
const woodenSword = (brush) => {
  const { wood, orange, skin } = PALETTE;
  brush(13, -4, 2, 12, wood[4]);
  brush(14, -3, 1, 11, wood[3]);
  brush(11, 8, 6, 1, wood[2]);
  brush(13, 9, 2, 3, wood[2]);
  brush(9, 10, 4, 2, orange[2]);
  brush(12, 9, 3, 2, skin[3]);
};
const pipWithSword = (look) => withFront({ ...look, raised: 'right' }, 'sword', woodenSword);

function drawStove(layer, x, floor) {
  const { stone, roof, orange, gold, black } = PALETTE;
  layer.outlined((part) => {
    [x + 2, x + 41].forEach((left) => part.rect(left, floor - 6, 4, 6, black[2]));
    part.rect(x, floor - 26, 47, 20, roof[1]);
    for (let row = 0; row < 5; row += 1) {
      for (let left = (row % 2) * 4; left < 46; left += 8) part.rect(x + left, floor - 26 + row * 4, Math.min(7, 47 - left), 3, roof[2]);
    }
    part.rect(x + 47, floor - 26, 1, 20, roof[0]);
    part.rect(x - 1, floor - 28, 49, 3, stone[3]);
    part.rect(x - 1, floor - 28, 49, 1, stone[4]);
  });
  layer.rect(x + 7, floor - 6, 33, 5, black[0]);
  layer.outlined((part) => part.rect(x + 7, floor - 20, 13, 10, black[1]));
  layer.rect(x + 8, floor - 14, 11, 4, orange[2]);
  layer.rect(x + 10, floor - 17, 6, 4, orange[3]);
  layer.rect(x + 12, floor - 14, 3, 4, gold[4]);
}

function drawSoupPot(layer, x, floor) {
  const { black, white, orange } = PALETTE;
  layer.outlined((part) => {
    part.rect(x, floor - 9, 15, 9, black[3]);
    part.rect(x, floor - 9, 4, 9, black[4]);
    part.rect(x + 12, floor - 9, 3, 9, black[2]);
    part.rect(x - 1, floor - 10, 17, 2, black[4]);
    part.rect(x + 1, floor - 10, 13, 1, orange[3]);
  });
  [[4, 14], [5, 16], [9, 15], [8, 17]].forEach(([left, up]) => layer.rect(x + left, floor - up, 1, 2, white[1]));
}

// Good: the treasure was under the stove. Mother stirs the soup and has not seen anything.
function drawPipTreasure(layer, { look }) {
  const { plaster, white, green, skin, wood } = PALETTE;
  drawEveningRoom(layer, [plaster[0], plaster[1]]);
  drawStove(layer, 45, 46);
  drawSoupPot(layer, 71, 18);
  drawFromBehind(layer, { hair: 'brown', top: 'green' }, 81, 48);
  layer.outlined((part) => { // she stirs
    part.rect(74, 5, 1, 19, wood[4]);
    part.rect(73, 24, 2, 2, skin[3]);
    part.rect(73, 26, 2, 9, green[3]);
    part.rect(74, 34, 4, 3, green[3]);
  });
  layer.rect(77, 41, 8, 1, white[3]); // the apron is tied at the back
  layer.rect(80, 42, 2, 4, white[3]);
  layer.outlined((part) => drawOpenChest(part, 31, 49));
  layer.outlined((part) => drawPictureCoin(part, 55, 41));
  putFigure(layer, look, 18, 49, { isSmiling: true });
}

// Good: the dragon behind the shed has given up. It is a cat, and only its shadow is a dragon.
const QUEST_CAT = [
  '.o...o........', '.oo.oo.....oo.', '.ooooo......oo', 'oeooeoo.....oo', 'oowwooo.....oo', '.owwooooo...oo', '..oooooooo.oo.', '..owwoooooooo.',
  '..owwooooooo..', '..owwoOooooO..', '..oo.oOooOoo..', '..ww.ww.ooww..',
];
const DRAGON_SHADOW = [ // every letter is four squares
  '...s.s..........ss.....', '...ss.ss.......sss.....', '..sssssss.....ssss..s..', 'ssss.sssss...sssss.ss..', 'ssssssssss..ssssssssss.', '..s.s.ssss..sssssssssss',
  's......sss.sssssssss.ss', 'ssss...ssssssss.sss...s', '.......sssssssss.s.....', '.......ssssssssss......', '......sssssssssss......', '......ssssssssssss...s.',
  '......sssssssssssss..ss', '......ssss.ssssssssssss', '.....ssss...sssssssss..', '.....ssss...sssss......', '....sssss..ssssss......',
];
const QUEST_MOUSE = ['.mm....', 'mmmmm..', 'emmmmm.', '.m.m..t'];

function drawPipDragon(layer, { look }) {
  const { wood, orange, white, stone, pink } = PALETTE;
  drawEveningOutside(layer);
  layer.outlined((part) => {
    part.rect(30, 6, 62, 36, wood[3]);
    for (let x = 30; x < 92; x += 8) part.rect(x, 6, 1, 36, wood[2]);
    part.rect(26, 2, 70, 5, wood[1]);
    part.rect(26, 2, 70, 1, wood[2]);
  });
  DRAGON_SHADOW.forEach((row, y) => {
    [...row].forEach((letter, x) => { if (letter === 's') layer.rect(43 + x * 2, 9 + y * 2, 2, 2, wood[1]); });
  });
  layer.outlined((part) => part.map(QUEST_CAT, { o: orange[3], O: orange[2], w: white[4], e: OUTLINE }, 62, 36));
  layer.outlined((part) => [[44, 43], [49, 40], [51, 44], [55, 41]].forEach(([x, y]) => drawPictureCoin(part, x, y)));
  layer.outlined((part) => part.map(QUEST_MOUSE, { m: stone[3], e: OUTLINE, t: pink[3] }, 38, 45));
  putFigure(layer, pipWithSword(look), 18, 48, { isSmiling: true });
}

// Bad: the quest is over, because there is soup.
const ladle = (brush) => {
  const { stone } = PALETTE;
  brush(15, 4, 1, 9, stone[3]);
  brush(15, 13, 1, 4, stone[3]);
  brush(14, 17, 5, 3, stone[4]);
};

function drawPipSupper(layer, { look }) {
  const { warm, wood, white, orange, plaster } = PALETTE;
  drawEveningRoom(layer, warm);
  drawNightWindow(layer, 6, 5);
  putFigure(layer, look, 40, 40);
  putFigure(layer, withArmOut(QUEST_PEOPLE.mother, 'ladle', ladle), 74, 47, { isFlipped: true, isSmiling: true });
  layer.outlined((part) => {
    part.rect(16, 37, 45, 3, wood[4]);
    [19, 54].forEach((x) => part.rect(x, 40, 4, 9, wood[2]));
  });
  layer.outlined((part) => {
    part.rect(35, 34, 11, 2, white[4]);
    part.rect(36, 36, 9, 1, white[2]);
  });
  layer.rect(36, 34, 9, 1, orange[3]);
  layer.outlined((part) => {
    part.rect(21, 33, 9, 4, plaster[1]);
    part.rect(22, 32, 7, 1, plaster[1]);
    [23, 26].forEach((x) => part.rect(x, 33, 1, 2, plaster[3]));
  });
}

// Bad: a bush has won.
function drawBush(part, x, floor) {
  const { leaf } = PALETTE;
  fillDisc(part, x - 10, floor - 8, 8, leaf[2]);
  fillDisc(part, x + 11, floor - 8, 8, leaf[1]);
  fillDisc(part, x, floor - 10, 10, leaf[2]);
  part.rect(x - 17, floor - 6, 36, 6, leaf[1]);
  [[-13, -13], [-7, -9], [-2, -15], [4, -10], [9, -13], [14, -8], [-15, -7], [-9, -4], [0, -5], [7, -4], [-4, -12]].forEach(([left, up]) => {
    part.rect(x + left, floor + up, 3, 1, leaf[3]);
    part.rect(x + left + 1, floor + up - 1, 2, 1, leaf[3]);
  });
}

const LEAVES_ON_PIP = [[1, -5], [8, -2], [3, 12], [7, 10], [-5, -2], [9, 6]];

function drawPipBush(layer, { look }) {
  const { leaf, wood, blue, skin, orange, white } = PALETTE;
  const leaves = (brush) => {
    LEAVES_ON_PIP.forEach(([x, y]) => { brush(x, y, 2, 2, leaf[3]); brush(x + 1, y + 1, 1, 1, leaf[2]); });
    brush(9, 11, 5, 2, orange[2]); // half a sword is left
    brush(15, 4, 2, 3, wood[4]);
    brush(15, 3, 1, 1, wood[4]);
    brush(13, 7, 6, 1, wood[2]);
    brush(15, 8, 2, 4, wood[2]);
    brush(14, 9, 2, 3, skin[3]);
  };
  HATS.questPotWithLeaves = (brush) => {
    HATS[look.hat](brush);
    LEAVES_ON_PIP.forEach(([x, y]) => { if (y < 4) brush(x, y, 2, 2, leaf[3]); });
  };
  const beaten = { ...withFront({ ...look, raised: 'right' }, 'leaves', leaves), hat: 'questPotWithLeaves' };
  drawEveningOutside(layer);
  layer.outlined((part) => { // the other half
    part.line(58, 20, 68, 32, wood[4]);
    part.line(59, 20, 69, 32, wood[3]);
  });
  layer.outlined((part) => drawBush(part, 68, 47));
  fillDisc(layer, 63, 36, 4, leaf[0]); // somebody in there looks out
  layer.rect(63, 32, 7, 9, leaf[0]);
  [61, 66].forEach((x) => {
    layer.rect(x, 35, 3, 3, white[4]);
    layer.rect(x, 36, 1, 2, OUTLINE);
  });
  [[60, 33], [61, 34], [62, 34], [68, 33], [67, 34], [66, 34]].forEach(([x, y]) => layer.dot(x, y, leaf[3]));
  putSitting(layer, beaten, 24, 48, { legRamp: blue, legRows: 3 });
}

// ==== Kingsley Knockoff ====
// He looks like the king, but there is still a price tag on his crown. In all these pictures he stands on his own feet.
const PRICE_ON_TAG = ['rrr', 'r.r', 'rrr', '..r', 'rr.']; // a nine
function kingsleyWith(look, name, drawMore = () => {}) {
  const { plaster, red, white } = PALETTE;
  const animal = (layer, pose) => {
    look.animal(layer, pose);
    layer.line(18, 18, 15, 20, white[1]); // the string of the tag
    layer.rect(13, 20, 3, 1, plaster[4]);
    layer.rect(12, 21, 5, 8, plaster[4]);
    layer.dot(14, 21, OUTLINE);
    layer.map(PRICE_ON_TAG, { r: red[2] }, 13, 23);
    drawMore(layer);
  };
  return { ...look, id: `${look.id}-${name}`, animal };
}

// The arm on our right does not hang down any more. The thing in the hand is drawn first.
const clearArm = (layer) => layer.context.clearRect(30, 31, 6, 9);

const armOfKing = (drawThing = () => {}) => (layer) => {
  const { red, white, skin } = PALETTE;
  clearArm(layer);
  drawThing(layer);
  layer.rect(28, 30, 6, 3, red[2]);
  layer.rect(28, 33, 6, 1, red[1]);
  layer.rect(34, 29, 2, 5, white[4]);
  layer.rect(36, 30, 3, 3, skin[3]);
};

const armOfKingUp = (drawThing = () => {}) => (layer) => {
  const { red, white, skin } = PALETTE;
  clearArm(layer);
  drawThing(layer);
  layer.rect(29, 28, 4, 4, red[2]);
  layer.rect(31, 23, 3, 6, red[2]);
  layer.rect(33, 23, 1, 7, red[1]);
  layer.rect(30, 21, 5, 2, white[4]);
  layer.rect(31, 18, 3, 3, skin[3]);
};

function drawWoodenBox(part, x, y, wide, floor) {
  const { wood } = PALETTE;
  part.rect(x, y, wide, floor - y, wood[2]);
  part.rect(x, y, wide, 2, wood[4]);
  part.rect(x + 1, Math.round((y + floor) / 2) + 1, wide - 2, 1, wood[1]);
}

const splatOf = (part, x, y, [dark, light]) => {
  part.rect(x, y, 4, 3, dark);
  part.rect(x + 1, y - 1, 2, 5, dark);
  part.rect(x + 1, y, 2, 2, light);
};

// (0) He has told them what the king thinks of their hats.
function drawKingsleyHats(layer, { look }) {
  const { red, white, gold, green } = PALETTE;
  const egg = [white[4], gold[3]];
  const tomato = [red[3], red[4]];
  const thrower = (brush) => { brush(14, 9, 3, 3, red[3]); brush(15, 8, 1, 1, green[3]); };
  const kingsley = kingsleyWith(look, 'dirty', (sprite) => {
    splatOf(sprite, 18, 38, egg);
    splatOf(sprite, 24, 35, tomato);
    splatOf(sprite, 28, 42, egg);
  });
  const crowd = [
    { ...withArmOut(CROSS_PEOPLE.redhead, 'thrower', thrower), hat: 'pointed', capColor: 'purple' },
    { ...CROSS_PEOPLE.woman, id: 'quest-hat-two', hat: 'straw' },
    { ...CROSS_PEOPLE.strong, id: 'quest-hat-three', hat: 'tall' },
  ];
  drawEveningOutside(layer);
  layer.outlined((part) => drawWoodenBox(part, 8, 41, 20, 49));
  putFigure(layer, kingsley, 18, 41);
  crowd.forEach((person, i) => putFigure(layer, person, 53 + i * 17, 48, { isFlipped: true }));
  layer.outlined((part) => {
    [[34, 21], [36, 47]].forEach(([x, y]) => {
      fillDisc(part, x, y, 1, red[3]);
      part.dot(x, y - 2, green[3]);
    });
  });
}

// (0) He has called the baker a potato.
const rollingPin = (brush) => {
  const { wood, white, skin } = PALETTE;
  brush(14, -6, 2, 3, wood[2]);
  brush(13, -4, 4, 10, wood[4]);
  brush(16, -4, 1, 10, wood[3]);
  brush(14, 6, 2, 4, wood[2]);
  brush(10, 10, 4, 3, white[3]);
  brush(13, 7, 3, 3, skin[3]);
};

function drawKingsleyPotato(layer, { look }) {
  const { white, brown, plaster, dirt, red } = PALETTE;
  const redFace = (brush) => {
    brush(4, 3, 6, 5, red[4]);
    [5, 8].forEach((x) => brush(x, 5, 1, 2, OUTLINE));
    crossFace(brown[0])(brush);
    brush(4, 7, 5, 1, red[4]);
  };
  const baker = withFront({ id: 'quest-baker', build: 'round', hair: 'brown', top: 'white', legs: 'black', hat: 'baker', apron: true, raised: 'right', face: redFace }, 'pin', rollingPin);
  drawEveningRoom(layer, [plaster[0], plaster[1]]);
  layer.outlined((part) => { // what he says
    part.rect(33, 3, 26, 21, white[4]);
    part.rect(32, 4, 28, 19, white[4]);
    part.rect(29, 17, 4, 2, white[4]);
    part.rect(27, 18, 3, 1, white[4]);
  });
  layer.outlined((part) => {
    fillDisc(part, 46, 16, 4, dirt[4]);
    part.rect(40, 15, 12, 5, dirt[4]);
    part.rect(48, 14, 3, 6, dirt[3]);
    part.rect(42, 6, 8, 4, white[3]);
    part.rect(43, 10, 6, 2, white[2]);
  });
  [[44, 15], [47, 15]].forEach(([x, y]) => layer.rect(x, y, 1, 2, OUTLINE));
  layer.rect(41, 18, 1, 1, dirt[2]);
  layer.rect(49, 17, 1, 1, dirt[2]);
  putFigure(layer, kingsleyWith(look, 'talks', armOfKing()), 17);
  putFigure(layer, baker, 78, 48, { isFlipped: true });
}

// (1) A coin for everybody who waves. Everybody waves.
function drawWavingBack(layer, person, x, floor) {
  const { skin } = PALETTE;
  const cloth = PALETTE[person.top];
  drawFromBehind(layer, person, x, floor);
  layer.outlined((part) => {
    part.rect(x + 3, floor - 13, 4, 3, cloth[2]);
    part.rect(x + 6, floor - 18, 3, 6, cloth[2]);
    part.rect(x + 7, floor - 22, 3, 5, cloth[3]);
    part.rect(x + 7, floor - 25, 3, 3, skin[3]);
    part.rect(x + 7, floor - 26, 1, 1, skin[3]);
    part.rect(x + 9, floor - 27, 1, 2, skin[3]);
  });
}

function drawKingsleyCoins(layer, { look }) {
  const coinInHand = (sprite) => drawPictureCoin(sprite, 37, 25);
  const waving = [{ hair: 'brown', top: 'blue' }, { hair: 'gold', top: 'red' }, { hair: 'black', top: 'green' }, { hair: 'red', top: 'purple' }, { hair: 'white', top: 'orange' }];
  drawEveningOutside(layer);
  layer.outlined((part) => drawWoodenBox(part, 32, 37, 40, 47));
  putFigure(layer, kingsleyWith(look, 'gives', armOfKing(coinInHand)), 42, 37);
  layer.outlined((part) => drawOpenChest(part, 53, 37, false));
  waving.forEach((person, i) => drawWavingBack(layer, person, 8 + i * 19, 60));
}

// (1) The king pays for all the drinks. The bill reaches down to the floor.
const longBill = (brush) => {
  const { plaster, stone } = PALETTE;
  brush(12, 8, 7, 16, plaster[4]);
  brush(12, 8, 7, 1, plaster[2]);
  for (let y = 10; y < 22; y += 2) { brush(13, y, 3, 1, stone[2]); brush(17, y, 1, 1, stone[2]); }
  brush(15, 22, 15, 2, plaster[4]); // it goes on along the floor
  [19, 23, 27].forEach((x) => brush(x, 22, 1, 2, stone[2]));
  brush(29, 20, 3, 4, plaster[3]);
  brush(30, 21, 1, 2, plaster[1]);
};

function drawKingsleyDrinks(layer, { look }) {
  const { wood, warm, stone } = PALETTE;
  const mugInHand = (sprite) => drawMug(sprite, 32, 14);
  const hostLook = { id: 'quest-host', build: 'round', hair: 'brown', beard: 'brown', top: 'red', legs: 'black', apron: true };
  drawEveningRoom(layer, warm);
  layer.outlined((part) => {
    part.rect(30, 15, 40, 2, wood[4]);
    [32, 51].forEach((x) => { // barrels
      part.rect(x, 3, 16, 12, wood[3]);
      part.rect(x + 12, 3, 4, 12, wood[2]);
      [5, 12].forEach((y) => part.rect(x, y, 16, 1, stone[2]));
    });
  });
  putFigure(layer, QUEST_PEOPLE.redhead, 41, 45, { isSmiling: true });
  putFigure(layer, QUEST_PEOPLE.strong, 57, 45, { isSmiling: true });
  layer.outlined((part) => {
    part.rect(31, 38, 36, 2, wood[4]);
    part.rect(33, 40, 32, 6, wood[2]);
  });
  layer.outlined((part) => [32, 38, 46, 52, 61].forEach((x) => drawMug(part, x, 33)));
  putFigure(layer, kingsleyWith(look, 'drinks', armOfKingUp(mugInHand)), 17);
  putFigure(layer, withArmOut(hostLook, 'bill', longBill), 86, 49, { isFlipped: true });
}

// (2) The whole town was at supper, and nothing is left.
function drawBreadBasket(part, x, floor) {
  const { wood, black } = PALETTE;
  part.rect(x, floor - 5, 14, 5, wood[3]);
  part.rect(x, floor - 5, 14, 1, wood[4]);
  part.rect(x + 1, floor - 6, 12, 1, black[1]);
  for (let left = 1; left < 13; left += 3) part.rect(x + left, floor - 3, 2, 1, wood[2]);
}

function drawPlates(part, x, floor, count) {
  const { white } = PALETTE;
  for (let i = 0; i < count; i += 1) {
    part.rect(x, floor - 2 * i - 2, 9, 1, white[4]);
    part.rect(x + 1, floor - 2 * i - 1, 7, 1, white[1]);
  }
}

function drawKingsleySupper(layer, { look }) {
  const { wood, red, plaster } = PALETTE;
  const eaters = [QUEST_PEOPLE.redhead, QUEST_PEOPLE.woman, QUEST_PEOPLE.strong];
  drawEveningRoom(layer, red);
  eaters.forEach((person, i) => putFigure(layer, person, 45 + i * 20, 45, { isFlipped: true, isSmiling: true }));
  putFigure(layer, kingsleyWith(look, 'invites', armOfKing()), 14);
  layer.outlined((part) => {
    part.rect(31, 38, 64, 3, wood[4]);
    part.rect(34, 41, 58, 9, wood[2]);
  });
  layer.outlined((part) => {
    drawPlates(part, 51, 38, 7);
    drawPlates(part, 71, 38, 5);
    drawBreadBasket(part, 33, 38);
  });
  [48, 62, 66, 82, 87, 91].forEach((x) => layer.rect(x, 37, 2, 1, plaster[1])); // crumbs
}

// (2) The cellar without bread. A mouse has found the last crumb.
function drawKingsleyCellar(layer, { look }) {
  const { stone, wood, white, pink, plaster, dirt } = PALETTE;
  drawFlatWall(layer, { x: 0, y: 0, wide: 96, high: 42, ramp: stone, long: 10, course: 6 });
  layer.rect(0, 0, DEAL_PICTURE.width, 42, 'rgba(29, 18, 48, .45)');
  layer.rect(0, 42, DEAL_PICTURE.width, 10, dirt[2]);
  layer.rect(0, 42, DEAL_PICTURE.width, 1, dirt[3]);
  layer.outlined((part) => {
    [36, 90].forEach((x) => part.rect(x, 5, 3, 42, wood[3]));
    [15, 28, 41].forEach((y) => part.rect(36, y, 57, 2, wood[4]));
  });
  layer.line(39, 5, 48, 14, white[1]); // a cobweb
  layer.line(39, 10, 44, 14, white[1]);
  layer.line(39, 14, 45, 8, white[1]);
  layer.outlined((part) => drawBreadBasket(part, 68, 28));
  layer.outlined((part) => part.map(QUEST_MOUSE, { m: stone[4], e: OUTLINE, t: pink[3] }, 58, 37));
  layer.outlined((part) => part.rect(53, 39, 2, 2, plaster[2]));
  putFigure(layer, kingsleyWith(look, 'shows', armOfKing()), 18);
}

// (3) Three people go away for ever.
const WHITE_CLOTH = ['.ww.....', 'wwwww...', 'wwwwwww.', '.wwwwwww', '..WWwwww', '....WWww', '......WW'];
const waveCloth = (sprite) => sprite.map(WHITE_CLOTH, { w: PALETTE.white[4], W: PALETTE.white[1] }, 33, 16);
const bundleOnStick = (color) => (brush) => {
  const { wood, skin } = PALETTE;
  const cloth = PALETTE[color];
  for (let step = 0; step < 20; step += 1) brush(14 - step, 13 - Math.round(step * 0.2), 1, 1, wood[4]);
  brush(-9, 10, 7, 6, cloth[2]);
  brush(-9, 10, 3, 4, cloth[3]);
  brush(-7, 8, 3, 2, cloth[3]);
  brush(12, 13, 2, 2, skin[3]);
};
const QUEST_LEAVERS = [
  { id: 'quest-leaver-one', hair: 'gold', top: 'blue', skirt: true, style: 'long' },
  { id: 'quest-leaver-two', hair: 'black', top: 'green', legs: 'brown' },
  { id: 'quest-leaver-three', hair: 'orange', top: 'purple', legs: 'black' },
];

function drawKingsleyLeavers(layer, { look }) {
  const { dirt } = PALETTE;
  const cloths = ['red', 'orange', 'blue'];
  drawBandedSky(layer, SUNSET);
  drawMeadow(layer, 40);
  layer.rect(0, 44, DEAL_PICTURE.width, 6, dirt[3]);
  layer.rect(0, 44, DEAL_PICTURE.width, 1, dirt[4]);
  putFigure(layer, kingsleyWith(look, 'waves', armOfKingUp(waveCloth)), 15);
  QUEST_LEAVERS.forEach((person, i) => {
    const traveller = withFront({ ...person, raised: 'right' }, 'bundle', bundleOnStick(cloths[i]));
    putPosed(layer, traveller, 48 + i * 19, 47, { legs: 'stride' });
  });
}

// (3) Three people are kings of other countries now, and sail there.
function drawKingsleyKings(layer, { look }) {
  const { blue, wood, red } = PALETTE;
  drawBandedSky(layer, SUNSET);
  layer.rect(0, 38, DEAL_PICTURE.width, 14, blue[1]);
  [[30, 40, 9], [80, 41, 10], [36, 50, 12], [70, 49, 9]].forEach(([x, y, wide]) => layer.rect(x, y, wide, 1, blue[3]));
  layer.outlined((part) => {
    part.rect(0, 43, 26, 3, wood[3]);
    part.rect(0, 43, 26, 1, wood[4]);
    [4, 19].forEach((x) => part.rect(x, 46, 3, 6, wood[2]));
  });
  putFigure(layer, kingsleyWith(look, 'pier', armOfKingUp(waveCloth)), 14, 43);
  layer.outlined((part) => {
    part.rect(56, 3, 2, 36, wood[2]);
    part.rect(58, 3, 11, 3, red[3]);
    part.rect(58, 6, 8, 2, red[2]);
  });
  QUEST_LEAVERS.forEach((person, i) => putFigure(layer, { ...person, id: `quest-new-king-${i}`, hat: 'pictureCrown' }, 48 + i * 18, 44));
  layer.outlined((part) => {
    fillCorners(part, [[36, 38], [93, 38], [87, 48], [42, 48]], wood[2]);
    part.rect(35, 37, 59, 2, wood[4]);
    part.rect(40, 43, 50, 1, wood[1]);
  });
}

// ==== guests whose yes always turns out the same way ====
const putHen = (layer, x, floor, side = 1) => {
  const { body, head } = drawHen(side);
  [body, head].forEach((part) => layer.stamp(part, x - HEN_SPRITE.width / 2, floor - HEN_SPRITE.floor));
};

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

// The cake is so high that nobody can see who the groom is this time.
function drawBridgetCake(layer, { look }) {
  const { purple, wood, gold } = PALETTE;
  const groom = { id: 'quest-groom-hidden', hair: 'brown', top: 'black', legs: 'black', hat: 'tall' };
  drawEveningRoom(layer, [purple[0], purple[1]]);
  [10, 86].forEach((x) => drawGlow(layer, x, 11, 12));
  [10, 86].forEach((x) => layer.outlined((part) => { // candles on the wall
    part.rect(x - 2, 15, 5, 2, gold[2]);
    part.rect(x, 11, 1, 4, PALETTE.white[4]);
    part.rect(x, 8, 1, 3, gold[4]);
  }));
  putFigure(layer, groom, 65, 47, { isFlipped: true });
  putFigure(layer, look, 26, 47, { isSmiling: true });
  layer.outlined((part) => {
    part.rect(39, 43, 30, 2, wood[4]);
    [42, 63].forEach((x) => part.rect(x, 45, 3, 5, wood[2]));
  });
  layer.outlined((part) => drawWeddingCake(part, 54, 43));
}

// All her weddings hang on the wall: always the same bride, and never the same groom.
const PAST_GROOMS = [
  { hair: 'black' }, { hair: 'brown', hat: 'white' }, { hair: 'grey', hat: 'gold', beard: 'grey' }, { hair: 'red', beard: 'red' },
];

function drawWeddingPhoto(layer, x, y, { hair, hat, beard }) {
  const { gold, skin, roof, white, blue } = PALETTE;
  layer.outlined((part) => part.rect(x, y, 17, 14, gold[2]));
  layer.rect(x, y, 17, 1, gold[4]);
  layer.rect(x + 1, y + 1, 15, 12, blue[4]);
  layer.rect(x + 2, y + 3, 6, 9, white[4]); // the bride with her veil
  layer.rect(x + 3, y + 3, 4, 2, roof[3]);
  layer.rect(x + 4, y + 5, 4, 3, skin[3]);
  layer.rect(x + 3, y + 2, 4, 1, gold[3]);
  layer.rect(x + 2, y + 9, 6, 4, white[2]);
  layer.rect(x + 9, y + 3, 5, 2, PALETTE[hair][2]);
  layer.rect(x + 9, y + 5, 4, 3, skin[3]);
  layer.rect(x + 9, y + 9, 6, 4, PALETTE.black[2]);
  if (hat) layer.rect(x + 8, y + 2, 7, 2, PALETTE[hat][3]);
  if (beard) layer.rect(x + 9, y + 7, 5, 3, PALETTE[beard][3]);
  [[5, 6], [7, 6], [10, 6], [12, 6]].forEach(([left, down]) => layer.dot(x + left, y + down, OUTLINE));
}

function drawBridgetPhotos(layer, { look }) {
  const { teal, white, red } = PALETTE;
  const groom = { id: 'quest-groom', hair: 'gold', top: 'black', legs: 'black', front: (brush) => { brush(4, 10, 3, 5, white[4]); brush(4, 10, 3, 1, red[2]); } };
  drawEveningRoom(layer, [teal[0], teal[1]]);
  PAST_GROOMS.forEach((past, i) => drawWeddingPhoto(layer, 5 + i * 23, 3, past));
  putFigure(layer, look, 39, 48, { isSmiling: true });
  putFigure(layer, groom, 60, 48, { isFlipped: true, isSmiling: true });
}

// ==== Sir Rave of the Crab ====
const DANCERS = [
  { id: 'quest-dancer-one', hair: 'orange', top: 'green', legs: 'brown' },
  { id: 'quest-dancer-two', skin: 'tan', hair: 'black', top: 'gold', legs: 'blue' },
  { id: 'quest-dancer-three', hair: 'brown', top: 'blue', legs: 'black' },
  { id: 'quest-dancer-four', skin: 'brown', hair: 'black', top: 'purple', legs: 'brown' },
];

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
  putPosed(layer, one, 9, 46, { legs: 'stride', smiling: true });
  putPosed(layer, two, 87, 46, { legs: 'stride', isFlipped: true, smiling: true });
  putHen(layer, 20, 51, 1);
  putHen(layer, 76, 51, -1);
}

// In the morning everybody walks sideways.
function drawRaveMorning(layer, { look }) {
  const { orange, gold, pink, blue } = PALETTE;
  drawBandedSky(layer, [blue[3], blue[4], pink[4], orange[4], gold[4]]);
  fillDisc(layer, 80, 37, 10, gold[3]);
  drawMeadow(layer, 39);
  putFigure(layer, look, 23, 48);
  DANCERS.slice(0, 3).forEach((dancer, i) => putPosed(layer, withArmsUp(dancer), 55 + i * 16, 47, { legs: 'stride', smiling: true }));
}

// ==== Goldie the Wish Fish ====
function drawGoldHeap(layer, corners, coins) {
  layer.outlined((part) => {
    fillCorners(part, corners, PALETTE.gold[2]);
    coins.forEach(([x, y]) => drawPictureCoin(part, x, y));
  });
}

const kingOnHisFeet = () => ({ ...TODAYS_LOOKS['kingsley-knockoff'], id: 'quest-king' });

function drawGoldieGold(layer, { look }) {
  const { red } = PALETTE;
  drawEveningRoom(layer, red);
  drawGoldHeap(layer, [[28, 48], [40, 24], [50, 14], [58, 24], [72, 48]], [
    [47, 13], [42, 20], [51, 20], [37, 27], [46, 27], [55, 27], [33, 34], [41, 35], [50, 34], [59, 34], [29, 42], [37, 42], [45, 42], [54, 42], [62, 42],
  ]);
  putFigure(layer, { ...kingOnHisFeet(), animal: (sprite, pose) => { kingOnHisFeet().animal(sprite, pose); armOfKingUp()(sprite); } }, 14);
  putFigure(layer, look, 83, 48, { isFlipped: true });
}

function drawGoldieGeese(layer, { look }) {
  const goose = CAST.find(({ id }) => id === 'gregory-honk').look;
  drawEveningOutside(layer);
  putFigure(layer, goose, 62, 42, { isFlipped: true });
  putFigure(layer, goose, 84, 44, { isFlipped: true });
  putFigure(layer, goose, 38, 44);
  drawGoldHeap(layer, [[26, 49], [34, 38], [48, 38], [57, 49]], [[33, 38], [39, 35], [45, 38], [29, 43], [37, 43], [45, 43], [51, 44]]);
  putFigure(layer, goose, 74, 50, { isFlipped: true });
  putFigure(layer, look, 13, 47);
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
  drawBandedSky(layer, SUNSET);
  drawMeadow(layer, 40);
  drawFlowerArch(layer, 47, 47);
  putFigure(layer, one, 10, 47, { isSmiling: true });
  putFigure(layer, two, 86, 47, { isFlipped: true, isSmiling: true });
  putFigure(layer, kingOnHisFeet(), 39, 47);
  putFigure(layer, look, 58, 47, { isFlipped: true });
  RICE.forEach(([x, y]) => [x, 95 - x].forEach((left) => layer.rect(left, y, 1, 2, white[4])));
  putHen(layer, 24, 51);
}

function drawIsabellaThrone(layer, { look }) {
  const { blue, red } = PALETTE;
  const { body, head } = kingSprite(false, 3);
  drawEveningRoom(layer, blue);
  layer.rect(4, 46, 88, 6, red[2]);
  layer.rect(4, 46, 88, 1, red[3]);
  drawThroneFor(layer, 30, 44, 3);
  drawThroneFor(layer, 70, 44, 3);
  [body, head].forEach((part) => layer.stamp(part, 18, 12));
  putFigure(layer, look, 70, 49, { isFlipped: true });
}

// ==== Giga Chadwick ====
const chadwickWith = (look, name, drawArm) => {
  const animal = (layer, pose) => {
    look.animal(layer, pose);
    layer.context.clearRect(29, 34, 6, 12);
    drawArm(layer);
  };
  return { ...look, id: `${look.id}-${name}`, animal };
};
const flexedArm = (layer) => {
  const { white, skin } = PALETTE;
  layer.rect(28, 33, 5, 4, white[3]);
  layer.rect(32, 32, 5, 5, skin[3]);
  layer.rect(32, 36, 5, 1, skin[2]);
  layer.rect(34, 25, 4, 8, skin[3]);
  layer.rect(37, 26, 1, 7, skin[2]);
  layer.rect(33, 22, 4, 4, skin[3]);
};
const armWithAxe = (layer) => {
  const { white, skin, wood, stone } = PALETTE;
  layer.rect(33, 11, 2, 19, wood[3]);
  layer.rect(35, 11, 4, 7, stone[3]);
  layer.rect(38, 10, 2, 9, stone[4]);
  layer.rect(28, 32, 4, 5, white[3]);
  layer.rect(31, 27, 4, 7, skin[3]);
  layer.rect(32, 23, 4, 5, skin[3]);
};

// Somebody who lifts a whole log over the head.
function withLogOverHead({ id, skin = 'light', hair, top, legs }) {
  const { figure, chest, headOf, shortHair } = LOOK_TOOLS;
  const tone = SKIN_TONES[skin];
  const cloth = PALETTE[top];
  const { wood } = PALETTE;
  const look = figure((brush, pose, drawLegsOf) => {
    drawLegsOf(PALETTE[legs]);
    chest(brush, cloth, tone, { left: 'none', right: 'none', long: 8 });
    [[-1, 3], [11, 2]].forEach(([x, shade]) => {
      brush(x, 8, 3, 5, cloth[shade]);
      brush(x, 0, 2, 8, cloth[shade]);
      brush(x, -4, 2, 4, tone[3]);
    });
    headOf(brush, pose, { skin: tone });
    shortHair(brush, PALETTE[hair]);
    brush(-5, -9, 22, 5, wood[2]);
    brush(-5, -9, 22, 1, wood[3]);
    brush(14, -9, 3, 5, wood[4]);
    brush(15, -7, 1, 1, wood[2]);
  });
  return { ...look, id };
}

function drawChadwickTraining(layer, { look }) {
  const [one, two, three] = DANCERS.map((dancer) => withLogOverHead({ ...dancer, id: `${dancer.id}-log` }));
  drawBandedSky(layer, SUNSET);
  drawMeadow(layer, 40);
  putFigure(layer, chadwickWith(look, 'flexes', flexedArm), 11, 48);
  [one, two, three].forEach((person, i) => putFigure(layer, person, 39 + i * 22, 47, { isFlipped: true }));
}

// A lady on a chair, seen from behind.
function drawLadyOnChair(layer, { hair, top, isLong }, x, floor) {
  const { wood } = PALETTE;
  const ramp = PALETTE[hair];
  drawFromBehind(layer, { hair, top }, x, floor);
  layer.outlined((part) => {
    if (isLong) {
      part.rect(x - 4, floor - 16, 8, 7, ramp[2]);
      part.rect(x - 4, floor - 16, 3, 6, ramp[3]);
      return;
    }
    part.rect(x - 2, floor - 27, 5, 4, ramp[3]);
    part.rect(x + 1, floor - 27, 2, 4, ramp[2]);
  });
  if (isLong) layer.rect(x - 4, floor - 17, 8, 1, ramp[2]);
  layer.outlined((part) => {
    part.rect(x - 6, floor - 11, 2, 12, wood[4]);
    part.rect(x + 4, floor - 11, 2, 12, wood[3]);
    [9, 5].forEach((up) => part.rect(x - 5, floor - up, 10, 2, wood[3]));
  });
}

function drawChadwickLadies(layer, { look }) {
  const { wood } = PALETTE;
  const ladies = [{ hair: 'red', top: 'blue', isLong: true }, { hair: 'black', top: 'pink' }, { hair: 'gold', top: 'purple', isLong: true }];
  drawEveningOutside(layer);
  layer.outlined((part) => [[1, 43], [1, 39], [1, 35]].forEach(([x, y]) => { // what he has done already
    part.rect(x, y, 9, 3, wood[3]);
    part.rect(x + 8, y, 2, 3, wood[4]);
  }));
  putFigure(layer, chadwickWith(look, 'chops', armWithAxe), 22, 47);
  layer.outlined((part) => {
    part.rect(35, 42, 13, 7, wood[2]);
    part.rect(35, 41, 13, 2, wood[4]);
    part.rect(39, 31, 6, 10, wood[3]);
    part.rect(39, 31, 6, 2, wood[4]);
  });
  ladies.forEach((lady, i) => drawLadyOnChair(layer, lady, 58 + i * 15, 51));
  layer.outlined((part) => [[29, 47], [33, 45]].forEach(([x, y]) => drawPictureCoin(part, x, y)));
}
