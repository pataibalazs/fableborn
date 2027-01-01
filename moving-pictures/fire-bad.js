// Nobody helped after the fire, so people leave the town in the rain: five times, sad and quiet.
{
  const TAU = Math.PI * 2;
  // A soft to and fro between -1 and 1, one round in so many seconds.
  const swing = (time, seconds, shift = 0) => Math.sin((time / seconds + shift) * TAU);
  const drawnOnce = (draw) => {
    const layer = new PixelLayer(DEAL_PICTURE.width, DEAL_PICTURE.height);
    draw(layer);
    return layer;
  };
  // A small thing with an outline, on a layer of its own.
  const thingOf = (wide, tall, draw) => {
    const thing = new PixelLayer(wide, tall);
    thing.outlined(draw);
    return thing;
  };
  const withAlpha = (layer, alpha, draw) => {
    const { context } = layer;
    const before = context.globalAlpha;
    context.globalAlpha = before * clamp(alpha, 0, 1);
    draw();
    context.globalAlpha = before;
  };

  const { stone, gold, white, wood} = PALETTE;
  const WIDE = DEAL_PICTURE.width;
  const TALL = DEAL_PICTURE.height;
  const ROUND = 8; // seconds of one round
  const WAY = 104; // squares that everybody walks in one round
  const SPEED = WAY / ROUND;
  const WATER = 38;
  const OUTSIDE = 20;
  const modulo = (value, size) => ((value % size) + size) % size;

  // ---- the land, as in deals/fire-pictures.js
  const COLD_SKY = [[0, '#4a5070'], [9, '#626884'], [18, '#7e8298']];
  const drawSky = (layer, bands) => bands.forEach(([top, color], index) => {
    layer.rect(0, top, WIDE, TALL - top, color);
    if (index === 0) return;
    for (let x = 0; x < WIDE; x += 2) layer.dot(x + (index % 2), top - 1, color);
  });
  const hillAt = (x, hills, floor) => {
    const heights = hills.map(([middle, top, halfWide]) => {
      const share = Math.min(1, Math.abs(x - middle) / halfWide);
      return floor - (floor - top) * Math.cos((share * Math.PI) / 2);
    });
    const highest = Math.min(floor, ...heights);
    return Math.round(highest);
  };
  const drawHills = (layer, hills, color, edge, floor) => {
    for (let x = 0; x < WIDE; x += 1) {
      const y = hillAt(x, hills, floor);
      if (y >= floor) continue;
      layer.rect(x, y, 1, floor - y, color);
      layer.dot(x, y, edge);
    }
  };
  const HILLS = [[18, 20, 34], [70, 27, 40]];
  const CASTLE = { x: 3, floor: 24, size: 0.8 };
  const scaled = (value) => Math.round(value * CASTLE.size);
  const drawCastle = (layer) => {
    const { x, floor } = CASTLE;
    const [wall, shade, roof] = ['#5c6186', '#494d72', '#363960'];
    layer.outlined((part) => {
      part.rect(x + scaled(4), floor - scaled(12), scaled(24), scaled(12), wall);
      for (let tooth = 0; tooth < 6; tooth += 1) part.rect(x + scaled(5) + tooth * scaled(4), floor - scaled(14), scaled(2), scaled(2), wall);
      [[0, 18], [12, 25], [25, 20]].forEach(([right, tall]) => {
        const left = x + scaled(right);
        part.rect(left, floor - scaled(tall), scaled(7), scaled(tall), wall);
        part.rect(left + scaled(5), floor - scaled(tall), scaled(2), scaled(tall), shade);
        for (let row = 0; row < scaled(7); row += 1) {
          const inset = Math.round((row / scaled(7)) * scaled(4));
          part.rect(left - 1 + inset, floor - scaled(tall) - row - 1, Math.max(1, scaled(7) + 2 - inset * 2), 1, roof);
        }
      });
      part.rect(x + scaled(14), floor - scaled(6), scaled(4), scaled(6), shade);
    });
  };
  const CASTLE_WINDOWS = [[2, 14], [27, 16], [8, 8], [21, 8], [14, 20]]; // the highest one is the last
  const drawCastleWindow = (layer, index, color) => {
    const [right, up] = CASTLE_WINDOWS[index];
    layer.rect(CASTLE.x + scaled(right), CASTLE.floor - scaled(up), 2, 2, color);
  };
  const DARK_WINDOW = '#23264a';
  const drawDarkWindows = (layer) => CASTLE_WINDOWS.forEach((place, i) => drawCastleWindow(layer, i, DARK_WINDOW));
  const drawCloud = (layer, x, y, wide) => {
    const [color, shade] = ['#3f4462', '#373b58'];
    layer.rect(x + 4, y, wide - 9, 1, color);
    layer.rect(x + 2, y + 1, wide - 5, 1, color);
    layer.rect(x, y + 2, wide, 1, color);
    layer.rect(x + 1, y + 3, wide - 3, 1, shade);
  };
  const CLOUDS = [[2, 2, 30, 4, 0], [28, 4, 34, 3, 0.4], [60, 1, 36, 5, 0.7]];
  const drawClouds = (layer, time, loop, away = 0) => CLOUDS.forEach(([x, y, wide, far, turn], i) => {
    const drift = Math.round(swing(time, loop, turn) * far);
    const side = i === 0 ? -1 : 1;
    drawCloud(layer, x + drift + side * Math.round(away * 70), y, wide);
  });
  const deckAt = (x) => Math.round(28 + ((x - 50) / 50) ** 2 * 5);
  const drawBridge = (layer) => {
    const bridge = new PixelLayer(WIDE, TALL);
    for (let x = 0; x < WIDE; x += 1) {
      const top = deckAt(x);
      const isJoint = (x + Math.floor(x / 9)) % 9 === 0;
      bridge.rect(x, top, 1, WATER - top, isJoint ? '#5a5570' : '#77718c');
      bridge.dot(x, top, '#aaa4b8');
      bridge.dot(x, top + 3, '#5a5570');
      [[20, 9], [50, 11], [80, 9]].forEach(([middle, half]) => {
        const across = Math.abs(x + 0.5 - middle) / half;
        if (across >= 1) return;
        const high = Math.round(Math.sqrt(1 - across * across) * (half - 5));
        bridge.context.clearRect(x, WATER - high, 1, high);
        bridge.dot(x, WATER - 1 - high, '#4a4562');
      });
    }
    layer.stamp(bridge);
  };
  const drawBank = (layer) => layer.rect(0, 35, WIDE, 3, '#4c5270');

  // ---- what moves everywhere: water and rain
  const WAVES = Array.from({ length: 20 }, (wave, i) => ({
    x: Math.floor(noiseAt(i, 91) * 90), y: WATER + 2 + Math.floor(noiseAt(i, 92) * (TALL - WATER - 2)), wide: 3 + (i % 4), turn: noiseAt(i, 93),
  }));
  const makeMirror = () => {
    const copy = new PixelLayer(WIDE, TALL);
    return (layer, time, loop) => {
      copy.stamp(layer);
      for (let y = WATER; y < TALL; y += 1) {
        const down = y - WATER;
        const source = Math.max(0, WATER - 1 - Math.round(down * 1.25));
        const wave = Math.sin(y * 1.9 + (time / loop) * 6 * TAU);
        const shift = down < 2 ? 0 : Math.round(wave * (0.6 + down * 0.07));
        layer.context.drawImage(copy.canvas, 0, source, WIDE, 1, 0, y, WIDE, 1);
        layer.context.drawImage(copy.canvas, 0, source, WIDE, 1, shift, y, WIDE, 1);
      }
      layer.rect(0, WATER, WIDE, TALL - WATER, 'rgba(60, 70, 105, .45)');
      WAVES.forEach(({ x, y, wide, turn }) => {
        const aside = Math.round(swing(time, loop / 2, turn) * 2);
        layer.rect(x + aside, y, wide, 1, 'rgba(190, 200, 225, .4)');
      });
    };
  };
  const makeRain = (count, { color = 'rgba(205, 215, 240, .38)', long = 4, seed = 41 } = {}) => {
    const drops = Array.from({ length: count }, (drop, i) => ({ x: noiseAt(i, seed) * 116, start: noiseAt(i, seed + 2), falls: 9 + (i % 4) }));
    return (layer, time, strength = 1) => drops.forEach(({ x, start, falls }, i) => {
      if (i / count >= strength) return;
      const share = modulo((time / ROUND) * falls + start, 1);
      const y = Math.round(share * (TALL + 6)) - 5;
      const left = Math.round(x - share * 18);
      const half = Math.floor(long / 2);
      layer.rect(left, y, 1, half, color);
      layer.rect(left - 1, y + half, 1, long - half, color);
    });
  };
  // Small rings where drops meet the river.
  const RINGS = Array.from({ length: 7 }, (ring, i) => ({ x: 4 + noiseAt(i, 71) * 88, y: WATER + 3 + Math.floor(noiseAt(i, 72) * 9), start: noiseAt(i, 73) }));
  const drawRings = (layer, time, strength = 1) => RINGS.forEach(({ x, y, start }) => {
    const share = modulo((time / ROUND) * 5 + start, 1);
    if (share > 0.45) return;
    const half = 1 + Math.round(share * 6);
    withAlpha(layer, strength * (0.7 - share), () => {
      layer.rect(x - half, y, 1, 1, white[3]);
      layer.rect(x + half, y, 1, 1, white[3]);
      layer.rect(x - half + 1, y + 1, half * 2 - 1, 1, white[3]);
    });
  });

  // ---- people at some distance, 12 squares tall
  const FOLK = [
    { hair: '#612f30', top: ['#3768c0', '#2a3c88'], skinTone: '#fbc48c', legs: '#4b2030' },
    { hair: '#e0a030', top: ['#c02c3c', '#821a3a'], skinTone: '#fbc48c', legs: '#821a3a' },
    { hair: '#2e2740', top: ['#2f8a5a', '#1d5f52'], skinTone: '#e9ae74', legs: '#4b2030' },
    { hair: '#b5b1be', top: ['#77379a', '#4c2270'], skinTone: '#fbc48c', legs: '#4c2270' },
    { hair: '#9b3529', top: ['#d65f2a', '#9b3529'], skinTone: '#fbc48c', legs: '#3d3452' },
    { hair: '#2e2740', top: ['#e89a25', '#b5631e'], skinTone: '#b97f4e', legs: '#4b2030' },
  ];
  const FOLK_SHEET = { wide: 26, tall: 20, footX: 12, footY: 18 };
  const drawFolk = (part, { index, isFlipped, isSmall, holds, step, isBowed, lantern }) => {
    const { hair, top: [plain, dark], skinTone, legs } = FOLK[index];
    const { footX, footY } = FOLK_SHEET;
    const tall = isSmall ? 9 : 12;
    const isHigh = step === 1 || step === 3; // one foot passes the other
    const top = footY - tall - (isHigh ? 1 : 0);
    const head = top + (isBowed ? 1 : 0);
    const draw = (right, y, wide, high, color) => {
      const left = isFlipped ? footX - right - wide + 1 : footX + right;
      part.rect(left, y, wide, high, color);
    };
    const bodyEnd = footY - 2;
    draw(-2, top + 4, 5, bodyEnd - top - 4, plain);
    draw(-2, top + 4, 1, bodyEnd - top - 4, dark);
    draw(-2, head, 5, 4, skinTone);
    draw(-2, head, 5, 1, hair);
    draw(-2, head + 1, 1, 3, hair);
    const eyeY = head + (isBowed ? 3 : 2);
    draw(0, eyeY, 1, 1, OUTLINE);
    draw(2, eyeY, 1, 1, OUTLINE);
    const FEET = { stand: [[-1, 2], [1, 2]], 0: [[-2, 2], [2, 2]], 1: [[0, 2], [1, 1]], 2: [[-2, 2], [2, 2]], 3: [[-1, 1], [0, 2]] };
    FEET[step].forEach(([right, high]) => draw(right, bodyEnd, 1, high, legs));
    if (holds === 'bundle') {
      draw(1, top + 5, 3, 1, dark);
      draw(3, top + 3, 5, 4, '#d2a56c');
      draw(3, top + 3, 5, 1, '#eccb90');
      draw(4, top + 6, 1, 1, skinTone);
    }
    if (lantern) {
      const lift = lantern === 'high' ? 4 : 0;
      draw(2, top + 5 - lift, 3, 1, dark);
      draw(5, top + 5 - lift, 1, 1, skinTone);
      draw(5, top + 6 - lift, 1, 1, wood[0]);
      draw(4, top + 7 - lift, 3, 3, lantern === 'dark' ? stone[1] : gold[3]);
      if (lantern !== 'dark') draw(5, top + 8 - lift, 1, 1, white[4]);
    }
  };
  const folkSheets = new Map();
  const CALM_FOLK = { isFlipped: false, isSmall: false, holds: null, step: 'stand', isBowed: false, lantern: null };
  const putFolk = (layer, x, floor, index, changes = {}) => {
    const pose = { ...CALM_FOLK, ...changes, index };
    const name = JSON.stringify(pose);
    if (!folkSheets.has(name)) folkSheets.set(name, thingOf(FOLK_SHEET.wide, FOLK_SHEET.tall, (part) => drawFolk(part, pose)));
    layer.stamp(folkSheets.get(name), Math.round(x) - FOLK_SHEET.footX, floor - FOLK_SHEET.footY);
  };

  // ---- the procession. x is where somebody is in today's picture.
  const WALKERS = [
    { x: 7, index: 3, holds: 'bundle', turns: 2.75 },
    { x: 17, index: 2, turns: 2.6 },
    { x: 48, index: 0, turns: 2.3 },
    { x: 57, index: 1, isSmall: true, turns: 2.95 },
    { x: 68, index: 4, holds: 'bundle', turns: 2.2 },
    { x: 80, index: 5, turns: 2.05 },
    { x: 90, index: 3, isSmall: true, turns: 2.5 },
  ];
  const CART_X = 25;
  const QUARTERS = 28; // quarter turns of a wheel in one round
  const wheelSpots = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const drawCart = (layer, x, way) => {
    const floor = deckAt(x + 6) + 1;
    const jolt = modulo(way, 13) < 1.5 ? 1 : 0;
    const quarter = modulo(Math.floor((way / WAY) * QUARTERS), 4);
    layer.outlined((part) => {
      const boxTop = floor - 7 - jolt;
      part.rect(x, boxTop, 14, 4, '#92502f');
      part.rect(x, boxTop, 14, 1, '#c0783a');
      part.rect(x + 1, boxTop - 5, 6, 5, '#5f6fa8');
      part.rect(x + 7, boxTop - 4, 6, 4, '#d2a56c');
      part.rect(x + 3, boxTop - 7 - jolt, 4, 2, '#a8404a');
      part.rect(x + 14, floor - 5, 4, 1, '#6b3a34');
    });
    layer.outlined((part) => [x + 3, x + 10].forEach((left) => {
      part.rect(left - 1, floor - 4, 4, 4, '#5a3230');
      part.rect(left, floor - 3, 2, 2, '#a87048');
      const [right, down] = wheelSpots[quarter];
      part.rect(left + right, floor - 3 + down, 1, 1, '#e0b078');
    }));
  };
  // Every square of the way is walked once in a round; who leaves on the right comes again on the left.
  const placeOf = (x, way) => modulo(x + way + OUTSIDE, WAY) - OUTSIDE;
  const stepOf = (way, x) => modulo(Math.floor(way / 2 + x), 4);
  const forBothSides = (x, draw) => {
    draw(x);
    const isStillLeaving = x + WAY < WIDE + OUTSIDE; // on the right edge, while it is not yet back on the left
    if (isStillLeaving) draw(x + WAY);
  };
  const drawProcession = (layer, way, poseOf = () => ({})) => {
    forBothSides(placeOf(CART_X, way), (x) => drawCart(layer, Math.round(x), way));
    WALKERS.forEach(({ x: home, index, isSmall = false, holds = null }, i) => {
      const step = stepOf(way, i);
      forBothSides(placeOf(home, way), (x) => {
        const place = Math.round(x);
        const pose = { isSmall, holds, step, ...poseOf(i, place) };
        putFolk(layer, place, deckAt(place) + 1, index, pose);
      });
    });
  };
  const isHeadDown = (i, time) => swing(time, ROUND / (1 + (i % 2)), i * 0.27) > 0.1;

  const drawnBackdrop = (sky = COLD_SKY) => drawnOnce((layer) => drawSky(layer, sky));
  const drawnLand = () => drawnOnce((layer) => {
    drawHills(layer, HILLS, '#5c627e', '#6e7490', 36);
    drawCastle(layer);
    drawDarkWindows(layer);
    drawBank(layer);
    drawBridge(layer);
  });

  // 1 ---- everything lives
  const usual = {
    intro: 0,
    loop: ROUND,
    make() {
      const sky = drawnBackdrop();
      const land = drawnLand();
      const drawMirror = makeMirror();
      const drawRain = makeRain(64);
      return (layer, time) => {
        const way = time * SPEED;
        layer.stamp(sky);
        drawClouds(layer, time, ROUND);
        layer.stamp(land);
        drawProcession(layer, way, (i) => ({ isBowed: isHeadDown(i, time) }));
        drawMirror(layer, time, ROUND);
        drawRings(layer, time);
        drawRain(layer, time);
      };
    },
  };

  MOVING_PICTURES['fire-bad'] = usual;
}
