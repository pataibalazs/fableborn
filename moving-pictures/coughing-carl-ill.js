// Coughing Carl has made many people ill: the graveyard at night, five times.
{
  const TAU = Math.PI * 2;
  // How far something is between two moments, from 0 to 1.
  const shareOf = (time, from, to) => clamp((time - from) / (to - from), 0, 1);
  const easeOut = (share) => 1 - (1 - share) ** 3;
  // Up and down again, 1 at the top.
  const hopOf = (share) => 4 * share * (1 - share);
  // A soft to and fro between -1 and 1, one round in so many seconds.
  const swing = (time, seconds, shift = 0) => Math.sin((time / seconds + shift) * TAU);
  const isBetween = (time, from, to) => time >= from && time < to;
  const BLINK_SECONDS = 0.14;
  const isBlinkAt = (time, moments) => moments.some((moment) => isBetween(time, moment, moment + BLINK_SECONDS));
  const drawnOnce = (draw) => {
    const layer = new PixelLayer(DEAL_PICTURE.width, DEAL_PICTURE.height);
    draw(layer);
    return layer;
  };
  // A small thing with an outline, on a layer of its own.
  const thingOf = (wide, tall, draw) => {
    const thing = new PixelLayer(wide, tall);
    thing.outlined(draw);
    return thing;
  };
  const withAlpha = (layer, alpha, draw) => {
    const { context } = layer;
    const before = context.globalAlpha;
    context.globalAlpha = before * clamp(alpha, 0, 1);
    draw();
    context.globalAlpha = before;
  };
  // Somebody whose legs, body and head move on their own. Every pose is drawn only once.
  const actorOf = (look, isFlipped = false) => {
    const known = new Map();
    const partsFor = (pose) => {
      const name = JSON.stringify(pose);
      if (!known.has(name)) {
        const wholePose = { ...STANDING, ...pose };
        const parts = personSprite(look, wholePose, isFlipped, 1);
        known.set(name, parts);
        forgetDrawings(look);
      }
      return known.get(name);
    };
    return (layer, x, floor, { lift = 0, sink = 0, nod = 0, lean = 0, ...pose } = {}) => {
      const { legs, body, head } = partsFor(pose);
      const left = Math.round(x) - SPRITE.footX;
      const top = Math.round(floor - lift) - SPRITE.footY;
      const bodyTop = top + Math.round(sink);
      const rise = Math.max(0, -Math.round(sink) - Math.min(0, Math.round(nod)));
      for (let row = rise; row >= 0; row -= 1) layer.stamp(legs, left, top - row); // no gap above the feet
      layer.stamp(body, left + Math.round(lean / 2), bodyTop);
      layer.stamp(head, left + Math.round(lean), bodyTop + Math.round(nod));
    };
  };
  // The sky of drawEveningOutside() without its stars, because they twinkle here.
  const drawDarkSky = (layer) => {
    const { width, height } = DEAL_PICTURE;
    const { blue } = PALETTE;
    layer.rect(0, 0, width, 18, blue[0]);
    layer.rect(0, 18, width, 14, '#24296b');
    layer.rect(0, 32, width, height, blue[1]);
  };
  const STAR_COUNT = 26;
  const drawStars = (layer, time, loop) => {
    const { white } = PALETTE;
    for (let i = 0; i < STAR_COUNT; i += 1) {
      const x = Math.floor(noiseAt(i, 3) * DEAL_PICTURE.width);
      const y = Math.floor(noiseAt(i, 4) * 26);
      const isBright = i % 4 === 0;
      const rounds = 1 + (i % 3);
      const light = swing(time, loop / rounds, noiseAt(i, 5));
      const tones = isBright ? [white[1], white[4], white[4]] : ['#4a4a86', white[0], white[1]];
      const tone = light < -0.7 ? 0 : light > 0.85 ? 2 : 1;
      layer.dot(x, y, tones[tone]);
    }
  };
  // A small cloud that grows, drifts and is gone. share runs from 0 to 1.
  const drawPuff = (layer, { x, y, share, size = 3, color = '#ffffff', strength = 0.6 }) => {
    if (share <= 0 || share >= 1) return;
    const radius = Math.round(1 + size * easeOut(share));
    const left = 1 - share;
    withAlpha(layer, strength * left, () => {
      fillDisc(layer, Math.round(x), Math.round(y), radius, color);
      fillDisc(layer, Math.round(x + radius), Math.round(y + 1), Math.max(1, radius - 1), color);
    });
  };

  const { grass, gold, white, grey, black, red, green, purple, wood, dirt} = PALETTE;
  const { figure, chest, headOf, shortHair, dots, paint } = LOOK_TOOLS;

  // ---- Carl, as in cast/today-looks.js, but his hat, his flies and his arms move
  const SICK = ['#46552f', '#75884a', '#a3b566', '#c6d389', '#e4ebba'];
  const CARL_SPOTS = [[3, 3], [8, 2], [3, 6], [7, 8], [9, 3], [5, 8]];
  const PURSE_ROWS = ['..tt..', '..rr..', '.dddd.', 'dllddd', 'dlggdd', 'ddggdD', '.dddD.'];
  const PURSE_COLORS = { t: dirt[4], r: red[2], d: dirt[3], l: dirt[4], D: dirt[2], g: gold[3] };
  const drawPurse = (brush) => {
    paint(brush, PURSE_ROWS, PURSE_COLORS, 13, 12);
    brush(15, 19, 1, 5, wood[3]);
  };
  const drawHandAtMouth = (brush) => {
    brush(8, 12, 4, 2, black[3]);
    brush(11, 10, 2, 3, black[3]);
    brush(10, 7, 3, 3, SICK[3]);
    brush(10, 9, 3, 1, SICK[2]);
  };
  const drawHandOnHeart = (brush) => {
    brush(8, 14, 4, 2, black[3]);
    brush(6, 13, 2, 2, SICK[3]);
  };
  const carlLook = (name, right, drawMore) => {
    const look = figure((brush, pose, legs) => {
      legs(dirt);
      chest(brush, black, SICK, { right });
      brush(5, 10, 2, 7, white[3]);
      paint(brush, ['g.g', 'ggg'], { g: green[3] }, 4, 10);
      headOf(brush, pose, { skin: SICK });
      if (!pose.eyesClosed) {
        dots(brush, [[5, 4], [8, 4]], SICK[2]);
        brush(4, 3, 2, 1, SICK[1]);
        brush(8, 3, 2, 1, SICK[1]);
        dots(brush, [[5, 6], [8, 6]], SICK[2]);
      }
      brush(4, 6, 2, 1, purple[3]);
      brush(8, 6, 2, 1, purple[3]);
      brush(10, 5, 1, 2, red[3]);
      shortHair(brush, grey);
      CARL_SPOTS.forEach(([x, y]) => brush(x, y, 1, 1, red[2]));
      drawMore(brush);
    });
    return { ...look, id: `karcsi-${name}` };
  };
  const HAT = { wide: 18, tall: 11, middle: 9, brim: 8 }; // the brim lies on the head
  const drawnHat = () => thingOf(HAT.wide, HAT.tall, (part) => {
    part.rect(2, 8, 14, 1, black[2]);
    part.rect(5, 2, 8, 6, black[2]);
    part.rect(11, 2, 2, 5, black[3]);
    part.rect(5, 6, 8, 1, red[2]);
  });
  const CARL_X = 82;
  const CARL_FLOOR = 48;
  const HEAD_TOP = CARL_FLOOR - 24;
  const makeCarl = (x = CARL_X, floor = CARL_FLOOR) => {
    const hat = drawnHat();
    const poses = {
      purse: actorOf(carlLook('purse', 'out', drawPurse), true),
      hand: actorOf(carlLook('hand', 'out', () => {}), true),
      mouth: actorOf(carlLook('mouth', 'none', drawHandAtMouth), true),
      bare: actorOf(carlLook('bare', 'none', () => {}), true), // the arm is drawn by the scene
      heart: actorOf(carlLook('heart', 'none', drawHandOnHeart), true),
    };
    const stick = new PixelLayer(SPRITE.width, SPRITE.height);
    stick.outlined((part) => drawPurse(gridBrush(part, SPRITE.footX - 6, SPRITE.footY - 24, true)));
    return (layer, { arm = 'purse', stickAside = 0, stickUp = 0, hatUp = 0, hatAside = 0, hatPlace = null, moveX = 0, ...pose } = {}) => {
      const { nod = 0, sink = 0, lift = 0, lean = 0 } = pose;
      const middle = x + moveX;
      const isHandBusy = arm !== 'purse'; // then the stick stands in the ground beside him
      if (isHandBusy) layer.stamp(stick, middle - SPRITE.footX + Math.round(stickAside), floor - SPRITE.footY - Math.round(stickUp));
      poses[arm](layer, middle, floor, pose);
      const headDrop = Math.round(sink) + Math.round(nod);
      const hatX = hatPlace ? hatPlace[0] : middle - HAT.middle + Math.round(lean) + hatAside;
      const hatY = hatPlace ? hatPlace[1] : floor - 24 - HAT.brim + headDrop - hatUp - lift;
      layer.stamp(hat, hatX, hatY);
    };
  };
  // Three flies around the hat. fright from 0 to 1 drives them away.
  const FLY_PLACES = [[9, 2, 1], [-9, -5, 2], [8, -7, 3]];
  const drawFlies = (layer, time, loop, fright = 0, moveX = 0) => {
    FLY_PLACES.forEach(([right, down, rounds], i) => {
      const far = 1 + fright * 1.1;
      const aside = swing(time, loop / (rounds * 2), i * 0.3) * 3;
      const up = swing(time, loop / (rounds * 3), i * 0.21) * 2;
      const x = CARL_X + moveX + right * far + aside;
      const y = HEAD_TOP + down * far + up;
      layer.dot(x, y, OUTLINE);
      const isWingUp = Math.floor(time * 10 + i) % 2 === 0;
      if (isWingUp) layer.dot(x + 1, y - 1, grey[1]);
    });
  };

  // ---- a cough: the moments count from its beginning. He breathes in, coughs, and coughs once more.
  const COUGH_SECONDS = 1.7;
  const coughPose = (seconds) => {
    if (seconds < 0 || seconds > COUGH_SECONDS) return null;
    if (seconds < 0.55) return { nod: -1, hatUp: 0, eyesClosed: seconds > 0.3, force: 0 };
    const isFirst = seconds < 1;
    const begun = isFirst ? 0.55 : 1.05;
    const share = shareOf(seconds, begun, begun + 0.42);
    const isLoud = share < 0.55;
    const hatHigh = isFirst ? 4 : 2;
    return { nod: isLoud ? 1 : 0, sink: isLoud ? 1 : 0, mouthOpen: isLoud, eyesClosed: true, hatUp: Math.round(hopOf(share) * hatHigh), force: 1 - share };
  };
  const drawCoughClouds = (layer, seconds, { reach = 16, size = 2, x = CARL_X - 10, y = HEAD_TOP + 9 } = {}) => {
    [[0.58, 1], [1.08, 0.7]].forEach(([begun, strong]) => {
      const share = shareOf(seconds, begun, begun + 1.1);
      const far = easeOut(share) * reach * strong;
      drawPuff(layer, { x: x - far, y: y - share * 2, share, size: size * strong, color: SICK[4], strength: 0.55 });
    });
  };
  // His hat stands still, only a cough makes it hop.
  const calmCarl = (time, blinks) => ({ eyesClosed: isBlinkAt(time, blinks) });

  // ---- the hill
  const MOON = { x: 57, y: 10, radius: 6 };
  const BACK_ROW = { xs: [10, 20, 30, 40, 50], floor: 35, size: 6 };
  const FRONT_ROW = { xs: [4, 17, 30, 43, 56], floor: 48, size: 10 };
  const CANDLES = [[26, 35], [46, 35], [13, 48], [39, 48], [65, 48]];
  const drawHill = (layer) => {
    fillLuckEllipse(layer, 34, 46, 60, 16, grass[1]);
    fillLuckEllipse(layer, 34, 47, 60, 16, grass[0]);
    layer.rect(0, 47, DEAL_PICTURE.width, 5, grass[0]);
  };
  const drawRow = (layer, { xs, floor, size }) => xs.forEach((x) => drawLuckGrave(layer, x, floor, size, false));
  // wind from -1 to 1 bends the flame, size 0 is a candle that has gone out.
  const drawCandle = (layer, [x, floor], time, loop, { size = 1, wind = 0, index = 0 } = {}) => {
    layer.rect(x, floor - 2, 1, 2, white[4]);
    if (size <= 0) return;
    const flicker = swing(time, loop / (5 + index), index * 0.37) + swing(time, loop / 9, index * 0.13);
    const radius = Math.round((flicker > 0.5 ? 7 : 6) * size);
    if (radius > 1) drawGlow(layer, x, floor - 3, radius);
    layer.dot(x, floor - 3, gold[4]);
    const isTall = flicker > -0.5;
    const tipX = x + Math.round(wind + (flicker > 1.2 ? 1 : 0));
    if (isTall && size > 0.7) layer.dot(tipX, floor - 4, gold[3]);
  };
  const drawCandles = (layer, time, loop, options = {}) => CANDLES.forEach((place, index) => drawCandle(layer, place, time, loop, { ...options, index }));

  // 1 ---- everything lives
  const USUAL_LOOP = 6;
  const usual = {
    intro: 0,
    loop: USUAL_LOOP,
    make() {
      const carl = makeCarl();
      const hill = drawnOnce((layer) => {
        drawHill(layer);
        drawRow(layer, BACK_ROW);
        drawRow(layer, FRONT_ROW);
      });
      return (layer, time) => {
        const coughTime = time - 2.4;
        const cough = coughPose(coughTime);
        const calm = calmCarl(time, [1.1, 5.2]);
        const windShare = shareOf(coughTime, 0.7, 2);
        const wind = -Math.sin(windShare * Math.PI) * 1.2;
        const fright = Math.sin(shareOf(coughTime, 0.4, 3) * Math.PI);
        drawDarkSky(layer);
        drawStars(layer, time, USUAL_LOOP);
        drawPictureMoon(layer, MOON.x, MOON.y, MOON.radius);
        layer.stamp(hill);
        drawCandles(layer, time, USUAL_LOOP, { wind });
        drawFlies(layer, time, USUAL_LOOP, fright);
        carl(layer, cough ?? calm);
        drawCoughClouds(layer, coughTime);
      };
    },
  };
  const GHOST_ROWS = ['..wwwww..', '.wwwwwww.', 'wwwwwwwWv', 'wwkwwkwWv', 'wwkwwkwWv', 'wwwwwwwWv', 'wwwwwwwWv', 'wwwwwwwWv', 'wwwwwwwWv'];
  Object.assign([...GHOST_ROWS], { 3: 'wwwwwwwWv', 4: 'wwkwwkwWv' });

  MOVING_PICTURES['coughing-carl-ill'] = usual;
}
