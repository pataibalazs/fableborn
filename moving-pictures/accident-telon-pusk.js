// The evening when the computers of Telon Pusk have burnt down.
{
  const { chest, headOf, shortHair, dots} = LOOK_TOOLS;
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
  // Telon Pusk. Flags of the pose: hasNoServer (nothing on his back), hasNoWire, beat (the lights of the server blink).
  const wearJacket = (brush) => {
    brush(5, 10, 2, 8, P.black[3]);
    brush(4, 10, 1, 4, P.stone[4]);
    brush(7, 10, 1, 4, P.stone[1]);
  };
  const carryServer = (brush, pose) => {
    if (pose.hasNoServer) return;
    const beat = pose.beat ?? 0;
    brush(-13, -1, 11, 25, P.stone[1]);
    brush(-13, -1, 1, 25, P.stone[3]);
    for (let floor = 0; floor < 6; floor += 1) {
      const row = floor * 4;
      const isResting = (floor * 3 + beat) % 7 === 0;
      const color = floor % 2 ? P.red[3] : P.green[4];
      brush(-12, row, 9, 3, P.black[1]);
      brush(-11, row + 1, 4, 1, P.stone[2]);
      brush(-6, row + 1, 1, 1, isResting ? P.stone[1] : color);
      brush(-5, row + 1, 1, 1, (floor + beat) % 5 === 0 ? P.blue[2] : P.blue[4]);
    }
  };
  const drawPlug = (brush, x, y) => {
    brush(x, y, 2, 3, P.black[2]);
    brush(x, y - 1, 1, 1, P.gold[3]);
    brush(x + 1, y - 2, 1, 1, P.gold[3]);
  };
  const holdWire = (brush, pose, skin) => {
    if (pose.hasNoWire) return;
    const down = -Math.round(pose.sink ?? 0); // the wire on the ground does not breathe
    const [handX, handY] = pose.right ?? [13, 13];
    drawPlug(brush, handX + 1, handY - 2);
    brush(handX, handY + 2, 1, 21 - handY - 2 + down, P.orange[2]);
    brush(2, 21 + down, handX - 2, 1, P.orange[2]);
    brush(-2, 20 + down, 4, 1, P.orange[2]);
    brush(handX, handY, 2, 2, skin[3]);
  };
  const TELON = {
    skin: T.light,
    cloth: P.stone,
    legs: P.black,
    shoe: P.black,
    tall: 2,
    clothes: wearJacket,
    behind: carryServer,
    hair: (head, skin) => {
      dots(head, [[2, 8], [9, 8]], skin[2]);
      shortHair(head, P.brown);
      head(4, 3, 2, 1, P.brown[1]);
      head(8, 3, 2, 1, P.brown[1]);
    },
    extra: holdWire,
  };

  const BOX_PLACES = [4, 22, 40];
  const BOX = { wide: 14};

  // ==== the place
  const drawBurntRoom = (layer) => {
    layer.rect(0, 0, WIDE, 42, P.blue[0]);
    layer.rect(0, 42, WIDE, TALL, P.stone[1]);
    layer.rect(0, 42, WIDE, 1, P.stone[2]);
  };
  // One box of computers. ledOf(shelf) is the color of its light; melted: 0 to 1, how much of it has run down.
  const drawBox = (layer, index, { ledOf = () => P.red[3], melted = 1, right = 0, puff = 0 } = {}) => {
    const x = BOX_PLACES[index] + right;
    const sag = Math.round(melted * index * 4);
    const top = 13 + sag;
    const tall = 46 - top;
    layer.outlined((part) => part.rect(x - puff, top, BOX.wide + puff * 2, tall, P.black[2]));
    layer.rect(x - puff, top, 2, tall, P.black[3]);
    for (let shelf = 0; shelf < 6; shelf += 1) {
      const y = top + 3 + shelf * 6;
      if (y >= 42) continue;
      layer.rect(x + 3, y, 9, 3, P.black[1]);
      const color = ledOf(shelf, index);
      if (color) layer.dot(x + 4, y + 1, color);
      if (color && melted < 1) layer.dot(x + 6, y + 1, color);
    }
  };
  const redLight = (time, loop) => (shelf, index) => {
    const kind = noiseAt(shelf * 5 + index, 81);
    const isResting = cycle(time, loop, 3 + Math.floor(kind * 7), kind) < 0.35;
    return isResting ? P.red[1] : P.red[3];
  };
  // He holds his wire and shakes his head.
  const drawSorryTelon = (layer, time, loop, pose = {}) => {
    const isLooking = isDuring(time, loop, loop * 0.55, 1.4);
    const sink = swing(time, loop, 2) > 0.4 ? 1 : 0;
    const { x = 76, ...more } = pose;
    drawDoll(layer, TELON, x, GROUND, { isFlipped: true, sink, nod: isLooking ? 0 : 1, eyesClosed: !isLooking, beat: Math.floor(cycle(time, loop, 1) * loop * 2), ...more });
  };

  // ==== 3. three bangs
  // His cabinet stands on the floor beside him. It does not crouch or breathe with him.
  const drawStandingCabinet = (layer, time, loop) => inked(layer, (part) => {
    const beat = Math.floor(cycle(time, loop, 1) * loop * 2);
    const brush = gridBrush(part, 70, GROUND - 26, true);
    carryServer(brush, { beat });
  });
  const BANGS = [0.75, 1.45, 2.15];
  const BANG_X = BOX_PLACES.map((place) => place + BOX.wide / 2);
  const STUMP_TOPS = [29, 33, 31];
  const LID_PLACES = [[22, 47], [38, 49], [56, 46]]; // where the tops come down
  const SPARK_FIRES = [P.white[4], P.gold[4], P.gold[3], P.orange[4], P.orange[3], P.red[3], P.red[2]];
  // Sparks fly out of the box, fall, and lie on the floor until they are cold.
  const drawSparkBurst = (layer, x, top, seconds, seed) => {
    if (seconds <= 0 || seconds >= 1.5) return;
    for (let i = 0; i < 46; i += 1) {
      const end = 0.75 + noiseAt(i, seed + 3) * 0.75;
      if (seconds > end) continue;
      const aside = (noiseAt(i, seed) - 0.5) * 78;
      const up = 14 + noiseAt(i, seed + 1) * 52;
      const placeOf = (moment) => [x + aside * moment, Math.min(46, top - up * moment + 72 * moment * moment)];
      const age = seconds / end;
      const color = SPARK_FIRES[Math.min(6, Math.floor(age * 7.5))];
      const [tailX, tailY] = placeOf(Math.max(0, seconds - 0.05));
      const [headX, headY] = placeOf(seconds);
      layer.dot(Math.round(tailX), Math.round(tailY), P.red[3]);
      const size = age < 0.45 && i % 3 === 0 ? 2 : 1;
      layer.rect(headX, headY, size, size, color);
    }
  };
  // The fire ball of the bang: rough rings, red outside and white inside. It is over at once.
  const drawFireBall = (layer, x, y, share) => {
    if (share <= 0 || share >= 1) return;
    const size = 11 * arch(Math.min(1, 0.25 + share * 0.75));
    const rings = [[1, P.red[3]], [0.78, P.orange[3]], [0.52, P.gold[3]], [0.28, P.white[4]]];
    rings.forEach(([part, color]) => {
      for (let i = 0; i < 7; i += 1) {
        const angle = (i / 7) * TURN + share;
        const far = size * 0.5 * part;
        fillDisc(layer, Math.round(x + Math.cos(angle) * far), Math.round(y + Math.sin(angle) * far * 0.8 - share * 4), Math.round(size * part * (0.45 + noiseAt(i, 84) * 0.25)), color);
      }
    });
  };
  const turnLid = turning(20, 8, [10, 4], (sprite) => {
    sprite.rect(2, 2, 16, 4, P.black[2]);
    sprite.rect(2, 2, 16, 1, P.black[4]);
    sprite.rect(4, 5, 12, 1, P.orange[3]);
  });
  const drawFlyingLid = (layer, index, time) => {
    const share = shareOf(time, BANGS[index], 1.15);
    if (share <= 0) return;
    const from = [BANG_X[index], 12];
    const to = LID_PLACES[index];
    const [x, y] = inArc(from, to, 24, share);
    const rounds = index % 2 ? -1 : 1;
    const angle = share < 1 ? share * TURN * rounds : 0;
    inked(layer, (part) => turnLid(part, x, y, angle));
  };
  // What is left of a box: a rough edge that still glows. heat goes up and down slowly.
  const drawStump = (layer, index, time, loop, sunk) => {
    const left = BOX_PLACES[index];
    const top = mix(13, STUMP_TOPS[index], sunk);
    const roughOf = (column) => Math.round(top + (noiseAt(column, index + 51) * 7 - 2 + Math.abs(column - 6.5) * -0.35) * sunk);
    const heat = swing(time, loop, 2, index * 0.33);
    const columns = Array.from({ length: BOX.wide }, (_, column) => [left + column, roughOf(column), column]);
    inked(layer, (part) => {
      columns.forEach(([x, y]) => part.rect(x, y, 1, 46 - y, P.black[2]));
      part.rect(left - 2, 43, 18, 3, P.black[2]); // it has run down to the floor
    });
    layer.rect(left, 36, 2, 7, P.black[3]);
    layer.rect(left + 3, 38, 9, 3, P.black[1]);
    const isLampOn = index === 1 && cycle(time, loop, 3) < 0.5;
    layer.dot(left + 4, 39, isLampOn ? P.red[3] : P.red[1]);
    columns.forEach(([x, y, column]) => {
      const own = heat + noiseAt(column, index + 71) - 0.5;
      layer.rect(x, y, 1, 1, own > 0.3 ? P.gold[3] : P.orange[3]);
      layer.rect(x, y + 1, 1, 1, own > -0.2 ? P.orange[2] : P.red[3]);
      if (column % 4 === 1) layer.rect(x, y + 2, 1, 3 + Math.round(noiseAt(column, 73) * 4), own > 0 ? P.orange[2] : P.red[2]);
    });
  };
  // It swells like a loaf of bread, and fire shines through the seams.
  const drawSwellingBox = (layer, index, time, loop) => {
    const swelling = shareOf(time, index * 0.35, BANGS[index] - index * 0.35);
    const puff = Math.round(swelling ** 1.3 * 3);
    const shake = swelling > 0.45 ? Math.round(Math.sin(time * 46 + index)) : 0;
    drawBox(layer, index, { ledOf: redLight(time, loop), melted: 0, right: shake, puff });
    const left = BOX_PLACES[index] + shake;
    const glow = swelling > 0.75 ? P.gold[3] : swelling > 0.4 ? P.orange[3] : P.red[3];
    if (swelling > 0.15) layer.rect(left - puff, 15, BOX.wide + puff * 2, 1, glow);
    if (swelling > 0.4) layer.rect(left + 12, 16, 1, Math.round(swelling * 22), glow);
    const lidHop = swelling > 0.6 ? Math.round(Math.abs(Math.sin(time * 30))) : 0;
    inked(layer, (part) => part.rect(left - puff - 1, 11 - lidHop, BOX.wide + puff * 2 + 2, 3, P.black[3]));
  };
  const threeBangs = {
    intro: 4,
    loop: 6,
    make() {
      const { loop } = this;
      const room = stillLayer(drawBurntRoom);
      return (layer, time) => {
        layer.stamp(room);
        BOX_PLACES.forEach((_, index) => {
          const since = time - BANGS[index];
          if (since < 0) drawSwellingBox(layer, index, time, loop);
          else drawStump(layer, index, time, loop, slowDown(clamp(since / 0.35, 0, 1)));
        });
        // ---- smoke from every stump, thin and slow
        BANG_X.forEach((x, index) => {
          const size = 3.2 * smooth(shareOf(time, BANGS[index] + 0.2, 1.2));
          if (size <= 0) return;
          const top = STUMP_TOPS[index];
          drawVeil(layer, risingPuffs([[x, top - 2], [x + 2, top - 10], [x - 1, top - 19], [x + 4, -4]], { time: time + index, loop, rounds: 1, count: 5, size, sway: 1 }), { strength: 0.4 });
        });
        BANGS.forEach((at, index) => {
          const fading = 1 - shareOf(time, at + 0.25, 0.9);
          const isBurning = time > at && fading > 0;
          if (isBurning) drawFire(layer, BANG_X[index], STUMP_TOPS[index] + 2, 13 * fading, time, loop, index * 0.37);
        });
        drawFire(layer, BANG_X[1] - 3, STUMP_TOPS[1] + 1, 4.5 * shareOf(time, 3, 0.6), time, loop, 0.2); // the last small flame
        BANGS.forEach((at, index) => {
          drawFireBall(layer, BANG_X[index], 14, shareOf(time, at, 0.32));
          drawSparkBurst(layer, BANG_X[index], 14, time - at, index * 7 + 11);
          drawFlyingLid(layer, index, time);
        });
        if (time > 3) drawSparks(layer, 30, 30, { time, loop, count: 6, wide: 42, high: 22, rounds: 1 });
        // ---- he ducks at every bang, and looks out from under his arms
        const isDucking = BANGS.some((at) => time > at - 0.12 && time < at + 0.45);
        const isPeeking = time > BANGS[0] && !isDucking && time < 3.3;
        const isWorried = time <= BANGS[0];
        const pose = { eyesClosed: isDucking, nod: isDucking ? 2 : 0, sink: isDucking ? 5 : isPeeking ? 1 : 0, lean: isDucking ? -1 : 0, mouthOpen: isPeeking || (isWorried && time > 0.35) };
        if (isDucking || isPeeking) Object.assign(pose, { left: [1, 1], right: [10, 1], hasNoWire: true });
        const isCalm = time >= 3.3;
        const ownPose = isCalm ? {} : pose;
        drawStandingCabinet(layer, time, loop);
        drawSorryTelon(layer, time, loop, { ...ownPose, hasNoServer: true });
      };
    },
  };

  MOVING_PICTURES['accident-telon-pusk'] = threeBangs;
}
