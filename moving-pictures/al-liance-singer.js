// Supper with Rosa, who sings. Five of her cousins want to live in your town, and they sing, too.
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
  newLayer();

  // ---- the land of the cactuses in pieces: the paper flags and their cord move
  const FLAGS = [P.white[4], P.gold[3], P.blue[3], P.leaf[3], P.orange[3], P.purple[3]];
  const drawLand = (layer, colors) => {
    colors.forEach((color, i) => layer.rect(0, i * 8, WIDE, 40, color));
    [[2, 14, 20], [56, 11, 24], [84, 17, 16]].forEach(([x, top, wide]) => {
      layer.rect(x, top, wide, 40, P.red[2]);
      layer.rect(x, top, wide, 1, P.red[3]);
      layer.rect(x + wide - 4, top, 4, 40, P.red[1]);
      layer.rect(x, top + 6, wide, 1, P.red[1]);
    });
    layer.rect(0, 30, WIDE, 22, P.dirt[4]);
    layer.rect(0, 30, WIDE, 1, P.dirt[3]);
  };
  const LAND = newLayer((layer) => drawLand(layer, [P.pink[2], P.pink[3], P.orange[3], P.gold[3], P.gold[4]]));
  const drawCactus = (layer, x, top) => layer.outlined((part) => {
    part.rect(x, top, 4, 34 - top, P.leaf[2]);
    part.rect(x, top, 1, 34 - top, P.leaf[3]);
    part.rect(x - 4, top + 4, 2, 6, P.leaf[2]);
    part.rect(x - 4, top + 9, 4, 2, P.leaf[2]);
    part.rect(x + 6, top + 2, 2, 7, P.leaf[1]);
    part.rect(x + 4, top + 7, 4, 2, P.leaf[1]);
  });
  const CACTUSES = newLayer((layer) => { drawCactus(layer, 10, 15); drawCactus(layer, 88, 14); });
  const cordAt = (x, sway) => 2 + Math.sin((x / WIDE) * Math.PI) * (4 + sway);
  // until: how far the cord has been pulled from the left, popped(i): how big the flag is, 0-1
  const drawFlags = (layer, time, round, { until = WIDE, popped, wind = 0, cord = P.dirt[1] } = {}) => {
    const sway = wave(time, round) * 0.8 * wind;
    for (let x = 0; x < until; x += 1) layer.dot(x, Math.round(cordAt(x, sway)), cord);
    for (let i = 0; i < 12; i += 1) {
      const x = 2 + i * 8;
      const size = popped ? popped(i) : 1;
      if (size <= 0) continue;
      const y = Math.round(cordAt(x, sway)) + 1;
      const flap = wave(time, round / 2, i * 0.17) * wind;
      const lean = Math.round(flap * 1.1);
      const high = Math.round(4 * size);
      for (let row = 0; row < high; row += 1) layer.rect(x + Math.round((lean * row) / 3), y + row, 5, 1, FLAGS[i % FLAGS.length]);
      if (size >= 1) layer.dot(x + 2 + lean, y + 3, cord);
      if (flap < -0.5) layer.rect(x + Math.round(lean / 2), y + 1, 1, 2, P.white[2]);
    }
  };
  const drawLandLife = (layer, time, round, flags) => {
    layer.stamp(LAND);
    layer.stamp(CACTUSES);
    drawFlags(layer, time, round, flags);
  };

  // ---- Rosa. strum: where her hand is on the strings, -1 to 1; skirt: how far the hem swings out
  const drawGuitar = (brush) => {
    brush(9, 14, 6, 6, P.wood[3]);
    brush(12, 12, 5, 5, P.wood[3]);
    brush(9, 14, 1, 5, P.wood[4]);
    brush(12, 15, 2, 2, P.black[1]);
    [[16, 11], [17, 10], [18, 9], [19, 8]].forEach(([x, y]) => brush(x, y, 2, 2, P.wood[1]));
    brush(20, 6, 3, 3, P.wood[2]);
  };
  const drawFlowerCrown = (head, lift = 0) => {
    [[0, -3, P.red], [3, -4, P.orange], [6, -4, P.pink], [9, -3, P.red]].forEach(([x, y, ramp], i) => {
      const up = i % 2 ? lift : 0;
      head(x, y - up, 3, 3, ramp[3]);
      head(x + 1, y + 1 - up, 1, 1, P.gold[4]);
    });
    [[2, -1], [6, -1], [9, 0]].forEach(([x, y]) => head(x, y, 2, 1, P.leaf[3]));
  };
  const drawRosa = (layer, x, floor, options = {}) => {
    const { isFlipped = true, sink = 0, headX = 0, headY = 0, strum = 0, hair = 0, skirt = 0, hasGuitar = true, hasSkirt = true, hand, otherHand, bloom = 0, ...face } = options;
    const skin = T.tan;
    const side = isFlipped ? -1 : 1;
    inked(layer, (part) => {
      const ground = brushAt(part, x, floor, isFlipped);
      const body = movedBy(ground, 0, sink);
      const head = movedBy(ground, headX, sink + headY);
      ground(3, 23, 3, 1, P.brown[1]);
      ground(7, 23, 3, 1, P.brown[0]);
      LOOK_TOOLS.chest(body, P.white, skin, { left: otherHand ? 'none' : 'down', right: hand || !hasGuitar ? 'none' : 'out', long: 7 });
      body(2, 10, 8, 2, P.white[4]);
      [3, 5, 7, 9].forEach((left) => body(left, 12, 1, 1, P.red[3]));
      const out = Math.round(skirt);
      const bands = [[17, 1, 10, P.pink[3]], [18, 1, 10, P.pink[3]], [19, 0, 12, P.gold[3]], [20, 0, 12, P.pink[3]], [21, 0, 12, P.pink[3]], [22, -1, 14, P.blue[3]]];
      if (hasSkirt) bands.forEach(([y, left, wide, color], i) => { const more = Math.round((out * i) / 5); body(left - more, y - Math.round(more * 0.3), wide + more * 2, 1, color); });
      faceOf(head, skin, { lips: P.red[2], ...face });
      head(1, -1, 10, 3, P.black[2]);
      head(0, 1, 3, 5, P.black[2]);
      const swing = Math.abs(hair) <= 1.2 ? 0 : Math.round(hair);
      [[0, 6, 0], [0, 9, 0.5], [0, 12, 1]].forEach(([left, y, share]) => { const move = Math.round(swing * share); head(left - move, y, 2, 3, P.black[3]); head(left - move, y + 2, 2, 1, P.black[1]); });
      head(-swing, 15, 2, 1, P.red[3]);
      drawFlowerCrown(head, bloom);
      if (!hasGuitar) return;
      drawGuitar(body);
      if (!hand) body(15, 13 + Math.round(strum), 2, 2, skin[3]);
    });
    if (otherHand) drawArm(layer, [Math.round(x) - 5 * side, floor - 12 + sink], otherHand, P.white, skin, 1);
    if (hand) drawArm(layer, [Math.round(x) + 3 * side, floor - 12 + sink], hand, P.white, skin, 1);
  };

  // ---- 1
  const quiet = {
    intro: 0,
    loop: 6,
    make() {
      return (layer, time) => {
        const isStrumming = time < 2.6 || (time > 3.5 && time < 5.5);
        const strum = isStrumming ? wave(time, 0.75) : 0;
        drawLandLife(layer, time, 6);
        drawAl(layer, 30, 46, { eyeX: time > 2.6 && time < 3.5 ? 1 : 0, eyesClosed: isNow(time, 6, [0.5, 4.6]) });
        drawRosa(layer, 66, 46, { strum, eyesClosed: (time > 1 && time < 1.9) || isNow(time, 6, [3.1, 5.6]) });
        drawSupper(layer);
        drawWarmSoup(layer, time, 3);
      };
    },
  };

  // ---- 3: the great skirt
  newLayer((layer) => {
    drawLand(layer, [P.purple[0], P.purple[1], P.purple[2], P.purple[3], P.pink[3]]);
    faded(layer, 0.45, () => layer.rect(0, 11, WIDE, 41, P.purple[0]));
    for (let i = 0; i < 16; i += 1) layer.dot(Math.floor(noiseAt(i, 3) * WIDE), 8 + Math.floor(noiseAt(i, 4) * 9), i % 3 ? P.pink[3] : P.white[4]);
    layer.stamp(CACTUSES);
  });
  Array.from({ length: 22 }, (_, i) => ({ angle: noiseAt(i, 2) * Math.PI * 2, far: 18 + noiseAt(i, 7) * 34, start: 1.9 + noiseAt(i, 9) * 0.5, color: [P.pink[3], P.red[3], P.orange[3], P.white[4]][i % 4] }));
  newLayer((layer) => {
    layer.rect(0, 0, WIDE, 52, P.blue[0]);
    layer.rect(0, 16, WIDE, 14, '#24296b');
    layer.rect(0, 28, WIDE, 24, P.blue[1]);
    for (let i = 0; i < 28; i += 1) layer.dot(Math.floor(noiseAt(i, 3) * WIDE), Math.floor(noiseAt(i, 4) * 26), i % 4 ? P.white[0] : P.white[4]);
    fillDisc(layer, 24, 9, 5, P.plaster[4]);
    fillDisc(layer, 26, 8, 1, P.plaster[3]);
    layer.rect(0, 42, WIDE, 10, P.grass[0]);
    layer.rect(0, 42, WIDE, 1, P.grass[1]);
  });

  MOVING_PICTURES['al-liance-singer'] = quiet;
}
