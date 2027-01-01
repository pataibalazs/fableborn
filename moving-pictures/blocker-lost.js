// Evening picture: the fighter has lost, and Ulrik still stands on the road among the graves.
{
  // ==== small tools for everything that moves ====
  const P = PALETTE;
  const { width: WIDE, height: HIGH } = DEAL_PICTURE;
  const FULL_TURN = Math.PI * 2;

  // A wave between -1 and 1. One round takes "seconds".
  const wave = (time, seconds, shift = 0) => Math.sin(FULL_TURN * (time / seconds + shift));
  const isIn = (time, from, to) => time >= from && time < to;

  const drawn = (draw, wide = WIDE, high = HIGH) => {
    const layer = new PixelLayer(wide, high);
    draw(layer);
    return layer;
  };

  // Eyes are closed for a short time at each of these moments.
  const blinksAt = (time, moments) => moments.some((moment) => isIn(time, moment, moment + 0.14));
  // The chest goes down for a while in every breath. 1 or 0 squares.
  const breathOf = (time, seconds, shift = 0) => (wave(time, seconds, shift) > 0.25 ? 1 : 0);

  const BONE_COLORS = { W: '#f7efdc', S: '#b8a99f', e: OUTLINE };

  const putBones = (layer, rows, left, floor, { isFlipped = false } = {}) => {
    const wide = Math.max(...rows.map((row) => row.length));
    const evenRows = rows.map((row) => row.padEnd(wide, '.'));
    const top = floor - rows.length;
    layer.outlined((part) => part.map(evenRows, BONE_COLORS, left, top, isFlipped));
  };

  const ROAD_BONES_LYING = [
    '............................WW..',
    '..WWWWWWW...WWWWWWWW.......WWW..',
    '.WWWWWWWWS.W.W.W.W.WW..WW..WW...',
    '.WeeWWeeWS.W.W.W.W.W..WWWW.WW...',
    '.WeeWWeeWS.W.W.W.W.W.WW..WWWW...',
    '.WWWWeWWWS.W.W.W.W.W.W....WW....',
    '..WWWWWWSWWWWWWWWWWWWW.....WWWW.',
    '..WeWeWeS..S.S.S.S..SS......SSS.',
  ];

  const ROAD_SKULL = [
    '.WWWWWW..',
    'WWWWWWWS.',
    'WeeWWeeS.',
    'WeeWWeeS.',
    'WWWeWWWS.',
    '.WeWeWS..',
  ];

  // [the first row, colour] of every band. A row of single dots joins two bands.
  const roadSky = (layer, bands) => {
    const { width, height } = DEAL_PICTURE;
    bands.forEach(([top, color], index) => {
      layer.rect(0, top, width, height - top, color);
      if (index === 0) return;
      for (let x = 0; x < width; x += 2) layer.dot(x, top - 1, color);
      for (let x = 1; x < width; x += 4) layer.dot(x, top - 2, color);
    });
  };

  const roadStars = (layer, count = 24, lowest = 24) => {
    for (let i = 0; i < count; i += 1) {
      const x = Math.floor(noiseAt(i, 13) * DEAL_PICTURE.width);
      const y = Math.floor(noiseAt(i, 17) * lowest);
      layer.dot(x, y, i % 4 === 0 ? PALETTE.white[4] : PALETTE.white[0]);
    }
  };

  // A chain of hills: [middle, top, half width], with a light edge.
  const roadHills = (layer, color, edge, hills, floor = 44) => {
    const heights = Array.from({ length: DEAL_PICTURE.width }, () => floor);
    hills.forEach(([middle, top, halfWide]) => {
      heights.forEach((known, x) => {
        const share = (x - middle) / halfWide;
        if (Math.abs(share) >= 1) return;
        const rise = (floor - top) * Math.cos((share * Math.PI) / 2);
        heights[x] = Math.min(known, Math.round(floor - rise));
      });
    });
    heights.forEach((y, x) => {
      layer.rect(x, y, 1, floor - y, color);
      if (y < floor) layer.dot(x, y, edge);
    });
  };

  const roadNightLand = () => ({ field: '#1c3f52', edge: '#2d5f62', dark: '#142f45', way: '#5b4a62', stone: '#40344f', light: '#77657a' });

  // The field, and the road that runs across it in front.
  const roadLand = (layer, { field, edge, dark, way, stone, light }, { top = 38, hasWay = true } = {}) => {
    const { width, height } = DEAL_PICTURE;
    layer.rect(0, top, width, height - top, field);
    layer.rect(0, top, width, 1, edge);
    if (hasWay) {
      for (let x = 0; x < width; x += 1) {
        const upper = 43 + Math.round(noiseAt(Math.floor(x / 5), 21));
        const lower = 50 - Math.round(noiseAt(Math.floor(x / 6), 23));
        layer.rect(x, upper, 1, lower - upper, way);
        layer.dot(x, upper, light);
        layer.dot(x, lower, dark);
      }
      [[5, 46], [21, 48], [39, 45], [58, 48], [76, 46], [89, 48]].forEach(([x, y]) => layer.rect(x, y, 3, 1, stone));
    }
    [[3, 41], [17, 40], [33, 41], [52, 40], [69, 41], [87, 40], [12, 51], [64, 51]].forEach(([x, y]) => {
      layer.dot(x, y, dark);
      layer.dot(x + 1, y - 1, dark);
      layer.dot(x + 2, y, dark);
    });
  };

  const roadShadow = (layer, x, y, wide, color = 'rgba(29, 18, 48, .28)') => {
    layer.rect(x + 2, y, wide - 4, 1, color);
    layer.rect(x, y + 1, wide, 1, color);
  };

  const drawGrave = (layer, x, floor, tall, ramp) => {
    layer.outlined((part) => {
      part.rect(x + 1, floor - tall, 6, 1, ramp[3]);
      part.rect(x, floor - tall + 1, 8, tall - 1, ramp[2]);
      part.rect(x, floor - tall + 1, 1, tall - 1, ramp[3]);
      part.rect(x + 7, floor - tall + 1, 1, tall - 1, ramp[1]);
    });
    layer.rect(x + 3, floor - tall + 3, 2, 5, ramp[1]);
    layer.rect(x + 2, floor - tall + 4, 4, 1, ramp[1]);
  };

  // ---- simple shapes, lit from the left
  const slab = (brush, x, y, wide, tall, ramp, light = 2, dark = 2) => {
    brush(x, y, wide, tall, ramp[2]);
    brush(x, y, light, tall, ramp[3]);
    brush(x + wide - dark, y, dark, tall, ramp[1]);
  };

  const roundedSlab = (brush, x, y, wide, tall, ramp, light = 3, dark = 3) => {
    brush(x + 2, y, wide - 4, 1, ramp[3]);
    slab(brush, x, y + 1, wide, tall - 1, ramp, light, dark);
  };

  const beam = (brush, [startX, startY], [endX, endY], thick, color) => {
    const steps = Math.max(Math.abs(endX - startX), Math.abs(endY - startY));
    for (let step = 0; step <= steps; step += 1) {
      const share = step / steps;
      const x = Math.round(startX + (endX - startX) * share);
      const y = Math.round(startY + (endY - startY) * share);
      brush(x, y, thick, thick, color);
    }
  };

  const fist = (brush, x, y, skin, wide = 5, tall = 4) => {
    brush(x, y, wide, tall, skin[3]);
    brush(x, y + tall - 1, wide, 1, skin[2]);
    for (let finger = x + 1; finger < x + wide; finger += 2) brush(finger, y + 1, 1, tall - 2, skin[2]);
  };

  // ==== Ulrik, as in cast/blocker-look.js, but with arms, a head and a club that move ====
  // x 0-11 is the body, y 0 the top of the head of a usual man, y 24 the floor. He looks to the right.
  const ULRIK = { width: 84, height: 74, footX: 42, footY: 68 };
  const ULRIK_SKIN = SKIN_TONES.tan;
  const ULRIK_BEARD = [[1, 10], [1, 10], [1, 10], [2, 9], [2, 8], [3, 6], [4, 4]];
  const ulrikLimb = (x, y, wide, tall, isNear = true) => (brush) => roundedSlab(brush, x, y, wide, tall, ULRIK_SKIN, isNear ? 2 : 1, 1);
  const ulrikFist = (x, y) => (brush) => fist(brush, x, y, ULRIK_SKIN, 4, 4);
  // Every list goes from back to front, and every part has a line of its own.
  const ULRIK_ARMS = {
    crossed: [
      (brush) => {
        roundedSlab(brush, 12, 5, 5, 8, ULRIK_SKIN, 1, 1);
        slab(brush, 2, 10, 13, 4, ULRIK_SKIN, 0, 0);
        brush(2, 13, 13, 1, ULRIK_SKIN[1]);
        fist(brush, 0, 10, ULRIK_SKIN, 4, 4);
      },
      (brush) => {
        roundedSlab(brush, -5, 5, 5, 8, ULRIK_SKIN, 2, 1);
        slab(brush, -4, 8, 13, 4, ULRIK_SKIN, 0, 0);
        brush(-4, 11, 13, 1, ULRIK_SKIN[1]);
        fist(brush, 9, 7, ULRIK_SKIN, 4, 4);
      },
    ],
    hanging: [
      (brush) => { ulrikLimb(13, 5, 5, 11, false)(brush); ulrikFist(13, 15)(brush); },
      (brush) => { ulrikLimb(-6, 5, 5, 11)(brush); ulrikFist(-6, 15)(brush); },
    ],
    stop: [ // the flat hand to the front
      (brush) => { ulrikLimb(-6, 5, 5, 11)(brush); ulrikFist(-6, 15)(brush); },
      (brush) => {
        roundedSlab(brush, 11, 5, 10, 4, ULRIK_SKIN, 2, 1);
        brush(20, 1, 3, 9, ULRIK_SKIN[3]);
        brush(19, 5, 2, 3, ULRIK_SKIN[3]);
        brush(20, 9, 3, 1, ULRIK_SKIN[2]);
      },
    ],
    point: [
      (brush) => { ulrikLimb(-6, 5, 5, 11)(brush); ulrikFist(-6, 15)(brush); },
      (brush) => {
        roundedSlab(brush, 11, 5, 9, 4, ULRIK_SKIN, 2, 1);
        fist(brush, 19, 5, ULRIK_SKIN, 4, 4);
        brush(23, 6, 3, 1, ULRIK_SKIN[3]);
      },
    ],
    high: [ // one fist up
      (brush) => { ulrikLimb(-6, 5, 5, 11)(brush); ulrikFist(-6, 15)(brush); },
      (brush) => { ulrikLimb(12, -6, 5, 13, false)(brush); ulrikFist(12, -10)(brush); },
    ],
    bothHigh: [
      (brush) => { ulrikLimb(-6, -6, 5, 13)(brush); ulrikFist(-6, -10)(brush); },
      (brush) => { ulrikLimb(13, -6, 5, 13, false)(brush); ulrikFist(13, -10)(brush); },
    ],
    low: [ // both hands hold something in front
      (brush) => { roundedSlab(brush, 11, 6, 8, 4, ULRIK_SKIN, 1, 1); ulrikFist(18, 7)(brush); },
      (brush) => { ulrikLimb(-5, 5, 5, 8)(brush); slab(brush, -3, 10, 20, 4, ULRIK_SKIN, 0, 0); brush(-3, 13, 20, 1, ULRIK_SKIN[1]); ulrikFist(16, 10)(brush); },
    ],
    holding: [ // both hands round his own foot
      (brush) => { roundedSlab(brush, 11, 6, 7, 4, ULRIK_SKIN, 1, 1); ulrikFist(17, 11)(brush); },
      (brush) => { ulrikLimb(-5, 5, 5, 8)(brush); slab(brush, -3, 11, 17, 4, ULRIK_SKIN, 0, 0); brush(-3, 14, 17, 1, ULRIK_SKIN[1]); ulrikFist(12, 13)(brush); },
    ],
    scratch: [ // a hand on the bald head
      (brush) => { ulrikLimb(13, 5, 5, 11, false)(brush); ulrikFist(13, 15)(brush); },
      (brush) => { ulrikLimb(-7, -2, 5, 11)(brush); slab(brush, -6, -6, 8, 4, ULRIK_SKIN, 0, 0); ulrikFist(0, -8)(brush); },
    ],
  };
  // The club from the hand to its thick end.
  const ULRIK_CLUBS = {
    back: { from: [2, 4], to: [-7, -11], spikes: [[-8, -8], [0, -8], [-6, -4], [-3, -12]] },
    lifted: { from: [13, -11], to: [0, -18], spikes: [[1, -19], [5, -12], [-1, -15], [8, -16]] },
    raised: { from: [14, -9], to: [25, -18], spikes: [[21, -17], [31, -15], [26, -19], [25, -9]] },
    flat: { from: [20, 5], to: [33, -1], spikes: [[28, 0], [33, 5], [36, -2], [39, 2]] },
    ground: { from: [20, 8], to: [32, 18], spikes: [[28, 11], [33, 16], [38, 19], [30, 22]] },
    leaning: { from: [19, 8], to: [21, 18], spikes: [[19, 14], [27, 17], [23, 12], [21, 22]] },
  };
  const ulrikClub = ({ from, to, spikes }) => (brush) => {
    beam(brush, from, to, 6, P.wood[2]);
    beam(brush, from, to, 2, P.wood[3]);
    spikes.forEach(([x, y]) => brush(x, y, 1, 1, P.stone[4]));
  };
  const ulrikLegs = (isTapping, isWide) => (brush) => {
    const left = isWide ? -3 : -1;
    const second = isWide ? 9 : 7;
    brush(left, 13, second + 5 - left, 2, P.black[1]);
    [left, second].forEach((x, index) => {
      const isUp = isTapping && index === 1;
      slab(brush, x, 13, 5, isUp ? 9 : 11, P.black, 1, 2);
      slab(brush, x, isUp ? 19 : 21, 6, 3, P.brown, 1, 2);
      if (isUp) brush(x, 22, 2, 2, P.brown[2]); // the heel stays on the ground
    });
  };
  const ulrikOneLeg = (brush) => { // the other leg is up in front, with the sole to us
    brush(-1, 13, 13, 2, P.black[1]);
    slab(brush, -1, 13, 5, 11, P.black, 1, 2);
    slab(brush, -1, 21, 6, 3, P.brown, 1, 2);
    slab(brush, 6, 13, 9, 5, P.black, 1, 2);
    brush(6, 17, 9, 1, P.black[1]);
    slab(brush, 14, 3, 5, 15, P.brown, 1, 1);
    brush(14, 0, 5, 3, ULRIK_SKIN[3]); // the toes look out of the boot
    brush(16, 1, 1, 2, ULRIK_SKIN[1]);
    brush(14, -2, 3, 4, P.red[3]); // and the large one is red
  };
  const ulrikBody = (brush) => {
    roundedSlab(brush, -3, 4, 18, 14, P.dirt);
    brush(-2, 16, 16, 2, P.brown[1]);
    brush(6, 16, 3, 2, P.gold[3]);
  };
  const ulrikHead = ({ look, isBlinking, mouth, brow, beard }) => (brush) => {
    const skin = ULRIK_SKIN;
    const hair = P.orange;
    const side = look === 'left' ? -2 : 0;
    const down = look === 'down' ? 1 : 0;
    brush(2, -1, 8, 1, skin[4]);
    brush(1, 0, 10, 8, skin[3]);
    brush(1, 0, 1, 8, skin[2]);
    brush(10, 1, 1, 7, skin[2]);
    const eyes = [5 + side, 9 + side];
    eyes.forEach((x) => {
      if (isBlinking) brush(x, 5, 1, 1, skin[1]);
      else if (look === 'wide') {
        brush(x - 1, 3, 2, 3, P.white[4]);
        brush(x, 4, 1, 1, OUTLINE);
      } else brush(x, 4 + down, 1, 2 - down, OUTLINE);
    });
    const browY = brow === 'up' ? 1 : 2;
    brush(3 + side, browY, 3, 1, hair[1]);
    brush(8 + side, browY, 3, 1, hair[1]);
    if (brow !== 'up') eyes.forEach((x) => brush(x - (x > 6 ? 1 : 0), 3, 1, 1, hair[1]));
    brush(1, 4, 2, 3, hair[2]);
    ULRIK_BEARD.forEach(([left, wide], index) => {
      const sway = index > 3 ? beard : 0;
      brush(left + sway, 6 + index, wide, 1, hair[3]);
      brush(left + sway, 6 + index, 1, 1, hair[2]);
      brush(left + sway + wide - 2, 6 + index, 2, 1, hair[2]);
    });
    const lips = { closed: 1, open: 3, talking: 2 }[mouth] ?? 1;
    brush(6 + side, 7, 3, lips, hair[0]);
    if (mouth === 'grin') {
      brush(4 + side, 7, 6, 2, hair[0]);
      brush(5 + side, 7, 4, 1, P.white[3]);
    }
  };
  // arms: a name of ULRIK_ARMS. club: a name of ULRIK_CLUBS or ''. breath, nod: squares down.
  const ulriksKnown = new Map();
  const ulrikPicture = (pose) => {
    const key = JSON.stringify(pose);
    if (ulriksKnown.has(key)) return ulriksKnown.get(key);
    const { arms, club, breath, nod, isTapping, isWide, crouch, isOnOneLeg } = pose;
    const clubParts = club ? [ulrikClub(ULRIK_CLUBS[club])] : [];
    const isBehind = club === 'back';
    const upper = -4 + breath + crouch;
    const headDown = upper - 5 + nod;
    const headX = pose.headX;
    const parts = [
      ...(isBehind ? clubParts.map((draw) => [draw, 0, upper - breath]) : []), // the club does not breathe
      [isOnOneLeg ? ulrikOneLeg : ulrikLegs(isTapping, isWide), 0, 0],
      [ulrikBody, 0, upper],
      [ulrikHead(pose), headX, headDown],
      ...(isBehind ? [] : clubParts.map((draw) => [draw, 0, upper])),
      ...ULRIK_ARMS[arms].map((draw) => [draw, 0, upper]),
    ];
    const picture = drawn((sprite) => parts.forEach(([draw, right, down]) => {
      sprite.outlined((layer) => {
        const left = ULRIK.footX - 6;
        const top = ULRIK.footY - 24;
        const brush = (x, y, wide, tall, color) => layer.rect(left + x + right, top + y + down, wide, tall, color);
        draw(brush);
      });
    }), ULRIK.width, ULRIK.height);
    ulriksKnown.set(key, picture);
    return picture;
  };
  const putUlrik = (layer, x, floor, { lift = 0, ...pose } = {}) => {
    const usual = { arms: 'crossed', club: 'back', look: 'right', isBlinking: false, mouth: 'closed', brow: 'angry', beard: 0, breath: 0, nod: 0, headX: 0, isTapping: false, isWide: false, crouch: 0 };
    const picture = ulrikPicture({ ...usual, ...pose });
    layer.stamp(picture, x - ULRIK.footX, floor - ULRIK.footY - lift);
  };

  const FLOOR = 47;
  const MOON = { x: 30, y: 21, radius: 17 };
  const BAT = '#6a6aa8';

  // ==== the night on the road ====
  const SKY = [[0, '#15163f'], [13, '#20235c'], [25, '#2f3a7c']];
  const skyAt = (y) => {
    if (y < 11) return SKY[0][1];
    return y < 23 ? SKY[1][1] : SKY[2][1];
  };
  // The tree without leaves; "bend" moves the ends of its twigs in the wind.
  const drawBareTree = (layer, x, floor, color, bend) => {
    const branch = (part, fromX, fromUp, toX, toUp, sway = 0) => part.line(x - fromX, floor - fromUp, x - toX + sway, floor - toUp, color);
    layer.outlined((part) => {
      part.rect(x - 2, floor - 16, 4, 16, color);
      part.rect(x - 3, floor - 2, 6, 2, color);
      branch(part, 0, 16, 2, 27, bend);
      branch(part, 1, 16, 3, 27, bend);
      branch(part, 1, 14, 10, 23, bend);
      branch(part, 1, 13, 10, 22, bend);
      branch(part, 7, 20, 13, 20, bend);
      branch(part, 0, 17, -8, 25, bend);
      branch(part, 0, 16, -8, 24, bend);
      branch(part, -5, 21, -10, 20, bend);
      branch(part, 2, 23, 6, 30, bend);
    });
  };
  const makeSky = (hasMoon = true) => drawn((layer) => {
    roadSky(layer, SKY);
    roadStars(layer);
    if (hasMoon) {
      drawGlow(layer, MOON.x, MOON.y, 26, '255, 240, 200', 0.06);
      drawPictureMoon(layer, MOON.x, MOON.y, MOON.radius);
    }
  });
  const makeLand = (bend, hasBones = true) => drawn((layer) => {
    roadHills(layer, '#20245a', '#4a5494', [[70, 29, 30], [2, 32, 24]]);
    roadLand(layer, roadNightLand());
    drawBareTree(layer, 87, 42, '#2a2448', bend);
    drawGrave(layer, 55, 42, 12, NIGHT_STONE);
    drawGrave(layer, 68, 41, 10, NIGHT_STONE);
    drawGrave(layer, 4, 42, 11, NIGHT_STONE);
    if (!hasBones) return;
    roadShadow(layer, 52, 48, 38);
    putBones(layer, ROAD_BONES_LYING, 57, 50, { isFlipped: true });
    putBones(layer, ROAD_SKULL, 46, 51);
    putBones(layer, ROAD_SKULL, 2, 50);
  });
  const NIGHT_STONE = ['#1a1838', '#2b2950', '#3c3a68', '#4c4a7c'];
  const drawNightStars = (layer, time, seconds) => {
    for (let i = 0; i < 24; i += 1) {
      const x = Math.floor(noiseAt(i, 13) * WIDE);
      const y = Math.floor(noiseAt(i, 17) * 24);
      const isBehindMoon = Math.hypot(x - MOON.x, y - MOON.y) < MOON.radius + 2;
      if (i % 3 === 1 || isBehindMoon) continue;
      const light = wave(time, seconds / (1 + (i % 3)), noiseAt(i, 9));
      if (light > 0.8) layer.dot(x, y, P.white[4]);
      if (light < -0.75) layer.dot(x, y, skyAt(y));
    }
  };
  // wing: 0 up, 1 flat, 2 down
  const BAT_WINGS = [
    [[-4, -3], [-3, -3], [-2, -2], [-1, -1], [1, -1], [2, -2], [3, -3], [4, -3]],
    [[-4, -1], [-3, -2], [-2, -1], [-1, 0], [1, 0], [2, -1], [3, -2], [4, -1]],
    [[-3, 2], [-3, 1], [-2, 0], [-1, 0], [1, 0], [2, 0], [3, 1], [3, 2]],
  ];
  const drawMovingBat = (layer, x, y, beat, color) => {
    const wing = [0, 1, 2, 1][((Math.floor(beat) % 4) + 4) % 4];
    const body = [[0, -1], [0, 0], [0, 1]];
    [...BAT_WINGS[wing], ...body].forEach(([right, down]) => layer.dot(Math.round(x) + right, Math.round(y) + down, color));
  };
  const drawTwoBats = (layer, time, seconds) => {
    [[58, 10, 0], [70, 17, 0.37]].forEach(([x, y, shift], index) => {
      const placeX = x + wave(time, seconds, shift) * 6;
      const placeY = y + wave(time, seconds / 2, shift) * 2.5;
      drawMovingBat(layer, placeX, placeY, time * (index ? 7 : 6) + shift * 4, BAT);
    });
  };
  const calmUlrik = (time, loop) => {
    const own = time % loop;
    return {
      breath: breathOf(time, loop / 2, 0.2), isBlinking: blinksAt(own, [0.7, 2.6, 4.9]), look: isIn(own, 2.7, 3.9) ? 'left' : 'right', beard: 0,
      isTapping: isIn(own, 4.2, 5.8) && (own * 2.5) % 1 < 0.45,
    };
  };

  // 1 ==== the picture of today is alive ====
  const alive = {
    intro: 0,
    loop: 6,
    make() {
      const sky = makeSky();
      const land = makeLand(0);
      return (layer, time) => {
        layer.stamp(sky);
        drawNightStars(layer, time, 6);
        layer.stamp(land);
        drawTwoBats(layer, time, 6);
        putUlrik(layer, 30, FLOOR, calmUlrik(time, 6));
      };
    },
  };

  MOVING_PICTURES['blocker-lost'] = alive;
}
