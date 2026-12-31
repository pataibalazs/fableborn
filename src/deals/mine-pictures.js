// The evenings of the gold mine, see quests/mine.js: the eight around one light, the way up from the deep, and the supper to
// which nobody came. They are drawn for 96 x 52 squares.
const MINE_PICTURES = {};
{
  // The gold mine: mineFellIn() has ten pictures of the evening on which it has fallen in and eight people are still inside,
  // minersSaved() ten of the evening on which all of them are out again. Every picture is draw(layer) for 96 x 52 squares. The miner
  // is Cole Digwell himself. All helpers start with "cave", and the file needs nothing but the files of the game.
  const CAVE_WIDE = 96;

  const CAVE_TALL = 52;

  // Bands of colour from the top, [first row, colour]. A row of single dots joins two of them.
  function caveSky(layer, bands) {
    bands.forEach(([top, color], index) => {
      layer.rect(0, top, CAVE_WIDE, CAVE_TALL - top, color);
      if (index === 0) return;
      for (let x = 0; x < CAVE_WIDE; x += 2) layer.dot(x, top - 1, color);
    });
  }

  function caveStars(layer, count, lowest) {
    for (let i = 0; i < count; i += 1) {
      const x = Math.floor(noiseAt(i, 61) * CAVE_WIDE);
      const y = Math.floor(noiseAt(i, 67) * lowest);
      layer.dot(x, y, i % 4 === 0 ? '#ffffff' : '#8f93c8');
    }
  }

  // The dark over everything. lights: [x, y, radius]; around them it stays bright and becomes a little golden.
  function caveDark(layer, lights, { color = '14, 10, 44', most = 0.5, glow = '255, 176, 70', warmth = 0.14 } = {}) {
    const steps = 6;
    for (let y = 0; y < CAVE_TALL; y += 1) {
      for (let x = 0; x < CAVE_WIDE; x += 1) {
        const shares = lights.map(([lightX, lightY, radius]) => 1 - Math.hypot(x - lightX, y - lightY) / radius);
        const brightest = Math.max(0, ...shares);
        const share = clamp(brightest * 1.5, 0, 1);
        const step = clamp(Math.round(share * steps + ditherAt(x, y) * 0.6), 0, steps);
        const light = step / steps;
        if (light < 1) layer.dot(x, y, `rgba(${color}, ${most * (1 - light)})`);
        if (light > 0) layer.dot(x, y, `rgba(${glow}, ${warmth * light})`);
      }
    }
  }

  // A calm wall: only here and there a stone can be seen.
  function caveWall(layer, [joint, usual, light], floorTop) {
    layer.rect(0, 0, CAVE_WIDE, floorTop, usual);
    for (let i = 0; i < 16; i += 1) {
      const x = Math.floor(noiseAt(i, 31) * 90);
      const y = 1 + Math.floor((noiseAt(i, 33) * (floorTop - 6)) / 6) * 6;
      layer.rect(x, y, 10, 5, light);
      layer.rect(x, y + 5, 11, 1, joint);
      layer.rect(x + 10, y, 1, 5, joint);
    }
    layer.rect(0, floorTop - 1, CAVE_WIDE, 1, joint);
  }

  function caveFloor(layer, top, [edge, usual, line]) {
    layer.rect(0, top, CAVE_WIDE, CAVE_TALL - top, usual);
    layer.rect(0, top, CAVE_WIDE, 1, edge);
    [[8, 3, 20], [44, 3, 16], [74, 4, 18], [24, 7, 22], [62, 7, 14]].forEach(([x, down, wide]) => layer.rect(x, top + down, wide, 1, line));
  }

  function caveLantern(layer, x, top) { // hangs from the ceiling or from a hook above
    const { stone, gold } = PALETTE;
    layer.rect(x, Math.max(0, top - 6), 1, Math.min(6, top), OUTLINE);
    layer.outlined((part) => {
      part.rect(x - 1, top, 3, 1, stone[3]);
      part.rect(x - 2, top + 1, 5, 5, gold[4]);
      part.rect(x, top + 1, 1, 5, '#ffffff');
      part.rect(x - 2, top + 6, 5, 1, stone[2]);
    });
  }

  function caveGroundLantern(layer, x, floor) {
    const { stone, gold } = PALETTE;
    layer.outlined((part) => {
      part.rect(x - 1, floor - 9, 3, 1, stone[4]);
      part.rect(x - 2, floor - 8, 5, 1, stone[2]);
      part.rect(x - 2, floor - 7, 5, 5, gold[4]);
      part.rect(x, floor - 7, 1, 5, '#ffffff');
      part.rect(x - 2, floor - 2, 5, 2, stone[2]);
    });
  }

  function caveBowl(layer, x, floor) {
    const { white, orange } = PALETTE;
    layer.outlined((part) => {
      part.rect(x, floor - 4, 7, 1, orange[2]);
      part.rect(x, floor - 3, 7, 2, white[3]);
      part.rect(x + 1, floor - 1, 5, 1, white[1]);
    });
  }

  const caveCole = () => TODAYS_LOOKS['cole-digwell'];

  // Cole without his pick. Everything that is not his shirt lies outside of his body, so the braces stay.
  const caveColeWith = (name, arms) => {
    const own = caveCole();
    const front = (brush, ...more) => {
      const withoutPick = (x, y, wide, tall, color) => {
        if (x < 10) brush(x, y, wide, tall, color);
      };
      own.front(withoutPick, ...more);
      arms(brush);
    };
    return { ...own, id: `cave-cole-${name}`, front };
  };

  const caveArmsOut = (sleeve) => (brush) => { // to the front and a little up, with something in the hand
    brush(9, 11, 4, 3, sleeve);
    brush(12, 9, 3, 3, sleeve);
    brush(14, 7, 2, 3, PALETTE.skin[3]);
  };

  const CAVE_MINERS = [['brown', 'blue'], ['red', 'green'], ['black', 'purple'], ['gold', 'red'], ['brown', 'orange'], ['black', 'blue'], ['red', 'dirt'], ['gold', 'green']];

  const caveMiner = (index, hat = 'minerLamp') => {
    const [hair, top] = CAVE_MINERS[index];
    return { id: `cave-miner-${index}-${hat}`, hair, top, legs: 'brown', hat, face: FACES.soot };
  };

  const caveWoman = () => ({ id: 'cave-woman', hair: 'gold', top: 'red', skirt: true });

  function cavePut(layer, look, x, floor, { isFlipped = false, isSmiling = false, isTired = false, legs = 'stand' } = {}) {
    const pose = { ...STANDING, legs, smiling: isSmiling, eyesClosed: isTired || isEverybodyBlinking };
    const parts = personSprite(look, pose, isFlipped, 1);
    const pieces = [parts.legs, parts.body, parts.head];
    pieces.forEach((part) => layer.stamp(part, x - SPRITE.footX, floor - SPRITE.footY));
    forgetDrawings(look);
  }

  // Somebody who sits on the ground, with his legs to the front.
  function caveSit(layer, look, x, floor, cloth, options = {}) {
    const hips = SPRITE.footY - 6;
    const figure = new PixelLayer(SPRITE.width, SPRITE.height);
    cavePut(figure, look, SPRITE.footX, SPRITE.footY, options);
    const upper = new PixelLayer(SPRITE.width, hips);
    upper.stamp(figure);
    const leftOf = (right, wide) => (options.isFlipped ? x - right - wide : x + right);
    layer.outlined((part) => {
      part.rect(leftOf(-6, 18), floor - 4, 18, 4, cloth[2]);
      part.rect(leftOf(-6, 18), floor - 4, 18, 1, cloth[3]);
      part.rect(leftOf(12, 3), floor - 6, 3, 6, PALETTE.brown[1]);
    });
    layer.stamp(upper, x - SPRITE.footX, floor - 3 - hips);
  }

  const CAVE_EVENING = [[0, '#2a2458'], [10, '#44387c'], [19, '#6e5498'], [27, '#a0749c']];

  // Eight people sit round one small light. They sit rather high: the title of the card covers the lowest rows.
  MINE_PICTURES.bad = (layer) => {
    layer.rect(0, 0, CAVE_WIDE, CAVE_TALL, '#5a4858');
    [[4, 6, 14], [30, 2, 12], [62, 5, 16], [82, 14, 10], [14, 18, 9]].forEach(([x, y, wide]) => {
      layer.rect(x, y, wide, 5, '#665264');
      layer.rect(x, y + 5, wide, 1, '#463648');
    });
    layer.rect(0, 36, CAVE_WIDE, 16, '#4a3a4c');
    [[21, 0], [39, 2], [57, 4], [75, 6]].forEach(([x, index]) => cavePut(layer, caveMiner(index), x, 37, { isFlipped: x > 48 }));
    caveSit(layer, caveMiner(1), 10, 44, PALETTE.brown);
    caveSit(layer, caveMiner(3), 28, 44, PALETTE.brown);
    caveSit(layer, caveMiner(5), 86, 44, PALETTE.brown, { isFlipped: true });
    caveSit(layer, caveMiner(7), 68, 44, PALETTE.brown, { isFlipped: true });
    caveDark(layer, [[48, 36, 56]], { most: 0.62, warmth: 0.2 });
    caveGroundLantern(layer, 48, 44);
    drawGlow(layer, 48, 39, 13, '255, 214, 120', 0.12);
  };

  // Cole pulls the last one up from the deep.
  MINE_PICTURES.good = (layer) => {
    const { wood, stone, plaster } = PALETTE;
    caveSky(layer, CAVE_EVENING);
    caveStars(layer, 24, 18);
    caveFloor(layer, 41, ['#7a6c98', '#4a4474', '#403a68']);
    layer.outlined((part) => {
      part.rect(25, 5, 3, 42, wood[2]);
      part.rect(61, 5, 3, 42, wood[2]);
      part.rect(21, 3, 47, 3, wood[3]);
      part.rect(21, 3, 47, 1, wood[4]);
    });
    drawGlow(layer, 44, 34, 17, '255, 210, 110', 0.13);
    layer.rect(44, 6, 1, 7, plaster[2]);
    layer.line(44, 12, 35, 32, plaster[2]);
    layer.line(44, 12, 54, 32, plaster[2]);
    layer.line(45, 6, 72, 34, plaster[2]);
    const basket = new PixelLayer(CAVE_WIDE, 38);
    cavePut(basket, caveMiner(0), 44, 43, { isSmiling: true });
    layer.stamp(basket);
    layer.outlined((part) => {
      part.rect(34, 32, 21, 9, wood[3]);
      part.rect(34, 32, 21, 2, wood[4]);
      [39, 44, 49].forEach((x) => part.rect(x, 34, 1, 7, wood[2]));
    });
    layer.outlined((part) => {
      part.rect(29, 41, 31, 8, stone[2]);
      part.rect(28, 41, 33, 2, stone[4]);
    });
    cavePut(layer, caveColeWith('rope', caveArmsOut(PALETTE.dirt[2])), 82, 49, { isFlipped: true, isSmiling: true });
    cavePut(layer, caveWoman(), 11, 49, { isSmiling: true });
  };

  // Eight suppers are ready, and eight chairs are empty.
  MINE_PICTURES.lost = (layer) => {
    const { wood } = PALETTE;
    caveWall(layer, ['#4a3038', '#74494a', '#825450'], 43);
    caveFloor(layer, 43, ['#94684c', '#5c3c3c', '#4c3034']);
    caveDark(layer, [[30, 24, 62]], { most: 0.5, warmth: 0.18 });
    layer.outlined((part) => part.rect(60, 2, 26, 17, wood[2]));
    layer.rect(62, 4, 22, 13, '#2c3a7a');
    fillDisc(layer, 79, 7, 1, '#fff3cf');
    fillCorners(layer, [[62, 17], [66, 11], [72, 8], [78, 13], [84, 17]], '#1a2050');
    layer.rect(72, 4, 1, 13, wood[1]);
    for (let seat = 0; seat < 8; seat += 1) {
      const x = 6 + seat * 11;
      layer.outlined((part) => {
        part.rect(x, 23, 7, 14, wood[1]);
        part.rect(x, 23, 7, 2, wood[2]);
        part.rect(x + 3, 26, 1, 9, wood[2]);
      });
    }
    layer.outlined((part) => {
      [8, 84].forEach((x) => part.rect(x, 38, 4, 12, wood[2]));
      part.rect(2, 35, 92, 4, wood[3]);
      part.rect(2, 35, 92, 1, wood[4]);
    });
    for (let seat = 0; seat < 8; seat += 1) caveBowl(layer, 6 + seat * 11, 35);
    caveLantern(layer, 30, 6);
    drawGlow(layer, 30, 10, 14, '255, 214, 130', 0.1);
    layer.outlined((part) => part.rect(74, 13, 4, 4, wood[3])); // over there is the mine
    layer.rect(75, 14, 2, 3, OUTLINE);
  };
}
