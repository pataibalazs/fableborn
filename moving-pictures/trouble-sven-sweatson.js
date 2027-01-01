// The evening when the forest beside the sauna has been cut down: there are no logs for the fire any more, and the sauna is closed.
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
  // The walls and the roof of the sauna, seen from outside, as in trouble-pictures.js.
  const drawHutWalls = (part, wall) => {
    part.rect(10, 23, 36, 24, wall[2]);
    [27, 32, 37, 42].forEach((y) => part.rect(10, y, 36, 1, wall[1]));
    part.rect(16, 30, 9, 17, P.black[0]);
    part.rect(32, 29, 8, 7, P.black[0]);
  };
  const drawHutRoof = (part, down = 0) => {
    for (let row = 0; row < 11; row += 1) part.rect(6 + row * 1.5, 22 - row + down, 44 - row * 3, 1, P.roof[row % 3 === 0 ? 1 : 2]);
  };
  // A fir on a grid of its own: the trunk stands on the lowest row, in the middle.
  const drawFirTree = (part, middle, bottom, tall, ramp = P.leaf) => {
    const trunk = Math.max(3, Math.round(tall * 0.16));
    const wood = Math.max(1, Math.round(tall * 0.05));
    part.rect(middle - wood, bottom - trunk, wood * 2 + 1, trunk, P.wood[1]);
    part.rect(middle - wood, bottom - trunk, 1, trunk, P.wood[2]);
    const crown = tall - trunk;
    const tier = Math.max(4, Math.round(crown / 4));
    for (let row = 0; row < crown; row += 1) {
      const inTier = row % tier;
      const half = Math.round(row * 0.16 + inTier * 0.55);
      const y = bottom - tall + row;
      part.rect(middle - half, y, half * 2 + 1, 1, ramp[2]);
      part.rect(middle + 1, y, half, 1, ramp[1]);
      if (inTier === tier - 1) part.rect(middle - half, y, half * 2 + 1, 1, ramp[1]);
      else if (inTier > 0) part.rect(middle - half, y, Math.max(1, Math.round(half * 0.6)), 1, ramp[3]);
    }
  };
  // One of the boards that are nailed across the door of a deal that is over.
  const drawDoorBoard = (part, x, y, wide, tilt = 0) => {
    const half = Math.round(wide / 2);
    [[0, half, 0], [half, wide - half, tilt]].forEach(([right, long, down]) => {
      part.rect(x + right - 2, y + down, long, 3, P.wood[4]);
      part.rect(x + right - 2, y + down + 2, long, 1, P.wood[3]);
    });
    part.rect(x, y + 1, 1, 1, P.black[2]);
    part.rect(x + wide - 5, y + 1 + tilt, 1, 1, P.black[2]);
  };

  const { drawDay, CLOUDY } = LATE_TOOLS;
  const STUMP = { x: 80, foot: 47 }; // the middle of the only stump, and the grass below it
  const BOARDS = [[16, 33], [18, 41]];

  // ==== the place
  const drawWholeHut = (layer) => layer.outlined((part) => {
    drawHutWalls(part, P.wood);
    drawHutRoof(part);
  });
  // The stump of the wood yard, but larger: bark, roots, and the rings on the cut.
  const drawStump = (layer, { x, foot }) => inked(layer, (part) => {
    const { wood } = P;
    const top = foot - 12;
    part.rect(x - 7, top + 2, 14, 10, wood[2]);
    part.rect(x - 7, top + 2, 3, 10, wood[3]);
    part.rect(x + 4, top + 2, 3, 10, wood[1]);
    [[-5, 7, 4], [-2, 6, 3], [0, 9, 3], [2, 6, 4]].forEach(([right, down, tall]) => part.rect(x + right, top + down, 1, tall, wood[1])); // the bark
    part.rect(x - 9, foot - 2, 4, 2, wood[3]); // the roots
    part.rect(x - 8, foot - 3, 2, 1, wood[3]);
    part.rect(x - 2, foot, 4, 1, wood[2]);
    part.rect(x + 5, foot - 2, 4, 2, wood[1]);
    part.rect(x + 6, foot - 3, 2, 1, wood[1]);
    part.rect(x - 7, top + 1, 14, 3, wood[4]); // the cut
    part.rect(x - 5, top, 10, 5, wood[4]);
    part.rect(x - 4, top + 1, 7, 1, wood[3]); // its rings
    part.rect(x - 4, top + 3, 7, 1, wood[3]);
    part.rect(x - 5, top + 2, 1, 1, wood[3]);
    part.rect(x + 3, top + 2, 1, 1, wood[3]);
    part.rect(x - 2, top + 2, 2, 1, wood[2]);
  });
  // The axe of the woodcutters: its blade is in the back of the cut, its handle points up to the right.
  const drawStuckAxe = (layer, { x, foot }) => inked(layer, (part) => {
    const { wood, stone, white } = P;
    const top = foot - 12;
    for (let step = 0; step < 9; step += 1) {
      const isEnd = step > 6;
      part.rect(x + 5 + step, top - 5 - step, 2, 2, isEnd ? wood[3] : wood[4]);
    }
    part.rect(x + 3, top - 6, 4, 4, stone[1]);
    part.rect(x + 2, top - 4, 5, 3, stone[2]);
    part.rect(x + 1, top - 2, 6, 2, stone[2]);
    part.rect(x + 1, top, 6, 1, white[3]); // the sharp edge
  });
  const CLOUDS = [[4, 7, 5], [10, 5, 6], [17, 8, 5], [30, 15, 4], [36, 14, 5], [43, 16, 4]];
  const CLOUD_ROUND = 56; // squares until the clouds are the same again
  const drawClouds = (layer, time, loop) => {
    const moved = cycle(time, loop, 1) * CLOUD_ROUND;
    const puffs = [];
    for (let round = -1; round < 3; round += 1) {
      CLOUDS.forEach(([x, y, radius]) => puffs.push([x + round * CLOUD_ROUND + moved, y, radius]));
    }
    within(layer, 0, 0, WIDE, 41, () => drawVeil(layer, puffs, { color: P.stone[3], strength: 0.5 }));
  };
  // A gust of wind runs over the picture from the left to the right, twice in a loop: 0 (still) to 1.
  const gustAt = (time, loop, x) => {
    const share = cycle(time, loop, 2, -x / 190);
    return share < 0.42 ? Math.sin((share / 0.42) * Math.PI) : 0;
  };
  // Blades of grass that bow in the wind, one after another.
  const GRASS = Array.from({ length: 34 }, (_, i) => ({ x: 1 + i * 2.85 + noiseAt(i, 61) * 2, y: 44 + Math.floor(noiseAt(i, 62) * 7), tall: 2 + Math.floor(noiseAt(i, 60) * 2.4) }));
  const drawGrass = (layer, time, loop) => GRASS.forEach(({ x, y, tall }) => {
    if (x > 9 && x < 47 && y < 49) return; // the house stands there
    const gust = gustAt(time, loop, x);
    const bow = gust * 2.6;
    for (let row = 0; row <= tall; row += 1) {
      const bent = Math.round(bow * (row / tall) ** 1.5);
      layer.dot(Math.round(x) + bent, y + 2 - row, gust > 0.5 && row === tall ? P.grass[4] : P.grass[3]);
    }
  });
  // A few dry leaves fly along with the gust.
  const LEAF_COLORS = [P.orange[3], P.orange[2], P.gold[2], P.brown[3]];
  const drawLeaves = (layer, time, loop, count = 4) => {
    for (let i = 0; i < count; i += 1) {
      const share = cycle(time, loop, 2, -0.1 - noiseAt(i, 63) * 0.16) * 1.9;
      if (share >= 1) continue;
      const from = 46 + noiseAt(i, 64) * 14;
      const x = mix(from, 106, share ** 1.3);
      const high = 8 + noiseAt(i, 65) * 24;
      const y = 47 - Math.abs(Math.sin(share * (4 + noiseAt(i, 66) * 3))) * high;
      const isTurned = Math.sin(share * 30 + i) > 0;
      layer.rect(x, y, isTurned ? 2 : 1, isTurned ? 1 : 2, LEAF_COLORS[i % 4]);
    }
  };
  // Two boards are nailed across the door.
  const drawClosedDoor = (layer) => inked(layer, (part) => {
    drawDoorBoard(part, ...BOARDS[0], 12);
    drawDoorBoard(part, ...BOARDS[1], 12);
  });
  // The lower edge of his towel is blown to the side, like a skirt.
  const flyingTowel = (gust) => (body) => {
    const wide = Math.round(gust * 2.4);
    for (let row = 0; row < 3; row += 1) {
      const reach = Math.min(wide, row + 1);
      if (reach > 0) body(11, 18 + row, reach, 1, row === 1 ? P.red[3] : CREAM[3]);
    }
  };
  // He sighs: his shoulders go up, and down again.
  const drawSighingSven = (layer, time, loop, pose = {}) => {
    const { x = 54, ...more } = pose;
    const sighing = cycle(time, loop, 1) * loop;
    const isUp = sighing > loop * 0.5 && sighing < loop * 0.5 + 0.7;
    const isLow = sighing >= loop * 0.5 + 0.7 && sighing < loop * 0.5 + 1.5;
    const breath = swing(time, loop, 2, 0.1) > 0.5 ? 1 : 0;
    const isLooking = isDuring(time, loop, loop * 0.14, 1.4);
    const sink = isUp ? -1 : isLow ? 1 : breath;
    const gust = gustAt(time, loop, x);
    const wind = more.legs || more.lift ? undefined : flyingTowel(gust);
    drawDoll(layer, SVEN, x, GROUND, { sink, nod: isLooking || isUp ? 0 : 1, eyesClosed: !isLooking, holdBehind: wind, ...more });
    if (isLow) drawVeil(layer, [[x + 7 + (sighing - loop * 0.5 - 0.7) * 6, 33, 1.4]], { strength: 0.5 });
  };
  const drawPlace = (layer, still, time, loop) => {
    layer.stamp(still.day);
    drawClouds(layer, time, loop);
    layer.stamp(still.hut);
    drawGrass(layer, time, loop);
  };
  const places = () => ({ day: stillLayer((layer) => drawDay(layer, CLOUDY)), hut: stillLayer(drawWholeHut) });

  // ==== 1. the picture of today, alive
  const quietWind = {
    intro: 0,
    loop: 8,
    make() {
      const { loop } = this;
      const still = places();
      return (layer, time) => {
        drawPlace(layer, still, time, loop);
        drawClosedDoor(layer);
        drawLeaves(layer, time, loop);
        drawStump(layer, STUMP);
        drawStuckAxe(layer, STUMP);
        drawSighingSven(layer, time, loop);
      };
    },
  };
  const drawWideFir = (part, middle) => {
    const { leaf } = P;
    for (let row = 0; row < 28; row += 1) {
      const inTier = row % 7;
      const half = Math.round(2 + row * 0.27 + inTier * 0.95);
      part.rect(middle - half, row, half * 2, 1, leaf[2]);
      part.rect(middle + 1, row, half - 1, 1, leaf[1]);
      if (inTier === 6) part.rect(middle - half, row, half * 2, 1, leaf[0]);
      else if (inTier > 1) part.rect(middle - half, row, Math.round(half * 0.7), 1, leaf[3]);
    }
  };
  turning(44, 43, [22, 41], (sprite) => {
    const { wood } = P;
    sprite.rect(14, 24, 14, 19, wood[2]);
    sprite.rect(14, 24, 3, 19, wood[3]);
    sprite.rect(25, 24, 3, 19, wood[1]);
    [[18, 31, 4], [21, 35, 5], [23, 30, 3]].forEach(([x, y, tall]) => sprite.rect(x, y, 1, tall, wood[1]));
    drawWideFir(sprite, 21);
  });
  const drawGiantTrunk = (kind) => (part) => {
    const ramp = kind === 0 ? P.brown : P.dirt;
    part.rect(13, 0, 12, 66, ramp[2]);
    part.rect(13, 0, 3, 66, ramp[3]);
    part.rect(22, 0, 3, 66, ramp[1]);
    part.rect(11, 62, 16, 4, ramp[2]);
    for (let i = 0; i < 20; i += 1) part.rect(14 + Math.floor(noiseAt(i, 63 + kind) * 9), 14 + i * 2.5, 1, 3, ramp[i % 3 === 0 ? 3 : 1]);
    for (let row = 0; row < 18; row += 1) {
      const half = 13 + Math.round(Math.sin(row * 1.3 + kind) * 3) + (row < 10 ? 3 : 0);
      part.rect(19 - half, row, half * 2, 1, row % 5 === 4 ? P.leaf[0] : P.leaf[kind === 0 ? 1 : 2]);
      if (row % 4 === 1) part.rect(19 - half + 2, row, 7, 1, P.leaf[kind === 0 ? 2 : 3]);
    }
  };
  [0, 1].map((kind) => turning(38, 66, [19, 64], drawGiantTrunk(kind)));

  // ==== 4. the beaver
  const LITTLE_FIR = { tall: 24 };
  turning(25, 27, [12, 25], (sprite) => drawFirTree(sprite, 12, 26, LITTLE_FIR.tall));

  MOVING_PICTURES['trouble-sven-sweatson'] = quietWind;
}
