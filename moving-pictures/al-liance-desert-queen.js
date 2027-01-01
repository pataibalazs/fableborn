// Supper with Queen Semira of the desert, who never smiles. She brings a baker.
{
  const P = PALETTE;
  const T = SKIN_TONES;
  const WIDE = 96;
  const HIGH = 52;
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
  const dotsOf = (brush, places, color) => places.forEach(([x, y]) => brush(x, y, 1, 1, color));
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

  // ---- the desert in pieces, so that the sun can shimmer behind the pyramid
  const DUNE_TOP = 27;
  const duneAt = (x) => DUNE_TOP + Math.round(Math.sin(x / 9) * 2);
  const drawEveningStripes = (layer, colors) => colors.forEach((color, i) => layer.rect(0, i * 8, WIDE, 40, color));
  const SKY = newLayer((layer) => drawEveningStripes(layer, [P.purple[1], P.purple[2], P.orange[1], P.orange[2], P.orange[3]]));
  const DUNES = newLayer((layer) => {
    layer.shape([[30, 28], [45, 12], [60, 28]], [P.dirt[2], P.dirt[2], P.dirt[3], P.dirt[3], P.dirt[4]]);
    layer.shape([[45, 12], [60, 28], [50, 28]], [P.dirt[1], P.dirt[1], P.dirt[2], P.dirt[2], P.dirt[2]]);
    for (let x = 0; x < WIDE; x += 1) {
      const top = duneAt(x);
      layer.rect(x, top, 1, 30, P.plaster[1]);
      layer.rect(x, top, 1, 1, P.plaster[3]);
    }
  });
  const drawHotSun = (layer, x, y, radius) => {
    for (let row = -radius; row <= radius; row += 1) {
      const half = Math.round(Math.sqrt(radius * radius + 1 - row * row));
      layer.rect(x - half, y + row, half * 2 + 1, 1, P.gold[4]);
    }
  };
  // Grains that the wind carries over the sand.
  const drawSandWind = (layer, time, round) => {
    for (let i = 0; i < 9; i += 1) {
      const way = (noiseAt(i, 2) - time / round + 2) % 1;
      const x = Math.round(way * (WIDE + 12)) - 6;
      const row = 3 + Math.floor(noiseAt(i, 5) * 11);
      const y = duneAt(x) + row - 1;
      const isShort = row < 3;
      layer.rect(x, y, isShort ? 2 : 4, 1, row % 3 === 0 ? P.plaster[3] : P.plaster[2]);
    }
  };
  const drawDesertLife = (layer, time, round, { hasWind = true } = {}) => {
    layer.stamp(SKY);
    drawHotSun(layer, 72, 17, 7);
    layer.stamp(DUNES);
    if (hasWind) drawSandWind(layer, time, round);
  };

  // ---- the people and the camel
  // hair: how far the wind takes the ends of her hair
  const drawSemira = (layer, x, floor, options = {}) => {
    const { isFlipped = true, sink = 0, headX = 0, headY = 0, hasBowl = true, bowlUp = 0, hair = 0, hand, ...face } = options;
    const skin = T.brown;
    inked(layer, (part) => {
      const ground = brushAt(part, x, floor, isFlipped);
      const body = movedBy(ground, 0, sink);
      const head = movedBy(ground, headX, sink + headY);
      ground(3, 23, 3, 1, P.gold[1]);
      ground(7, 23, 3, 1, P.gold[0]);
      LOOK_TOOLS.chest(body, P.white, skin, { sleeve: skin, right: hand || !hasBowl ? 'none' : 'out' });
      for (let y = 17; y < 23; y += 1) {
        const wide = Math.floor((y - 16) / 3);
        body(2 - wide, y, 8 + wide * 2, 1, P.white[3]);
        body(8, y, 2 + wide, 1, P.white[2]);
      }
      body(5, 17, 2, 6, P.gold[3]);
      body(2, 16, 8, 1, P.gold[3]);
      body(1, 9, 10, 3, P.gold[3]);
      dotsOf(body, [[2, 10], [4, 11], [6, 11], [8, 11], [9, 10]], P.blue[3]);
      faceOf(head, skin, { lips: P.red[2], ...face });
      head(1, -2, 10, 3, P.black[2]);
      head(0, 0, 3, 6, P.black[2]);
      head(Math.round(hair), 6, 3, 4, P.black[2]);
      head(10, 1, 2, 5, P.black[1]);
      head(10 + Math.round(hair), 6, 2, 4, P.black[1]);
      head(2, -2, 5, 1, P.black[3]);
      head(1, 1, 10, 1, P.gold[3]);
      head(6, -1, 2, 3, P.gold[4]);
      head(7, 0, 1, 1, P.red[3]);
      if (!hasBowl) return;
      const bowl = movedBy(body, 0, -bowlUp);
      bowl(13, 11, 6, 1, P.orange[3]);
      bowl(14, 10, 4, 1, P.orange[4]);
      bowl(12, 12, 8, 1, P.gold[4]);
      bowl(13, 13, 6, 2, P.gold[2]);
    });
    const side = isFlipped ? -1 : 1;
    if (hand) drawArm(layer, [Math.round(x) + 3 * side, floor - 12 + sink], hand, skin, skin, 1);
  };

  // ---- 1: the picture of today, alive
  const quiet = {
    intro: 0,
    loop: 6,
    make() {
      return (layer, time) => {
        const isAlLooking = time > 2.2 && time < 4.4;
        drawDesertLife(layer, time, 6, { hasWind: false });
        drawAl(layer, 30, 46, { eyeX: isAlLooking ? 1 : 0, eyesClosed: isNow(time, 6, [1.1, 4.6]) });
        drawSemira(layer, 66, 46, { eyesClosed: isNow(time, 6, [2.7, 2.95], 0.12), eyeX: time > 4.9 && time < 5.7 ? 1 : 0 });
        drawSupper(layer);
        drawWarmSoup(layer, time, 3);
      };
    },
  };

  // ---- 3: she tastes the soup and smiles, and the whole desert begins to flower
  const BLOOMS = [P.pink, P.white, P.red, P.purple, P.gold, P.pink, P.blue];
  Array.from({ length: 62 }, (_, i) => {
    const x = Math.floor(noiseAt(i, 11) * WIDE);
    const depth = noiseAt(i, 17) ** 1.3;
    const y = Math.round(duneAt(x) + 2 + depth * 23);
    const distance = Math.hypot(x - 66, (y - 34) * 1.6);
    return { x, y, size: y > 42 ? 2 : y > 34 ? 1 : 0, ramp: BLOOMS[i % BLOOMS.length], start: 1.95 + distance * 0.018, phase: noiseAt(i, 4) };
  }).sort((a, b) => a.y - b.y);
  newLayer((layer) => drawEveningStripes(layer, [P.purple[3], P.pink[2], P.pink[3], P.orange[4], P.gold[4]]));

  MOVING_PICTURES['al-liance-desert-queen'] = quiet;
}
