// The evening when the big kettle of the bath has burst.
{
  const { chest, headOf, dots, paint } = LOOK_TOOLS;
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

  const KETTLE = { x: 64, y: 27, radius: 13 };
  const KETTLE_FLOOR = 45;
  const STREAM = { x: 60, top: 30, wide: 5, bottom: 44 };

  // ==== the place
  const drawYard = (layer) => {
    drawEveningOutside(layer);
    drawBathHouse(layer);
    layer.rect(0, 33, WIDE, 20, P.plaster[1]);
  };
  // swell: how many squares it has grown; lid: how far the lid has jumped; isOpen: with the hole.
  const drawKettle = (layer, { swell = 0, lid = 0, isOpen = false, right = 0, down = 0, cracks = 0 } = {}) => {
    const x = KETTLE.x + right;
    const y = KETTLE.y + down;
    const radius = KETTLE.radius + swell;
    inked(layer, (part) => {
      [-10, 0, 8].forEach((place) => { // it stands on three short iron legs
        const top = y + 9;
        const foot = place === 0 ? KETTLE_FLOOR + 1 : KETTLE_FLOOR;
        part.rect(x + place, top, 3, foot - top, P.black[2]);
        part.rect(x + place, top, 1, foot - top, P.grey[1]);
        part.rect(x + place - 1, foot - 1, 5, 1, P.black[1]);
      });
      fillDisc(part, x, y, radius, P.orange[1]);
      part.rect(x - 11 - swell, y - 9, 6, 14, P.orange[2]);
      part.rect(x - 9 - swell, y - 8, 1, 9, P.orange[3]);
      part.rect(x - 9, y - 16 - swell - lid, 18, 3, P.orange[2]);
      part.rect(x - 3, y - 20 - swell - lid, 6, 4, P.orange[1]);
    });
    [[-7, 9], [0, 11], [7, 9], [10, -5], [-4, -10], [4, -10]].forEach(([toX, toY]) => layer.dot(x + toX, y + toY, P.orange[3])); // the rivets
    if (isOpen) {
      layer.stamp(KETTLE_HOLE, right, down);
      return;
    }
    CRACKS.slice(0, cracks).forEach(([fromX, fromY, toX, toY]) => layer.line(x + fromX, y + fromY, x + toX, y + toY, P.black[0]));
  };
  const CRACKS = [[0, 2, -5, -3], [0, 2, 5, -4], [0, 2, 4, 7], [0, 2, -4, 8], [-5, -3, -8, -2]];
  const KETTLE_HOLE = stillLayer((layer) => {
    const black = Array.from({ length: 5 }, () => P.black[0]);
    layer.shape([[58, 23], [63, 26], [67, 22], [66, 29], [70, 32], [63, 33], [59, 36], [59, 30], [55, 28]], black);
  });
  // Bright pieces run down in the water that falls.
  const drawStream = (layer, time, { x = STREAM.x, top = STREAM.top, bottom = STREAM.bottom, wide = STREAM.wide } = {}) => {
    const fallen = Math.floor(time * 30);
    layer.rect(x, top, wide, bottom - top, P.blue[4]);
    for (let y = top; y < bottom; y += 1) {
      const row = (y - fallen) % 9;
      const place = (row + 9) % 9;
      const isEdge = place === 0 || place === 1;
      if (place > 2) layer.rect(x + 2, y, Math.max(1, wide - 3), 1, P.white[4]);
      if (isEdge) layer.rect(x + wide - 1, y, 1, 1, P.blue[3]);
    }
  };
  // The water on the ground. wide: from 0 to 1, how far it has run.
  const drawPuddle = (layer, time, loop, share = 1) => {
    if (share <= 0) return;
    const left = mix(60, 38, share);
    const right = mix(66, 97, share);
    const edge = swing(time, loop, 2);
    layer.rect(left, 43, right - left, 6, P.blue[3]);
    layer.rect(left - 2 - edge, 45, 3 + edge, 3, P.blue[3]);
    [[42, 45], [55, 44], [70, 46], [84, 44], [48, 47], [79, 48]].forEach(([x, y], i) => {
      const drift = swing(time, loop, 1 + (i % 2), i * 0.21) * 2.5;
      if (x > left && x + 6 < right) layer.rect(x + drift, y, 6, 1, P.blue[4]);
    });
  };
  // Where the water hits the ground, rings run away and drops jump.
  const drawImpact = (layer, time, loop, strength = 1) => {
    const rounds = loop * 2;
    const ring = cycle(time, loop, rounds);
    const wide = 5 + ring * 12 * strength;
    layer.rect(62 - wide, 45, wide * 2, 1, P.blue[4]);
    layer.rect(58, 43, 9, 2, P.white[4]);
    for (let i = 0; i < 6; i += 1) {
      const share = cycle(time, loop, rounds, i / 6);
      const side = (i - 2.5) * 3.4 * strength;
      const [x, y] = inArc([62, 44], [62 + side, 45], 5 + (i % 2) * 3, share);
      layer.rect(x, y, 1, 1, i % 2 ? P.white[4] : P.blue[4]);
    }
  };
  const drawKettleSteam = (layer, time, loop, size = 4.5) => {
    const puffs = risingPuffs([[67, 22], [71, 15], [76, 9], [84, 5], [94, 0]], { time, loop, rounds: 1, count: 7, size });
    drawVeil(layer, puffs);
  };
  const YARD_STARS = [[24, 5], [52, 9], [88, 11]].map(([x, y]) => [x, y, P.blue[0]]);

  // ==== the baron
  // He shakes his head, and presses his duck, but nobody laughs.
  const drawSadBaron = (layer, time, loop, pose = {}) => {
    const isLooking = isDuring(time, loop, loop * 0.5, 1.3);
    const sink = swing(time, loop, 2) > 0.4 ? 1 : 0;
    const { x = 22, ...more } = pose;
    drawDoll(layer, BARON, x, 48, { sink, nod: isLooking ? 0 : 1, eyesClosed: !isLooking, ...more });
  };
  const drawBrokenKettle = (layer, yard, time, loop) => {
    layer.stamp(yard);
    twinkle(layer, time, loop, YARD_STARS);
    drawLitWindows(layer, time, loop);
    drawKettle(layer, { isOpen: true });
    drawPuddle(layer, time, loop);
    drawStream(layer, time);
    drawImpact(layer, time, loop);
  };

  // ==== 1. the picture of today, alive
  const quietLeak = {
    intro: 0,
    loop: 6,
    make() {
      const { loop } = this;
      const yard = stillLayer(drawYard);
      return (layer, time) => {
        drawBrokenKettle(layer, yard, time, loop);
        drawSadBaron(layer, time, loop);
        drawKettleSteam(layer, time, loop);
      };
    },
  };
  turning(32, 46, [16, 23], (sprite) => {
    [6, 15, 24].forEach((x) => sprite.rect(x, 32, 3, 9, P.black[2]));
    fillDisc(sprite, 16, 23, 13, P.orange[1]);
    sprite.rect(5, 14, 6, 14, P.orange[2]);
    sprite.rect(7, 15, 1, 9, P.orange[3]);
    sprite.rect(7, 7, 18, 3, P.orange[2]);
    sprite.rect(13, 3, 6, 4, P.orange[1]);
  });

  MOVING_PICTURES['accident-baron-bubbles'] = quietLeak;
}
