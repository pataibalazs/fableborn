// The two evenings after the fire, see late/fire.js: the king over the hearth of the new house, and people who leave in the rain.
// They are drawn for 96 x 52 squares.
{
  const EMBER_WIDE = 96;
  const EMBER_TALL = 52;
  const EMBER_FRESH = ['#7d4a2c', '#b87a3e', '#dba45a', '#f3cf8b']; // new wood
  const EMBER_GLAD = { isSmiling: true };

  function emberSky(layer, bands) { // [first row, colour]; a row of single dots joins two of them
    bands.forEach(([top, color], index) => {
      layer.rect(0, top, EMBER_WIDE, EMBER_TALL - top, color);
      if (index === 0) return;
      for (let x = 0; x < EMBER_WIDE; x += 2) layer.dot(x + (index % 2), top - 1, color);
    });
  }

  function emberHills(layer, hills, color, edge, floor) { // [middle, top, half width]
    for (let x = 0; x < EMBER_WIDE; x += 1) {
      const heights = hills.map(([middle, top, halfWide]) => {
        const share = Math.min(1, Math.abs(x - middle) / halfWide);
        return floor - (floor - top) * Math.cos((share * Math.PI) / 2);
      });
      const y = Math.round(Math.min(floor, ...heights));
      if (y >= floor) continue;
      layer.rect(x, y, 1, floor - y, color);
      layer.dot(x, y, edge);
    }
  }

  function emberCloud(layer, x, y, wide, color = '#ffffff', shade = '#d3e8f8') {
    layer.rect(x + 4, y, wide - 9, 1, color);
    layer.rect(x + 2, y + 1, wide - 5, 1, color);
    layer.rect(x, y + 2, wide, 1, color);
    layer.rect(x + 1, y + 3, wide - 3, 1, shade);
  }

  // Darkness with holes. lights: [x, y, radius]; there it stays bright and becomes warmer.
  function emberShade(layer, lights, { color = '14, 9, 40', most = 0.6, glow = '255, 150, 60', warmth = 0.12, steps = 6 } = {}) {
    for (let y = 0; y < EMBER_TALL; y += 1) {
      for (let x = 0; x < EMBER_WIDE; x += 1) {
        const shares = lights.map(([lightX, lightY, radius]) => 1 - Math.hypot(x - lightX, y - lightY) / radius);
        const share = clamp(Math.max(0, ...shares) * 1.5, 0, 1);
        const step = clamp(Math.round(share * steps + ditherAt(x, y) * 0.6), 0, steps);
        const light = step / steps;
        if (light < 1) layer.dot(x, y, `rgba(${color}, ${most * (1 - light)})`);
        if (light > 0) layer.dot(x, y, `rgba(${glow}, ${warmth * light})`);
      }
    }
  }

  // Everything above a row once more in the water below it, with waves.
  function emberMirror(layer, top, { tint = 'rgba(20, 24, 70, .35)', wave = '#5a6aa8' } = {}) {
    const copy = new PixelLayer(EMBER_WIDE, EMBER_TALL);
    copy.stamp(layer);
    for (let y = top; y < EMBER_TALL; y += 1) {
      const down = y - top;
      const source = Math.max(0, top - 1 - Math.round(down * 1.25));
      const shift = down < 2 ? 0 : Math.round(Math.sin(y * 1.9) * (0.6 + down * 0.07));
      layer.context.drawImage(copy.canvas, 0, source, EMBER_WIDE, 1, 0, y, EMBER_WIDE, 1);
      layer.context.drawImage(copy.canvas, 0, source, EMBER_WIDE, 1, shift, y, EMBER_WIDE, 1);
    }
    layer.rect(0, top, EMBER_WIDE, EMBER_TALL - top, tint);
    for (let i = 0; i < 20; i += 1) {
      const x = Math.floor(noiseAt(i, 91) * 90);
      const y = top + 2 + Math.floor(noiseAt(i, 92) * (EMBER_TALL - top - 2));
      layer.rect(x, y, 3 + (i % 4), 1, wave);
    }
  }

  // A row of tongues from one column to another. baseAt(x) is the row on which they stand.
  function emberFire(layer, { from, to, baseAt, tall, seed = 0, gap = 5 }) {
    const { red, orange, gold } = PALETTE;
    const tongues = [];
    for (let x = from; x <= to; x += gap) {
      const noise = noiseAt(x, seed, 11);
      const edge = Math.min(1, 0.55 + Math.min(x - from, to - x) / (gap * 3));
      tongues.push({ x: x + noiseAt(x, seed, 12) * 2 - 1, high: tall * (0.5 + noise * 0.5) * edge, half: gap * (0.7 + noise * 0.35), turn: noise * 6 });
    }
    const layers = [[red[2], 1], [red[3], 0.86], [orange[3], 0.68], [gold[3], 0.46], [gold[4], 0.26]];
    layers.forEach(([color, size]) => tongues.forEach(({ x, high, half, turn }) => {
      const rows = Math.max(1, Math.round(high * size));
      const base = Math.round(baseAt(x));
      for (let row = 0; row < rows; row += 1) {
        const share = row / rows;
        const wide = half * (0.45 + size * 0.55) * (1 - share) ** 0.75;
        const sway = Math.sin(share * 3.4 + turn) * share * half * 0.7;
        const left = Math.round(x + sway - wide);
        layer.rect(left, base - row - 1, Math.max(1, Math.round(wide * 2)), 1, color);
      }
    }));
  }

  // A room with depth: the back wall is a box in the middle, everything else runs towards it.
  function emberRoom(layer, { left = 20, right = 76, top = 9, bottom = 36, wall, side, floor, beam }) {
    const [wallPlain, wallDark] = wall;
    const [sideLight, sideDark, sideLine] = side;
    const [floorPlain, floorLine] = floor;
    fillCorners(layer, [[0, 0], [EMBER_WIDE, 0], [right, top], [left, top]], beam[0]);
    fillCorners(layer, [[left, bottom], [right, bottom], [EMBER_WIDE + 14, EMBER_TALL], [-14, EMBER_TALL]], floorPlain);
    fillCorners(layer, [[0, 0], [left, top], [left, bottom], [-14, EMBER_TALL], [-14, 0]], sideLight);
    fillCorners(layer, [[right, top], [EMBER_WIDE, 0], [EMBER_WIDE + 14, 0], [EMBER_WIDE + 14, EMBER_TALL], [right, bottom]], sideDark);
    layer.rect(left, top, right - left, bottom - top, wallPlain);
    for (let x = left; x < right; x += 7) layer.rect(x, top, 1, bottom - top, wallDark);
    for (let share = 0.08; share < 1; share += 0.105) layer.line(between(left, right, share), bottom, between(-26, EMBER_WIDE + 26, share), EMBER_TALL, floorLine);
    [0.3, 0.68].forEach((share) => { // posts in the side walls
      const y0 = between(0, top, share);
      const y1 = between(EMBER_TALL + 4, bottom, share);
      layer.rect(between(-4, left, share), y0, 2, y1 - y0, sideLine);
      layer.rect(between(EMBER_WIDE + 2, right, share), y0, 2, y1 - y0, sideLine);
    });
    [0.12, 0.42, 0.7, 0.9].forEach((share, i) => { // beams below the ceiling
      const y = Math.round(between(0, top, share));
      const from = between(0, left, share);
      const to = between(EMBER_WIDE, right, share);
      layer.rect(from, y, to - from, i < 2 ? 2 : 1, beam[2]);
      layer.rect(from, y + (i < 2 ? 2 : 1), to - from, 1, beam[1]);
    });
    layer.line(left, top, left, bottom, OUTLINE);
    layer.line(right, top, right, bottom, OUTLINE);
    layer.rect(left, bottom, right - left, 1, OUTLINE);
    layer.rect(left, top, right - left, 1, OUTLINE);
  }

  const EMBER_ROOMS = {
    fresh: { wall: ['#f3dfae', '#e0c288'], side: ['#dcbc84', '#e9cf9a', '#b87a3e'], floor: ['#d9a562', '#b9834a'], beam: ['#c0935a', '#7d4a2c', '#e5b066'] },
    shop: { wall: ['#a3714e', '#8c5d44'], side: ['#8a5a44', '#7a4e40', '#54333a'], floor: ['#b98a5a', '#9c6f4a'], beam: ['#5f3b38', '#331f2c', '#8a5a40'] },
  };

  const EMBER_FOLK = [
    { hair: '#612f30', top: ['#3768c0', '#2a3c88'], skin: '#fbc48c', legs: '#4b2030' },
    { hair: '#e0a030', top: ['#c02c3c', '#821a3a'], skin: '#fbc48c', legs: '#821a3a' },
    { hair: '#2e2740', top: ['#2f8a5a', '#1d5f52'], skin: '#e9ae74', legs: '#4b2030' },
    { hair: '#b5b1be', top: ['#77379a', '#4c2270'], skin: '#fbc48c', legs: '#4c2270' },
    { hair: '#9b3529', top: ['#d65f2a', '#9b3529'], skin: '#fbc48c', legs: '#3d3452' },
    { hair: '#2e2740', top: ['#e89a25', '#b5631e'], skin: '#b97f4e', legs: '#4b2030' },
  ];

  // Somebody at some distance, 12 squares tall. holds: bundle; from behind there is no face.
  function emberFolk(layer, x, floor, index, { isFlipped = false, isFromBehind = false, isSmall = false, holds = null } = {}) {
    const { hair, top: [plain, dark], skin, legs } = EMBER_FOLK[index % EMBER_FOLK.length];
    const tall = isSmall ? 9 : 12;
    const head = floor - tall;
    const at = (right, wide) => (isFlipped ? x - right - wide + 1 : x + right);
    layer.outlined((part) => {
      const draw = (right, y, wide, high, color) => part.rect(at(right, wide), y, wide, high, color);
      draw(-2, head, 5, 4, isFromBehind ? hair : skin);
      draw(-2, head, 5, 1, hair);
      draw(-2, head + 1, 1, 3, hair);
      if (!isFromBehind) {
        draw(0, head + 2, 1, 1, OUTLINE);
        draw(2, head + 2, 1, 1, OUTLINE);
      }
      draw(-2, head + 4, 5, tall - 6, plain);
      draw(-2, head + 4, 1, tall - 6, dark);
      draw(-1, floor - 2, 1, 2, legs);
      draw(1, floor - 2, 1, 2, legs);
      if (!holds) return;
      draw(1, head + 5, 3, 1, dark);
      draw(4, head + 5, 1, 1, skin);
      if (holds === 'bundle') {
        draw(3, head + 3, 5, 4, '#d2a56c');
        draw(3, head + 3, 5, 1, '#eccb90');
        draw(4, head + 6, 1, 1, skin);
      }
    });
  }

  const emberArm = (brush, cloth, skin = PALETTE.skin) => {
    brush(10, 11, 3, 3, cloth[2]);
    brush(10, 11, 3, 1, cloth[3]);
    brush(12, 12, 2, 2, cloth[2]);
    brush(14, 12, 2, 2, skin[3]);
  };

  const emberWithThing = (person, name, drawThing) => {
    const cloth = PALETTE[person.top];
    const skin = SKIN_TONES[person.skin ?? 'light'];
    const front = (brush) => {
      drawThing(brush);
      emberArm(brush, cloth, skin);
    };
    return { ...person, id: `ember-${name}`, raised: 'right', front };
  };

  // The castle of the king from far away. "wide" is the whole width.
  function emberCastle(layer, x, floor, { wall, shade, roof, window }, size = 1) {
    const s = (value) => Math.round(value * size);
    layer.outlined((part) => {
      part.rect(x + s(4), floor - s(12), s(24), s(12), wall);
      for (let tooth = 0; tooth < 6; tooth += 1) part.rect(x + s(5) + tooth * s(4), floor - s(14), s(2), s(2), wall);
      [[0, 18], [12, 25], [25, 20]].forEach(([right, tall]) => {
        part.rect(x + s(right), floor - s(tall), s(7), s(tall), wall);
        part.rect(x + s(right) + s(5), floor - s(tall), s(2), s(tall), shade);
        for (let row = 0; row < s(7); row += 1) {
          const inset = Math.round((row / s(7)) * s(4));
          part.rect(x + s(right) - 1 + inset, floor - s(tall) - row - 1, Math.max(1, s(7) + 2 - inset * 2), 1, roof);
        }
      });
      part.rect(x + s(14), floor - s(6), s(4), s(6), shade);
    });
    [[2, 14], [14, 20], [27, 16], [8, 8], [21, 8]].forEach(([right, up]) => layer.rect(x + s(right), floor - s(up), Math.max(1, s(2)), Math.max(2, s(3)), window));
  }

  const EMBER_CASTLES = {
    warm: { wall: '#d9b48a', shade: '#b58a70', roof: '#a94a4a', window: '#fff1a0' },
    cold: { wall: '#5c6186', shade: '#494d72', roof: '#363960', window: '#23264a' },
    dusk: { wall: '#54466c', shade: '#443858', roof: '#322a4c', window: '#231d3c' },
  };

  function emberPortrait(layer, x, y) { // the king in a golden frame, 19 x 21
    const { gold, red, skin, brown } = PALETTE;
    layer.outlined((part) => {
      part.rect(x, y, 19, 21, gold[2]);
      part.rect(x, y, 19, 1, gold[4]);
      part.rect(x, y, 1, 21, gold[4]);
      part.rect(x + 2, y + 2, 15, 17, '#4a6a9c');
      part.rect(x + 4, y + 14, 11, 5, red[2]);
      part.rect(x + 8, y + 14, 3, 2, gold[3]);
      part.rect(x + 5, y + 6, 9, 8, brown[2]);
      part.rect(x + 6, y + 7, 7, 4, skin[3]);
      [7, 11].forEach((right) => part.rect(x + right, y + 8, 1, 2, OUTLINE));
      part.rect(x + 6, y + 11, 7, 3, brown[1]);
      part.rect(x + 8, y + 11, 3, 1, red[1]);
      part.rect(x + 5, y + 5, 9, 1, gold[2]);
      [5, 9, 13].forEach((right) => part.rect(x + right, y + 3, 1, 2, gold[3]));
    });
  }

  const EMBER_BAKER = { hair: 'gold', top: 'purple', skirt: true, apron: true };
  const emberCarriesBread = (brush) => {
    brush(12, 9, 9, 4, '#c9783a');
    brush(13, 8, 7, 1, '#e9a75a');
    [14, 17].forEach((x) => brush(x, 8, 1, 2, '#f6cf8c'));
  };

  // In the new house his picture has the best place.
  LATE_PICTURES['fire-good'] = (layer) => {
    const { stone, green } = PALETTE;
    emberRoom(layer, { ...EMBER_ROOMS.fresh, left: 16, right: 80, top: 7, bottom: 37 });
    [[21, 12], [67, 12]].forEach(([x, y]) => layer.outlined((part) => { // it is evening outside
      part.rect(x, y, 9, 13, EMBER_FRESH[1]);
      part.rect(x + 1, y + 1, 7, 11, '#3d3a80');
      part.rect(x + 1, y + 8, 7, 4, '#a86f9c');
      part.rect(x + 4, y + 1, 1, 11, EMBER_FRESH[1]);
    }));
    layer.outlined((part) => {
      part.rect(36, 7, 25, 30, stone[3]);
      part.rect(33, 26, 31, 2, stone[4]);
      part.rect(41, 29, 15, 8, '#3a1a24');
      part.rect(31, 37, 35, 2, stone[2]);
      [[37, 10], [57, 14], [37, 19], [57, 22], [36, 31], [58, 33]].forEach(([x, y]) => part.rect(x, y, 3, 1, stone[2]));
    });
    emberFire(layer, { from: 43, to: 54, baseAt: () => 37, tall: 8, seed: 2, gap: 3 });
    emberPortrait(layer, 39, 4);
    layer.outlined((part) => { // a green wreath around its foot
      [[37, 23], [40, 25], [44, 25], [48, 25], [52, 25], [56, 25], [58, 23]].forEach(([x, y]) => part.rect(x, y, 3, 2, green[2]));
    });
    [[39, 25], [46, 26], [53, 26], [58, 24]].forEach(([x, y]) => layer.rect(x, y, 1, 1, '#ff7f9c'));
    emberShade(layer, [[48, 26, 66]], { most: 0.45, warmth: 0.1 });
    layer.outlined((part) => part.rect(29, 45, 40, 5, '#c0453c'));
    layer.rect(29, 46, 40, 1, '#ffd35e');
    layer.rect(29, 48, 40, 1, '#ffd35e');
    putFigure(layer, LATE_LOOKS.fire, 19, 50, EMBER_GLAD);
    putFigure(layer, emberWithThing(EMBER_BAKER, 'home-baker', emberCarriesBread), 79, 50, { isFlipped: true, isSmiling: true });
  };

  LATE_PICTURES['fire-bad'] = (layer) => {
    emberSky(layer, [[0, '#4a5070'], [9, '#626884'], [18, '#7e8298']]);
    [[2, 2, 30], [28, 4, 34], [60, 1, 36]].forEach(([x, y, wide]) => emberCloud(layer, x, y, wide, '#3f4462', '#373b58'));
    emberHills(layer, [[18, 20, 34], [70, 27, 40]], '#5c627e', '#6e7490', 36);
    emberCastle(layer, 3, 24, EMBER_CASTLES.cold, 0.8);
    layer.rect(0, 35, EMBER_WIDE, 3, '#4c5270');
    const deck = (x) => Math.round(28 + ((x - 50) / 50) ** 2 * 5);
    const bridge = new PixelLayer(EMBER_WIDE, EMBER_TALL);
    for (let x = 0; x < EMBER_WIDE; x += 1) {
      const top = deck(x);
      bridge.rect(x, top, 1, 38 - top, (x + Math.floor(x / 9)) % 9 === 0 ? '#5a5570' : '#77718c');
      bridge.rect(x, top, 1, 1, '#aaa4b8');
      bridge.rect(x, top + 3, 1, 1, '#5a5570');
      [[20, 9], [50, 11], [80, 9]].forEach(([middle, half]) => {
        const across = Math.abs(x + 0.5 - middle) / half;
        if (across >= 1) return;
        const high = Math.round(Math.sqrt(1 - across * across) * (half - 5));
        bridge.context.clearRect(x, 38 - high, 1, high);
        bridge.rect(x, 37 - high, 1, 1, '#4a4562');
      });
    }
    layer.stamp(bridge);
    const walk = (x, index, options) => emberFolk(layer, x, deck(x) + 1, index, options);
    walk(7, 3, { holds: 'bundle' });
    walk(17, 2, {});
    const drawSmallCart = (x) => {
      const floor = deck(x + 6) + 1;
      layer.outlined((part) => {
        part.rect(x, floor - 7, 14, 4, '#92502f');
        part.rect(x, floor - 7, 14, 1, '#c0783a');
        part.rect(x + 1, floor - 12, 6, 5, '#5f6fa8');
        part.rect(x + 7, floor - 11, 6, 4, '#d2a56c');
        part.rect(x + 3, floor - 14, 4, 2, '#a8404a');
        part.rect(x + 14, floor - 5, 4, 1, '#6b3a34');
      });
      layer.outlined((part) => [x + 3, x + 10].forEach((left) => {
        part.rect(left - 1, floor - 4, 4, 4, '#5a3230');
        part.rect(left, floor - 3, 2, 2, '#a87048');
      }));
    };
    drawSmallCart(25);
    walk(48, 0, {});
    walk(57, 1, { isSmall: true });
    walk(68, 4, { holds: 'bundle' });
    walk(80, 5, {});
    walk(90, 3, { isSmall: true });
    emberMirror(layer, 38, { tint: 'rgba(60, 70, 105, .45)', wave: 'rgba(190, 200, 225, .4)' });
    for (let i = 0; i < 70; i += 1) {
      const x = Math.floor(noiseAt(i, 41) * 98);
      const y = Math.floor(noiseAt(i, 43) * 50);
      layer.line(x, y, x - 1, y + 3, 'rgba(205, 215, 240, .38)');
    }
  };
}
