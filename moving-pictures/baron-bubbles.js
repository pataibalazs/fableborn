// The evening of the bath when business is good: warm water, two guests, and the baron with his duck.
{
  const { chest, headOf, shortHair, dots, paint } = LOOK_TOOLS;
  const P = PALETTE;
  const T = SKIN_TONES;
  const { width: WIDE, height: TALL } = DEAL_PICTURE;
  const TURN = Math.PI * 2;
  // A calm swing between -1 and 1. "rounds" is a whole number, so the end of a loop meets its beginning.
  const swing = (time, loop, rounds, shift = 0) => {
    const turns = (time * rounds) / loop + shift;
    return Math.sin(turns * TURN);
  };
  // Runs from 0 to 1, "rounds" times in every loop.
  const cycle = (time, loop, rounds, shift = 0) => {
    const turns = (time * rounds) / loop + shift;
    return turns - Math.floor(turns);
  };
  // True for some seconds in every loop, for a blink or a nod.
  const isDuring = (time, loop, start, length) => {
    const share = cycle(time - start, loop, 1);
    return share * loop < length;
  };
  const mix = (from, to, share) => from + (to - from) * share;
  // A place on a way of several points, share from 0 to 1.
  const alongPath = (points, share) => {
    const last = points.length - 1;
    const place = clamp(share, 0, 1) * last;
    const index = Math.min(Math.floor(place), last - 1);
    const [fromX, fromY] = points[index];
    const [toX, toY] = points[index + 1];
    const rest = place - index;
    return [mix(fromX, toX, rest), mix(fromY, toY, rest)];
  };
  // Like layer.outlined(), but quick enough for every frame.
  const INK_PART = new PixelLayer(WIDE, TALL);
  const INK_SHAPE = new PixelLayer(WIDE, TALL);
  const INK_SIDES = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const inked = (layer, draw, color = OUTLINE) => {
    const { context } = INK_SHAPE;
    INK_PART.clear();
    draw(INK_PART);
    INK_SHAPE.clear();
    INK_SHAPE.stamp(INK_PART);
    context.globalCompositeOperation = 'source-in';
    INK_SHAPE.rect(0, 0, WIDE, TALL, color);
    context.globalCompositeOperation = 'source-over';
    INK_SIDES.forEach(([x, y]) => layer.stamp(INK_SHAPE, x, y));
    layer.stamp(INK_PART);
  };
  // Everything in the callback is only seen inside this rectangle.
  const within = (layer, x, y, width, height, draw) => {
    const { context } = layer;
    context.save();
    context.beginPath();
    context.rect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
    context.clip();
    draw();
    context.restore();
  };
  const faded = (layer, strength, draw) => {
    const { context } = layer;
    context.globalAlpha = clamp(strength, 0, 1);
    draw();
    context.globalAlpha = 1;
  };
  // What does not change is drawn once.
  const stillLayer = (draw) => {
    const still = new PixelLayer(WIDE, TALL);
    draw(still);
    return still;
  };
  // Round puffs that melt into one cloud: [x, y, radius].
  const VEIL = new PixelLayer(WIDE, TALL);
  const drawVeil = (layer, puffs, { color = P.white[3], strength = 0.34 } = {}) => {
    VEIL.clear();
    puffs.forEach(([x, y, radius]) => {
      const size = Math.round(radius);
      if (size > 0) fillDisc(VEIL, Math.round(x), Math.round(y), size, color);
    });
    faded(layer, strength, () => layer.stamp(VEIL));
  };
  // Puffs on their way along a path: they are born small, grow and melt away.
  const risingPuffs = (points, { time, loop, rounds, count, size, sway = 1.5 }) => {
    const puffs = [];
    for (let i = 0; i < count; i += 1) {
      const share = cycle(time, loop, rounds, i / count);
      const [x, y] = alongPath(points, share);
      const drift = swing(time, loop, rounds, i * 0.37) * sway;
      const growth = Math.min(1, share * 3, (1 - share) * 4);
      const own = 0.75 + noiseAt(i, 2) * 0.5;
      puffs.push([x + drift, y, size * growth * own]);
    }
    return puffs;
  };
  // A person on the grid of the people kit (x 0-11 is the body, y 0 the top of the head, y 24 the floor, looking to the right) whose
  // arms, head and hat can move. look: { skin, cloth, legs, shoe, arms, chin, tall, hair(head), clothes(body), behind(body, pose),
  // hat(head), extra(body, pose) }. pose: { legs, isFlipped, isTurned, sink, nod, lean, lift, left, right, hatUp, hatOff,
  // eyesClosed, mouthOpen, smiling, hold(body) }. left and right are the places of the hands; without them the arms are as in the look.
  const drawArm = (brush, [fromX, fromY], [toX, toY], sleeve, skin) => {
    const steps = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY), 1);
    const places = Array.from({ length: Math.ceil(steps) + 1 }, (_, i) => {
      const share = Math.min(1, i / steps);
      return [Math.round(mix(fromX, toX, share)), Math.round(mix(fromY, toY, share))];
    });
    places.forEach(([x, y]) => brush(x, y + 1, 2, 2, sleeve[1]));
    places.forEach(([x, y]) => brush(x, y, 2, 2, sleeve[3]));
    brush(Math.round(toX), Math.round(toY), 2, 2, skin[3]);
  };
  const drawDoll = (layer, look, x, floor, pose = {}) => inked(layer, (part) => {
    const { skin = T.light, cloth = skin, legs = skin, shoe = [skin[1], skin[2]], arms = {}, chin = 6, tall = 0 } = look;
    const { isFlipped = false, isTurned = false, sink = 0, nod = 0, lean = 0, lift = 0, hatUp = 0, left, right } = pose;
    const column = Math.round(x) - 6;
    const feet = Math.round(floor - lift);
    const top = feet - 24 - tall;
    const headColumn = column + Math.round(lean) * (isFlipped ? -1 : 1);
    const headTop = top + Math.round(sink) + Math.round(nod);
    const headFlipped = isFlipped !== isTurned;
    const body = gridBrush(part, column, top + Math.round(sink), isFlipped);
    const head = gridBrush(part, headColumn, headTop, headFlipped);
    const hatBrush = gridBrush(part, headColumn, headTop - Math.round(hatUp), headFlipped);
    const sleeve = arms.sleeve ?? cloth;
    look.behind?.(body, pose);
    if (!look.isLegless) {
      const rows = TROUSER_ROWS[pose.legs ?? 'stand'];
      const colors = { P: legs[3], p: legs[2], K: shoe[1], k: shoe[0] };
      part.map(rows, colors, column, feet - rows.length, isFlipped);
    }
    const ownArms = { left: left ? 'none' : arms.left, right: right ? 'none' : arms.right };
    chest(body, cloth, skin, { ...arms, ...ownArms });
    look.clothes?.(body, skin);
    headOf(head, pose, { skin, chin });
    look.hair?.(head, skin);
    if (!pose.hatOff) look.hat?.(hatBrush, skin);
    look.extra?.(body, pose, skin);
    pose.holdBehind?.(body, skin);
    if (left) drawArm(body, [0, 11], left, sleeve, skin);
    if (right) drawArm(body, [10, 11], right, sleeve, skin);
    pose.hold?.(body, skin);
  });
  const longHair = (brush, ramp) => {
    brush(1, -2, 9, 3, ramp[3]);
    brush(0, 0, 3, 11, ramp[2]);
    brush(9, -1, 2, 3, ramp[2]);
    brush(3, -2, 4, 1, ramp[4]);
  };
  // Somebody in a towel, as in steam-pictures.js.
  const guestLook = (hairRamp, towel, hairOf = shortHair, skin = T.light) => ({
    skin, legs: skin, arms: { right: 'down' },
    clothes: (brush) => {
      brush(2, 12, 8, 9, towel[3]);
      brush(8, 12, 2, 9, towel[2]);
      brush(2, 12, 8, 1, towel[4]);
    },
    hair: (head) => {
      hairOf(head, hairRamp);
      head(3, 6, 2, 1, P.red[3]);
    },
  });
  const GUESTS = {
    blonde: guestLook(P.gold, P.purple, longHair),
    grey: guestLook(P.grey, P.green, shortHair, T.tan),
  };
  // The upper part of somebody, down to a row of the grid. The rest is behind a bench or below the water.
  const drawUpperDoll = (layer, look, x, bottom, rowOfGrid, pose = {}) => {
    const floor = bottom + 24 - rowOfGrid;
    within(layer, 0, 0, WIDE, bottom, () => drawDoll(layer, look, x, floor, pose));
  };
  // A few stars of the evening sky go out for a moment.
  const twinkle = (layer, time, loop, stars) => stars.forEach(([x, y, color], i) => {
    const start = (loop * (i + 0.3)) / stars.length;
    if (isDuring(time, loop, start, 0.35)) layer.dot(x, y, color);
  });
  // The rubber duck of the baron, 8 squares wide and 7 tall, looking to the right. squash: 1 while somebody presses it.
  const DUCK_ROWS = ['..yyy...', '..yyKoo.', '..yyyo..', 'y.yyy...', 'yyyyyyy.', 'yYYyyyy.', '.ggggg..'];
  const FLAT_DUCK_ROWS = ['........', '..yyyy..', '..yyKooo', '..yyyyo.', 'yyyyyyyy', 'yYYYyyyy', 'gggggggg'];
  const DUCK_COLORS = { y: P.gold[3], Y: P.gold[4], g: P.gold[2], K: OUTLINE, o: P.orange[2] };
  const LIGHT_BLUE = P.blue.map((color, index) => P.blue[Math.min(4, index + 1)]);
  const wearRobe = (brush, skin) => {
    brush(1, 17, 10, 5, P.blue[4]);
    brush(8, 11, 3, 11, P.blue[3]);
    brush(1, 21, 10, 1, P.white[4]);
    paint(brush, ['wssw', 'wssw', '.ww.', '.ww.'], { w: P.white[4], s: skin[3] }, 4, 10);
    brush(6, 14, 1, 7, P.blue[2]);
    brush(1, 16, 10, 1, P.blue[2]);
    brush(4, 16, 2, 4, P.blue[2]);
  };
  const showerCap = (brush) => {
    brush(3, -3, 6, 1, P.pink[4]);
    brush(1, -2, 10, 1, P.pink[3]);
    brush(0, -1, 12, 3, P.pink[3]);
    brush(10, -1, 2, 3, P.pink[2]);
    dots(brush, [[3, -1], [6, -2], [5, 1], [8, 0], [1, 1]], P.white[4]);
    brush(1, 2, 10, 1, P.pink[4]);
  };
  const BARON = {
    skin: T.light, cloth: LIGHT_BLUE, legs: T.light, shoe: P.pink, clothes: wearRobe, hat: showerCap,
    hair: (head) => {
      head(3, 6, 2, 1, P.red[3]);
      head(9, 6, 1, 1, P.red[3]);
    },
    // The duck sits on his open hand. pose.hasNoDuck: it is somewhere else. pose.isDuckFlat: he presses it.
    extra: (brush, { hasNoDuck, isDuckFlat, right }, skin) => {
      if (right) return;
      if (!hasNoDuck) paint(brush, isDuckFlat ? FLAT_DUCK_ROWS : DUCK_ROWS, DUCK_COLORS, 12, 6);
      brush(13, 13, 5, 2, skin[3]);
    },
  };
  const drawBathPlace = (layer) => {
    drawEveningOutside(layer);
    drawPictureMoon(layer, 82, 6, 4);
    drawBathHouse(layer);
    layer.rect(0, 32, WIDE, TALL, P.plaster[1]);
    layer.rect(0, 32, WIDE, 1, P.plaster[2]);
    for (let x = 4; x < WIDE; x += 10) layer.rect(x, 33, 1, TALL, P.plaster[0]);
  };
  const drawPoolRim = (layer) => layer.outlined((part) => part.rect(46, 34, 54, 20, P.white[2]));
  const drawDryPool = (layer) => {
    layer.rect(49, 36, 47, 16, P.white[1]);
    layer.rect(49, 36, 47, 2, P.white[0]);
    for (let x = 55; x < WIDE; x += 8) layer.rect(x, 38, 1, 14, P.white[0]);
  };
  // level: 1 is full, 0 is dry. The light on the water drifts to and fro.
  const SHINES = [[53, 39], [66, 38], [82, 39], [58, 49], [74, 50], [88, 47], [52, 45]];
  const drawPoolWater = (layer, time, loop, level = 1) => {
    const top = Math.round(mix(52, 36, level));
    layer.rect(49, top, 50, 52 - top, P.blue[3]);
    layer.rect(49, top, 50, 1, P.blue[2]);
    SHINES.forEach(([x, y], i) => {
      const drift = swing(time, loop, 1 + (i % 2), i * 0.23) * 2.4;
      const wide = 4 + Math.round(swing(time, loop, 2, i * 0.37));
      if (y > top + 1) layer.rect(Math.max(49, x + drift), y, wide, 1, P.blue[4]);
    });
  };
  // Behind the windows the lamps flicker. lit: how many of them are on.
  const drawLitWindows = (layer, time, loop, lit = 8) => {
    for (let i = 0; i < 8; i += 1) {
      const x = 3 + i * 13;
      if (i >= lit) {
        layer.rect(x + 1, 19, 4, 1, P.blue[0]);
        layer.rect(x, 20, 6, 9, P.blue[0]);
        layer.rect(x + 1, 21, 1, 8, P.blue[1]);
      } else if (swing(time, loop, 3 + (i % 3), i * 0.29) > 0.55) {
        layer.rect(x + 1, 21, 2, 8, P.gold[4]);
      }
    }
  };
  // Somebody in the pool up to the chest, with a ring of light around him.
  const drawSwimmingBather = (layer, look, x, time, loop, shift, pose = {}) => {
    const bob = swing(time, loop, 2, shift);
    const sink = bob > 0.2 ? 1 : 0;
    const ring = Math.round(bob * 2);
    drawUpperDoll(layer, look, x, 45, 14, { smiling: true, sink, ...pose });
    layer.rect(x - 8 - ring, 45, 16 + ring * 2, 1, P.blue[4]);
    if (ring > 0) layer.rect(x - 5, 47, 10, 1, P.blue[4]);
  };

  // ==== the place
  const places = () => ({
    place: stillLayer((layer) => {
      drawBathPlace(layer);
      drawPoolRim(layer);
    }),
  });
  const BATH_STEAM = [[[61, 36], [60, 28], [63, 21], [66, 13], [70, 5]], [[76, 37], [78, 29], [75, 21], [79, 13], [84, 6]], [[91, 37], [90, 29], [93, 22], [91, 14]]];
  const drawBathSteam = (layer, time, loop, strength = 1) => {
    const puffs = BATH_STEAM.flatMap((way, i) => risingPuffs(way, { time: time + i * 0.7, loop, rounds: 1, count: 4, size: (4.6 - i * 0.3) * strength, sway: 2 }));
    drawVeil(layer, puffs);
  };
  const NIGHT_STARS = [[24, 5], [52, 9], [70, 3]].map(([x, y]) => [x, y, P.blue[0]]);

  // ==== the people
  // He presses his duck twice and is pleased with the noise.
  const drawBaron = (layer, time, loop, pose = {}) => {
    const sink = swing(time, loop, 2) > 0.4 ? 1 : 0;
    const { x = 22, ...more } = pose;
    const eyesClosed = isDuring(time, loop, loop * 0.3, 0.15) || isDuring(time, loop, loop * 0.75, 0.15);
    drawDoll(layer, BARON, x, 48, { smiling: true, sink, eyesClosed, ...more });
  };
  const drawBlonde = (layer, time, loop, pose = {}) => {
    const { x = 57, ...more } = pose;
    const eyesClosed = isDuring(time, loop, loop * 0.55, 0.15);
    drawSwimmingBather(layer, GUESTS.blonde, x, time, loop, 0, { eyesClosed, ...more });
  };
  // The old man enjoys it with closed eyes.
  const drawOldMan = (layer, time, loop, pose = {}) => {
    const { x = 87, ...more } = pose;
    const isAwake = isDuring(time, loop, loop * 0.1, 1.3);
    drawSwimmingBather(layer, GUESTS.grey, x, time, loop, 0.4, { isFlipped: true, eyesClosed: !isAwake, nod: isAwake ? 0 : 1, ...more });
  };
  const drawNight = (layer, { place }, time, loop, { level = 1, lit = 8 } = {}) => {
    layer.stamp(place);
    twinkle(layer, time, loop, NIGHT_STARS);
    drawLitWindows(layer, time, loop, lit);
    if (level < 1) drawDryPool(layer);
    drawPoolWater(layer, time, loop, level);
  };

  // ==== 1. the picture of today, alive
  const quietBath = {
    intro: 0,
    loop: 6,
    make() {
      const { loop } = this;
      const still = places();
      return (layer, time) => {
        drawNight(layer, still, time, loop);
        drawBlonde(layer, time, loop);
        drawOldMan(layer, time, loop);
        drawBaron(layer, time, loop);
        drawBathSteam(layer, time, loop);
      };
    },
  };
  Array.from({ length: 30 }, (_, i) => {
    const x = 49 + (i * 47) / 29;
    const hill = Math.sin(((x - 49) / 47) * Math.PI);
    return { x, up: hill * (4 + noiseAt(i, 71) * 9), radius: 3 + noiseAt(i, 72) * 3, seed: i };
  });

  MOVING_PICTURES['baron-bubbles'] = quietBath;
}
