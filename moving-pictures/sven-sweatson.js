// The evening of the sauna when business is good: Sven, his stove, and two guests who are warm and calm.
{
  const { chest, headOf, shortHair } = LOOK_TOOLS;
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
  // Somebody jumps or something is thrown: from one place to another, "high" squares above the straight line.
  const inArc = ([fromX, fromY], [toX, toY], high, share) => {
    const lift = arch(share) * high;
    return [mix(fromX, toX, share), mix(fromY, toY, share) - lift];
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
  // The legs of somebody who has walked so many squares.
  const STEPS = ['pass', 'reach', 'stride', 'push'];
  const stepOf = (walked) => {
    const step = Math.floor(Math.abs(walked) / 3);
    return STEPS[step % STEPS.length];
  };
  // Somebody walks from one place to another: where he is, and the pose of his legs.
  const walkTo = (from, to, share) => {
    const x = mix(from, to, share);
    const isWalking = share > 0 && share < 1;
    const legs = isWalking ? stepOf(x - from) : 'stand';
    const sink = legs === 'stride' ? 1 : 0;
    return { x, legs, sink, isFlipped: to < from };
  };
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
    redhead: guestLook(P.red, P.white, longHair),
    dark: guestLook(P.black, P.blue, shortHair, T.brown)};
  // The upper part of somebody, down to a row of the grid. The rest is behind a bench or below the water.
  const drawUpperDoll = (layer, look, x, bottom, rowOfGrid, pose = {}) => {
    const floor = bottom + 24 - rowOfGrid;
    within(layer, 0, 0, WIDE, bottom, () => drawDoll(layer, look, x, floor, pose));
  };
  // The short legs of somebody on a bench who looks to the left. kicks: how far each foot is swung to the front.
  const drawSeatedLegs = (layer, x, y, skin, [firstKick, secondKick] = [0, 0]) => inked(layer, (part) => {
    [[x - 3, firstKick], [x + 1, secondKick]].forEach(([left, kick]) => {
      const swung = Math.round(kick);
      part.rect(left, y - 2, 2, 3, skin[3]);
      part.rect(left + 1, y - 2, 1, 3, skin[2]);
      part.rect(left - swung, y + 1, 2, 3, skin[3]);
      part.rect(left - swung + 1, y + 1, 1, 3, skin[2]);
      part.rect(left - swung - 1, y + 4, 3, 1, skin[3]);
    });
  });
  // A wall of steam for the whole picture, share 0 (nothing) to 1 (nothing else is seen). It grows from one place.
  Array.from({ length: 46 }, (_, i) => {
    const column = i % 8;
    const row = Math.floor(i / 8);
    const x = column * 14 + (row % 2) * 7 - 2 + noiseAt(i, 11) * 4;
    const y = row * 11 - 2 + noiseAt(i, 12) * 4;
    return [x, y, 11 + noiseAt(i, 13) * 4];
  });
  // A drawing that can be turned around a point without losing its squares: turning(...)(part, x, y, angle).
  const turning = (width, height, [pivotX, pivotY], draw) => {
    const sprite = new PixelLayer(width, height);
    draw(sprite);
    const source = new Uint32Array(sprite.context.getImageData(0, 0, width, height).data.buffer);
    const reach = Math.ceil(Math.hypot(Math.max(pivotX, width - pivotX), Math.max(pivotY, height - pivotY)));
    const size = reach * 2 + 1;
    const turned = new PixelLayer(size, size);
    const image = new ImageData(size, size);
    const target = new Uint32Array(image.data.buffer);
    return (part, x, y, angle) => {
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      for (let row = 0; row < size; row += 1) {
        for (let column = 0; column < size; column += 1) {
          const right = column - reach;
          const down = row - reach;
          const fromX = Math.round(right * cos + down * sin + pivotX);
          const fromY = Math.round(down * cos - right * sin + pivotY);
          const isInside = fromX >= 0 && fromY >= 0 && fromX < width && fromY < height;
          target[row * size + column] = isInside ? source[fromY * width + fromX] : 0;
        }
      }
      turned.context.putImageData(image, 0, 0);
      part.stamp(turned, Math.round(x) - reach, Math.round(y) - reach);
    };
  };

  // ==== the room
  const STOVE_STONES = [[47, 28, 3], [51, 27, 2], [55, 28, 3], [58, 28, 2]];
  // The fire behind the little window is redrawn eight times a second. fire: 0 is a cold stove.
  const drawStove = (layer, time, loop, fire = 1) => {
    const { black, stone, orange, gold, red } = P;
    const frames = loop * 8;
    const frame = Math.floor(cycle(time, loop, 1) * frames + 0.001);
    inked(layer, (part) => {
      part.rect(47, 33, 14, 14, black[2]);
      part.rect(47, 33, 1, 14, black[3]);
      part.rect(50, 38, 8, 6, fire > 0 ? red[2] : black[0]);
      for (let column = 0; column < 8 && fire > 0; column += 1) {
        const lick = noiseAt(column, frame % frames, 5);
        const middle = 1 - Math.abs(column - 3.5) / 5;
        const tall = Math.round((2 + middle * 3 + lick * 1.6) * fire);
        const hot = Math.round(tall - 2.4 + lick);
        part.rect(50 + column, 44 - Math.min(tall, 6), 1, Math.min(tall, 6), orange[3]);
        if (hot > 0) part.rect(50 + column, 44 - hot, 1, hot, gold[4]);
      }
      part.rect(46, 31, 16, 2, black[3]);
      STOVE_STONES.forEach(([x, y, shade]) => part.rect(x, y, 4, 3, stone[shade]));
    });
    if (fire <= 0) return;
    const isBright = swing(time, loop, loop) > 0;
    faded(layer, isBright ? 0.3 : 0.22, () => {
      layer.rect(45, 48, 18, 1, orange[3]);
      layer.rect(47, 49, 14, 1, orange[3]);
    });
    faded(layer, isBright ? 0.5 : 0.35, () => STOVE_STONES.forEach(([x, y]) => layer.rect(x, y + 2, 4, 1, orange[2])));
  };
  // The night behind the small window: a cloud passes, a star twinkles.
  const drawWindowNight = (layer, time, loop) => within(layer, 36, 5, 11, 8, () => {
    const cloud = 34 + cycle(time, loop, 1) * 22;
    if (isDuring(time, loop, loop * 0.3, 0.5)) layer.dot(38, 7, P.blue[2]);
    layer.rect(cloud - 7, 10, 6, 1, P.blue[1]);
    layer.rect(cloud - 9, 11, 9, 1, P.blue[1]);
  });
  const drawEmptyRoom = (layer) => {
    drawSaunaRoom(layer);
    drawBench(layer, 64, 28, 40, 47);
    drawBench(layer, 64, 38, 40, 47);
  };

  // ==== the people
  const SEATS = { dark: { x: 87, y: 29 }, redhead: { x: 72, y: 39 } };
  const HIPS = 21; // the row of the grid where the bench begins
  const breathOf = (time, loop, shift) => (swing(time, loop, 2, shift) > 0.35 ? 1 : 0);

  // She swings her feet.
  const drawRedhead = (layer, time, loop, pose = {}) => {
    const { x, y } = SEATS.redhead;
    const swung = swing(time, loop, 3);
    const kicks = [Math.max(0, swung) * 2.4, Math.max(0, -swung) * 2.4];
    const eyesClosed = isDuring(time, loop, loop * 0.62, 0.16);
    drawSeatedLegs(layer, x, y, T.light, kicks);
    drawUpperDoll(layer, GUESTS.redhead, x, y, HIPS, { isFlipped: true, smiling: true, eyesClosed, sink: breathOf(time, loop, 0.4), ...pose });
  };
  // He falls asleep: his head sinks lower and lower, and then he wakes up for a moment.
  const drawDark = (layer, time, loop, pose = {}) => {
    const { x, y } = SEATS.dark;
    const share = cycle(time, loop, 1);
    const isAwake = share > 0.72 && share < 0.86;
    const sleepy = smooth(clamp(share / 0.7, 0, 1)) * 3;
    const nod = share < 0.72 ? sleepy : 0;
    drawSeatedLegs(layer, x, y, T.brown);
    drawUpperDoll(layer, GUESTS.dark, x, y, HIPS, { isFlipped: true, eyesClosed: !isAwake, nod, lean: nod > 1 ? 1 : 0, ...pose });
  };
  // He breathes and blinks. The ladle stays in the bucket.
  const drawSven = (layer, time, loop, pose = {}) => {
    const eyesClosed = isDuring(time, loop, loop * 0.12, 0.15) || isDuring(time, loop, loop * 0.8, 0.15);
    const { x = 22, ...more } = pose;
    drawDoll(layer, SVEN, x, 48, { smiling: true, sink: breathOf(time, loop, 0), eyesClosed, ...more });
  };

  // ==== the steam
  const STEAM_WAY = [[54, 26], [52, 20], [56, 13], [62, 8], [70, 5], [80, 3], [92, 2]];
  const drawWarmSteam = (layer, time, loop, { size = 5, count = 8, strength } = {}) => {
    const puffs = risingPuffs(STEAM_WAY, { time, loop, rounds: 1, count, size });
    drawVeil(layer, puffs, { strength });
  };
  // Drops dance on the hot stones.
  const drawDancingDrops = (layer, time, loop) => {
    [[49, 0], [54, 0.3], [58, 0.7]].forEach(([x, shift]) => {
      const share = cycle(time, loop, loop, shift);
      const isShown = share < 0.4;
      const up = arch(share / 0.4) * 3;
      if (isShown) layer.dot(x, Math.round(26 - up), P.blue[4]);
    });
  };

  // ==== 2. Sven makes a fire in the cold sauna, and the guests come
  const drawLog = (layer, x, y) => inked(layer, (part) => {
    part.rect(x - 4, y - 1, 8, 3, P.wood[3]);
    part.rect(x - 4, y - 1, 8, 1, P.wood[4]);
    part.rect(x + 3, y - 1, 2, 3, P.plaster[3]);
  });
  const BUCKET_LOOK = (brush) => {
    brush(18, 9, 2, 6, P.wood[4]);
    brush(19, 9, 1, 6, P.wood[3]);
    bucketRows(brush);
  };
  const STEP_UP = 0.35; // seconds of a jump onto the bench
  const comeIn = (layer, look, seat, time, start) => {
    const walking = shareOf(time, start, 0.9);
    const jumping = shareOf(time, start + 0.9, STEP_UP);
    if (walking <= 0) return false;
    if (jumping >= 1) return true;
    const beside = [seat.x + 7, 48];
    const walk = walkTo(108, beside[0], walking);
    const [x, floor] = inArc(beside, [seat.x, seat.y + 3], 4, jumping);
    const isInAir = jumping > 0;
    const pose = isInAir ? { isFlipped: true, smiling: true, left: [-1, 8], right: [11, 8] } : { ...walk, smiling: true };
    drawDoll(layer, look, isInAir ? x : walk.x, isInAir ? floor : 48, pose);
    return false;
  };
  const svenWithLog = (layer, time) => {
    const walking = shareOf(time, 0, 0.9);
    const leaning = shareOf(time, 0.9, 0.25);
    const flying = shareOf(time, 1.15, 0.25);
    const back = shareOf(time, 1.6, 0.6);
    const walk = back > 0 ? walkTo(36, 22, back) : walkTo(-8, 36, walking);
    const isBack = back >= 1;
    const hands = flying > 0 ? [13, 12] : [11 - leaning * 7, 12 - leaning * 2];
    const pose = { ...walk, isFlipped: back > 0 && !isBack, hasNoBucket: true, smiling: back > 0 };
    if (back <= 0) Object.assign(pose, { left: [hands[0] - 2, hands[1] + 1], right: hands, lean: leaning > 0 && flying <= 0 ? -1 : 0 });
    drawDoll(layer, SVEN, walk.x, 48, pose);
    const handX = walk.x - 6 + hands[0];
    const [logX, logY] = inArc([handX + 3, 24 + hands[1]], [54, 41], 9, flying);
    if (flying < 1) drawLog(layer, Math.round(logX), Math.round(logY));
  };
  const heatUp = {
    intro: 4,
    loop: 4,
    make() {
      const { loop } = this;
      const room = stillLayer(drawEmptyRoom);
      return (layer, time) => {
        const catching = shareOf(time, 1.4, 0.5);
        const fire = catching <= 0 ? 0 : overshoot(catching);
        const warmth = smooth(shareOf(time, 1.4, 0.7));
        const steam = smooth(shareOf(time, 2.8, 1.2));
        const isSvenBack = time >= 2.3;
        layer.stamp(room);
        drawWindowNight(layer, time, loop);
        const isDarkSeated = comeIn(layer, GUESTS.dark, SEATS.dark, time, 1.9);
        if (isDarkSeated) drawDark(layer, time, loop);
        const isRedheadSeated = comeIn(layer, GUESTS.redhead, SEATS.redhead, time, 2.5);
        if (isRedheadSeated) drawRedhead(layer, time, loop);
        drawStove(layer, time, loop, fire);
        if (catching > 0 && catching < 1) drawSparks(layer, 54, 36, { time, loop, count: 9, high: 20 });
        if (steam > 0.5) drawDancingDrops(layer, time, loop);
        if (isSvenBack) drawSven(layer, time, loop);
        else {
          inked(layer, (part) => BUCKET_LOOK(gridBrush(part, 16, 24, false)));
          svenWithLog(layer, time);
        }
        drawWarmSteam(layer, time, loop, { size: 5 * steam });
        if (warmth < 1) faded(layer, 0.56 * (1 - warmth), () => layer.rect(0, 0, WIDE, TALL, '#151a52'));
      };
    },
  };
  turning(64, 34, [42, 16], (part) => {
    part.rect(0, 11, 32, 4, P.wood[3]);
    part.rect(0, 11, 32, 1, P.wood[4]);
    part.rect(0, 14, 32, 1, P.wood[2]);
    for (let row = 0; row < 11; row += 1) {
      const half = Math.round(13 * Math.sqrt(1 - (row / 11.5) ** 2));
      part.rect(42 - half, 11 + row, half * 2, 1, row > 7 ? P.wood[2] : P.wood[3]);
      part.rect(42 - half, 11 + row, 4, 1, P.wood[4]);
    }
    part.rect(30, 11, 24, 2, P.blue[3]);
    part.rect(33, 11, 9, 1, P.blue[4]);
  });

  MOVING_PICTURES['sven-sweatson'] = heatUp;
}
