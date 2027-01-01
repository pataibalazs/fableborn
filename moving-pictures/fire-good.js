// The house that burnt down stands again, with the picture of the king over the hearth: five times.
{
  const TAU = Math.PI * 2;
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

  const { stone, green, red, orange, gold, white, purple, skin, brown, blue} = PALETTE;
  const WIDE = DEAL_PICTURE.width;
  const TALL = DEAL_PICTURE.height;
  const FRESH = ['#7d4a2c', '#b87a3e', '#dba45a', '#f3cf8b']; // new wood
  const ROOM = { left: 16, right: 80, top: 7, bottom: 37 };
  const PORTRAIT = { x: 39, y: 4 };
  const ROUND = 6; // seconds

  // ---- the new room, as in deals/fire-pictures.js
  const drawRoomShell = (layer) => {
    const { left, right, top, bottom } = ROOM;
    const [wallPlain, wallDark] = ['#f3dfae', '#e0c288'];
    const [sideLight, sideDark, sideLine] = ['#dcbc84', '#e9cf9a', '#b87a3e'];
    const [floorPlain, floorLine] = ['#d9a562', '#b9834a'];
    const beam = ['#c0935a', '#7d4a2c', '#e5b066'];
    fillCorners(layer, [[0, 0], [WIDE, 0], [right, top], [left, top]], beam[0]);
    fillCorners(layer, [[left, bottom], [right, bottom], [WIDE + 14, TALL], [-14, TALL]], floorPlain);
    fillCorners(layer, [[0, 0], [left, top], [left, bottom], [-14, TALL], [-14, 0]], sideLight);
    fillCorners(layer, [[right, top], [WIDE, 0], [WIDE + 14, 0], [WIDE + 14, TALL], [right, bottom]], sideDark);
    layer.rect(left, top, right - left, bottom - top, wallPlain);
    for (let x = left; x < right; x += 7) layer.rect(x, top, 1, bottom - top, wallDark);
    for (let share = 0.08; share < 1; share += 0.105) {
      const farX = between(left, right, share);
      const nearX = between(-26, WIDE + 26, share);
      layer.line(farX, bottom, nearX, TALL, floorLine);
    }
    [0.3, 0.68].forEach((share) => {
      const postTop = between(0, top, share);
      const postEnd = between(TALL + 4, bottom, share);
      layer.rect(between(-4, left, share), postTop, 2, postEnd - postTop, sideLine);
      layer.rect(between(WIDE + 2, right, share), postTop, 2, postEnd - postTop, sideLine);
    });
    [0.12, 0.42, 0.7, 0.9].forEach((share, i) => {
      const y = Math.round(between(0, top, share));
      const from = between(0, left, share);
      const to = between(WIDE, right, share);
      const thick = i < 2 ? 2 : 1;
      layer.rect(from, y, to - from, thick, beam[2]);
      layer.rect(from, y + thick, to - from, 1, beam[1]);
    });
    layer.line(left, top, left, bottom, OUTLINE);
    layer.line(right, top, right, bottom, OUTLINE);
    layer.rect(left, bottom, right - left, 1, OUTLINE);
    layer.rect(left, top, right - left, 1, OUTLINE);
    [[21, 12], [67, 12]].forEach(([x, y]) => layer.outlined((part) => {
      part.rect(x, y, 9, 13, FRESH[1]);
      part.rect(x + 1, y + 1, 7, 11, '#3d3a80');
      part.rect(x + 1, y + 8, 7, 4, '#a86f9c');
      part.rect(x + 4, y + 1, 1, 11, FRESH[1]);
    }));
  };
  const drawHearth = (layer) => layer.outlined((part) => {
    part.rect(36, 7, 25, 30, stone[3]);
    part.rect(33, 26, 31, 2, stone[4]);
    part.rect(41, 29, 15, 8, '#3a1a24');
    part.rect(31, 37, 35, 2, stone[2]);
    [[37, 10], [57, 14], [37, 19], [57, 22], [36, 31], [58, 33]].forEach(([x, y]) => part.rect(x, y, 3, 1, stone[2]));
  });
  const drawWreath = (layer) => {
    layer.outlined((part) => [[37, 23], [40, 25], [44, 25], [48, 25], [52, 25], [56, 25], [58, 23]].forEach(([x, y]) => part.rect(x, y, 3, 2, green[2])));
    [[39, 25], [46, 26], [53, 26], [58, 24]].forEach(([x, y]) => layer.dot(x, y, '#ff7f9c'));
  };
  // The king in his golden frame can look about, close his eyes and eat.
  const drawnPortrait = ({ look = 0, lid = 'open', mouth = 'shut', hasBread = false } = {}) => thingOf(23, 25, (part) => {
    const [x, y] = [2, 2];
    part.rect(x, y, 19, 21, gold[2]);
    part.rect(x, y, 19, 1, gold[4]);
    part.rect(x, y, 1, 21, gold[4]);
    part.rect(x + 2, y + 2, 15, 17, '#4a6a9c');
    part.rect(x + 4, y + 14, 11, 5, red[2]);
    part.rect(x + 8, y + 14, 3, 2, gold[3]);
    part.rect(x + 5, y + 6, 9, 8, brown[2]);
    part.rect(x + 6, y + 7, 7, 4, skin[3]);
    [7, 11].forEach((right, i) => {
      const isShut = lid === 'shut' || (lid === 'wink' && i === 1);
      if (isShut) part.rect(x + right - (i === 0 ? 0 : 1), y + 9, 2, 1, brown[1]);
      else part.rect(x + right + look, y + 8, 1, 2, OUTLINE);
    });
    part.rect(x + 6, y + 11, 7, 3, brown[1]);
    if (mouth === 'shut') part.rect(x + 8, y + 11, 3, 1, red[1]);
    if (mouth === 'smile') {
      part.rect(x + 7, y + 11, 1, 1, red[2]);
      part.rect(x + 8, y + 12, 3, 1, red[2]);
      part.rect(x + 11, y + 11, 1, 1, red[2]);
    }
    if (mouth === 'left' || mouth === 'right') { // one cheek is full
      const cheek = mouth === 'left' ? 5 : 12;
      part.rect(x + cheek, y + 10, 2, 2, skin[3]);
      part.rect(x + (mouth === 'left' ? 7 : 9), y + 12, 3, 1, red[1]);
    }
    if (hasBread) { // he holds it in the painting now, and one end is bitten
      part.rect(x + 6, y + 15, 8, 3, '#c9783a');
      part.rect(x + 7, y + 14, 6, 1, '#e9a75a');
      [8, 11].forEach((right) => part.rect(x + right, y + 14, 1, 2, '#f6cf8c'));
      part.rect(x + 13, y + 14, 1, 2, red[2]);
      part.rect(x + 5, y + 16, 2, 2, skin[3]);
      part.rect(x + 13, y + 16, 2, 2, skin[3]);
    }
    part.rect(x + 5, y + 5, 9, 1, gold[2]);
    [5, 9, 13].forEach((right) => part.rect(x + right, y + 3, 1, 2, gold[3]));
  });
  const makePortrait = () => {
    const known = new Map();
    return (layer, pose = {}, aside = 0, up = 0) => {
      const name = JSON.stringify(pose);
      if (!known.has(name)) known.set(name, drawnPortrait(pose));
      layer.stamp(known.get(name), PORTRAIT.x - 2 + aside, PORTRAIT.y - 2 - up);
    };
  };
  const drawRug = (layer, share = 1) => {
    const wide = Math.round(40 * share);
    if (wide < 2) return;
    layer.outlined((part) => part.rect(29, 45, wide, 5, '#c0453c'));
    layer.rect(29, 46, wide, 1, '#ffd35e');
    layer.rect(29, 48, wide, 1, '#ffd35e');
    if (share < 1) layer.outlined((part) => part.rect(28 + wide, 43, 4, 6, '#a8383a'));
  };

  // ---- fire and its light
  const TONGUES = Array.from({ length: 4 }, (tongue, i) => {
    const x = 43 + i * 3;
    const noise = noiseAt(x, 2, 11);
    const edge = Math.min(1, 0.55 + Math.min(x - 43, 54 - x) / 9);
    return { x: x + noiseAt(x, 2, 12) * 2 - 1, high: (0.5 + noise * 0.5) * edge, half: 3 * (0.7 + noise * 0.35), turn: noise * 6, rounds: 5 + (i % 3) };
  });
  const FLAME_TONES = [[red[2], 1], [red[3], 0.86], [orange[3], 0.68], [gold[3], 0.46], [gold[4], 0.26]];
  const drawFire = (layer, time, loop, tall = 8) => {
    if (tall <= 0) return;
    FLAME_TONES.forEach(([color, size]) => TONGUES.forEach(({ x, high, half, turn, rounds }) => {
      const leap = 1 + 0.28 * swing(time, loop / rounds, turn) + 0.14 * swing(time, loop / (rounds * 2 + 1), turn * 2);
      const rows = Math.max(1, Math.round(tall * high * size * leap));
      for (let row = 0; row < rows; row += 1) {
        const share = row / rows;
        const reach = half * (0.45 + size * 0.55) * (1 - share) ** 0.75;
        const sway = Math.sin(share * 3.4 + turn - (time / loop) * rounds * TAU) * share * half * 0.8;
        const left = Math.round(x + sway - reach);
        layer.rect(left, 36 - row, Math.max(1, Math.round(reach * 2)), 1, color);
      }
    }));
  };
  const SPARKS = Array.from({ length: 5 }, (spark, i) => ({ x: 44 + noiseAt(i, 51) * 9, start: noiseAt(i, 52), side: noiseAt(i, 53) * 4 - 2 }));
  const drawSparks = (layer, time, loop) => SPARKS.forEach(({ x, start, side }) => {
    const share = (time / (loop / 3) + start) % 1;
    const isSeen = share < 0.75;
    if (isSeen) layer.dot(x + side * share, 33 - share * 7, share < 0.4 ? gold[4] : orange[3]);
  });
  const drawnShade = (radius, { color = '14, 9, 40', most = 0.45, warmth = 0.1 } = {}) => drawnOnce((layer) => {
    const steps = 6;
    for (let y = 0; y < TALL; y += 1) {
      for (let x = 0; x < WIDE; x += 1) {
        const near = 1 - Math.hypot(x - 48, y - 26) / radius;
        const share = clamp(near * 1.5, 0, 1);
        const step = clamp(Math.round(share * steps + ditherAt(x, y) * 0.6), 0, steps);
        const light = step / steps;
        if (light < 1) layer.dot(x, y, `rgba(${color}, ${most * (1 - light)})`);
        if (light > 0) layer.dot(x, y, `rgba(255, 150, 60, ${warmth * light})`);
      }
    }
  });
  const makeFlickeringShade = () => {
    const shades = [63, 66, 69].map((radius) => drawnShade(radius));
    return (layer, time, loop) => {
      const flicker = swing(time, loop / 5) + swing(time, loop / 8, 0.3);
      const index = flicker > 0.9 ? 2 : flicker < -0.9 ? 0 : 1;
      layer.stamp(shades[index]);
    };
  };

  // ---- the people who live here
  const FATHER = { x: 12, floor: 50 };
  const GIRL = { x: 26, floor: 50 };
  const BAKER = { x: 79, floor: 50 };
  const drawBread = (brush, x = 12, y = 8) => {
    brush(x, y + 1, 9, 4, '#c9783a');
    brush(x + 1, y, 7, 1, '#e9a75a');
    [x + 2, x + 5].forEach((cut) => brush(cut, y, 1, 2, '#f6cf8c'));
  };
  const drawOutstretchedArm = (brush, cloth, tone = skin) => {
    brush(10, 11, 3, 3, cloth[2]);
    brush(10, 11, 3, 1, cloth[3]);
    brush(12, 12, 2, 2, cloth[2]);
    brush(14, 12, 2, 2, tone[3]);
  };
  const drawRaisedArm = (brush, cloth, top, x = 10) => {
    brush(x, top + 6, 3, 3, cloth[2]);
    brush(x + 1, top + 2, 2, 5, cloth[2]);
    brush(x + 1, top, 2, 2, skin[3]);
  };
  const bakerLook = (name, front) => ({ id: `tuz-baker-${name}`, hair: 'gold', top: 'purple', skirt: true, apron: true, raised: 'right', front });
  const makeBaker = () => {
    const actors = {
      bread: actorOf(bakerLook('bread', (brush) => {
        drawBread(brush);
        drawOutstretchedArm(brush, purple);
      }), true),
      empty: actorOf(bakerLook('empty', (brush) => drawOutstretchedArm(brush, purple)), true),
      high: actorOf(bakerLook('high', (brush) => {
        drawBread(brush, 9, -1);
        drawRaisedArm(brush, purple, 4);
      }), true),
    };
    return (layer, { arm = 'bread', moveX = 0, ...pose } = {}) => actors[arm](layer, BAKER.x + moveX, BAKER.floor, pose);
  };
  const makeFamily = () => {
    const [fatherLook, girlLook] = LATE_LOOKS.fire.members.map(({ look }) => look);
    // Their faces are clean; only the clothes still show the fire.
    const drawMarks = (brush, ramp, places) => places.forEach(([x, y, wide]) => brush(x, y, wide, 1, ramp[0]));
    const withMarks = (look, ramp, places) => ({ ...look, id: `${look.id}-marks`, face: undefined, front: (brush) => {
      drawMarks(brush, ramp, places);
      look.front?.(brush);
    } });
    const cleanFather = withMarks(fatherLook, blue, [[3, 12, 2], [4, 13, 1], [7, 15, 2]]);
    const cleanGirl = withMarks(girlLook, red, [[5, 14, 2], [7, 17, 1]]);
    const father = actorOf(cleanFather);
    const girl = actorOf(cleanGirl);
    const gladGirl = actorOf({ ...cleanGirl, id: 'tuz-girl-glad', front: (brush) => {
      drawRaisedArm(brush, red, 0, 11);
      drawRaisedArm(brush, red, 0, -3);
    } });
    return {
      father: (layer, { moveX = 0, ...pose } = {}) => father(layer, FATHER.x + moveX, FATHER.floor, pose),
      girl: (layer, { moveX = 0, isGlad = false, ...pose } = {}) => (isGlad ? gladGirl : girl)(layer, GIRL.x + moveX, GIRL.floor, pose),
    };
  };
  const calmFather = (time) => {
    const breath = swing(time, ROUND / 2) > 0.3 ? 1 : 0;
    return { smiling: true, sink: breath, eyesClosed: isBlinkAt(time, [1.4, 4.7]) };
  };
  const calmGirl = (time) => {
    const isHopping = isBetween(time, 2.4, 3.2);
    const hop = isHopping ? Math.round(hopOf(((time - 2.4) / 0.4) % 1) * 2) : 0;
    const breath = swing(time, ROUND / 3, 0.3) > 0.5 ? 1 : 0;
    return { smiling: true, lift: hop, nod: isHopping ? 0 : breath, eyesClosed: isBlinkAt(time, [0.6, 3.9]) };
  };
  const calmBaker = (time) => {
    const isSmelling = isBetween(time, 4.1, 5.2);
    const breath = swing(time, ROUND / 2, 0.45) > 0.3 ? 1 : 0;
    return { smiling: true, sink: isSmelling ? 0 : breath, nod: isSmelling ? 1 : 0, eyesClosed: isSmelling || isBlinkAt(time, [2.1]) };
  };
  const drawSteam = (layer, time, loop, x = 68, y = 33) => [0, 0.5].forEach((start, i) => {
    const share = (time / (loop / 2) + start) % 1;
    const strength = Math.sin(share * Math.PI) * 0.7;
    withAlpha(layer, strength, () => {
      for (let row = 0; row < 4; row += 1) {
        const aside = Math.round(Math.sin(share * 7 + row * 1.1 + i * 2));
        layer.dot(x - 2 + i * 4 + aside, y - share * 9 - row, white[4]);
      }
    });
  });
  const drawWindowStars = (layer, time, loop) => [[23, 14, 1], [28, 17, 2], [69, 16, 2], [74, 14, 3]].forEach(([x, y, rounds]) => {
    const isSeen = swing(time, loop / rounds, x * 0.1) > -0.2;
    if (isSeen) layer.dot(x, y, white[2]);
  });
  const drawnRoom = () => drawnOnce((layer) => {
    drawRoomShell(layer);
    drawHearth(layer);
  });

  // 1 ---- everything lives
  const usual = {
    intro: 0,
    loop: ROUND,
    make() {
      const room = drawnRoom();
      const wreath = drawnOnce(drawWreath);
      const rug = drawnOnce(drawRug);
      const drawPortrait = makePortrait();
      const drawShade = makeFlickeringShade();
      const { father, girl } = makeFamily();
      const baker = makeBaker();
      return (layer, time) => {
        layer.stamp(room);
        drawWindowStars(layer, time, ROUND);
        drawFire(layer, time, ROUND);
        drawSparks(layer, time, ROUND);
        drawPortrait(layer);
        layer.stamp(wreath);
        drawShade(layer, time, ROUND);
        layer.stamp(rug);
        father(layer, calmFather(time));
        girl(layer, calmGirl(time));
        baker(layer, calmBaker(time));
        drawSteam(layer, time, ROUND);
      };
    },
  };

  MOVING_PICTURES['fire-good'] = usual;
}
