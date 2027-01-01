// The evening when the river turns the wheel of the mill again, and the computers get nothing.
{
  const { chest, headOf, shortHair, dots } = LOOK_TOOLS;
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
  // The hall of the servers, as in evening-places.js, but its lights and its depth can move.
  const HALL = { centerX: 48, horizon: 19, far: 4, wall: 44, shelves: 11, top: -26 };
  cameraAt(HALL.centerX, HALL.horizon);
  Array.from({ length: WIDE }, (_, x) => {
    const away = Math.abs(x + 0.5 - HALL.centerX);
    const depth = HALL.wall / away - 1;
    const size = 1 / (1 + depth);
    const top = HALL.horizon + HALL.top * size;
    const floor = HALL.horizon + LANE_FLOOR * size;
    return { x, depth, top, floor, shelfTall: (floor - top) / HALL.shelves, next: HALL.wall / (away + 1) - 1 };
  }).filter(({ depth }) => depth >= 0 && depth <= HALL.far);

  const { drawDay } = LATE_TOOLS;
  const WHEEL = { x: 27, y: 32};
  const SPEED = TURN / 6; // one turn takes six seconds
  // The near side of the river runs to the right, so the wheel turns against the clock.
  const turnedBy = (time, from = -100, slow = 1) => { // it needs some time until it is at its full speed
    const running = time - from;
    if (running <= 0) return 0;
    return -SPEED * (running < slow ? (running * running) / (2 * slow) : running - slow / 2);
  };

  // ==== the place
  const drawMillPlace = (layer) => {
    drawDay(layer);
    layer.rect(0, 42, 44, 11, P.blue[2]);
    drawMillHouse(layer);
  };
  const drawMillHouse = (layer) => {
    layer.outlined((part) => {
      part.rect(40, 17, 26, 30, P.plaster[3]);
      part.rect(62, 17, 4, 30, P.plaster[2]);
      for (let row = 0; row < 10; row += 1) part.rect(37 + row * 1.5, 16 - row, 32 - row * 3, 1, P.roof[row % 3 === 0 ? 2 : 3]);
      part.rect(53, 34, 8, 13, P.wood[1]);
      part.rect(47, 22, 6, 6, P.gold[4]);
    });
  };
  const cutOut = (sprite, draw) => {
    sprite.context.globalCompositeOperation = 'destination-out';
    draw();
    sprite.context.globalCompositeOperation = 'source-over';
  };
  const turnPaddles = turning(41, 41, [20, 20], (sprite) => {
    for (let i = 0; i < 12; i += 1) {
      const angle = ((i + 0.5) / 12) * TURN;
      const x = Math.round(20 + Math.cos(angle) * 15);
      const y = Math.round(20 + Math.sin(angle) * 15);
      sprite.rect(x - 1, y - 1, 2, 2, P.wood[3]);
    }
  });
  const turnWheel = turning(33, 33, [16, 16], (sprite) => {
    fillDisc(sprite, 16, 16, 14, P.wood[2]);
    sprite.rect(15, 2, 3, 29, P.wood[4]);
    sprite.rect(2, 15, 29, 3, P.wood[4]);
    sprite.rect(17, 2, 1, 29, P.wood[3]);
    sprite.rect(2, 17, 29, 1, P.wood[3]);
    cutOut(sprite, () => [[9, 9], [23, 9], [9, 23], [23, 23]].forEach(([x, y]) => fillDisc(sprite, x, y, 3, '#000000')));
    fillDisc(sprite, 16, 16, 3, P.stone[3]);
    sprite.rect(15, 15, 2, 2, P.stone[1]);
  });
  const WHEEL_LINE = new PixelLayer(33, 33); // the outline is the same in every position
  fillDisc(WHEEL_LINE, 16, 16, 15, OUTLINE);
  cutOut(WHEEL_LINE, () => fillDisc(WHEEL_LINE, 16, 16, 13, '#000000'));
  const drawWheel = (layer, angle, x = WHEEL.x, y = WHEEL.y) => {
    inked(layer, (part) => turnPaddles(part, x, y, angle));
    layer.stamp(WHEEL_LINE, Math.round(x) - 16, Math.round(y) - 16);
    turnWheel(layer, x, y, angle);
  };
  const drawRiver = (layer, time, loop, from = 42) => {
    for (let i = 0; i < 7; i += 1) {
      const x = cycle(time, loop, 2, i / 7) * 52 - 6;
      const y = 43 + ((i * 4) % 9);
      if (y >= from) within(layer, 0, 0, 44, TALL, () => layer.rect(x, y, 6, 1, i % 3 === 0 ? P.blue[3] : P.blue[4]));
    }
  };
  // The water before the wheel, the foam, and the drops that the paddles lift out of it.
  const drawWheelWater = (layer, time, loop, speed = 1) => {
    layer.rect(0, 46, 44, 6, P.blue[2]);
    drawRiver(layer, time, loop, 46);
    if (speed <= 0) return;
    for (let i = 0; i < 6; i += 1) {
      const share = cycle(time, loop, 6, i / 6);
      const x = 16 + i * 4 + share * 4;
      layer.rect(x, 45 + (i % 2), 3, 1, share < 0.5 ? P.white[4] : P.blue[4]);
    }
    for (let i = 0; i < 7; i += 1) {
      const share = cycle(time, loop, 8, i / 7);
      const from = 36 + (i % 3) * 2;
      const [x, y] = inArc([from, 43 - (i % 4) * 3], [from + 4, 46], 5, share);
      if (share < speed) layer.rect(x, y, 1, i % 2 ? 1 : 2, i % 2 ? P.white[4] : P.blue[4]);
    }
  };
  const drawDayClouds = (layer, time, loop) => [[5, 0], [10, 0.5]].forEach(([y, shift]) => {
    const x = cycle(time, loop, 1, shift) * 124 - 22;
    layer.rect(x, y, 17, 2, P.white[3]);
    layer.rect(x + 4, y - 2, 9, 2, P.white[4]);
    layer.rect(x + 2, y + 2, 11, 1, P.white[2]);
  });
  // The mill works: white dust comes out of its window in small puffs.
  const drawFlourDust = (layer, time, loop) => {
    const puffs = risingPuffs([[51, 24], [55, 21], [60, 15], [66, 9]], { time, loop, rounds: 2, count: 3, size: 2.6 });
    drawVeil(layer, puffs, { color: P.white[4], strength: 0.6 });
  };

  // ==== the miller
  const wearMillerClothes = (body) => {
    body(0, 11, 12, 8, P.white[3]);
    body(9, 11, 3, 8, P.white[2]);
    body(1, 13, 9, 7, P.plaster[3]);
    body(8, 13, 2, 7, P.plaster[2]);
    body(3, 10, 1, 3, P.plaster[3]);
    body(8, 10, 1, 3, P.plaster[2]);
    body(4, 15, 4, 2, P.plaster[2]);
  };
  const carryFlour = (body, pose) => {
    if (pose.hasNoSack || pose.isSackStanding) return;
    body(-8, 5, 10, 12, P.plaster[2]);
    body(-8, 5, 4, 12, P.plaster[3]);
    body(-7, 4, 8, 1, P.plaster[2]);
    body(-4, 2, 5, 3, P.plaster[3]);
    body(-4, 4, 5, 1, P.wood[2]);
    body(-6, 9, 4, 1, P.gold[2]);
    body(-5, 8, 2, 3, P.gold[2]);
  };
  const MILLER = {
    skin: T.light,
    cloth: P.white,
    legs: P.stone,
    shoe: P.black,
    arms: { right: 'down' },
    clothes: wearMillerClothes,
    behind: carryFlour,
    hair: (head) => {
      shortHair(head, P.white);
      dots(head, [[3, 5], [9, 6], [4, 7]], P.white[4]);
    },
    hat: (head) => {
      head(1, -3, 10, 3, P.white[3]);
      head(2, -4, 7, 1, P.white[4]);
      head(8, -3, 3, 3, P.white[2]);
      head(1, 0, 11, 1, P.white[1]);
    },
  };
  // The sack stands on a crate, exactly where it is behind the miller in the last picture.
  const drawWaitingSack = (layer) => inked(layer, (part) => {
    part.rect(86, 40, 10, 7, P.wood[3]);
    part.rect(86, 40, 10, 1, P.wood[4]);
    part.rect(86, 43, 10, 1, P.wood[1]);
    part.rect(90, 41, 1, 6, P.wood[2]);
    const brush = gridBrush(part, 76, GROUND - 24, true);
    carryFlour(brush, {});
  });
  const drawHappyMiller = (layer, time, loop, pose = {}) => {
    const { x = 82, ...more } = pose;
    const sink = swing(time, loop, 2) > 0.4 ? 1 : 0;
    const isBlinking = isDuring(time, loop, 1.3, 0.15) || isDuring(time, loop, 4.6, 0.15);
    const isNodding = isDuring(time, loop, 2.6, 0.4);
    drawDoll(layer, MILLER, x, GROUND, { isFlipped: true, smiling: true, sink, nod: isNodding ? 1 : 0, eyesClosed: isBlinking, ...more });
    const sneezing = cycle(time - 5, loop, 1) * loop; // a little flour falls from his sack
    if (sneezing < 0.9 && !more.hasNoSack && !more.legs) [0, 2, 3].forEach((i) => layer.dot(x + 11 + i, Math.round(36 + sneezing * 11 + i), P.white[4]));
  };

  // ==== 1. the picture of today, alive
  const millAtWork = {
    intro: 0,
    loop: 6,
    make() {
      const { loop } = this;
      const place = stillLayer(drawMillPlace);
      return (layer, time) => {
        layer.stamp(place);
        within(layer, 0, 0, WIDE, 16, () => drawDayClouds(layer, time, loop));
        drawMillHouse(layer);
        drawRiver(layer, time, loop);
        drawWheel(layer, turnedBy(time, 0, 0.0001));
        drawWheelWater(layer, time, loop);
        drawFlourDust(layer, time, loop);
        drawWaitingSack(layer);
        drawHappyMiller(layer, time, loop, { isSackStanding: true });
      };
    },
  };

  // ==== 3. very near: the water comes
  const BIG = { x: 33, y: 57, paddle: 43 };
  Array.from({ length: WIDE * TALL }, (_, i) => {
    const right = (i % WIDE) - BIG.x + 0.5;
    const down = Math.floor(i / WIDE) - BIG.y + 0.5;
    return { far: Math.hypot(right, down), turn: Math.atan2(down, right) / TURN };
  }).map((square, i) => ({ ...square, i })).filter(({ far }) => far <= BIG.paddle + 1);
  const numberOf = (color) => {
    const layer = new PixelLayer(1, 1);
    layer.dot(0, 0, color);
    return new Uint32Array(layer.context.getImageData(0, 0, 1, 1).data.buffer)[0];
  };
  ({ dark: numberOf(P.wood[1]), low: numberOf(P.wood[2]), mid: numberOf(P.wood[3]), light: numberOf(P.wood[4]), line: numberOf(OUTLINE), water: numberOf(P.blue[4]), foam: numberOf(P.white[4]), stone: numberOf(P.stone[3]) });
  (() => {
    const draw = (sprite) => {
      for (let i = 0; i < 24; i += 1) {
        const angle = (i / 24) * TURN;
        const x = Math.round(22 + Math.cos(angle) * 19);
        const y = Math.round(22 + Math.sin(angle) * 19);
        sprite.rect(x - 1, y - 1, 2, 2, i % 2 ? P.stone[4] : P.stone[2]);
      }
    };
    return turning(45, 45, [22, 22], draw);
  })();

  MOVING_PICTURES['trouble-telon-pusk'] = millAtWork;
}
