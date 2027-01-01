// The evening when Telon Pusk fills the kingdom with his thinking computers.
{
  const { chest, headOf, shortHair, dots } = LOOK_TOOLS;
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
  // What does not change is drawn once.
  const stillLayer = (draw) => {
    const still = new PixelLayer(WIDE, TALL);
    draw(still);
    return still;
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
  // The hall of the servers, as in evening-places.js, but its lights and its depth can move.
  const HALL = { centerX: 48, horizon: 19, far: 4, wall: 44, shelves: 11, top: -26 };
  const HALL_CAMERA = cameraAt(HALL.centerX, HALL.horizon);
  const HALL_COLUMNS = Array.from({ length: WIDE }, (_, x) => {
    const away = Math.abs(x + 0.5 - HALL.centerX);
    const depth = HALL.wall / away - 1;
    const size = 1 / (1 + depth);
    const top = HALL.horizon + HALL.top * size;
    const floor = HALL.horizon + LANE_FLOOR * size;
    return { x, depth, top, floor, shelfTall: (floor - top) / HALL.shelves, next: HALL.wall / (away + 1) - 1 };
  }).filter(({ depth }) => depth >= 0 && depth <= HALL.far);
  const HALL_LIGHTS = [P.green[4], P.green[3], P.blue[4], P.green[4], P.red[3]];
  const isLightOn = (place, shelf) => noiseAt(place, shelf + 3) > 0.42;
  const lightColor = (place, shelf) => HALL_LIGHTS[Math.floor(noiseAt(place, shelf) * HALL_LIGHTS.length)];
  // Everything that gives no light. travel: how deep we have flown into it.
  const drawHallCases = (layer, travel = 0) => {
    const rest = (gap) => ((travel % gap) + gap) % gap;
    layer.rect(0, 0, WIDE, TALL, '#0e1430');
    const [, farY] = HALL_CAMERA(0, LANE_FLOOR, HALL.far);
    layer.rect(0, farY, WIDE, TALL, '#262f52');
    for (let i = 0; i < 14; i += 1) {
      const depth = i * 0.3 - rest(0.3);
      const [, y] = HALL_CAMERA(0, LANE_FLOOR, Math.max(depth, -0.2));
      layer.rect(0, y, WIDE, 1, '#1b2240');
    }
    for (let X = -60; X <= 60; X += 15) {
      const [nearX, nearY] = HALL_CAMERA(X, LANE_FLOOR, 0);
      const [farX, endY] = HALL_CAMERA(X, LANE_FLOOR, HALL.far);
      layer.line(nearX, nearY, farX, endY, '#1b2240');
    }
    HALL_COLUMNS.forEach(({ x, depth, top, floor, shelfTall, next }) => {
      const isEdge = Math.floor((next + travel) * 5) !== Math.floor((depth + travel) * 5);
      layer.rect(x, top, 1, floor - top, SERVER_CASE[2]);
      for (let shelf = 0; shelf < HALL.shelves; shelf += 1) layer.rect(x, top + (shelf + 0.5) * shelfTall, 1, Math.max(1, shelfTall * 0.6), SERVER_CASE[0]);
      if (isEdge) layer.rect(x, top, 1, floor - top, SERVER_CASE[3]);
      layer.dot(x, top, SERVER_CASE[4]);
    });
  };
  // lightOf(place, shelf, depth) gives the color of a light, or nothing if it is off.
  const drawHallLights = (layer, lightOf, travel = 0) => HALL_COLUMNS.forEach(({ x, depth, top, shelfTall, next }) => {
    const isEdge = Math.floor((next + travel) * 5) !== Math.floor((depth + travel) * 5);
    if (isEdge) return;
    const place = Math.floor((depth + travel) * 26);
    for (let shelf = 0; shelf < HALL.shelves; shelf += 1) {
      const color = lightOf(place, shelf, depth);
      if (color) layer.dot(x, top + (shelf + 0.5) * shelfTall, color);
    }
  });
  const drawHallLamps = (layer, { travel = 0, color = P.blue[4], isOn = () => true } = {}) => {
    const gap = 0.45;
    const start = ((travel % gap) + gap) % gap;
    for (let i = 0; i < 9; i += 1) {
      const depth = i * gap - start;
      if (depth < 0 || !isOn(depth)) continue;
      const [left, y] = HALL_CAMERA(-14, -30, depth);
      const [right] = HALL_CAMERA(14, -30, depth);
      if (y >= 0 && y < 13) layer.rect(left, y, right - left, 1, color);
    }
  };
  // Most lights are quiet, and every fourth one blinks in its own rhythm.
  const blinkingLight = (time, loop) => (place, shelf) => {
    if (!isLightOn(place, shelf)) return undefined;
    const kind = noiseAt(place * 3 + shelf, 61);
    const rounds = 2 + Math.floor(kind * 24);
    const isResting = kind < 0.5 && cycle(time, loop, rounds, noiseAt(place, shelf + 20)) < 0.4;
    return isResting ? undefined : lightColor(place, shelf);
  };
  // The large screen on two legs that stands beside Telon. Its inner side: x 47-88, y 11-38.
  const drawScreen = (layer) => {
    const x = 45;
    const top = 9;
    layer.outlined((part) => {
      [x + 8, x + 35].forEach((left) => part.rect(left, top + 31, 3, 9, SERVER_CASE[2]));
      [x + 5, x + 32].forEach((left) => part.rect(left, 48, 9, 1, SERVER_CASE[3]));
      part.rect(x, top, 46, 32, SERVER_CASE[3]);
    });
    layer.rect(x, top, 46, 1, SERVER_CASE[4]);
    layer.rect(x + 2, top + 2, 42, 28, '#101a3c');
  };
  // A gauge as in evening-places.js, with the color of what is left. full: 0 to 22.
  const drawBar = (layer, x, y, { rows, ramp, full, isIconDark = false }) => {
    const left = x + 13;
    const color = full > 13 ? ramp : full > 7 ? P.orange : P.red;
    rows.forEach(([from, wide], row) => {
      layer.rect(x + from, y + row, wide, 1, ramp[isIconDark ? 1 : 3]);
      layer.rect(x + from, y + row, 1, 1, ramp[isIconDark ? 2 : 4]);
    });
    layer.rect(left, y + 1, 26, 8, SERVER_CASE[4]);
    layer.rect(left + 1, y + 2, 24, 6, SERVER_CASE[0]);
    if (full >= 1) {
      layer.rect(left + 2, y + 3, full, 4, color[3]);
      layer.rect(left + 2, y + 3, full, 1, color[4]);
    }
    for (let part = 1; part < 4; part += 1) layer.rect(left + part * 6 + 1, y + 6, 1, 2, SERVER_CASE[3]);
  };
  // Small sparks that jump out of a place, share 0 to 1.
  const drawZap = (layer, x, y, share, size = 5, seed = 0) => {
    if (share <= 0 || share >= 1) return;
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6 + noiseAt(i, seed + 31) * 0.12) * TURN;
      const far = 1 + share * size * (0.6 + noiseAt(i, seed + 32) * 0.6);
      const fall = share * share * size * 0.7;
      const color = share < 0.45 ? P.gold[4] : P.orange[3];
      layer.dot(Math.round(x + Math.cos(angle) * far), Math.round(y + Math.sin(angle) * far + fall), color);
    }
  };

  const drawDarkHall = (layer) => drawHallCases(layer);
  const drawStatus = (layer, { power, water, isPowerDark = false, isWaterDark = false }) => {
    drawBar(layer, 48, 14, { rows: FLASH_ROWS, ramp: P.gold, full: power, isIconDark: isPowerDark });
    drawBar(layer, 48, 27, { rows: DROP_ROWS, ramp: P.blue, full: water, isIconDark: isWaterDark });
  };
  const beatOf = (time, loop) => Math.floor(cycle(time, loop, 1) * loop * 3);
  const PLUG = { x: 34, y: 33 }; // the metal end of the wire when he stands at 25

  // He is proud, looks at the numbers, and nods.
  const drawProudTelon = (layer, time, loop, pose = {}) => {
    const { x = 25, ...more } = pose;
    const isBlinking = isDuring(time, loop, 1.7, 0.14) || isDuring(time, loop, loop - 1.2, 0.14);
    const isNodding = isDuring(time, loop, 3.1, 0.4);
    const sink = swing(time, loop, 2) > 0.4 ? 1 : 0;
    drawDoll(layer, TELON, x, 49, { smiling: true, sink, nod: isNodding ? 1 : 0, eyesClosed: isBlinking, beat: beatOf(time, loop), ...more });
  };
  // The lamps on the ceiling get dark one after the other, because there is not enough for all.
  const drawWeakLamps = (layer, time, loop) => drawHallLamps(layer, { isOn: (depth) => cycle(time, loop, 1, -depth * 0.12) > 0.05 });
  const drawFullHall = (layer, hall, time, loop) => {
    layer.stamp(hall);
    drawHallLights(layer, blinkingLight(time, loop));
    drawWeakLamps(layer, time, loop);
    drawGlow(layer, 48, 18, 14, '147, 216, 246', 0.05);
  };
  // Now and then a wave of light runs over the racks into the depth. starts: seconds in the loop.
  const drawLightWave = (layer, time, loop, starts) => starts.forEach((start) => {
    const seconds = cycle(time - start, loop, 1) * loop;
    const front = (seconds / 1.3) * 4.6 - 0.2;
    if (front > 4.4) return;
    drawHallLights(layer, (place, shelf, depth) => {
      const behind = front - depth;
      const wide = 0.16 + depth * 0.14;
      if (behind < 0 || behind > wide * 2) return undefined;
      return behind < wide ? P.white[4] : P.blue[4];
    });
  });
  // Almost empty: the last piece of the bar comes and goes.
  const drawLowStatus = (layer, time, loop) => {
    const power = 3.5 + swing(time, loop, 1);
    const isGulping = isDuring(time, loop, loop * 0.55, 0.9);
    drawStatus(layer, { power: Math.round(power), water: isGulping ? 1 : 2, isWaterDark: isGulping });
    const falling = clamp((cycle(time, loop, 1, -0.55) * loop) / 0.6, 0, 1);
    if (falling < 1) layer.rect(52, mix(37, 40, falling), 1, 1, P.blue[4]);
  };

  // ==== 1. the picture of today, alive
  const hallAtWork = {
    intro: 0,
    loop: 7,
    make() {
      const { loop } = this;
      const hall = stillLayer(drawDarkHall);
      return (layer, time) => {
        drawFullHall(layer, hall, time, loop);
        drawLightWave(layer, time, loop, [1.2]);
        drawScreen(layer);
        drawLowStatus(layer, time, loop);
        drawProudTelon(layer, time, loop);
        [0.6, 4.4].forEach((start, i) => drawZap(layer, PLUG.x, PLUG.y, (cycle(time - start, loop, 1) * loop) / 0.4, 4, i));
      };
    },
  };
  // Five rings of large lamps, like the lines on a globe, so that one sees how it turns.
  const BRAIN_RINGS = [[-0.8, 5], [-0.42, 8], [0, 10], [0.42, 8], [0.8, 5]];
  BRAIN_RINGS.flatMap(([y, count], ring) => Array.from({ length: count }, (_, i) => ({ y, far: Math.sqrt(1 - y * y), turn: (i + (ring % 2) * 0.5) / count, color: HALL_LIGHTS[(i * 2 + ring) % 5] })));

  MOVING_PICTURES['telon-pusk'] = hallAtWork;
}
