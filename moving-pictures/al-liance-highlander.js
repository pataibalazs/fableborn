// Supper with Angus from the misty hills, who plays his bagpipe so loudly that trees fall over. He brings wood.
{
  const P = PALETTE;
  const T = SKIN_TONES;
  const WIDE = 96;
  const HIGH = 52;
  // A swing between -1 and 1 that is at the same place again after "seconds".
  const wave = (time, seconds, phase = 0) => {
    const turns = time / seconds + phase;
    return Math.sin(turns * Math.PI * 2);
  };
  // Is it one of these moments right now? They come again in every round.
  const isNow = (time, round, moments, length = 0.14) => {
    const inRound = ((time % round) + round) % round;
    return moments.some((moment) => inRound >= moment && inRound < moment + length);
  };
  const newLayer = (draw) => {
    const layer = new PixelLayer(WIDE, HIGH);
    draw?.(layer);
    return layer;
  };
  const inkPart = newLayer();
  const inkShade = newLayer();
  // The same as layer.outlined(), but quick enough for every frame: the shade of the part is stamped on its four sides.
  const inked = (layer, draw, color = OUTLINE) => {
    inkPart.clear();
    draw(inkPart);
    const { context } = inkShade;
    context.globalCompositeOperation = 'copy';
    context.drawImage(inkPart.canvas, 0, 0);
    context.globalCompositeOperation = 'source-in';
    inkShade.rect(0, 0, WIDE, HIGH, color);
    context.globalCompositeOperation = 'source-over';
    layer.stamp(inkShade, -1, 0);
    layer.stamp(inkShade, 1, 0);
    layer.stamp(inkShade, 0, -1);
    layer.stamp(inkShade, 0, 1);
    layer.stamp(inkPart);
  };
  const faded = (layer, strength, draw) => {
    const { context } = layer;
    const before = context.globalAlpha;
    context.globalAlpha = before * clamp(strength, 0, 1);
    draw(layer);
    context.globalAlpha = before;
  };
  newLayer();
  // A brush on the grid of a person: x 0-11 is the body, y 0 the top of the head, y 24 the floor.
  const brushAt = (layer, x, floor, isFlipped = false) => {
    const left = Math.round(x) - 6;
    const top = Math.round(floor) - 24;
    return gridBrush(layer, left, top, isFlipped);
  };
  // The same brush, moved by some squares of the grid.
  const movedBy = (brush, moveX, moveY) => {
    const wholeX = Math.round(moveX);
    const wholeY = Math.round(moveY);
    return (x, y, width, height, color) => brush(x + wholeX, y + wholeY, width, height, color);
  };
  // eyeX: where the eyes look, mouth: smile | grin | flat | open | big | sad | none
  const faceOf = (brush, skin, { eyesClosed = false, eyeX = 0, eyeY = 0, isWide = false, mouth = 'smile', lips, chin = 6 } = {}) => {
    const lip = lips ?? skin[1];
    brush(2, 1, 8, 7, skin[3]);
    brush(2, 1, 1, 7, skin[2]);
    brush(6 - chin / 2, 8, chin, 1, skin[3]);
    brush(6 - chin / 2, 8, 1, 1, skin[2]);
    [5, 8].forEach((x) => {
      if (eyesClosed) brush(x, 5, 1, 1, skin[1]);
      else if (isWide) { brush(x - 1, 3, 2, 3, P.white[4]); brush(x + Math.min(eyeX, 0), 4 + eyeY, 1, 2, OUTLINE); }
      else brush(x + eyeX, 4 + eyeY, 1, 2, OUTLINE);
    });
    if (mouth === 'smile') { brush(6, 8, 2, 1, lip); brush(5, 7, 1, 1, skin[1]); brush(8, 7, 1, 1, skin[1]); }
    if (mouth === 'grin') { brush(5, 7, 4, 1, P.white[4]); brush(5, 8, 4, 1, lip); brush(4, 6, 1, 1, lip); brush(9, 6, 1, 1, lip); }
    if (mouth === 'flat') brush(6, 7, 2, 1, lip);
    if (mouth === 'open') brush(6, 7, 2, 2, '#7a1f2e');
    if (mouth === 'big') brush(5, 6, 4, 3, '#7a1f2e');
    if (mouth === 'sad') { brush(6, 7, 2, 1, lip); brush(5, 8, 1, 1, skin[1]); brush(8, 8, 1, 1, skin[1]); }
  };
  const legsOn = (brush, legs, ramp, shoe = P.black) => {
    const rows = TROUSER_ROWS[legs];
    const colors = { P: ramp[3], p: ramp[2], K: shoe[1], k: shoe[0] };
    LOOK_TOOLS.paint(brush, rows, colors, 0, 24 - rows.length);
  };
  // An arm with a sleeve and a hand, from the shoulder to any place. "bend" is how far the elbow hangs down.
  const drawArm = (layer, from, to, sleeve, skin, bend = 2) => {
    const [fromX, fromY] = from;
    const [toX, toY] = to;
    const steps = 7;
    const places = Array.from({ length: steps }, (_, i) => {
      const share = i / (steps - 1);
      const sag = 4 * share * (1 - share) * bend;
      return [Math.round(fromX + (toX - fromX) * share), Math.round(fromY + (toY - fromY) * share + sag)];
    });
    places.forEach(([x, y], i) => { if (i > 0) { layer.rect(x - 1, y, 4, 2, OUTLINE); layer.rect(x, y - 1, 2, 4, OUTLINE); } });
    places.forEach(([x, y], i) => {
      const isHand = i >= steps - 1;
      layer.rect(x, y, 2, 2, isHand ? skin[3] : sleeve[3]);
      if (!isHand) layer.rect(x, y + 1, 2, 1, sleeve[2]);
    });
  };
  // Al Liance as he sits at supper: a feather from every country on his hat, a sash, and one hand on the table.
  const AL_FEATHERS = [[2, -7, P.red], [4, -6, P.gold], [6, -7, P.blue], [8, -6, P.pink]];
  // "hand" and "otherHand" are places in the picture; without them the arms rest. "sway" bends the feathers.
  const drawAl = (layer, x, floor, options = {}) => {
    const { isFlipped = false, sink = 0, headX = 0, headY = 0, hand, otherHand, sway = 0, lift = 0, feathers = AL_FEATHERS, legs = 'stand', hasHat = true, bend = 2, ...face } = options;
    const skin = T.tan;
    const side = isFlipped ? -1 : 1;
    inked(layer, (part) => {
      const ground = brushAt(part, x, floor, isFlipped);
      const body = movedBy(ground, 0, sink);
      const head = movedBy(ground, headX, sink + headY);
      legsOn(ground, legs, P.brown);
      LOOK_TOOLS.chest(body, P.green, skin, { left: otherHand ? 'none' : 'down', right: hand ? 'none' : 'out' });
      for (let step = 0; step < 7; step += 1) body(2 + step, 10 + step, 3, 1, P.gold[3]);
      body(8, 16, 2, 2, P.gold[3]);
      if (!hand) { body(14, 12, 3, 3, skin[3]); body(14, 14, 3, 1, skin[2]); }
      faceOf(head, skin, face);
      LOOK_TOOLS.shortHair(head, P.black);
      if (!hasHat) return;
      const hat = movedBy(head, 0, -lift);
      feathers.forEach(([left, top, ramp], i) => {
        const isPushed = Math.abs(sway) > 1.5; // a hat stands still, until something really shakes it
        const lean = isPushed ? Math.round(sway * (i % 2 ? 0.8 : 1.2)) : 0;
        hat(left, top + 3, 2, 3, ramp[3]);
        hat(left + lean, top, 2, 3, ramp[3]);
      });
      hat(1, -2, 10, 2, P.green[3]);
    });
    const shoulderY = floor - 24 + 12 + sink;
    if (otherHand) drawArm(layer, [x - 5 * side, shoulderY], otherHand, P.green, skin, bend);
    if (hand) drawArm(layer, [x + 3 * side, shoulderY], hand, P.green, skin, bend);
  };
  const PLATES_X = [14, 38, 62];
  const PLATE_Y = 36;
  // The long table with its cloth of wood, without the plates.
  const TABLE = newLayer((layer) => layer.outlined((part) => {
    part.rect(4, 40, 88, 3, P.wood[4]);
    part.rect(8, 43, 80, 9, P.wood[2]);
  }));
  // A plate of soup, which stands still; full: 0-1.
  const drawPlate = (layer, x, y, { full = 1, soup = P.orange } = {}) => {
    const left = Math.round(x);
    const top = Math.round(y);
    inked(layer, (part) => {
      part.rect(left, top, 11, 2, P.white[4]);
      part.rect(left + 1, top + 2, 9, 2, P.white[2]);
    });
    const wide = Math.round(9 * full);
    layer.rect(left + 1, top, 9, 1, P.white[1]);
    layer.rect(left + 1 + Math.floor((9 - wide) / 2), top, wide, 1, soup[3]);
  };
  // The table with three plates of soup. Nothing on it moves.
  const drawSupper = (layer, options = {}) => {
    layer.stamp(TABLE);
    PLATES_X.forEach((x) => drawPlate(layer, x, PLATE_Y, options));
  };
  // Steam over all three plates; the third one stays low, so that it is never in front of a face.
  const drawWarmSoup = (layer, time, round, color = P.white[4]) => PLATES_X.forEach((x, i) => drawSteam(layer, x + 5, 34, time + i * 0.7, round, { color, high: i === 2 ? 3 : 9 }));
  // Thin steam over a plate: a few squares that climb and bend.
  const drawSteam = (layer, x, y, time, round, { high = 9, color = P.white[4], strength = 0.55 } = {}) => {
    for (let i = 0; i < 3; i += 1) {
      const share = (((time / round + i / 3) % 1) + 1) % 1;
      const sway = Math.sin(share * 7 + i * 2) * 1.6;
      const left = x + (i - 1) * 3 + sway;
      faded(layer, arch(share) * strength, () => layer.rect(left, y - share * high, 1, 2, color));
    }
  };

  // ---- the hills in pieces: only the mist drifts
  const HILLS = newLayer((layer) => {
    [P.blue[1], P.stone[2], P.stone[3], P.stone[4], P.stone[4]].forEach((color, i) => layer.rect(0, i * 8, WIDE, 40, color));
    layer.shape([[0, 26], [20, 8], [44, 30], [0, 40]], [P.leaf[0], P.leaf[0], P.leaf[1], P.leaf[1], P.leaf[2]]);
    layer.shape([[34, 34], [66, 10], [96, 26], [96, 44], [34, 44]], [P.leaf[0], P.leaf[1], P.leaf[1], P.leaf[2], P.leaf[2]]);
  });
  const SMALL_TREES = [[6, 24], [13, 20], [27, 22], [58, 24], [66, 20], [74, 22], [84, 27]];
  const MIST = [[0, 17, 40], [38, 15, 58], [10, 28, 70]];
  const drawSmallTree = (layer, x, y, sway) => {
    const lean = Math.round(sway);
    layer.rect(x + lean, y, 1, 2, P.leaf[0]);
    layer.rect(x, y + 2, 1, 5, P.leaf[0]);
    layer.rect(x - 1 + lean, y + 2, 3, 2, P.grass[0]);
    layer.rect(x - 2, y + 4, 5, 2, P.grass[0]);
  };
  const drawHillLife = (layer, time, round) => {
    layer.stamp(HILLS);
    SMALL_TREES.forEach(([x, y]) => drawSmallTree(layer, x, y, 0));
    MIST.forEach(([x, y, wide], i) => {
      const drift = wave(time, round, i * 0.31) * 7;
      layer.rect(x + drift - 3, y, wide + 3, 1, P.white[1]);
      layer.rect(x + drift * 1.6 + 12, y + 1, wide / 3, 1, P.white[1]);
    });
    layer.rect(0, 31, WIDE, 3, P.stone[4]);
    layer.rect(0, 34, WIDE, 18, P.grass[0]);
  };

  // ---- Angus and his bagpipe
  // swell: how much bigger than usual the bag is, in squares; lean: how the pipes swing
  const drawPipes = (brush, swell = 0, lean = 0) => {
    const more = Math.round(swell);
    [[12, 0, 9], [15, -2, 10], [18, 1, 7]].forEach(([x, y, high]) => {
      const top = y - more;
      const half = Math.ceil(high / 2);
      const shift = Math.round(lean);
      brush(x, top + half, 1, high - half, P.wood[3]);
      brush(x + shift, top, 1, half, P.wood[3]);
      brush(x - 1 + shift, top, 3, 1, P.white[4]);
    });
    if (more < 2) {
      brush(12, 9 - more, 8 + more, 6 + more, P.purple[2]);
      brush(13, 8 - more, 6 + more, 1, P.purple[3]);
    } else {
      const radius = 3 + more;
      for (let row = -radius; row <= radius; row += 1) {
        const half = Math.round(Math.sqrt(radius * radius + 1 - row * row));
        const y = 15 - radius + row;
        brush(16 - half, y, half * 2 + 1, 1, P.purple[2]);
        if (row < radius * 0.3) brush(16 + Math.round(half * 0.2), y, Math.max(1, Math.round(half * 0.45)), 1, P.purple[3]);
      }
      for (let i = -1; i <= 1; i += 1) brush(16 + i * Math.round(radius * 0.6), 15 - radius * 2 + 2, 1, radius * 2 - 3, P.green[2]);
    }
    brush(17, 15, 1, 5, P.wood[3]);
  };
  const drawAngus = (layer, x, floor, options = {}) => {
    const { isFlipped = true, legs = 'stand', sink = 0, headX = 0, headY = 0, swell = 0, lean = 0, hatUp = 0, hasHat = true, hasPipes = true, isBlowing = false, kilt = 0, ...face } = options;
    const skin = T.light;
    inked(layer, (part) => {
      const ground = brushAt(part, x, floor, isFlipped);
      const body = movedBy(ground, 0, sink);
      const head = movedBy(ground, headX, sink + headY);
      const isApart = legs === 'stride' || legs === 'reach';
      [[isApart ? 1 : 3, 3], [isApart ? 9 : 7, 2]].forEach(([left, tone]) => {
        ground(left, 18, 2, 2, skin[tone]);
        ground(left, 20, 2, 3, P.white[tone]);
        ground(left, 20, 2, 1, P.red[3]);
        ground(left, 23, 3, 1, P.black[1]);
      });
      LOOK_TOOLS.chest(body, P.white, skin, { long: 5 });
      body(1 - kilt, 14, 10 + kilt * 2, 4, P.red[2]);
      body(1 - kilt, 15, 10 + kilt * 2, 1, P.green[2]);
      [3, 6, 9].forEach((left) => body(left, 14, 1, 4, P.green[2]));
      body(1, 14, 10, 1, P.wood[1]);
      body(5, 15, 3, 3, P.plaster[3]);
      for (let step = 0; step < 5; step += 1) body(2 + step, 10 + step, 2, 1, P.red[2]);
      faceOf(head, skin, { ...face, mouth: 'none' });
      head(10, 5, 1, 2, skin[3]);
      head(10, 6, 1, 1, skin[2]);
      LOOK_TOOLS.shortHair(head, P.orange);
      LOOK_TOOLS.fullBeard(head, { mouthOpen: face.mouth === 'open', smiling: face.mouth !== 'flat' && !isBlowing }, P.orange, 3);
      if (isBlowing) { head(8, 5, 3, 3, skin[4]); head(9, 7, 1, 1, P.red[3]); head(10, 7, 3, 1, P.wood[3]); }
      if (hasHat) {
        const hat = movedBy(head, 0, -hatUp);
        hat(0, -3, 12, 3, P.green[1]);
        hat(1, -4, 9, 1, P.green[2]);
        hat(4, -6, 3, 2, P.red[3]);
      }
      if (hasPipes) drawPipes(body, swell, lean);
    });
  };

  // ---- 1
  const quiet = {
    intro: 0,
    loop: 6,
    make() {
      return (layer, time) => {
        drawHillLife(layer, time, 6);
        drawAl(layer, 30, 46, { eyeX: time > 3.1 && time < 4.9 ? 1 : 0, eyesClosed: isNow(time, 6, [0.8, 5.2]) });
        drawAngus(layer, 66, 46, { eyesClosed: isNow(time, 6, [2.2, 2.45, 4.6], 0.12) });
        drawSupper(layer);
        drawWarmSoup(layer, time, 3);
      };
    },
  };

  // ---- 2: first there is only fog and music
  Array.from({ length: 17 }, (_, i) => ({ y: i * 2, side: i % 2 ? 1 : -1, delay: noiseAt(i, 31) * 0.5, color: [P.stone[4], P.white[1], '#c9c5d2'][Math.floor(noiseAt(i, 8) * 3)] }));
  newLayer((layer) => {
    layer.rect(0, 0, WIDE, HIGH, P.blue[0]);
    layer.rect(0, 16, WIDE, 20, '#24296b');
    layer.rect(0, 28, WIDE, 24, P.blue[1]);
    for (let i = 0; i < 22; i += 1) layer.dot(Math.floor(noiseAt(i, 3) * WIDE), Math.floor(noiseAt(i, 4) * 24), i % 4 ? P.white[0] : P.white[4]);
    fillDisc(layer, 73, 15, 13, '#39408a');
    fillDisc(layer, 73, 15, 11, P.plaster[4]);
    [[69, 11, 2], [77, 9, 1], [79, 18, 2]].forEach(([x, y, radius]) => fillDisc(layer, x, y, radius, P.plaster[3]));
    for (let x = 30; x < WIDE; x += 1) {
      const top = 25 + Math.round(((x - 73) / 15) ** 2);
      layer.rect(x, top, 1, 30, P.black[0]);
    }
    const house = (x, floor, wide, tall) => layer.outlined((part) => {
      part.rect(x, floor - tall, wide, tall, P.stone[1]);
      part.rect(x + wide - 2, floor - tall, 2, tall, P.stone[0]);
      for (let row = 0; row < 5; row += 1) part.rect(x - 2 + row, floor - tall - row, wide + 4 - row * 2, 1, row % 2 ? P.roof[1] : P.roof[0]);
    });
    house(38, 52, 17, 14);
    house(59, 52, 17, 12);
    house(81, 52, 14, 13);
    layer.outlined((part) => { // the wall of the castle with the window of the king
      for (let y = 0; y < 52; y += 4) {
        for (let x = -4; x < 35; x += 8) {
          const left = x + ((y / 4) % 2 ? 4 : 0);
          part.rect(left, y, 8, 4, P.stone[1]);
          part.rect(left, y, 7, 3, noiseAt(x, y) > 0.6 ? P.stone[2] : '#655a7c');
        }
      }
      part.context.clearRect(35, 0, 61, 52);
      part.rect(5, 8, 25, 33, P.wood[3]);
      part.rect(3, 41, 29, 3, P.stone[3]);
    });
    layer.rect(7, 10, 21, 31, P.warm[1]);
    layer.rect(7, 10, 21, 1, P.warm[0]);
  });
  newLayer();

  MOVING_PICTURES['al-liance-highlander'] = quiet;
}
