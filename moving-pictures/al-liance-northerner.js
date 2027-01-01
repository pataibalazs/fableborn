// Supper with Aino from the far north, who talks very little. She brings the sharpest axe of the world.
{
  const P = PALETTE;
  const T = SKIN_TONES;
  const WIDE = 96;
  const HIGH = 52;
  // A share between 0 and 1 of the way from one moment to another.
  const partOf = (time, from, to) => clamp((time - from) / (to - from), 0, 1);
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

  // ---- the north in pieces: only the stars and the smoke move
  const FIRS = [[4, 12], [13, 17], [84, 13], [92, 18]];
  const drawFir = (layer, x, top) => layer.outlined((part) => {
    part.rect(x, 29, 1, 4, P.wood[1]);
    for (let row = 0; row < 3; row += 1) {
      const y = top + row * 6;
      const half = 2 + row;
      if (y > 27) continue;
      part.rect(x - half + 1, y, half * 2 - 1, 3, P.leaf[1]);
      part.rect(x - half, y + 3, half * 2 + 1, 2, P.leaf[1]);
      part.rect(x - half + 1, y, half * 2 - 1, 1, P.white[4]);
    }
  });
  const SKY = newLayer((layer) => [P.blue[0], P.blue[0], P.blue[0], P.blue[1], P.blue[1]].forEach((color, i) => layer.rect(0, i * 8, WIDE, 40, color)));
  const SNOW_LAND = newLayer((layer) => {
    layer.rect(0, 28, WIDE, 24, P.white[3]);
    layer.rect(0, 28, WIDE, 1, P.white[4]);
    FIRS.forEach(([x, top]) => drawFir(layer, x, top));
    layer.outlined((part) => {
      part.rect(41, 20, 16, 12, P.wood[2]);
      [23, 26, 29].forEach((y) => part.rect(41, y, 16, 1, P.wood[1]));
      part.rect(39, 17, 20, 3, P.white[4]);
      part.rect(41, 15, 16, 2, P.white[4]);
      part.rect(51, 10, 3, 5, P.wood[1]);
      part.rect(44, 23, 4, 4, P.gold[4]);
    });
  });
  const STARS = [[6, 3], [22, 17], [40, 2], [57, 19], [73, 3], [90, 15]];
  const drawNorthLife = (layer, time, round) => {
    layer.stamp(SKY);
    STARS.forEach(([x, y], i) => {
      const isDim = isNow(time, round, [noiseAt(i, 2) * round, noiseAt(i, 3) * round], 0.3);
      layer.dot(x, y, isDim ? P.white[1] : P.white[4]);
    });
    layer.stamp(SNOW_LAND);
    for (let i = 0; i < 3; i += 1) { // the smoke of the hut
      const share = (((time * 2) / round + i / 3) % 1);
      const x = 53 + Math.round(Math.sin(share * 6) * 1.4);
      faded(layer, share > 0.75 ? (1 - share) * 4 : 1, () => layer.rect(x, 8 - Math.round(share * 8), 2, 1, P.white[3]));
    }
  };
  const drawBreath = (layer, x, y, share, way = -1) => {
    if (share <= 0 || share >= 1) return;
    faded(layer, (1 - share) * 0.8, () => {
      layer.rect(x + way * share * 5, y - share * 3, 2, 1, P.white[4]);
      layer.rect(x + way * (1 + share * 6), y - 1 - share * 3, 2, 2, P.white[4]);
    });
  };

  // ---- the reindeer and Aino. run: how many steps it has made
  const drawReindeer = (layer, x, floor, { isFlipped = true, run = null, headY = 0, headX = 0, eyesClosed = false, ear = 0, isCentred = false, snow = 0 } = {}) => inked(layer, (part) => {
    const brush = movedBy(brushAt(part, x, floor, isFlipped), isCentred ? -13 : 0, 0);
    const jump = run === null ? 0 : Math.round(Math.max(0, Math.sin(run * Math.PI * 2)) * 1);
    const body = movedBy(brush, 0, -jump);
    const head = movedBy(body, Math.round(headX), Math.round(headY));
    [[14, 0], [17, 0.5], [20, 0.25], [23, 0.75]].forEach(([left, phase], i) => {
      const swing = run === null ? 0 : Math.round(Math.sin((run + phase) * Math.PI * 2) * 2);
      const lift = run === null ? 0 : Math.round(Math.max(0, Math.cos((run + phase) * Math.PI * 2)) * 2);
      brush(left + Math.round(swing / 2), 17 - jump, 2, 3, P.brown[i % 2 ? 2 : 3]);
      brush(left + swing, 20 - lift, 2, 3, P.brown[i % 2 ? 2 : 3]);
      brush(left + swing, 23 - lift, 2, 1, P.black[2]);
    });
    body(13, 11, 12, 6, P.brown[3]);
    body(14, 10, 10, 1, P.brown[4]);
    body(13, 16, 12, 1, P.plaster[3]);
    body(20, 5 + Math.max(0, Math.round(headY)), 5, 8 - Math.max(0, Math.round(headY)), P.brown[3]);
    body(20, 8, 5, 4, P.plaster[4]);
    head(20, 1, 6, 5, P.brown[3]);
    head(24, 3, 2, 3, P.brown[4]);
    head(26, 3, 1, 2, P.red[3]);
    head(18, 2 - ear, 2, 2, P.brown[2]);
    if (!eyesClosed) head(24, 2, 1, 1, OUTLINE);
    [[20, -5], [24, -5]].forEach(([left, y]) => {
      head(left, y, 1, 6, P.wood[3]);
      head(left - 2, y + 1, 2, 1, P.wood[3]);
      head(left - 2, y - 1, 1, 2, P.wood[3]);
      head(left + 1, y + 3, 2, 1, P.wood[3]);
      if (snow > 0) head(left - 2, y - Math.round(snow), 5, Math.round(snow) + 1, P.white[4]);
    });
    body(14, 9, 6, 5, P.red[2]);
    body(14, 11, 6, 1, P.gold[3]);
  });
  const drawAino = (layer, x, floor, options = {}) => {
    const { isFlipped = true, legs = 'stand', sink = 0, headX = 0, headY = 0, hand, otherHand, bobble = 0, snow = 0, ...face } = options;
    const skin = T.light;
    const side = isFlipped ? -1 : 1;
    inked(layer, (part) => {
      const ground = brushAt(part, x, floor, isFlipped);
      const body = movedBy(ground, 0, sink);
      const head = movedBy(ground, headX, sink + headY);
      legsOn(ground, legs, P.dirt, P.brown);
      LOOK_TOOLS.chest(body, P.blue, skin, { left: otherHand ? 'none' : 'down', right: hand ? 'none' : 'down' });
      body(1, 17, 10, 4, P.blue[3]);
      body(8, 17, 3, 4, P.blue[2]);
      [10, 19].forEach((y) => { body(1, y, 10, 1, P.red[3]); body(1, y + 1, 10, 1, P.gold[3]); });
      body(2, 16, 8, 1, P.dirt[3]);
      body(4, 8, 5, 3, skin[2]);
      faceOf(head, skin, face);
      head(0, 1, 3, 11, P.gold[3]);
      head(10, 2, 2, 9, P.gold[2]);
      head(0, 9, 2, 1, P.red[3]);
      head(10, 8, 2, 1, P.red[3]);
      head(0, -2, 12, 4, P.red[3]);
      head(1, -4, 10, 2, P.red[3]);
      head(4 - Math.round(bobble), -7, 4, 3, P.white[4]);
      head(0, 0, 12, 2, P.white[4]);
      [2, 5, 8, 10].forEach((left) => head(left, -2, 1, 1, P.gold[4]));
      head(0, 2, 2, 4, P.red[2]);
      if (snow > 0) { head(1, -4 - Math.round(snow), 10, Math.round(snow) + 1, P.white[4]); head(3, -5 - Math.round(snow), 6, 1, P.white[4]); }
    });
    if (otherHand) drawArm(layer, [Math.round(x) - 4 * side, floor - 12 + sink], otherHand, P.blue, skin, 1);
    if (hand) drawArm(layer, [Math.round(x) + 3 * side, floor - 12 + sink], hand, P.blue, skin, 1);
  };

  // ---- 1
  const quiet = {
    intro: 0,
    loop: 8,
    make() {
      return (layer, time) => {
        drawNorthLife(layer, time, 8);
        drawAl(layer, 30, 46, { eyesClosed: isNow(time, 8, [1.2, 4.1, 6.9]) });
        drawReindeer(layer, 74, 46, { ear: isNow(time, 8, [0.8, 1, 5], 0.16) ? 1 : 0, eyesClosed: isNow(time, 8, [3.3, 7.1], 0.2) });
        drawAino(layer, 74, 46, { eyesClosed: isNow(time, 8, [1.9, 5.4], 0.25) });
        drawBreath(layer, 52, 27, partOf(time, 2.8, 4));
        drawBreath(layer, 52, 27, partOf(time, 6.6, 7.8));
        drawSupper(layer);
        drawWarmSoup(layer, time, 4);
      };
    },
  };
  Array.from({ length: 110 }, (_, i) => Math.sin(i * 0.5) * 2 + Math.sin(i * 0.21 + 1) * 3 + noiseAt(i, 41) * 1.5);

  MOVING_PICTURES['al-liance-northerner'] = quiet;
}
