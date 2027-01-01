// Supper with Signor Bellini, whose streets are water. He brings the carnival.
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

  // ---- the town in the water in pieces: windows, light on the water and the boat move
  const HOUSES = [[0, 8, 17, P.orange], [17, 4, 15, P.plaster], [32, 11, 14, P.pink], [60, 6, 17, P.red], [77, 10, 19, P.plaster]];
  const WINDOWS = HOUSES.flatMap(([x, top, wide]) => {
    const places = [];
    for (let y = top + 4; y < 22; y += 7) for (let left = x + 3; left < x + wide - 3; left += 5) places.push([left, y]);
    return places;
  });
  const TOWN = newLayer((layer) => {
    [P.blue[0], P.blue[0], P.blue[1], P.blue[1], P.blue[1]].forEach((color, i) => layer.rect(0, i * 8, WIDE, 40, color));
    fillDisc(layer, 52, 8, 4, P.white[4]);
    HOUSES.forEach(([x, top, wide, ramp]) => {
      layer.rect(x, top, wide, 26 - top, ramp[2]);
      layer.rect(x + wide - 2, top, 2, 26 - top, ramp[1]);
      layer.rect(x, top, wide, 1, ramp[3]);
    });
    layer.rect(0, 26, WIDE, 26, P.blue[2]);
  });
  const RIPPLES = [[4, 28, 9], [50, 27, 6], [20, 31, 12], [70, 30, 9], [44, 34, 14], [84, 33, 8], [6, 36, 7]];
  const drawWater = (layer, time, round) => RIPPLES.forEach(([x, y, wide], i) => {
    const drift = wave(time, round, i * 0.23) * 3;
    const grow = Math.round(wave(time, round / 2, i * 0.37) * 1.4);
    layer.rect(x + drift - grow, y, wide + grow * 2, 1, P.blue[3]);
  });
  // A long black boat; bob moves it up and down with the water.
  const drawBoat = (layer, x, bob, draw) => {
    const y = Math.round(bob);
    const left = Math.round(x);
    inked(layer, (part) => {
      part.rect(left + 2, 30 + y, 13, 3, P.black[2]);
      part.line(left, 27 + y, left + 2, 31 + y, P.black[2]);
      part.line(left + 15, 31 + y, left + 17, 26 + y, P.black[2]);
      part.rect(left + 16, 24 + y, 2, 2, P.gold[3]);
      part.rect(left + 6, 28 + y, 5, 2, P.red[3]);
    });
  };
  const drawTownLife = (layer, time, round, { hasBoat = true, isOn, night = 0 } = {}) => {
    layer.stamp(TOWN);
    if (night > 0) {
      layer.rect(46, 3, 13, 11, P.blue[0]); // no moon, only the fireworks shine
      faded(layer, night, () => layer.rect(0, 0, WIDE, 26, P.blue[0]));
    }
    WINDOWS.forEach(([x, y], i) => {
      const start = noiseAt(i, 5) * round;
      const since = (((time - start) % round) + round) % round;
      const isDark = noiseAt(i, 8) > 0.72 && since < round * 0.3;
      const color = isOn ? (isOn(x, y) ? P.gold[4] : P.blue[0]) : isDark ? P.orange[1] : P.gold[4];
      layer.rect(x, y, 2, 4, color);
    });
    drawWater(layer, time, round);
    if (hasBoat) drawBoat(layer, 76, 0);
  };

  // ---- Signor Bellini
  const MASKS = {
    gold: [P.gold[3], P.gold[4]], teal: [P.teal[3], P.teal[4]], red: [P.red[3], P.red[4]], pink: [P.pink[3], P.pink[4]], purple: [P.purple[3], P.purple[4]],
  };
  const drawHalfMask = (head, [color, light], eyesClosed) => {
    head(3, 3, 9, 3, color);
    head(3, 3, 9, 1, light);
    if (eyesClosed) return;
    head(6, 4, 1, 2, OUTLINE);
    head(9, 4, 1, 2, OUTLINE);
  };
  const drawStickMask = (brush, x, y, isSad = false) => {
    brush(x + 2, y + 6, 1, 8, P.wood[3]);
    brush(x, y, 6, 6, P.white[4]);
    brush(x + 1, y + 6, 4, 1, P.white[4]);
    brush(x + 1, y + 2, 1, 1, OUTLINE);
    brush(x + 4, y + 2, 1, 1, OUTLINE);
    brush(x + 2, y + 4, 3, 1, P.red[3]);
    if (isSad) { brush(x + 1, y + 5, 1, 1, P.red[3]); brush(x + 4, y + 5, 1, 1, P.red[3]); }
    brush(x, y - 1, 6, 1, P.teal[3]);
  };
  // up: how near the mask on the stick is to his face, 0-1; cape: how wide the cape is spread, 0-1
  const drawBellini = (layer, x, floor, options = {}) => {
    const { isFlipped = true, legs = 'stand', sink = 0, headX = 0, headY = 0, up = 0, cape = 0, flutter = 0, plume = 0, mask = 'gold', hasStick = true, hand, otherHand, ...face } = options;
    const skin = T.light;
    const side = isFlipped ? -1 : 1;
    const wide = Math.round(cape * 13);
    if (wide > 1) { // the cape, spread like two wings
      inked(layer, (part) => {
        const top = floor - 15 + sink;
        for (let i = 0; i < wide + 5; i += 1) {
          const share = i / (wide + 5);
          const high = 15 - Math.round(share * 5) + Math.round(Math.sin(share * 9 + flutter * 2) * 1.2);
          const lift = Math.round(share * share * 7 * cape);
          const color = i % 4 === 3 ? P.purple[1] : P.purple[2];
          part.rect(Math.round(x) - 2 - i, top - lift, 1, high, color);
          part.rect(Math.round(x) + 2 + i, top - lift, 1, high, color);
          part.rect(Math.round(x) - 2 - i, top - lift, 1, 1, P.purple[3]);
          part.rect(Math.round(x) + 2 + i, top - lift, 1, 1, P.purple[3]);
        }
      });
    }
    inked(layer, (part) => {
      const ground = brushAt(part, x, floor, isFlipped);
      const body = movedBy(ground, 0, sink);
      const head = movedBy(ground, headX, sink + headY);
      legsOn(ground, legs, P.black, P.gold);
      LOOK_TOOLS.chest(body, P.red, skin, { left: otherHand ? 'none' : 'down', right: hand || !hasStick ? 'none' : 'out' });
      [12, 14, 16].forEach((y) => body(6, y, 1, 1, P.gold[3]));
      if (wide <= 1) {
        body(-1, 10, 4, 12, P.purple[2]);
        body(-1, 10, 1, 12, P.purple[3]);
        body(9, 16, 3, 6, P.purple[1]);
      }
      body(3, 9, 6, 2, P.white[4]);
      faceOf(head, skin, face);
      LOOK_TOOLS.shortHair(head, P.brown);
      if (mask) drawHalfMask(head, MASKS[mask], face.eyesClosed);
      head(-1, -2, 14, 2, P.black[3]);
      head(2, -5, 8, 3, P.black[3]);
      head(-1, -3, 2, 1, P.black[3]);
      head(11, -3, 2, 1, P.black[3]);
      head(-1, -2, 14, 1, P.gold[3]);
      const lean = Math.abs(plume) < 1 ? 0 : Math.round(plume); // only a quick move bends it
      head(8, -6, 2, 3, P.white[4]);
      head(8 + lean, -8, 2, 3, P.white[4]);
      head(9 + lean, -9, 2, 3, P.white[3]);
    });
    if (otherHand) drawArm(layer, [Math.round(x) - 5 * side, floor - 12 + sink], otherHand, P.red, skin, 1);
    if (hasStick && !hand) {
      const maskX = Math.round(13 - up * 9);
      const maskY = Math.round(2 - up * 0.6);
      inked(layer, (part) => {
        const body = movedBy(brushAt(part, x, floor, isFlipped), 0, sink);
        drawStickMask(body, maskX, maskY);
        body(maskX, 13, 2, 2, skin[3]);
      });
    }
    if (hand) drawArm(layer, [Math.round(x) + 3 * side, floor - 12 + sink], hand, P.red, skin, 1);
  };

  // ---- 1
  const quiet = {
    intro: 0,
    loop: 7,
    make() {
      return (layer, time) => {
        const up = track(time, [[2.6, 0], [3.1, 1], [4.3, 1], [4.8, 0]]);
        drawTownLife(layer, time, 7);
        drawAl(layer, 30, 46, { eyeX: time > 2.8 && time < 4.7 ? 1 : 0, eyesClosed: isNow(time, 7, [1.1, 5.4]) });
        drawBellini(layer, 66, 46, { up, eyesClosed: isNow(time, 7, [0.6, 1.9, 6]) });
        drawSupper(layer);
        drawWarmSoup(layer, time, 3.5);
      };
    },
  };
  newLayer((layer) => {
    layer.outlined((part) => {
      for (let x = 4; x < 92; x += 1) {
        const top = bridgeTop(x);
        part.rect(x, top, 1, 52 - top, P.stone[3]);
        part.rect(x, top, 1, 2, P.stone[4]);
        if (x % 7 === 3) part.rect(x, top + 2, 1, 4, P.stone[2]);
      }
      for (let x = 30; x < 67; x += 1) { // the arch is open
        const arc = Math.round(Math.sqrt(1 - ((x - 48) / 19) ** 2) * 9);
        part.context.clearRect(x, 53 - arc, 1, arc);
      }
    });
  });
  function bridgeTop(x) { return 38 + Math.round(((x - 48) / 11) ** 2 * 0.72); }

  MOVING_PICTURES['al-liance-mask-maker'] = quiet;
}
