// Supper with Captain Bence, the hussar. He won a horse race, and the horse got half of the gold.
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
  // The value at a moment between keyframes [[second, value], ...]; softly from one to the next.
  const track = (time, keys, ease = smooth) => {
    const next = keys.findIndex(([second]) => second > time);
    if (next === -1) return keys[keys.length - 1][1];
    if (next === 0) return keys[0][1];
    const [from, start] = keys[next - 1];
    const [to, end] = keys[next];
    const share = ease((time - from) / (to - from));
    return start + (end - start) * share;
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

  // ---- the great plain in pieces: the well, the grass and the horse move
  const PLAIN = newLayer((layer) => {
    [P.red[1], P.red[2], P.orange[2], P.orange[3], P.gold[3]].forEach((color, i) => layer.rect(0, i * 8, WIDE, 40, color));
    fillDisc(layer, 50, 27, 8, P.gold[4]);
    layer.rect(0, 29, WIDE, 23, P.grass[1]);
    layer.rect(0, 29, WIDE, 1, P.grass[2]);
  });
  // dip: how deep the pole lets the bucket down
  const drawWell = (layer, dip) => inked(layer, (part) => {
    const low = Math.round(dip);
    part.rect(12, 11, 2, 21, P.wood[1]);
    part.line(4, 5 + low, 21, 17 - low, P.wood[2]);
    part.rect(4, 6 + low, 1, 18, P.wood[2]);
    part.rect(1, 27, 8, 5, P.dirt[3]);
  });
  const drawFarHorse = (layer, moveX, { graze = 0, tail = 0, step = 0 } = {}) => {
    const down = Math.round(graze * 9);
    inked(layer, (part) => {
      const x = Math.round(moveX);
      part.rect(76 + x, 21, 12, 4, P.brown[2]);
      part.rect(77 + x, 25, 10, 1, P.brown[2]);
      [0, 1, 2].forEach((i) => part.line(86 + i + x, 22, 89 + i + x, 17 + down, P.brown[2]));
      part.rect(90 + x, 15 + down, 2, 3, P.brown[2]);
      part.rect(91 + x, 16 + down, 4, 2, P.brown[2]);
      part.line(85 + x, 21, 89 + x, 14 + down, P.brown[0]);
      [76, 78, 85, 87].forEach((left, i) => part.rect(left + x + (i % 2 ? step : -step), 25, 1, 7, P.brown[1]));
      part.rect(74 + x, 21, 2, 1, P.brown[0]);
      part.rect(74 + x - Math.max(0, tail), 22, 1, 2, P.brown[0]);
      part.rect(74 + x - Math.round(tail * 2), 24, 1, 3, P.brown[0]);
    });
  };
  const drawGrass = (layer) => {
    for (let i = 0; i < 14; i += 1) {
      const x = Math.floor(noiseAt(i, 6) * WIDE);
      const y = 31 + Math.floor(noiseAt(i, 7) * 9);
      const lean = i % 2;
      layer.rect(x, y, 1, 2, P.grass[2]);
      layer.rect(x + lean, y - 1, 1, 1, P.grass[2]);
    }
  };
  const drawPlainLife = (layer, time, round, { hasHorse = true } = {}) => {
    layer.stamp(PLAIN);
    drawGrass(layer);
    drawWell(layer, 0);
    if (!hasHorse) return;
    const graze = track(((time % round) + round) % round, [[round * 0.35, 0], [round * 0.47, 1], [round * 0.78, 1], [round * 0.9, 0]]);
    drawFarHorse(layer, 0, { graze, tail: wave(time, round / 4) * (wave(time, round) > -0.3 ? 1 : 0) });
  };

  // ---- the captain
  // curl: the ends of the moustache, 0 as today, 1 up, 2 very proud
  const drawMoustache = (brush, curl, color = P.brown[1]) => {
    brush(4, 6, 7, 1, color);
    brush(3, 5, 1, 1, color);
    brush(11, 5, 1, 1, color);
    if (curl > 0) { brush(2, 4, 1, 1, color); brush(12, 4, 1, 1, color); }
    if (curl > 1) { brush(3, 3, 1, 1, color); brush(11, 3, 1, 1, color); }
  };
  const drawBence = (layer, x, floor, options = {}) => {
    const { isFlipped = true, legs = 'stand', sink = 0, headX = 0, headY = 0, curl = 0, plume = 0, hasHat = true, hatUp = 0, hasPaprika = true, hasBelow = true, hand, otherHand, ...face } = options;
    const skin = T.light;
    const side = isFlipped ? -1 : 1;
    inked(layer, (part) => {
      const ground = brushAt(part, x, floor, isFlipped);
      const body = movedBy(ground, 0, sink);
      const head = movedBy(ground, headX, sink + headY);
      if (hasBelow) {
        body(-2, 12, 3, 9, P.stone[2]);
        body(-3, 19, 2, 4, P.stone[3]);
        legsOn(ground, legs, P.blue, P.black);
      }
      LOOK_TOOLS.chest(body, P.red, skin, { left: otherHand ? 'none' : 'down', right: hand ? 'none' : 'out' });
      [11, 13, 15].forEach((y) => body(3, y, 6, 1, P.gold[3]));
      body(2, 17, 8, 1, P.gold[2]);
      if (!otherHand) {
        body(-1, 9, 4, 8, P.blue[2]);
        body(-1, 9, 4, 1, P.dirt[3]);
        body(-1, 16, 4, 1, P.dirt[3]);
      }
      faceOf(head, skin, face);
      LOOK_TOOLS.shortHair(head, P.brown);
      drawMoustache(head, curl);
      if (hasHat) drawShako(movedBy(head, 0, -hatUp), plume);
      if (!hasPaprika) return;
      body(14, 9, 1, 13, P.green[2]);
      [10, 12, 14, 16, 18, 20].forEach((y, index) => { body(index % 2 ? 15 : 12, y, 2, 3, P.red[3]); body(index % 2 ? 16 : 13, y + 2, 1, 1, P.red[2]); });
    });
    if (otherHand) drawArm(layer, [Math.round(x) - 5 * side, floor - 12 + sink], otherHand, P.blue, skin, 1);
    if (hand) drawArm(layer, [Math.round(x) + 3 * side, floor - 12 + sink], hand, P.red, skin, 1);
  };
  const drawShako = (hat, plume = 0) => {
    const lean = Math.abs(plume) < 1 ? 0 : Math.round(plume); // only speed bends it
    hat(2, -7, 8, 6, P.black[2]);
    hat(2, -7, 2, 6, P.black[3]);
    hat(2, -7, 8, 1, P.gold[3]);
    hat(2, -2, 9, 1, P.gold[2]);
    hat(5, -9, 2, 2, P.white[4]);
    hat(5 + lean, -11, 2, 2, P.white[4]);
    [[5, -5], [6, -4], [5, -4], [6, -5]].forEach(([x, y]) => hat(x, y, 1, 1, P.gold[3]));
  };

  // ---- 1
  const quiet = {
    intro: 0,
    loop: 6,
    make() {
      return (layer, time) => {
        drawPlainLife(layer, time, 6);
        drawAl(layer, 30, 46, { eyeX: time > 1 && time < 2.4 ? 1 : 0, eyesClosed: isNow(time, 6, [0.4, 3.2]) });
        drawBence(layer, 66, 46, { curl: isNow(time, 6, [1.5, 1.8, 4.9], 0.16) ? 1 : 0, eyesClosed: isNow(time, 6, [2.7, 5.5]) });
        drawSupper(layer);
        drawWarmSoup(layer, time, 3);
      };
    },
  };

  MOVING_PICTURES['al-liance-hussar'] = quiet;
}
