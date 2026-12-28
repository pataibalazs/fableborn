// The evenings on which the secret group has done its damage, see late/secret-crown.js: the kind person is long gone, and only the sign
// is left, a red crown that is upside down. They are drawn for 96 x 52 squares, and the important things stand above row 44.
{
  const OMEN_WIDE = 96;
  const OMEN_TALL = 52;

  // Bands of colour from the top, [first row, colour]. A row of single dots joins two of them.
  function omenSky(layer, bands) {
    bands.forEach(([top, color], index) => {
      layer.rect(0, top, OMEN_WIDE, OMEN_TALL - top, color);
      if (index === 0) return;
      for (let x = 0; x < OMEN_WIDE; x += 2) layer.dot(x, top - 1, color);
    });
  }

  function omenStars(layer, count, lowest) {
    for (let i = 0; i < count; i += 1) {
      const x = Math.floor(noiseAt(i, 61) * OMEN_WIDE);
      const y = Math.floor(noiseAt(i, 67) * lowest);
      layer.dot(x, y, i % 4 === 0 ? '#ffffff' : '#8f93c8');
    }
  }

  function omenMoon(layer, x, y, radius) {
    drawGlow(layer, x, y, radius + 6, '220, 225, 255', 0.08);
    fillDisc(layer, x, y, radius, '#fff3cf');
    fillDisc(layer, x - Math.round(radius / 3), y - Math.round(radius / 3), Math.max(1, Math.round(radius / 5)), '#ecdcae');
  }

  // The dark over everything. lights: [x, y, radius]; around them it stays bright and becomes a little golden.
  function omenDark(layer, lights, { color = '14, 10, 44', most = 0.5, glow = '255, 176, 70', warmth = 0.14 } = {}) {
    const steps = 6;
    for (let y = 0; y < OMEN_TALL; y += 1) {
      for (let x = 0; x < OMEN_WIDE; x += 1) {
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
  function omenWall(layer, [joint, usual, light], floorTop) {
    layer.rect(0, 0, OMEN_WIDE, floorTop, usual);
    for (let i = 0; i < 16; i += 1) {
      const x = Math.floor(noiseAt(i, 31) * 90);
      const y = 1 + Math.floor((noiseAt(i, 33) * (floorTop - 6)) / 6) * 6;
      layer.rect(x, y, 10, 5, light);
      layer.rect(x, y + 5, 11, 1, joint);
      layer.rect(x + 10, y, 1, 5, joint);
    }
    layer.rect(0, floorTop - 1, OMEN_WIDE, 1, joint);
  }

  function omenFloor(layer, top, [edge, usual, line]) {
    layer.rect(0, top, OMEN_WIDE, OMEN_TALL - top, usual);
    layer.rect(0, top, OMEN_WIDE, 1, edge);
    [[8, 3, 20], [44, 3, 16], [74, 4, 18], [24, 7, 22], [62, 7, 14]].forEach(([x, down, wide]) => layer.rect(x, top + down, wide, 1, line));
  }

  // A round arch. colorAt(y) is the colour of a row.
  function omenArch(layer, { x, top, wide, bottom, rise = wide / 2 }, colorAt) {
    for (let y = top; y < bottom; y += 1) {
      const missing = Math.max(0, (rise - (y - top) - 0.5) / rise);
      const half = Math.round((wide / 2) * Math.sqrt(1 - missing * missing));
      layer.rect(x + wide / 2 - half, y, half * 2, 1, colorAt(y));
    }
  }

  // What is seen through an arch, cut at its edge.
  function omenThroughArch(layer, arch, draw) {
    const inside = new PixelLayer(OMEN_WIDE, OMEN_TALL);
    omenArch(inside, arch, () => '#ffffff');
    const scene = new PixelLayer(OMEN_WIDE, OMEN_TALL);
    draw(scene);
    inside.context.globalCompositeOperation = 'source-in';
    inside.stamp(scene);
    layer.stamp(inside);
  }

  function omenFrame(layer, { x, top, wide, bottom, rise }) { // stones round an opening
    const outer = { x: x - 3, top: top - 3, wide: wide + 6, bottom, rise: rise + 1 };
    layer.outlined((part) => omenArch(part, outer, () => PALETTE.stone[3]));
    layer.rect(x - 3, bottom - 5, 2, 1, PALETTE.stone[2]);
    layer.rect(x + wide + 1, bottom - 5, 2, 1, PALETTE.stone[2]);
    omenArch(layer, { x: x - 1, top: top - 1, wide: wide + 2, bottom, rise }, () => OUTLINE);
  }

  function omenLantern(layer, x, top) { // hangs from the ceiling or from a hook above
    const { stone, gold } = PALETTE;
    layer.rect(x, Math.max(0, top - 6), 1, Math.min(6, top), OUTLINE);
    layer.outlined((part) => {
      part.rect(x - 1, top, 3, 1, stone[3]);
      part.rect(x - 2, top + 1, 5, 5, gold[4]);
      part.rect(x, top + 1, 1, 5, '#ffffff');
      part.rect(x - 2, top + 6, 5, 1, stone[2]);
    });
  }

  function omenCandle(layer, x, floor, tall = 5) {
    const { plaster, gold, orange, stone } = PALETTE;
    layer.outlined((part) => {
      part.rect(x - 2, floor - 1, 6, 1, stone[3]);
      part.rect(x, floor - tall, 2, tall - 1, plaster[4]);
    });
    layer.rect(x, floor - tall - 3, 2, 3, gold[4]);
    layer.dot(x, floor - tall - 4, orange[3]);
  }

  function omenPut(layer, look, x, floor, { isFlipped = false, isSmiling = false, isTired = false, isSinging = false } = {}) {
    const pose = { ...STANDING, smiling: isSmiling, eyesClosed: isTired, mouthOpen: isSinging };
    const parts = personSprite(look, pose, isFlipped, 1);
    const pieces = [parts.legs, parts.body, parts.head];
    pieces.forEach((part) => layer.stamp(part, x - SPRITE.footX, floor - SPRITE.footY));
    forgetDrawings(look);
  }

  // Somebody who sits on the ground, with his legs to the front.
  function omenSit(layer, look, x, floor, cloth, shoe, options = {}) {
    const hips = SPRITE.footY - 6;
    const figure = new PixelLayer(SPRITE.width, SPRITE.height);
    omenPut(figure, look, SPRITE.footX, SPRITE.footY, options);
    const upper = new PixelLayer(SPRITE.width, hips);
    upper.stamp(figure);
    const leftOf = (right, wide) => (options.isFlipped ? x - right - wide : x + right);
    layer.outlined((part) => {
      part.rect(leftOf(-6, 18), floor - 4, 18, 4, cloth[2]);
      part.rect(leftOf(-6, 18), floor - 4, 18, 1, cloth[3]);
      part.rect(leftOf(12, 3), floor - 6, 3, 6, shoe);
    });
    layer.stamp(upper, x - SPRITE.footX, floor - 3 - hips);
  }

  // ==== the sign of the group: a red crown that is upside down. The band is on top, and three points hang down with a ball at each
  // tip. The pin in cast/crown-looks.js is the same crown, smaller.
  const OMEN_SIGN = [
    '..bbbbbbbbbbbbbbb..',
    '..bbbbbbbbbbbbbbb..',
    '...................',
    '..rrrrrrrrrrrrrrr..',
    '..rrrrrrrrrrrrrrr..',
    '.rrrrr.rrrrr.rrrrr.',
    '.rrrr...rrr...rrrr.',
    '.rrr....rrr....rrr.',
    '.rr......r......rr.',
    '.r.......r.......r.',
    'bbb.....bbb.....bbb',
    'bbb.....bbb.....bbb',
  ];
  function omenSign(layer, x, y) { // 19 x 12 squares and a dark edge
    const { red } = PALETTE;
    const colors = { b: red[2], r: red[3] };
    layer.outlined((part) => part.map(OMEN_SIGN, colors, x, y, false));
  }

  // ==== people
  const omenKing = (front = () => {}) => ({
    id: 'omen-king', hair: 'brown', beard: 'brown', top: 'red', legs: 'white', hat: 'lateGoldCrown', back: LATE_TOOLS.cloak(PALETTE.red),
    front: (brush) => {
      brush(3, 12, 6, 1, PALETTE.gold[2]);
      brush(5, 13, 2, 2, PALETTE.gold[4]);
      front(brush);
    },
  });
  const omenAsleep = (brush) => [4, 7].forEach((x) => brush(x, 6, 2, 1, OUTLINE)); // two short lines instead of eyes
  const omenGuard = () => ({ id: 'omen-guard', hair: 'brown', top: 'blue', legs: 'black', hat: 'helmet', tabard: true, face: omenAsleep });

  // ==== the cookies: both guards sleep, and on the inside of the lid the king finds the sign
  LATE_PICTURES['crown-cookies'] = (layer) => {
    const { wood, gold, stone, white, black, brown } = PALETTE;
    omenWall(layer, ['#40365e', '#574b78', '#635787'], 37);
    omenFloor(layer, 37, ['#7a6a8c', '#4a3e62', '#3e3456']);
    omenDark(layer, [[20, 20, 40], [48, 26, 46]], { most: 0.56, warmth: 0.18 });
    const spear = (x) => layer.outlined((part) => { // it leans on the wall
      part.rect(x, 11, 1, 29, wood[3]);
      part.rect(x - 1, 5, 3, 6, stone[4]);
      part.rect(x, 3, 1, 2, stone[4]);
    });
    spear(5);
    spear(91);
    layer.outlined((part) => { // the lid of the great chest
      part.rect(35, 8, 32, 19, wood[2]);
      part.rect(36, 6, 30, 2, wood[3]);
      part.rect(38, 10, 26, 17, '#33202c');
    });
    layer.outlined((part) => {
      part.rect(38, 24, 26, 4, '#241628');
      part.rect(33, 28, 36, 11, wood[2]);
      part.rect(33, 28, 36, 2, wood[4]);
      [36, 62].forEach((x) => part.rect(x, 28, 4, 11, stone[2]));
      part.rect(47, 30, 8, 6, gold[3]);
      part.rect(47, 30, 8, 1, gold[4]);
      part.rect(50, 32, 2, 2, OUTLINE);
    });
    omenSign(layer, 41, 11);
    [[43, 26], [56, 26]].forEach(([x, y]) => { // all that is left
      layer.rect(x, y, 5, 1, gold[4]);
      layer.rect(x, y + 1, 5, 1, gold[2]);
    });
    omenSit(layer, omenGuard(), 14, 46, black, brown[1], { isTired: true });
    omenSit(layer, omenGuard(), 82, 46, black, brown[1], { isFlipped: true, isTired: true });
    layer.outlined((part) => { // the plate on the floor between them, with the last half cookie and crumbs
      part.rect(40, 44, 22, 1, white[4]);
      part.rect(42, 45, 18, 1, white[2]);
    });
    layer.outlined((part) => {
      part.rect(44, 41, 3, 1, gold[2]);
      part.rect(43, 42, 5, 2, gold[2]);
      part.rect(45, 42, 1, 1, brown[0]);
    });
    [51, 54, 58].forEach((x) => layer.dot(x, 43, gold[3]));
    omenLantern(layer, 22, 6);
    drawGlow(layer, 22, 10, 14, '255, 214, 130', 0.1);
  };

  // ==== the broom: never was the granary so clean, and never was its door so wide open
  const omenLoaf = (part, x, y) => {
    const { orange, plaster } = PALETTE;
    part.rect(x + 1, y, 7, 1, orange[4]);
    part.rect(x, y + 1, 9, 3, orange[3]);
    part.rect(x, y + 3, 9, 1, orange[2]);
    [2, 5].forEach((right) => part.rect(x + right, y, 1, 2, plaster[4]));
  };
  const omenMouse = (layer, x, floor) => { // it walks to the right with a loaf on its back
    const fur = '#a8a0b0';
    layer.outlined((part) => {
      part.rect(x, floor - 5, 9, 4, fur);
      part.rect(x + 8, floor - 5, 4, 3, '#c4bccb');
      part.rect(x + 7, floor - 7, 2, 2, '#d8a4ac');
      [x + 1, x + 7].forEach((leg) => part.rect(leg, floor - 1, 2, 1, '#d8a4ac'));
      part.rect(x - 4, floor - 3, 4, 1, '#c08890');
    });
    layer.outlined((part) => omenLoaf(part, x - 2, floor - 9));
    layer.dot(x + 9, floor - 4, OUTLINE);
  };
  LATE_PICTURES['crown-broom'] = (layer) => {
    const { wood, gold, stone } = PALETTE;
    layer.rect(0, 0, OMEN_WIDE, 37, '#8a5a44');
    for (let y = 6; y < 37; y += 7) layer.rect(0, y, OMEN_WIDE, 1, '#6e4438');
    omenFloor(layer, 37, ['#c08a5c', '#8a5c48', '#7a5042']);
    omenDark(layer, [[22, 16, 46]], { most: 0.56, warmth: 0.16 });
    layer.outlined((part) => { // the shelf, nearly empty
      [2, 26].forEach((x) => part.rect(x, 5, 2, 32, wood[2]));
      [14, 24, 33].forEach((y) => {
        part.rect(2, y, 26, 2, wood[3]);
        part.rect(2, y, 26, 1, wood[4]);
      });
    });
    [[6, 10], [15, 20]].forEach(([x, y]) => layer.outlined((part) => omenLoaf(part, x, y)));
    layer.outlined((part) => { // his broom has done its work
      part.rect(33, 6, 2, 22, wood[4]);
      part.rect(32, 26, 4, 2, gold[1]);
      part.rect(31, 28, 6, 3, gold[2]);
      part.rect(30, 31, 8, 6, gold[2]);
      [31, 34, 36].forEach((x) => part.rect(x, 31, 1, 6, gold[1]));
    });
    // the way out into the night
    const night = new PixelLayer(OMEN_WIDE, OMEN_TALL);
    omenSky(night, [[0, '#1c2458'], [12, '#2c3a7a'], [22, '#48589a']]);
    [[69, 10], [72, 17], [68, 21], [88, 23]].forEach(([x, y]) => night.dot(x, y, '#c8d0f0'));
    omenMoon(night, 82, 14, 5);
    night.rect(0, 30, OMEN_WIDE, 22, '#35605c');
    night.rect(0, 30, OMEN_WIDE, 1, '#5c8478');
    layer.outlined((part) => part.rect(62, 3, 33, 34, wood[3]));
    layer.context.drawImage(night.canvas, 65, 6, 27, 31, 65, 6, 27, 31);
    layer.rect(65, 6, 1, 31, OUTLINE);
    layer.rect(91, 6, 1, 31, OUTLINE);
    layer.rect(65, 6, 27, 1, OUTLINE);
    fillCorners(layer, [[65, 37], [92, 37], [78, 52], [36, 52]], 'rgba(190, 210, 255, .22)');
    layer.outlined((part) => { // the door itself, turned to the wall
      part.rect(39, 5, 23, 32, wood[2]);
      [46, 54].forEach((x) => part.rect(x, 5, 1, 32, wood[1]));
      [9, 30].forEach((y) => part.rect(39, y, 23, 2, stone[2]));
    });
    omenSign(layer, 41, 14);
    omenMouse(layer, 74, 37);
    [6, 26, 46].forEach((x) => omenMouse(layer, x, 46));
  };

  // ==== the candles: what the fire has left of the wood store
  LATE_PICTURES['crown-candles'] = (layer) => {
    const { black, gold, orange, plaster, red } = PALETTE;
    omenSky(layer, [[0, '#1a1a44'], [12, '#2a2858'], [23, '#443a68'], [32, '#6a4a64']]);
    omenStars(layer, 26, 18);
    omenMoon(layer, 84, 9, 5);
    layer.rect(0, 40, OMEN_WIDE, 12, '#3a2c40');
    layer.rect(0, 40, OMEN_WIDE, 1, '#6a4c54');
    layer.outlined((part) => { // the back wall was of stone, so it still stands
      const tops = [25, 21, 21, 17, 13, 13, 11, 11, 14, 14, 19, 23, 23, 28];
      tops.forEach((top, index) => part.rect(20 + index * 4, top, 4, 41 - top, '#5a4c62'));
    });
    [[26, 25], [38, 31], [64, 28], [56, 34], [28, 35]].forEach(([x, y]) => {
      layer.rect(x, y, 7, 3, '#6a5a72');
      layer.rect(x, y + 3, 7, 1, '#46394e');
    });
    const charred = (part, x, top, wide, bottom) => {
      part.rect(x, top, wide, bottom - top, black[1]);
      part.rect(x, top, 1, bottom - top, black[3]);
    };
    layer.outlined((part) => {
      charred(part, 13, 10, 4, 43);
      part.rect(14, 8, 2, 2, black[1]);
      charred(part, 79, 20, 4, 43);
      part.rect(79, 18, 2, 2, black[1]);
    });
    [[48, 40], [62, 40]].forEach(([x, y]) => drawGlow(layer, x, y, 14, '255, 130, 50', 0.14));
    drawGlow(layer, 27, 33, 10, '255, 214, 120', 0.14);
    omenSign(layer, 39, 16);
    layer.outlined((part) => { // a beam of the roof has come down on one side
      for (let step = 0; step < 27; step += 1) part.rect(15 + step, 14 + step, 3, 3, step % 6 === 0 ? black[2] : black[1]);
    });
    const log = (x, y, wide) => { // burnt black, and in its cracks it still glows
      layer.outlined((part) => {
        part.rect(x + 1, y, wide - 2, 5, black[1]);
        part.rect(x, y + 1, wide, 3, black[1]);
        part.rect(x + 1, y, wide - 2, 1, black[3]);
      });
      for (let right = 3; right < wide - 5; right += 7) {
        layer.rect(x + right, y + 2, 4, 1, orange[3]);
        layer.rect(x + right + 2, y + 3, 3, 1, red[3]);
      }
    };
    log(38, 38, 20);
    log(59, 38, 19);
    log(46, 32, 24);
    [[41, 3], [47, 5], [56, 2], [61, 6], [71, 3]].forEach(([x, wide]) => { // embers that have rolled out
      layer.rect(x, 44, wide, 1, red[2]);
      layer.dot(x + 1, 44, orange[3]);
    });
    layer.outlined((part) => { // her candles stood right beside it, and one of them still burns
      part.rect(20, 41, 14, 2, gold[2]);
      part.rect(20, 41, 14, 1, gold[3]);
      part.rect(21, 38, 3, 3, plaster[4]);
      part.rect(26, 36, 3, 5, plaster[4]);
      part.rect(31, 39, 2, 2, plaster[4]);
    });
    layer.rect(27, 33, 1, 2, gold[4]);
    layer.dot(27, 32, orange[3]);
  };

  // ==== the song: the king hears from his window what the children sing
  const omenChild = (name, look) => ({ id: `omen-child-${name}`, build: 'child', legs: 'brown', ...look });
  const omenPaperCrown = (layer, x, y) => { // the sign once more, but of yellow paper and as small as his head
    const { gold } = PALETTE;
    const rows = ['bbbbbbbbbbbbb', 'rrrrrrrrrrrrr', 'rrrrrrrrrrrrr', 'rr...rrr...rr', 'r.....r.....r', 'b.....b.....b'];
    layer.outlined((part) => part.map(rows, { b: gold[2], r: gold[4] }, x, y, false));
  };
  LATE_PICTURES['crown-song'] = (layer) => {
    const { stone, gold, roof } = PALETTE;
    omenSky(layer, [[0, '#2a2458'], [10, '#44387c'], [19, '#7a5a9c'], [27, '#c08a9c'], [34, '#e8b08c']]);
    omenStars(layer, 22, 14);
    [[47, 20, 14], [73, 17, 18]].forEach(([x, top, wide]) => { // houses at the end of the street
      layer.outlined((part) => {
        part.rect(x, top, wide, 41 - top, '#6a4c70');
        for (let row = 0; row < 7; row += 1) part.rect(x - 2 + row, top - 1 - row, wide + 4 - row * 2, 1, roof[1]);
      });
      [x + 3, x + wide - 6].forEach((left) => layer.rect(left, top + 3, 3, 4, gold[4]));
    });
    omenFloor(layer, 40, ['#b08a8c', '#7c6078', '#6c526c']);
    layer.outlined((part) => part.rect(-1, -1, 41, 48, '#7a6a90')); // the wall of the castle
    layer.rect(37, 0, 3, 46, '#64557c');
    [[2, 3], [27, 34], [3, 40]].forEach(([x, y]) => {
      layer.rect(x, y, 8, 3, '#8a7aa0');
      layer.rect(x, y + 3, 8, 1, '#64557c');
    });
    const window = { x: 8, top: 5, wide: 24, bottom: 27, rise: 9 };
    omenFrame(layer, window);
    omenThroughArch(layer, window, (scene) => {
      scene.rect(0, 0, OMEN_WIDE, OMEN_TALL, '#d8883c');
      drawGlow(scene, 22, 14, 14, '255, 230, 140', 0.2);
      omenPut(scene, omenKing(), 20, 38, { isTired: true });
    });
    layer.outlined((part) => {
      part.rect(4, 27, 32, 2, stone[3]);
      part.rect(4, 27, 32, 1, stone[4]);
    });
    omenSign(layer, 10, 32);
    omenPut(layer, omenChild('girl', { hair: 'gold', style: 'braids', top: 'green', skirt: true }), 50, 46, { isFlipped: true, isSinging: true });
    omenPut(layer, omenChild('crown', { hair: 'brown', top: 'blue' }), 67, 46, { isFlipped: true, isSmiling: true });
    omenPaperCrown(layer, 61, 23);
    omenPut(layer, omenChild('boy', { hair: 'black', top: 'orange' }), 84, 46, { isFlipped: true, isSinging: true });
  };

  // ==== the bell: it is the middle of the night, and there is light in every house
  const OMEN_BELL_HALVES = [2.5, 4, 5, 5.5, 5.5, 5.5, 5.5, 5.5, 6, 6.5, 8, 8]; // half of its width, from the top
  function omenSwingingBell(layer, hangsX, hangsY) {
    const { gold, black } = PALETTE;
    const turn = -0.36; // it swings to the right
    const along = { x: -Math.sin(turn), y: Math.cos(turn) }; // from the beam to the clapper
    const across = { x: Math.cos(turn), y: Math.sin(turn) };
    layer.outlined((part) => {
      const clapperX = Math.round(hangsX + along.x * 13);
      const clapperY = Math.round(hangsY + along.y * 13);
      part.rect(clapperX - 1, clapperY - 1, 3, 3, black[2]);
    });
    layer.outlined((part) => {
      for (let y = hangsY; y < hangsY + 20; y += 1) {
        for (let x = hangsX - 14; x < hangsX + 20; x += 1) {
          const wayX = x - hangsX;
          const wayY = y - hangsY;
          const down = Math.floor(wayX * along.x + wayY * along.y);
          const side = wayX * across.x + wayY * across.y;
          const half = OMEN_BELL_HALVES[down];
          if (half === undefined || Math.abs(side) > half) continue;
          const isRim = down > 9;
          const isLight = side < -half * 0.35;
          const usual = isRim ? gold[2] : gold[3];
          part.dot(x, y, isLight ? gold[4] : usual);
        }
      }
    });
  }
  LATE_PICTURES['crown-bell'] = (layer) => {
    const { gold, stone, wood, roof, white, purple, skin } = PALETTE;
    omenSky(layer, [[0, '#141a46'], [12, '#1f2860'], [24, '#303c80']]);
    omenStars(layer, 34, 26);
    omenMoon(layer, 13, 9, 5);
    layer.rect(0, 42, OMEN_WIDE, 10, '#2a3058');
    const house = (x, top, wide, wall, windows) => {
      layer.outlined((part) => {
        part.rect(x, top, wide, 47 - top, wall);
        for (let row = 0; row < 8; row += 1) part.rect(x - 2 + row, top - 1 - row, wide + 4 - row * 2, 1, row % 3 === 0 ? roof[0] : roof[1]);
      });
      windows.forEach(([right, down]) => {
        drawGlow(layer, x + right + 2, top + down + 2, 6, '255, 210, 110', 0.14);
        layer.rect(x + right - 1, top + down - 1, 6, 7, OUTLINE);
        layer.rect(x + right, top + down, 4, 5, gold[4]);
      });
    };
    house(-3, 29, 15, '#5a4a70', [[5, 4], [5, 11]]);
    house(13, 33, 16, '#66506e', [[3, 4], [10, 4]]);
    layer.outlined((part) => { // the tower
      part.rect(32, 4, 33, 45, '#6e6694');
      part.rect(32, 4, 3, 45, '#827aa8');
      part.rect(62, 4, 3, 45, '#5a527e');
      part.rect(30, 0, 37, 3, roof[1]);
      part.rect(30, 3, 37, 1, roof[0]);
    });
    omenArch(layer, { x: 35, top: 5, wide: 26, bottom: 28, rise: 7 }, () => OUTLINE);
    omenArch(layer, { x: 36, top: 6, wide: 24, bottom: 28, rise: 6 }, () => '#3a4a94');
    drawGlow(layer, 48, 17, 12, '255, 214, 120', 0.1);
    layer.rect(36, 9, 24, 2, wood[2]);
    omenSwingingBell(layer, 45, 11);
    layer.outlined((part) => {
      part.rect(30, 28, 37, 2, stone[3]);
      part.rect(30, 28, 37, 1, stone[4]);
    });
    omenSign(layer, 39, 33);
    // the nearest house: somebody looks out, and does not look as if he had slept
    layer.outlined((part) => {
      part.rect(70, 17, 27, 33, '#7a5a6c');
      for (let row = 0; row < 9; row += 1) part.rect(67 + row, 16 - row, 32, 1, row % 3 === 0 ? roof[0] : roof[1]);
    });
    layer.outlined((part) => part.rect(73, 20, 21, 20, wood[3]));
    const room = new PixelLayer(OMEN_WIDE, OMEN_TALL);
    room.rect(0, 0, OMEN_WIDE, OMEN_TALL, '#f0b454');
    const awake = { id: 'omen-awake', hair: 'black', top: 'purple', legs: 'white' };
    omenPut(room, awake, 83, 48, { isFlipped: true, isTired: true });
    layer.context.drawImage(room.canvas, 75, 22, 17, 16, 75, 22, 17, 16);
    layer.outlined((part) => { // the pillow is pressed on both ears
      part.rect(77, 22, 13, 4, white[4]);
      part.rect(75, 23, 3, 9, white[4]);
      part.rect(89, 23, 3, 9, white[4]);
      part.rect(78, 25, 11, 1, white[2]);
    });
    [75, 90].forEach((x) => {
      layer.rect(x, 32, 2, 6, purple[3]);
      layer.rect(x, 29, 2, 3, skin[3]);
    });
  };

  // ==== the letters: he pays for words that he never wrote
  LATE_PICTURES['crown-letters'] = (layer) => {
    const { wood, gold, plaster, red, dirt } = PALETTE;
    omenWall(layer, ['#40365e', '#574b78', '#635787'], 43);
    omenFloor(layer, 43, ['#7a6a8c', '#4a3e62', '#3e3456']);
    omenDark(layer, [[36, 28, 52]], { most: 0.6, warmth: 0.2 });
    layer.outlined((part) => part.rect(37, 3, 18, 17, wood[1])); // the window
    layer.rect(39, 5, 14, 13, '#26326e');
    omenMoon(layer, 48, 10, 3);
    layer.rect(37, 18, 18, 2, wood[2]);
    layer.rect(43, 5, 1, 13, wood[1]);
    const paying = (brush) => { // a coin in his hand
      brush(10, 10, 4, 3, red[2]);
      brush(13, 9, 3, 3, red[2]);
      brush(16, 9, 2, 3, PALETTE.skin[3]);
      brush(18, 8, 4, 4, gold[4]);
      brush(21, 8, 1, 4, gold[2]);
    };
    omenPut(layer, { ...omenKing(paying), raised: 'right' }, 19, 46, { isTired: true });
    layer.outlined((part) => {
      [8, 86].forEach((x) => part.rect(x, 39, 4, 13, wood[2]));
      part.rect(3, 36, 91, 4, wood[3]);
      part.rect(3, 36, 91, 1, wood[4]);
    });
    layer.outlined((part) => { // his purse is nearly flat
      part.rect(36, 32, 8, 4, dirt[3]);
      part.rect(37, 31, 6, 1, dirt[3]);
      part.rect(38, 30, 4, 1, gold[3]);
      part.rect(37, 28, 6, 2, dirt[4]);
      part.rect(38, 26, 4, 2, gold[4]);
      part.rect(42, 32, 2, 4, dirt[2]);
    });
    const letters = [[58, 33, 32], [60, 29, 29], [56, 25, 30], [62, 21, 24], [60, 17, 25], [65, 13, 18]];
    letters.forEach(([x, y, wide], index) => {
      layer.outlined((part) => {
        part.rect(x, y, wide, 3, plaster[4]);
        part.rect(x, y + 2, wide, 1, plaster[2]);
      });
      if (index % 2 === 1) layer.rect(x + 3, y, 2, 2, red[2]);
    });
    layer.outlined((part) => { // a closed one leans on them
      part.rect(53, 26, 14, 10, plaster[3]);
      for (let down = 0; down < 5; down += 1) {
        part.rect(53 + down, 26 + down, 2, 1, plaster[1]);
        part.rect(65 - down, 26 + down, 2, 1, plaster[1]);
      }
      part.rect(58, 29, 4, 4, red[2]);
      part.rect(58, 29, 2, 2, red[3]);
    });
    omenCandle(layer, 47, 36, 6);
    drawGlow(layer, 48, 26, 12, '255, 214, 130', 0.12);
    layer.outlined((part) => part.rect(69, 18, 23, 18, plaster[4]));
    omenSign(layer, 71, 21);
  };
}
