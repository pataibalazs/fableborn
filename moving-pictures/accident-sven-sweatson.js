// The evening when the sauna of Sven has burned down. Everybody got out in time.
{
  const { chest, headOf, shortHair } = LOOK_TOOLS;
  const P = PALETTE;
  const T = SKIN_TONES;
  const { width: WIDE, height: TALL, ground: GROUND } = DEAL_PICTURE;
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
  // One flame that licks upwards. It changes ten times a second, like a drawn one.
  const drawFire = (layer, x, bottom, size, time, loop, beat = 0) => {
    const frames = Math.round(loop * 10);
    const frame = Math.floor((time / loop) * frames + 0.001) % frames;
    const moment = (frame / frames) * loop;
    const rounds = Math.round(loop * 1.6);
    const breath = 1 + swing(moment, loop, rounds, beat) * 0.13 + swing(moment, loop, Math.round(loop), beat * 1.7) * 0.08;
    const parts = [[P.red[3], 1], [P.orange[3], 0.65], [P.gold[4], 0.35]];
    parts.forEach(([color, share]) => {
      const tall = size * share * breath;
      for (let row = 0; row < tall; row += 1) {
        const lick = swing(moment, loop, rounds, beat - row * 0.11);
        const bend = (row / size) ** 1.4 * lick * size * 0.16;
        const flicker = Math.sin(row * 1.7 + x + beat * 9) * 0.6 + lick * 0.5;
        const half = Math.round((tall - row) * 0.35 + flicker);
        if (half >= 0) layer.rect(x + Math.round(bend) - half, bottom - row, half * 2 + 1, 1, color);
      }
    });
  };
  // Sparks that fly up from a fire and go out.
  const drawSparks = (layer, x, y, { time, loop, count, wide = 14, high = 24, rounds = 2, seed = 0 }) => {
    for (let i = 0; i < count; i += 1) {
      const share = cycle(time, loop, rounds + (i % 2), noiseAt(i, seed + 1));
      const start = x + (noiseAt(i, seed + 2) - 0.5) * wide;
      const drift = Math.sin(share * 7 + i) * 2;
      const up = share * high * (0.6 + noiseAt(i, seed + 3) * 0.5);
      const color = share < 0.35 ? P.gold[4] : share < 0.7 ? P.orange[3] : P.red[2];
      if (share < 0.92) layer.dot(Math.round(start + drift), Math.round(y - up), color);
    }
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
  const CREAM = ['#8d7f86', '#b9aca6', '#dccfbf', '#f3ead9', '#fffaf0']; // felt and terry cloth
  const redCheeks = (brush) => {
    brush(3, 6, 2, 1, P.red[3]);
    brush(9, 6, 1, 1, P.red[3]);
  };
  const wearTowel = (brush) => {
    brush(1, 16, 10, 5, CREAM[3]);
    brush(8, 16, 3, 5, CREAM[2]);
    brush(1, 16, 10, 1, CREAM[4]);
    brush(1, 19, 10, 1, P.red[3]);
    brush(7, 17, 1, 2, CREAM[1]);
    brush(8, 20, 3, 1, CREAM[1]);
  };
  const feltHat = (brush) => {
    brush(4, -6, 4, 2, CREAM[3]);
    brush(3, -4, 6, 2, CREAM[3]);
    brush(2, -2, 8, 2, CREAM[3]);
    brush(7, -6, 1, 2, CREAM[2]);
    brush(8, -4, 1, 2, CREAM[2]);
    brush(9, -2, 1, 2, CREAM[2]);
    brush(4, -5, 1, 3, CREAM[4]);
    brush(0, 0, 12, 2, P.red[2]);
    brush(1, 0, 9, 1, P.red[3]);
  };
  const bucketRows = (brush) => {
    brush(12, 14, 9, 1, P.wood[1]);
    brush(12, 15, 9, 8, P.wood[3]);
    brush(13, 15, 1, 8, P.wood[4]);
    brush(16, 15, 1, 8, P.wood[2]);
    brush(19, 15, 2, 8, P.wood[2]);
    brush(12, 17, 9, 1, P.stone[1]);
    brush(12, 21, 9, 1, P.stone[1]);
  };
  const SVEN = {
    skin: T.light, legs: T.light, shoe: P.wood, clothes: wearTowel, hat: feltHat,
    hair: (head) => {
      shortHair(head, P.brown);
      redCheeks(head);
    },
    // The bucket stands beside him, with the ladle in it. pose.hasNoBucket leaves everything away.
    extra: (body, { hasNoBucket, hasNoLadle, sink = 0, right }, skin) => {
      if (hasNoBucket) return;
      const brush = (x, y, width, height, color) => body(x, y - sink, width, height, color); // it does not breathe with him
      if (!hasNoLadle) {
        brush(18, 9, 2, 6, P.wood[4]);
        brush(19, 9, 1, 6, P.wood[3]);
      }
      bucketRows(brush);
      if (!right) brush(12, 13, 4, 2, skin[3]); // the hand on the rim
    },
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
    dark: guestLook(P.black, P.blue, shortHair, T.brown)};
  // The walls and the roof of the sauna, seen from outside, as in trouble-pictures.js.
  const drawHutWalls = (part, wall) => {
    part.rect(10, 23, 36, 24, wall[2]);
    [27, 32, 37, 42].forEach((y) => part.rect(10, y, 36, 1, wall[1]));
    part.rect(16, 30, 9, 17, P.black[0]);
    part.rect(32, 29, 8, 7, P.black[0]);
  };
  const drawBurntRoof = (part) => {
    for (let row = 0; row < 5; row += 1) part.rect(6 + row * 1.5, 22 - row, 44 - row * 3, 1, P.black[1]);
  };
  const drawSmokeVeil = (layer, puffs, strength = 0.55) => drawVeil(layer, puffs, { color: P.black[4], strength });
  // A few stars of the evening sky go out for a moment.
  const twinkle = (layer, time, loop, stars) => stars.forEach(([x, y, color], i) => {
    const start = (loop * (i + 0.3)) / stars.length;
    if (isDuring(time, loop, start, 0.35)) layer.dot(x, y, color);
  });

  const FLAMES = [[15, 25, 13], [26, 23, 18], [38, 24, 15], [36, 36, 7], [20, 46, 11]];
  const drawBurntHut = (layer) => layer.outlined((part) => {
    drawHutWalls(part, P.black);
    drawBurntRoof(part);
  });
  const SKY_STARS = [[70, 12], [90, 18], [58, 21]].map(([x, y]) => [x, y, P.white[1]]);

  // ==== what burns
  const drawHutFlames = (layer, time, loop, size = 1) => {
    FLAMES.forEach(([x, bottom, tall], i) => {
      const own = typeof size === 'number' ? size : size[i];
      if (own > 0.1) drawFire(layer, x, bottom, tall * own, time, loop, i * 0.29);
    });
  };
  const SMOKE_WAY = [[26, 13], [27, 8], [32, 4], [40, 1], [50, -3], [62, -9]];
  const drawHutSmoke = (layer, time, loop, size = 6) => {
    const puffs = risingPuffs(SMOKE_WAY, { time, loop, rounds: 1, count: 9, size, sway: 2 });
    drawSmokeVeil(layer, puffs);
  };
  // The fire shines on the grass.
  const drawFireLight = (layer, time, loop, strength = 1) => {
    const flicker = swing(time, loop, Math.round(loop * 1.5)) * 0.04;
    const wide = 30 + swing(time, loop, loop) * 1.5;
    faded(layer, (0.24 + flicker) * strength, () => {
      [1, 0.96, 0.85, 0.6].forEach((share, row) => layer.rect(28 - wide * share, 48 + row, wide * share * 2, 1, P.orange[3]));
    });
  };

  // ==== the people
  const sad = (time, loop, shift) => ({ isFlipped: true, eyesClosed: true, sink: swing(time, loop, 2, shift) > 0.35 ? 1 : 0 });
  // Sven cannot believe it: he shakes his head, and looks up once.
  const drawSadSven = (layer, time, loop, pose = {}) => {
    const isLooking = isDuring(time, loop, loop * 0.5, 1.6);
    const { x = 64, ...more } = pose;
    drawDoll(layer, SVEN, x, GROUND, { ...sad(time, loop, 0), nod: isLooking ? 0 : 1, eyesClosed: !isLooking, ...more });
  };
  // His guest lays a hand on his own head.
  const drawSadGuest = (layer, time, loop, pose = {}) => {
    const isLooking = isDuring(time, loop, loop * 0.15, 1.6);
    const { x = 83, ...more } = pose;
    drawDoll(layer, GUESTS.dark, x, GROUND, { ...sad(time, loop, 0.3), eyesClosed: !isLooking, ...more });
  };

  // A burning board breaks off the roof, falls in front of the wall and goes on burning there.
  const drawEvening = (layer, { night, hut }, time, loop) => {
    layer.stamp(night);
    twinkle(layer, time, loop, SKY_STARS);
    drawHutSmoke(layer, time, loop);
    layer.stamp(hut);
    drawFireLight(layer, time, loop);
    drawHutFlames(layer, time, loop);
    drawSparks(layer, 27, 12, { time, loop, count: 8, high: 22, wide: 26, rounds: Math.round(loop / 2.5) });
  };
  const places = () => ({ night: stillLayer(drawEveningOutside), hut: stillLayer(drawBurntHut) });

  // ==== 1. the picture of today, alive
  const quietFire = {
    intro: 0,
    loop: 6,
    make() {
      const { loop } = this;
      const scene = places();
      return (layer, time) => {
        drawEvening(layer, scene, time, loop);
        drawSadSven(layer, time, loop);
        drawSadGuest(layer, time, loop);
      };
    },
  };
  Array.from({ length: 24 }, (_, i) => [Math.floor(noiseAt(i, 52) * 96), Math.floor(noiseAt(i, 53) * 27)]);

  MOVING_PICTURES['accident-sven-sweatson'] = quietFire;
}
