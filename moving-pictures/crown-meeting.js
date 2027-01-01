// The secret society by the fire. Nobody ever sees a face, only hoods. Five moving versions.
{
  const P = PALETTE;

  const WIDE = 96;

  const TALL = 52;

  // From -1 to 1 and back again in so many seconds.
  const wave = (time, seconds, shift = 0) => {
    const turns = time / seconds + shift;
    return Math.sin(turns * Math.PI * 2);
  };

  const isBetween = (time, from, to) => time >= from && time < to;

  const drawnOnce = (draw, wide = WIDE, tall = TALL) => {
    const layer = new PixelLayer(wide, tall);
    draw(layer);
    return layer;
  };

  const stampFaded = (layer, sprite, strength, x = 0, y = 0) => {
    if (strength <= 0) return;
    layer.context.globalAlpha = Math.min(1, strength);
    layer.stamp(sprite, x, y);
    layer.context.globalAlpha = 1;
  };

  // Only what lies inside of this window is painted.
  const within = (layer, x, y, wide, tall, paint) => {
    const { context } = layer;
    context.save();
    context.beginPath();
    context.rect(x, y, wide, tall);
    context.clip();
    paint();
    context.restore();
  };

  // The dark over everything. lights: [x, y, radius]; around them it stays bright and becomes a little golden.
  const drawDark = (layer, lights, { color = '14, 10, 44', most = 0.5, glow = '255, 176, 70', warmth = 0.14 } = {}) => {
    const steps = 6;
    for (let y = 0; y < TALL; y += 1) {
      for (let x = 0; x < WIDE; x += 1) {
        const shares = lights.map(([lightX, lightY, radius]) => 1 - Math.hypot(x - lightX, y - lightY) / radius);
        const brightest = Math.max(0, ...shares);
        const share = clamp(brightest * 1.5, 0, 1);
        const dither = ditherAt(x, y) * 0.6;
        const step = clamp(Math.round(share * steps + dither), 0, steps);
        const light = step / steps;
        const dark = most * (1 - light);
        const warm = warmth * light;
        if (light < 1) layer.dot(x, y, `rgba(${color}, ${dark})`);
        if (light > 0) layer.dot(x, y, `rgba(${glow}, ${warm})`);
      }
    }
  };

  const drawSquare = (layer, top, [edge, usual, line]) => {
    layer.rect(0, top, WIDE, TALL - top, usual);
    layer.rect(0, top, WIDE, 1, edge);
    const lines = [[6, 3, 14], [40, 4, 18], [72, 3, 12], [22, 7, 16], [60, 7, 20]];
    lines.forEach(([x, down, wide]) => layer.rect(x, top + down, wide, 1, line));
  };

  // From the point of a hood down: half of its width in every row.
  const HOOD = [1, 1, 2, 3, 4, 5, 5, 6, 6, 7, 7, 7, 7, 6];

  const CLOAKS = { // dark, usual, and where the light of the fire falls on it
    coal: ['#1e2230', '#2c3242', '#8a7468'],
    slate: ['#26324c', '#364664', '#8a7c78'],
    moss: ['#2c3a3a', '#3e5050', '#93866a'],
    brown: ['#402c38', '#5a3e48', '#b07c62'],
  };

  // The secret sign: a crown that is upside down.
  const SECRET_SIGN = [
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

  const ROUND = 6; // seconds, the same for all five
  const HOLE = '#120b1e'; // where a face would be
  const FIRE = { x: 48, floor: 41 };
  const SIGN = { x: 39, y: 3 };
  const PEOPLE = [ // from the outside to the middle: x, point of the hood, bottom, cloak, where the light comes from
    { x: 9, y: 14, bottom: 46, cloak: 'coal', light: 1 },
    { x: 87, y: 14, bottom: 46, cloak: 'slate', light: -1 },
    { x: 22, y: 20, bottom: 49, cloak: 'moss', light: 1 },
    { x: 74, y: 20, bottom: 49, cloak: 'brown', light: -1 },
    { x: 35, y: 27, bottom: 56, cloak: 'brown', light: 1 },
    { x: 61, y: 27, bottom: 56, cloak: 'coal', light: -1 },
  ];

  // ---- the people in their cloaks. turn: "back", or how far the empty hood is turned to us (-3 to 3).
  const hoodedPainter = () => {
    const known = new Map();
    const WIDE_BOX = 34;
    const TALL_BOX = 58;
    const MIDDLE = 17;
    const TOP = 4;
    const drawBody = (cloak, light, tall) => drawnOnce((layer) => {
      const [dark, usualTone, lit] = CLOAKS[cloak];
      const shoulders = TOP + HOOD.length - 2;
      layer.outlined((part) => {
        for (let row = shoulders; row < TOP + tall; row += 1) {
          const half = Math.min(10, 7 + Math.floor((row - shoulders) / 2));
          part.rect(MIDDLE - half, row, half * 2, 1, usualTone);
          if (light < 0) part.rect(MIDDLE - half, row, 2, 1, lit);
          if (light > 0) part.rect(MIDDLE + half - 2, row, 2, 1, lit);
        }
        [-4, 3].forEach((right) => part.rect(MIDDLE + right, shoulders + 5, 1, Math.max(0, tall - HOOD.length - 3), dark));
      });
    }, WIDE_BOX, TALL_BOX);
    const drawHood = (cloak, light, turn) => drawnOnce((layer) => {
      const [dark, usualTone, lit] = CLOAKS[cloak];
      layer.outlined((part) => {
        HOOD.forEach((half, down) => {
          part.rect(MIDDLE - half, TOP + down, half * 2, 1, usualTone);
          if (down < 3) return;
          if (light < 0) part.rect(MIDDLE - half, TOP + down, 2, 1, lit);
          if (light > 0) part.rect(MIDDLE + half - 2, TOP + down, 2, 1, lit);
        });
        if (turn === 'back') {
          part.rect(MIDDLE, TOP + 4, 1, 9, dark);
          return;
        }
        const opening = [1, 2, 2, 3, 3, 3, 3]; // small and pointed like the hood, so that cloth stays round it
        opening.forEach((half, down) => part.rect(MIDDLE + turn - half, TOP + 6 + down, half * 2, 1, HOLE));
      });
    }, WIDE_BOX, TALL_BOX);
    const find = (key, draw) => {
      if (!known.has(key)) known.set(key, draw());
      return known.get(key);
    };
    return (layer, { x, y, bottom, cloak, light }, { turn = 'back', bow = 0, up = 0, aside = 0 } = {}) => {
      const tall = bottom - y;
      const body = find(`body-${cloak}-${light}-${tall}`, () => drawBody(cloak, light, tall));
      const hood = find(`hood-${cloak}-${light}-${turn}`, () => drawHood(cloak, light, turn));
      const left = Math.round(x) - MIDDLE;
      const top = Math.round(y) - TOP;
      layer.stamp(body, left, top - Math.round(up));
      layer.stamp(hood, left + Math.round(aside), top - Math.round(up) + Math.round(bow));
    };
  };

  // ---- the fire
  const FLAMES = [2, 4, 5, 7, 9, 10, 8, 7, 9, 12, 15, 17, 18, 16, 13, 11, 9, 10, 12, 13, 10, 7, 6, 4, 3, 2];
  // power: 1 as always, 0 only embers. The tongues lick and lean, and after one round they are where they were.
  const drawFire = (layer, time, power = 1) => {
    const left = FIRE.x - FLAMES.length / 2;
    const tongues = [[0, P.red[3]], [4, P.orange[3]], [9, P.gold[4]]];
    const beat = Math.floor(time * 10) / 10; // ten drawings in one second
    const heights = FLAMES.map((height, index) => {
      const first = wave(beat, ROUND / 10, index * 0.13);
      const second = wave(beat, ROUND / 7, index * -0.21 + 0.3);
      const lick = 1 + first * 0.13 + second * 0.14;
      return height * lick * power;
    });
    tongues.forEach(([lower, color], tongue) => {
      const sway = Math.round(wave(beat, ROUND / 5, tongue * 0.2));
      heights.forEach((height, index) => {
        const tall = Math.round(Math.max(0, height - lower * Math.min(1.5, power)));
        const top = FIRE.floor - tall;
        const half = Math.round(tall / 2);
        if (tall <= 0) return;
        layer.rect(left + index, FIRE.floor - half, 1, half, color);
        if (tall > half) layer.rect(left + index + sway * (tall > 8 ? 1 : 0), top, 1, tall - half, color);
      });
    });
    layer.outlined((part) => {
      part.rect(FIRE.x - 12, FIRE.floor - 3, 24, 3, P.wood[1]);
      part.rect(FIRE.x - 12, FIRE.floor - 3, 24, 1, P.wood[2]);
    });
    [-9, -3, 2, 7].forEach((right, index) => { // embers
      const glow = wave(time, ROUND / 3, index * 0.27);
      layer.rect(FIRE.x + right, FIRE.floor - 2, 3, 1, glow > 0 ? '#ff8a3c' : '#c04a34');
    });
  };
  const drawSparks = (layer, time, count = 9, tall = 30) => {
    for (let i = 0; i < count; i += 1) {
      const share = (((time / ROUND) * (2 + (i % 2)) + noiseAt(i, 3)) % 1 + 1) % 1;
      const x = FIRE.x + (noiseAt(i, 4) - 0.5) * 20 + Math.sin(share * 9 + i) * 3;
      const y = FIRE.floor - 10 - share * tall;
      if (share < 0.85) layer.dot(Math.round(x), Math.round(y), share < 0.4 ? P.gold[4] : P.orange[3]);
    }
  };

  // ---- the cellar
  const makeCellar = () => {
    const walls = drawnOnce((layer) => {
      const [joint, usualTone, light] = ['#4c3c54', '#66526a', '#6e5a72'];
      layer.rect(0, 0, WIDE, 41, usualTone);
      for (let i = 0; i < 16; i += 1) {
        const x = Math.floor(noiseAt(i, 31) * 90);
        const y = 1 + Math.floor((noiseAt(i, 33) * 35) / 6) * 6;
        layer.rect(x, y, 10, 5, light);
        layer.rect(x, y + 5, 11, 1, joint);
        layer.rect(x + 10, y, 1, 5, joint);
      }
      layer.rect(0, 40, WIDE, 1, joint);
      drawSquare(layer, 41, ['#8a6a68', '#5a4454', '#4e3a4a']);
      fillCorners(layer, [[36, 0], [60, 0], [68, 18], [28, 18]], '#45364e');
      drawDark(layer, [[48, 28, 58]], { color: '14, 10, 44', most: 0.62, glow: '255, 176, 70', warmth: 0.2 });
      layer.outlined((part) => {
        part.rect(27, 20, 42, 22, P.stone[2]);
        part.rect(24, 17, 48, 3, P.stone[3]);
        part.rect(24, 17, 48, 1, P.stone[4]);
      });
      layer.rect(32, 22, 32, 20, '#2a1220');
    });
    const floorLight = drawnOnce((layer) => fillCorners(layer, [[34, 42], [62, 42], [78, 52], [18, 52]], 'rgba(255, 160, 80, .2)'));
    const makeNight = (radius, most) => drawnOnce((layer) => drawDark(layer, [[48, 36, radius]], { color: '4, 4, 14', most, warmth: 0 }));
    const nights = [25, 26, 27, 28, 30, 33, 37, 42].map((radius) => makeNight(radius, 0.84)); // how far the light of the fire goes
    const deepNight = makeNight(20, 0.8);
    const signs = ['255, 150, 90', '255, 214, 130'].map((color) => drawnOnce((layer) => layer.map(SECRET_SIGN, { b: `rgb(${color})`, r: `rgb(${color})` }, SIGN.x, SIGN.y, false)));
    return {
      back(layer) {
        layer.stamp(walls);
      },
      fire(layer, time, power = 1) {
        within(layer, 32, 8, 32, 34, () => drawFire(layer, time, power));
        stampFaded(layer, floorLight, Math.min(1, power));
      },
      // reach: 0 to 7, how far the light goes. It changes softly.
      night(layer, reach) {
        const step = clamp(Math.round(reach), 0, nights.length - 1);
        layer.stamp(nights[step]);
      },
      deepNight: (layer, strength) => stampFaded(layer, deepNight, strength),
      sign(layer, strength, isBright = false) {
        stampFaded(layer, signs[isBright ? 1 : 0], strength);
      },
    };
  };
  const quietReach = (time) => 2 + wave(time, ROUND / 3) * 0.9 + wave(time, ROUND / 2, 0.3) * 0.5;
  const quietSign = (time) => 0.11 + wave(time, ROUND) * 0.05;

  // They breathe, they rock a little, and two of them put their hoods together.
  const drawQuietPeople = (hooded, layer, time) => {
    const inRound = ((time % ROUND) + ROUND) % ROUND;
    PEOPLE.forEach((somebody, index) => {
      const breath = wave(time, ROUND / 2, index * 0.17) > 0.35 ? 1 : 0;
      const isWhispering = index === 2 && isBetween(inRound, 1.1, 2.9);
      const isListening = index === 4 && isBetween(inRound, 1.5, 3.3);
      const nods = index === 4 ? arch(shareOf(inRound, 3.4, 0.4)) + arch(shareOf(inRound, 3.9, 0.4)) : 0;
      const aside = isWhispering ? 2 : isListening ? -2 : index === 3 && isBetween(inRound, 4.2, 5.4) ? -1 : 0;
      hooded(layer, somebody, { bow: Math.max(breath, Math.round(nods * 2)), aside });
    });
  };
  // The two at the walls are far from the fire. A little of its light comes back to them over the dark.
  const FAR_LIGHT = 0.27;
  const farPainter = (hooded) => {
    const windows = [[[0, 17], [0, 11]], [[79, 17], [85, 11]]]; // what the people in front leave free: above their shoulders, and below
    const draw = (index, bow) => drawnOnce((layer) => {
      windows[index].forEach(([x, wide], part) => {
        const top = part === 0 ? 0 : 30;
        within(layer, x, top, wide, part === 0 ? 30 : 22, () => hooded(layer, PEOPLE[index], { bow }));
      });
    });
    const sprites = [0, 1].map((index) => [draw(index, 0), draw(index, 1)]);
    return (layer, time, strength = 1) => {
      sprites.forEach((byBow, index) => {
        const bow = wave(time, ROUND / 2, index * 0.17) > 0.35 ? 1 : 0;
        stampFaded(layer, byBow[bow], FAR_LIGHT * strength);
      });
    };
  };
  const drawQuietCellar = (cellar, hooded, drawFar, layer, time) => {
    cellar.back(layer);
    cellar.fire(layer, time);
    drawSparks(layer, time, 7, 16);
    drawQuietPeople(hooded, layer, time);
    cellar.night(layer, quietReach(time));
    drawFar(layer, time);
    cellar.sign(layer, quietSign(time));
  };

  // ---- 1: they whisper
  const usual = {
    intro: 0,
    loop: ROUND,
    make() {
      const cellar = makeCellar();
      const hooded = hoodedPainter();
      const drawFar = farPainter(hooded);
      return (layer, time) => drawQuietCellar(cellar, hooded, drawFar, layer, time);
    },
  };

  MOVING_PICTURES['crown-meeting'] = usual;
}
