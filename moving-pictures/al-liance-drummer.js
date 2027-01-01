// Supper with Kofi, the best drummer of the wide plain. He pays in gold for his drums.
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
        const lean = Math.round(sway * (i % 2 ? 0.8 : 1.2));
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
  // A plate of soup; "ripple" moves a light over the soup, full: 0-1.
  const drawPlate = (layer, x, y, { ripple, full = 1, soup = P.orange } = {}) => {
    const left = Math.round(x);
    const top = Math.round(y);
    inked(layer, (part) => {
      part.rect(left, top, 11, 2, P.white[4]);
      part.rect(left + 1, top + 2, 9, 2, P.white[2]);
    });
    const wide = Math.round(9 * full);
    layer.rect(left + 1, top, 9, 1, P.white[1]);
    layer.rect(left + 1 + Math.floor((9 - wide) / 2), top, wide, 1, soup[3]);
    if (ripple === undefined || full < 1) return;
    const place = Math.round(4 + ripple * 3);
    layer.rect(left + 1 + place, top, 2, 1, soup[4]);
  };
  // The table with three plates, and the light that swims on the soup.
  const drawSupper = (layer, time, round, options = {}) => {
    layer.stamp(TABLE);
    PLATES_X.forEach((x, i) => {
      const ripple = wave(time, round, i * 0.37);
      drawPlate(layer, x, PLATE_Y, { ripple, ...options });
    });
  };

  // ---- the plain in pieces: sun, leaves and giraffe move
  const TREES = [[5, 34, 10], [80, 36, 11]];
  const PLAIN = newLayer((layer) => {
    [P.red[2], P.orange[2], P.orange[3], P.gold[3], P.gold[4]].forEach((color, i) => layer.rect(0, i * 8, WIDE, 40, color));
    layer.rect(0, 28, WIDE, 24, P.dirt[3]);
    layer.rect(0, 28, WIDE, 1, P.gold[2]);
  });
  const drawTrunks = (layer) => TREES.forEach(([x, floor, wide]) => layer.outlined((part) => {
    part.rect(x, 14, wide, floor - 14, P.wood[2]);
    part.rect(x, 14, 2, floor - 14, P.wood[3]);
    part.rect(x + wide - 3, 14, 3, floor - 14, P.wood[1]);
    part.line(x + 1, 14, x - 5, 7, P.wood[2]);
    part.line(x + wide / 2, 14, x + wide / 2, 5, P.wood[2]);
    part.line(x + wide - 2, 14, x + wide + 4, 7, P.wood[2]);
  }));
  const TRUNKS = newLayer(drawTrunks);
  const drawSun = (layer, x, y, radius, time, round) => {
    for (let row = -radius; row <= radius; row += 1) { // the warm air bends the lower half
      const half = Math.round(Math.sqrt((radius + 0.4) ** 2 - row * row));
      const shift = row > 1 ? Math.round(wave(time, round, row * 0.14) * 0.9) : 0;
      if (y + row < 28) layer.rect(x - half + shift, y + row, half * 2 + 1, 1, P.gold[4]);
    }
  };
  const drawLeaves = (layer, time, round, hop = 0) => inked(layer, (part) => TREES.forEach(([x, , wide], tree) => {
    [[x - 8, 4, 8], [x + 1, 2, 9], [x + wide, 4, 8]].forEach(([left, y, broad], i) => {
      const sway = Math.round(wave(time, round, tree * 0.3 + i * 0.13) * 0.9);
      const top = y + Math.round(hop);
      part.rect(left + sway, top, broad, 3, P.leaf[2]);
      part.rect(left + 1 + sway, top - 1, broad - 2, 1, P.leaf[3]);
    });
  }));
  // The neck turns around the shoulders: bow 0 stands up straight, 1 reaches forward. gulp: where the soup is in the neck, 0-1.
  const drawGiraffe = (layer, { x = 0, y = 0, bow = 0, chew = 0, eyesClosed = false, tail = 0, step = null, gulp = -1, isOpen = false, tongue = 0 } = {}) => inked(layer, (part) => {
    const left = Math.round(x);
    const up = Math.round(y);
    const neckX = 41 + left - Math.sin(bow) * 12;
    const neckY = 20 + up - Math.cos(bow) * 12;
    part.rect(43 + left, 20 + up, 9, 5, P.gold[3]);
    [43, 45, 49, 51].forEach((legX, i) => {
      const move = step === null ? 0 : (Math.floor(step) + i) % 2;
      part.rect(legX + left + move, 25 + up, 1, 7 - move, P.gold[2]);
    });
    const tailMove = Math.round(tail * 2);
    part.rect(52 + left, 21 + up, 1, 3, P.gold[2]);
    part.rect(52 + left + tailMove, 24 + up, 1, 2, P.brown[1]);
    for (let i = 0; i <= 12; i += 1) {
      const share = i / 12;
      const placeX = Math.round(41 + left + (neckX - 41 - left) * share);
      const placeY = Math.round(20 + up + (neckY - 20 - up) * share);
      const isThick = gulp >= 0 && Math.abs(1 - share - gulp) < 0.14;
      part.rect(placeX - (isThick ? 1 : 0), placeY, isThick ? 4 : 2, 2, P.gold[3]);
      if (i === 2 || i === 5 || i === 8) part.dot(placeX + (i % 2), placeY, P.brown[2]);
    }
    const headX = Math.round(neckX);
    const headY = Math.round(neckY);
    part.rect(headX - 3, headY - 2, 5, 3, P.gold[3]);
    part.rect(headX, headY - 4, 1, 2, P.brown[1]);
    part.rect(headX + 2, headY - 2, 1, 1, P.gold[2]);
    if (!eyesClosed) part.dot(headX, headY - 1, OUTLINE);
    if (isOpen) { part.rect(headX - 3, headY + 1, 3, 2, P.red[1]); part.rect(headX - 3, headY + 3, 3, 1, P.gold[2]); }
    else if (chew > 0) part.rect(headX - 3, headY + 1, 3, 1, P.gold[2]);
    if (tongue > 0) part.rect(headX - 3, headY + 1, 2, Math.round(tongue), P.pink[3]);
    [[45, 21], [48, 22], [50, 20]].forEach(([spotX, spotY]) => part.dot(spotX + left, spotY + up, P.brown[2]));
  });
  const drawPlainLife = (layer, time, round, { giraffe = {}, hop = 0 } = {}) => {
    layer.stamp(PLAIN);
    drawSun(layer, 48, 22, 9, time, round);
    layer.stamp(TRUNKS, 0, 0);
    drawLeaves(layer, time, round, hop);
    if (giraffe) drawGiraffe(layer, giraffe);
  };

  // ---- Kofi
  const drawSmallDrum = (brush, tap = 0) => {
    brush(13, 11 + tap, 9, 2 - tap, P.plaster[4]);
    brush(13, 13, 9, 5, P.wood[3]);
    brush(14, 18, 7, 2, P.wood[2]);
    brush(15, 20, 5, 2, P.wood[2]);
    brush(14, 22, 7, 2, P.wood[3]);
    [14, 17, 20].forEach((x) => {
      brush(x, 13, 1, 4, P.red[3]);
      brush(x + 1, 14, 1, 1, P.gold[3]);
      brush(x + 1, 16, 1, 1, P.gold[3]);
    });
    brush(20, 13, 2, 5, P.wood[1]);
  };
  const CLOTH = [P.gold[3], P.green[2], P.gold[3], P.red[3]];
  // lift: how high his hand is over the small drum
  const drawKofi = (layer, x, floor, options = {}) => {
    const { isFlipped = true, legs = 'stand', sink = 0, headX = 0, headY = 0, lift = 0, hasDrum = true, hand, otherHand, ...face } = options;
    const skin = T.dark;
    const side = isFlipped ? -1 : 1;
    inked(layer, (part) => {
      const ground = brushAt(part, x, floor, isFlipped);
      const body = movedBy(ground, 0, sink);
      const head = movedBy(ground, headX, sink + headY);
      legsOn(ground, legs, P.black, P.gold);
      LOOK_TOOLS.chest(body, P.gold, skin, { sleeve: skin, left: otherHand ? 'none' : 'down', right: hand || !hasDrum ? 'none' : 'out' });
      for (let y = 10; y < 22; y += 1) {
        for (let column = 1; column < 11; column += 1) {
          const isShoulder = y < 13 && column > 7;
          const field = (Math.floor(column / 2) + Math.floor((y - 10) / 2)) % 4;
          if (!isShoulder) body(column, y, 1, 1, CLOTH[field]);
        }
      }
      body(8, 10, 3, 3, skin[2]);
      if (!hand && hasDrum) body(8, 13, 5, 2, skin[3]);
      faceOf(head, skin, face);
      head(1, -1, 10, 2, P.black[2]);
      head(1, 1, 2, 3, P.black[2]);
      head(1, -4, 10, 3, P.gold[3]);
      head(1, -4, 10, 1, P.gold[4]);
      [2, 5, 8].forEach((left) => head(left, -3, 2, 1, P.red[3]));
      head(1, -1, 10, 1, P.gold[2]);
      if (!hasDrum) return;
      drawSmallDrum(ground);
      if (!hand) body(13, 10 - Math.round(lift), 3, 2, skin[3]);
    });
    if (otherHand) drawArm(layer, [Math.round(x) - 4 * side, floor - 12 + sink], otherHand, skin, skin, 1);
    if (hand) drawArm(layer, [Math.round(x) + 3 * side, floor - 12 + sink], hand, skin, skin, 1);
  };

  // ---- 1
  const quiet = {
    intro: 0,
    loop: 6,
    make() {
      return (layer, time) => {
        const isChewing = time < 2.6 || time > 3.9;
        const taps = [0.5, 1, 1.25, 1.5, 3.5, 4, 4.25, 4.5];
        const sinceTap = Math.min(...taps.map((tap) => (time >= tap ? time - tap : 9)));
        const isPlaying = (time > 0.3 && time < 1.8) || (time > 3.3 && time < 4.8);
        const lift = isPlaying ? (sinceTap < 0.1 ? 0 : 2) : 0;
        const nod = isPlaying && sinceTap < 0.16 ? 1 : 0;
        drawPlainLife(layer, time, 6, { giraffe: { chew: isChewing && wave(time, 0.75) > 0 ? 1 : 0, eyesClosed: isNow(time, 6, [1.7, 4.3], 0.2), tail: wave(time, 3) * 0.9, bow: track(time, [[2.5, 0], [3, 0.22], [3.8, 0.22], [4.2, 0]]) } });
        drawAl(layer, 30, 46, { headY: nod, eyeX: isPlaying ? 1 : 0, eyesClosed: isNow(time, 6, [2.3, 5.2]), sway: wave(time, 3) * 0.9 });
        drawKofi(layer, 66, 46, { lift, headY: nod, eyesClosed: (time > 1.1 && time < 1.7) || isNow(time, 6, [2.8, 5.5]) });
        drawSupper(layer, time, 3);
      };
    },
  };

  MOVING_PICTURES['al-liance-drummer'] = quiet;
}
