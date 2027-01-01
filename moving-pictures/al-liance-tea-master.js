// Supper with Kenji the samurai, who has walked for a year and moves in.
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

  // ---- the tea room in pieces
  const ROOM = newLayer((layer) => {
    layer.rect(0, 0, WIDE, 52, P.plaster[3]);
    for (let x = 0; x < WIDE; x += 16) {
      layer.rect(x, 0, 2, 52, P.wood[2]);
      [8, 20, 32].forEach((y) => layer.rect(x, y, 16, 1, P.wood[3]));
    }
    layer.rect(0, 0, WIDE, 2, P.wood[1]);
  });
  const drawLantern = (layer, x) => {
    layer.rect(x + 3, 2, 1, 3, P.wood[0]);
    inked(layer, (part) => {
      part.rect(x, 5, 7, 8, P.red[3]);
      part.rect(x + 1, 6, 2, 6, P.gold[4]);
    });
  };
  const drawLittleTree = (layer) => inked(layer, (part) => {
    part.rect(81, 35, 8, 5, P.red[2]);
    part.rect(84, 28, 2, 7, P.wood[1]);
    fillDisc(part, 81, 27, 3, P.leaf[2]);
    fillDisc(part, 88, 24, 3, P.leaf[3]);
  });
  // Everything in this room stands still.
  const drawRoomLife = (layer) => {
    layer.stamp(ROOM);
    drawLantern(layer, 10);
    drawLantern(layer, 84);
    drawLittleTree(layer);
  };

  // The paper wall is so pale that white steam would not be seen on it.
  const WALL_STEAM = '#8a7462';

  // ---- Kenji
  const HAT_ROWS = [[5, 2], [4, 5], [2, 8], [1, 11], [-1, 14], [-3, 18], [-4, 20]]; // from the top: left end and width
  const STRAW = ['#a8783c', '#c99a52', '#e6c27c', '#f7dfa6'];
  const strawHat = (brush) => {
    HAT_ROWS.forEach(([left, wide], row) => {
      const lit = Math.ceil(wide * 0.35);
      const dark = Math.ceil(wide * 0.3);
      brush(left, row - 5, wide, 1, STRAW[2]);
      brush(left, row - 5, lit, 1, STRAW[3]);
      brush(left + wide - dark, row - 5, dark, 1, STRAW[1]);
    });
    brush(-3, 2, 18, 1, STRAW[0]);
  };
  // isDrawn: the sword is in his hand and not at his side. bow: how far he bows, 0-1
  const drawKenji = (layer, x, floor, options = {}) => {
    const { isFlipped = true, legs = 'stand', sink = 0, bow = 0, headX = 0, headY = 0, hand, isDrawn = false, hasHat = true, ...face } = options;
    const skin = T.light;
    const side = isFlipped ? -1 : 1;
    const bodyX = Math.round(bow * 2);
    const bodyY = sink + Math.round(bow * 2);
    inked(layer, (part) => {
      const ground = brushAt(part, x, floor, isFlipped);
      const body = movedBy(ground, bodyX, bodyY);
      const head = movedBy(ground, headX + bow * 7, sink + headY + bow * 9);
      const isApart = legs === 'stride' || legs === 'reach';
      const [backFoot, frontFoot] = isApart ? [1, 9] : [2, 7];
      [backFoot, frontFoot].forEach((left) => ground(left, 23, 3, 1, STRAW[0]));
      ground(1, 17, 10, 6, P.black[3]);
      ground(isApart ? -1 : 0, 20, isApart ? 14 : 12, 3, P.black[3]);
      [3, 6, 9].forEach((left) => ground(left, 18, 1, 5, P.black[1]));
      ground(1, 17, 1, 5, P.black[4]);
      LOOK_TOOLS.chest(body, P.blue, skin, { right: 'none', long: 8 });
      [[4, 10], [5, 11], [6, 12], [8, 10], [7, 11]].forEach(([left, top]) => body(left, top, 1, 2, P.white[4]));
      body(1, 16, 10, 2, P.red[2]);
      faceOf(head, skin, face);
      head(1, 1, 2, 6, P.black[2]);
      head(2, 7, 2, 2, P.black[2]);
      if (hasHat) strawHat(head);
      for (let i = 0; i < 13; i += 1) body(i - 6, 19 - Math.round(i * 0.35), 1, 2, i === 0 ? P.gold[2] : P.black[2]);
      if (!isDrawn) {
        body(7, 13, 1, 4, P.gold[3]);
        for (let i = 0; i < 5; i += 1) body(8 + i, 14 - Math.round(i * 0.35), 1, 2, i % 2 === 1 ? P.red[3] : P.white[3]);
      }
      if (hand) return;
      body(8, 12, 3, 3, P.blue[2]);
      body(8, 15, 3, 1, P.blue[1]);
      body(10, 14, 2, 2, skin[3]);
    });
    if (hand) drawArm(layer, [Math.round(x) + (2 + bodyX) * side, floor - 12 + bodyY], hand, P.blue, skin, 1);
  };

  // ---- 1
  const quiet = {
    intro: 0,
    loop: 6,
    make() {
      return (layer, time) => {
        drawRoomLife(layer);
        drawAl(layer, 30, 46, { eyesClosed: isNow(time, 6, [1.3, 4.3]), eyeX: time > 2.5 && time < 3.8 ? 1 : 0 });
        drawKenji(layer, 66, 46, { eyesClosed: (time > 2.9 && time < 3.5) || isNow(time, 6, [0.7, 5.3]) });
        drawSupper(layer);
        drawWarmSoup(layer, time, 3, WALL_STEAM);
      };
    },
  };
  Array.from({ length: 12 }, (_, i) => {
    const plate = PLATES_X[i % 3] + 2 + (Math.floor(i / 3) % 3) * 2;
    return { fromX: 44 + (i % 4) * 3, fromY: 10 + Math.floor(i / 4) * 3, toX: plate, start: 2.25 + i * 0.045, tone: 2 + (i % 2) };
  });

  MOVING_PICTURES['al-liance-tea-master'] = quiet;
}
