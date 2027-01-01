// Supper with Illari from the high mountains and her llama Pablo, who spits. They bring potato bread.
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
  // An arm that bends: from the shoulder to the elbow, and from there to the hand.
  const drawBentArm = (layer, from, elbow, to, sleeve, skin) => {
    const placesBetween = ([fromX, fromY], [toX, toY]) => Array.from({ length: 6 }, (_, i) => [Math.round(fromX + ((toX - fromX) * i) / 5), Math.round(fromY + ((toY - fromY) * i) / 5)]);
    const upper = placesBetween(from, elbow);
    const lower = placesBetween(elbow, to);
    const places = [...upper, ...lower];
    places.forEach(([x, y], i) => { if (i > 0) { layer.rect(x - 1, y, 4, 2, OUTLINE); layer.rect(x, y - 1, 2, 4, OUTLINE); } });
    places.forEach(([x, y], i) => {
      const isHand = i >= places.length - 2;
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
  // Thin steam over a plate: a few squares that climb and bend.
  const drawSteam = (layer, x, y, time, round, { high = 9, color = P.white[4], strength = 0.55 } = {}) => {
    for (let i = 0; i < 3; i += 1) {
      const share = (((time / round + i / 3) % 1) + 1) % 1;
      const sway = Math.sin(share * 7 + i * 2) * 1.6;
      const left = x + (i - 1) * 3 + sway;
      faded(layer, arch(share) * strength, () => layer.rect(left, y - share * high, 1, 2, color));
    }
  };

  // ---- the mountains in pieces: the clouds move
  const drawPeak = (layer, [x, top, half], snow = P.white[4], ramp = P.stone) => {
    layer.shape([[x - half, 36], [x, top], [x + half, 36]], [ramp[1], ramp[1], ramp[2], ramp[2], ramp[3]]);
    layer.shape([[x, top], [x + half, 36], [x + 4, 36]], [ramp[0], ramp[0], ramp[1], ramp[1], ramp[1]]);
    for (let row = 0; row < 7; row += 1) layer.rect(x - Math.floor(row * 0.8), top + row, 1 + Math.floor(row * 1.4), 1, snow);
  };
  const PEAKS = [[18, 6, 22], [50, 2, 26], [80, 8, 22]];
  const MOUNTAINS = newLayer((layer) => {
    [P.blue[2], P.blue[2], P.blue[3], P.blue[3], P.blue[4]].forEach((color, i) => layer.rect(0, i * 8, WIDE, 40, color));
    PEAKS.forEach((peak) => drawPeak(layer, peak));
  });
  const CLOUDS = [[0, 27, 30], [24, 30, 46], [58, 27, 38]];
  const drawClouds = (layer, time, round) => {
    CLOUDS.forEach(([x, y, wide], i) => {
      const drift = Math.round(wave(time, round, i * 0.33) * 4);
      const left = i === 0 ? -8 : x;
      const long = wide + (i === 1 ? 0 : 14);
      layer.rect(left + drift, y, long, 5, P.white[3]);
      layer.rect(left + drift + 3 + Math.round(drift * 0.5), y - 2, long - 8, 2, P.white[4]);
    });
    layer.rect(0, 32, WIDE, 2, P.white[3]);
    layer.rect(0, 34, WIDE, 18, P.leaf[2]);
  };
  const drawSnowGlint = (layer, time, round) => [[17, 9, 0.9], [51, 5, 3.1], [79, 11, 4.6], [47, 8, 1.9]].forEach(([x, y, moment]) => {
    if (!isNow(time, round, [moment], 0.3)) return;
    layer.rect(x - 1, y, 3, 1, P.white[4]);
    layer.rect(x, y - 1, 1, 3, P.white[4]);
  });
  const drawMountainLife = (layer, time, round) => {
    layer.stamp(MOUNTAINS);
    drawSnowGlint(layer, time, round);
    drawClouds(layer, time, round);
  };

  // ---- Pablo and Illari
  const FUR = P.plaster;
  // x is the middle of his body. reach: how far he stretches his neck to the front and up. cheeks: 0-2 full mouth
  const drawPablo = (layer, x, floor, options = {}) => {
    const { isFlipped = true, legs = 0, reachX = 0, reachY = 0, ears = 0, chew = 0, cheeks = 0, eyesClosed = false, isAngry = false, hasBags = true, sink = 0, tail = 0 } = options;
    inked(layer, (part) => {
      const side = isFlipped ? -1 : 1;
      const put = (left, up, wide, high, color) => {
        const column = side > 0 ? x + left : x - left - wide;
        part.rect(column, floor - 24 + up, wide, high, color);
      };
      [[-5, 0, 3], [-2, 0.5, 2], [1, 0.5, 3], [4, 0, 2]].forEach(([left, phase, tone]) => {
        const swing = Math.round(Math.sin((legs + phase) * Math.PI * 2) * 1.4);
        const move = legs === 0 ? 0 : swing;
        put(left + move, 17 + sink, 2, 6 - sink, FUR[tone]);
        put(left + move, 23, 2, 1, P.black[2]);
      });
      put(-6, 11 + sink, 12, 7, FUR[3]);
      put(-5, 10 + sink, 10, 1, FUR[4]);
      put(-6, 16 + sink, 12, 2, FUR[2]);
      put(-8, 10 + sink - tail, 2, 4, FUR[4]);
      // the neck bends from the chest to wherever the head is
      const headX = 1 + Math.round(reachX);
      const headY = Math.round(reachY) + sink;
      const isStretched = Math.abs(reachX) + Math.abs(reachY) > 2;
      if (!isStretched) {
        put(2 + Math.round(reachX * 0.5), 2 + headY, 4, 11 - headY + sink, FUR[3]);
        put(5 + Math.round(reachX * 0.5), 3 + headY, 1, 9 - headY + sink, FUR[2]);
      } else {
        const length = Math.round(Math.hypot(reachX, reachY)) + 10;
        for (let i = 0; i <= length; i += 1) {
          const share = i / length;
          const bendX = (1 - share) ** 2 * 2 + 2 * share * (1 - share) * (3 + reachX * 0.25) + share ** 2 * (headX + 1);
          const bendY = (1 - share) ** 2 * (11 + sink) + 2 * share * (1 - share) * (6 + headY * 0.9) + share ** 2 * (2 + headY);
          put(Math.round(bendX), Math.round(bendY), 4, 4, share > 0.1 && i % 5 === 0 ? FUR[2] : FUR[3]);
        }
      }
      put(headX, headY, 5, 4, FUR[4]);
      put(headX + 4, 1 + headY, 3, 3 + (chew ? 1 : 0), FUR[3]);
      if (cheeks > 0) { put(headX + 2, 1 + headY, 4 + cheeks, 4, FUR[4]); put(headX + 3, 4 + headY, 3, 1, FUR[2]); }
      const earBack = ears < 0 ? -1 : 0;
      put(headX + earBack, -3 + headY + (ears < 0 ? 1 : 0), 1, 3, FUR[3]);
      put(headX + 3 + earBack, -3 + headY + (ears > 0 ? 1 : 0), 1, 3, FUR[3]);
      if (eyesClosed) put(headX + 3, 2 + headY, 2, 1, FUR[1]);
      else put(headX + 4, 1 + headY, 1, 1, OUTLINE);
      if (isAngry) put(headX + 3, headY, 2, 1, FUR[0]);
      put(headX + 6, 2 + headY, 1, 1, P.brown[2]);
      if (chew) put(headX + 5, 3 + headY, 2, 1, P.brown[1]);
      if (!hasBags) return;
      put(-5, 9 + sink, 6, 5, P.red[3]);
      put(-5, 10 + sink, 6, 1, P.gold[3]);
      put(-5, 12 + sink, 6, 1, P.blue[3]);
      if (!isStretched) put(2, 6 + headY, 4, 1, P.pink[3]);
    });
  };
  const drawIllari = (layer, x, floor, options = {}) => {
    const { isFlipped = true, legs = 'stand', sink = 0, headX = 0, headY = 0, hand, otherHand, elbowsOut = 0, flutter = 0, ...face } = options;
    const skin = T.tan;
    const side = isFlipped ? -1 : 1;
    inked(layer, (part) => {
      const ground = brushAt(part, x, floor, isFlipped);
      const body = movedBy(ground, 0, sink);
      const head = movedBy(ground, headX, sink + headY);
      legsOn(ground, legs, P.blue, P.brown);
      LOOK_TOOLS.chest(body, P.red, skin, { left: 'none', right: 'none' });
      const wing = Math.round(flutter);
      body(0, 10, 12, 8, P.red[2]);
      body(-wing, 14, 12 + wing, 4, P.red[2]);
      [[11, P.gold[3]], [13, P.teal[3]], [15, P.pink[3]], [17, P.gold[3]]].forEach(([y, color]) => body(y > 13 ? -wing : 0, y, 12 + (y > 13 ? wing : 0), 1, color));
      if (!hand) body(10, 13, 3, 2, skin[3]);
      faceOf(head, skin, face);
      head(1, -1, 10, 2, P.black[2]);
      [[0, 3], [10, 2]].forEach(([left, tone]) => { head(left, 1, 2, 9, P.black[tone]); head(left, 9, 2, 1, P.pink[3]); });
      head(-1, -2, 14, 1, P.brown[2]);
      head(2, -5, 8, 3, P.brown[3]);
      head(2, -3, 8, 1, P.gold[3]);
    });
    const shoulder = [Math.round(x) + 3 * side, floor - 12 + sink];
    if (elbowsOut > 0) { // both arms are up, with the elbows to the sides
      const middle = floor - 12 + sink;
      const elbowAt = (way, place) => [Math.round(x) + way * (5 + elbowsOut), (middle + place[1]) / 2 + 2];
      drawBentArm(layer, [Math.round(x) - 6, middle], elbowAt(-1, otherHand), otherHand, P.red, skin);
      drawBentArm(layer, [Math.round(x) + 4, middle], elbowAt(1, hand), hand, P.red, skin);
      return;
    }
    if (otherHand) drawArm(layer, [Math.round(x) - 5 * side, floor - 12 + sink], otherHand, P.red, skin, 0);
    if (hand) drawArm(layer, shoulder, hand, P.red, skin, 1);
  };
  const PABLO_X = 61;
  const ILLARI_X = 74;

  // ---- 1
  const quiet = {
    intro: 0,
    loop: 6,
    make() {
      return (layer, time) => {
        const isChewing = time < 3.6 && wave(time, 0.6) > 0;
        const ears = isNow(time, 6, [1.2, 4.1], 0.25) ? 1 : isNow(time, 6, [4.5], 0.3) ? -1 : 0;
        const look = track(time, [[3.7, 0], [4, 1], [5.2, 1], [5.5, 0]]);
        drawMountainLife(layer, time, 6);
        drawAl(layer, 30, 46, { headY: wave(time, 3) > 0.4 ? 1 : 0, eyeX: time > 3.9 && time < 5.3 ? 1 : 0, eyesClosed: isNow(time, 6, [0.5, 2.9]), sway: wave(time, 3, 0.2) * 0.9 });
        drawPablo(layer, PABLO_X, 46, { ears, chew: isChewing ? 1 : 0, reachX: look, eyesClosed: isNow(time, 6, [2.1, 5.6]) });
        drawIllari(layer, ILLARI_X, 46, { headY: wave(time, 6, 0.3) > 0.4 ? 1 : 0, eyesClosed: isNow(time, 6, [1.7, 4.8]), eyeX: time > 2.2 && time < 3.3 ? 1 : 0 });
        drawSupper(layer, time, 3);
        PLATES_X.forEach((x, i) => drawSteam(layer, x + 5, 34, time + i * 0.7, 3, { color: P.white[4] }));
      };
    },
  };
  newLayer((layer) => {
    [P.blue[2], P.blue[3], P.blue[3], P.blue[4], P.blue[4]].forEach((color, i) => layer.rect(0, i * 8, WIDE, 52, color));
    [[10, 12, 20], [44, 6, 26]].forEach((peak) => drawPeak(layer, peak));
    for (let y = 30; y < 52; y += 1) { // two green walls and a river, far below
      layer.rect(0, y, WIDE, 1, P.teal[1]);
      const narrow = (y - 30) / 22;
      layer.rect(0, y, 30 - narrow * 16, 1, P.leaf[1]);
      layer.rect(52 + narrow * 12, y, 44, 1, P.leaf[0]);
      const river = 40 + Math.round(Math.sin(y / 3.4) * 3);
      layer.rect(river, y, 2 + narrow * 4, 1, P.blue[3]);
    }
    layer.outlined((part) => { // the rock on the other side
      part.rect(69, 31, 30, 22, P.stone[2]);
      part.rect(69, 31, 30, 3, P.grass[2]);
      part.rect(69, 31, 30, 1, P.grass[3]);
      [[72, 37, 6], [84, 41, 7], [75, 45, 5], [88, 36, 4]].forEach(([x, y, wide]) => part.rect(x, y, wide, 2, P.stone[1]));
      part.rect(69, 34, 2, 18, P.stone[3]);
    });
  });

  MOVING_PICTURES['al-liance-llama-trader'] = quiet;
}
