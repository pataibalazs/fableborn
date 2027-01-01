// The evening when the stream runs to the fields: the bath has no water any more.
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

  const drawEmptyBath = (layer) => {
    drawBathPlace(layer);
    drawPoolRim(layer);
    drawDryPool(layer);
  };
  // The big duck of the pool, as in trouble-pictures.js.
  const drawPoolDuck = (layer, right = 0, down = 0, { isTipped = false, isBlinking = false } = {}) => {
    const head = isTipped ? 1 : 0;
    inked(layer, (part) => {
      part.rect(66 + right, 42 + down, 8, 5, P.gold[3]);
      part.rect(71 + right + head, 38 + down + head, 5, 5, P.gold[3]);
      part.rect(76 + right + head, 40 + down + head, 2, 2, P.orange[3]);
      part.rect(66 + right, 46 + down, 8, 1, P.gold[2]);
      part.rect(67 + right, 43 + down, 3, 1, P.gold[4]);
      if (!isBlinking) part.rect(73 + right + head, 39 + down + head, 1, 1, OUTLINE);
    });
  };
  // The last of the water. It has little light spots.
  const drawLastWater = (layer, time, loop, share = 1) => {
    const wide = Math.round(26 * share);
    if (wide < 2) return;
    const left = 69 - wide / 2;
    layer.rect(left, 47, wide, 2, P.blue[3]);
    const shine = swing(time, loop, 1) * (wide / 2 - 5);
    layer.rect(68 + shine, 47, 4, 1, P.blue[4]);
    layer.rect(66 - shine * 0.7, 48, 3, 1, P.blue[4]);
  };
  const BATH_STARS = [[24, 5], [52, 9], [70, 3]].map(([x, y]) => [x, y, P.blue[0]]);

  // He sighs and looks into the pool again and again.
  const drawDryBaron = (layer, time, loop, pose = {}) => {
    const sighing = cycle(time, loop, 1) * loop;
    const isUp = sighing > loop * 0.45 && sighing < loop * 0.45 + 0.7;
    const isLow = sighing >= loop * 0.45 + 0.7 && sighing < loop * 0.45 + 1.5;
    const isLooking = isDuring(time, loop, loop * 0.1, 1.5);
    const breath = swing(time, loop, 2) > 0.5 ? 1 : 0;
    const sink = isUp ? -1 : isLow ? 1 : breath;
    const { x = 22, ...more } = pose;
    drawDoll(layer, BARON, x, 48, { sink, nod: isLooking || isUp ? 0 : 1, eyesClosed: !isLooking, ...more });
  };
  // A cloud passes the moon.
  const drawMoonCloud = (layer, time, loop) => within(layer, 0, 0, WIDE, 12, () => {
    const x = cycle(time, loop, 1, 0.3) * 130 - 20;
    faded(layer, 0.8, () => {
      layer.rect(x, 6, 15, 2, P.blue[1]);
      layer.rect(x + 3, 4, 8, 2, P.blue[1]);
      layer.rect(x - 4, 7, 22, 1, P.blue[1]);
    });
  });
  const drawDryEvening = (layer, bath, time, loop) => {
    layer.stamp(bath);
    twinkle(layer, time, loop, BATH_STARS);
    drawMoonCloud(layer, time, loop);
    drawLitWindows(layer, time, loop);
  };

  // ==== 2. the water runs away
  const DRAIN = { start: 0.7, seconds: 1.5 };
  const waterRunsAway = {
    intro: 4.2,
    loop: 6,
    make() {
      const { loop } = this;
      const bath = stillLayer(drawEmptyBath);
      return (layer, time) => {
        const drained = smooth(shareOf(time, DRAIN.start, DRAIN.seconds));
        const steam = 1 - smooth(shareOf(time, 0.8, 1));
        const isDry = drained > 0.9;
        const line = Math.round(mix(45, 52, clamp(drained * 1.5, 0, 1)));
        const floor = mix(55, 51, clamp(drained * 1.4, 0, 1));
        const leaving = shareOf(time, 2.85, 1.2);
        drawDryEvening(layer, bath, time, loop);
        const top = mix(36, 47, drained);
        if (drained < 1) {
          layer.rect(49, top, 47, 52 - top, P.blue[3]);
          layer.rect(49, top, 47, 1, P.blue[4]);
          for (let i = 0; i < 6; i += 1) {
            const drift = swing(time, 2, 1, i * 0.23) * 3;
            const y = top + 3 + i * 2.4;
            if (y < 52) layer.rect(53 + ((i * 17) % 38) + drift, y, 5, 1, P.blue[4]);
          }
          layer.rect(49, 49, 47, 3, drained > 0.6 ? P.white[1] : P.blue[3]);
          layer.rect(96, 35, 4, 17, P.white[2]);
        } else drawLastWater(layer, time, loop, mix(1.5, 1, smooth(shareOf(time, 2.2, 0.8))));
        // ---- the guests stand there, look down, look at each other and go
        const isAmazed = drained > 0.35 && time < 2.85;
        const people = [[GUESTS.blonde, 57, false, 0], [GUESTS.grey, 87, true, 0.35]];
        people.forEach(([look, x, isFlipped, shift]) => {
          const own = clamp(leaving * 1.5 - (isFlipped ? 0 : 0.35), 0, 1);
          if (own >= 1) return;
          const walk = own > 0 ? walkTo(x, 108, own) : { x };
          const bob = swing(time, 2, 1, shift) > 0.2 && drained <= 0 ? 1 : 0;
          const covering = isDry ? { left: [3, 13], right: [7, 14] } : {};
          const mood = { smiling: drained < 0.2, mouthOpen: isAmazed && !isDry, nod: isAmazed ? 2 : 0, lean: isAmazed ? 1 : 0 };
          const bottom = own > 0 ? 52 : line;
          within(layer, 0, 0, WIDE, bottom, () => drawDoll(layer, look, walk.x, floor, { isFlipped, sink: bob, ...mood, ...covering, ...(own > 0 ? walk : {}) }));
          if (drained < 0.55) layer.rect(x - 8, line, 16, 1, P.blue[4]);
        });
        // ---- the duck goes down with the water and sits down hard
        const falls = clamp((drained - 0.15) / 0.75, 0, 1);
        const landed = shareOf(time, DRAIN.start + DRAIN.seconds * 0.78, 0.4);
        const bounce = arch(landed) * 2;
        const float = drained < 0.1 ? Math.round(swing(time, 1.4, 1) * 0.8) : 0;
        drawPoolDuck(layer, 0, Math.round(mix(-4, 0, falls) - bounce) + float, { isTipped: landed > 0.4 && landed < 1 });
        const isWorried = time > 1.1;
        const baron = time < 3.6 ? { nod: 0, sink: 0, lean: isWorried ? 1 : 0, smiling: !isWorried, mouthOpen: isWorried && time < 2.6, eyesClosed: false, isDuckFlat: isDuring(time, 4, 0.3, 0.25) } : {};
        drawDryBaron(layer, time, loop, baron);
        if (steam > 0) drawVeil(layer, risingPuffs([[72, 34], [74, 25], [71, 17], [77, 8]], { time, loop: 3, rounds: 1, count: 5, size: 5 * steam }));
      };
    },
  };

  // ==== 3. seen from above: the last whirl
  const POOL_MIDDLE = { x: 52, y: 27 };
  Array.from({ length: WIDE * TALL }, (_, i) => {
    const right = (i % WIDE) - POOL_MIDDLE.x;
    const down = (Math.floor(i / WIDE) - POOL_MIDDLE.y) * 1.35;
    const far = Math.hypot(right, down);
    return { far, turn: Math.atan2(down, right) / TURN, isInside: i % WIDE >= 8 && i % WIDE < 92 && i >= WIDE * 5 && i < WIDE * 48 };
  });
  const toNumber = (color) => {
    const layer = new PixelLayer(1, 1);
    layer.dot(0, 0, color);
    const { data } = layer.context.getImageData(0, 0, 1, 1);
    return new Uint32Array(data.buffer)[0];
  };
  [P.blue[2], P.blue[3], P.blue[3], P.blue[4], P.blue[3]].map(toNumber);
  toNumber(P.white[3]);
  toNumber(P.blue[1]);
  toNumber(P.blue[3]);
  toNumber(P.blue[4]);
  turning(13, 11, [6, 5], (sprite) => {
    sprite.rect(2, 1, 8, 9, P.gold[3]);
    sprite.rect(1, 2, 10, 7, P.gold[3]);
    sprite.rect(0, 4, 2, 3, P.gold[2]);
    sprite.rect(3, 1, 5, 2, P.gold[2]); // the two wings
    sprite.rect(3, 8, 5, 2, P.gold[2]);
    sprite.rect(4, 4, 4, 2, P.gold[4]);
  });
  turning(10, 7, [3, 3], (sprite) => {
    sprite.rect(1, 0, 5, 7, P.gold[4]);
    sprite.rect(0, 1, 7, 5, P.gold[4]);
    sprite.rect(7, 2, 3, 3, P.orange[3]);
    sprite.dot(4, 1, OUTLINE);
    sprite.dot(4, 5, OUTLINE);
  });

  // ==== 4. one can swim anyway
  const wearGoggles = (head) => {
    head(1, 3, 2, 1, P.black[1]);
    head(4, 3, 3, 3, P.white[4]);
    head(8, 3, 2, 3, P.white[4]);
    head(3, 2, 8, 1, P.black[1]);
    head(5, 4, 1, 1, OUTLINE);
    head(8, 4, 1, 1, OUTLINE);
  };
  const DIVER = { ...GUESTS.grey, hair: (head) => { GUESTS.grey.hair(head); wearGoggles(head); } };
  turning(40, 44, [20, 24], (sprite) => {
    const drawn = stillLayer((layer) => drawDoll(layer, DIVER, 20, 40, { isFlipped: true, left: [0, -5], right: [9, -5] }));
    sprite.stamp(drawn);
  });

  MOVING_PICTURES['trouble-baron-bubbles'] = waterRunsAway;
}
