// Sir Rave of the Crab gives a party for the whole town, five times.
{
  const TAU = Math.PI * 2;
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

  const { red, gold, green, blue, wood, white, plaster, grass} = PALETTE;
  const { paint, dots, figure, chest, headOf, shortHair } = LOOK_TOOLS;
  const PARTY = 6; // seconds of one round
  const BEATS = 8; // in one round
  const BEAT = PARTY / BEATS;
  const GROUND = 46;
  const beatOf = (time) => Math.floor(time / BEAT + 1e-6);
  const inBeat = (time) => (time / BEAT + 1e-6) % 1;
  // Everybody is down on the beat and up between two of them.
  const bounceOf = (time) => Math.sin(inBeat(time) * Math.PI);

  // ---- the crab, as in cast/today-looks.js, but all of it can move
  const OPEN_CLAW = ['..RR....rr.', '.LRR....rrr', 'LRRR....rrr', 'LRRRR..rrrd', 'LRRRRRRrrrd', '.RRRRRRrrd.', '..RRRRrrd..', '...rrrdd...'];
  const SHUT_CLAW = ['....RRrr...', '..LRRRrrr..', '.LRRRRrrrr.', 'LRRRRRrrrrd', 'LRRRRRRrrrd', '.RRRRRRrrd.', '..RRRRrrd..', '...rrrdd...'];
  const CRAB_SHEET = { wide: 72, tall: 72, left: 30, top: 38 }; // where the square 0, 0 of the kit is
  const LEG_JOINTS = [[7, 17, 9], [11, 15, 14], [12, 12, 19]];
  const drawClaw = (brush, x, y, isRight, isOpen) => {
    const rows = isOpen ? OPEN_CLAW : SHUT_CLAW;
    const turned = isRight ? rows.map((row) => [...row].reverse().join('')) : rows;
    const colors = { L: red[4], R: red[3], r: red[isRight ? 2 : 3], d: red[2] };
    paint(brush, turned, colors, x - 5, y - 5);
  };
  const drawCrabLegs = (brush, down, spread, tap) => [-1, 1].forEach((side) => {
    const at = (from, wide) => (side < 0 ? 5 - from - wide + 1 : 5 + from);
    LEG_JOINTS.forEach(([hip, y, knee], i) => {
      const isLifted = tap === side * (i + 1);
      const end = 22 + (spread > 0 ? down : 0) - (isLifted ? 2 : 0);
      const kneeY = y + down - spread;
      const wideKnee = knee + Math.round(spread * (i + 1) * 0.5);
      const long = wideKnee - hip + 2;
      const shinTall = Math.max(2, end - kneeY - 1);
      brush(at(hip, long), kneeY, long, 2, red[side < 0 ? 3 : 2]);
      brush(at(wideKnee, 2), kneeY + 1, 2, shinTall, red[2]);
      brush(at(wideKnee + 1, 1), end - 1, 1, 3, red[1]);
    });
  });
  const drawCrabShell = (brush) => {
    for (let y = -7; y <= 7; y += 1) {
      const half = Math.round(13 * Math.sqrt(1 - (y / 7.5) ** 2));
      for (let x = -half; x <= half; x += 1) {
        const light = (x / 13) * 0.6 + (y / 7) * 0.8;
        const tone = light > 0.62 ? 2 : light < -0.72 ? 4 : 3;
        brush(5 + x, 12 + y, 1, 1, red[tone]);
      }
    }
    brush(-2, 17, 15, 1, plaster[2]);
    brush(0, 18, 11, 1, plaster[1]);
    [[-5, 9], [-2, 7], [13, 9], [10, 7]].forEach(([x, y]) => brush(x, y, 2, 1, red[4]));
  };
  const drawCrabFace = (brush, { eyes, look, mouth }) => {
    [0, 9].forEach((x) => {
      brush(x, 3, 2, 5, red[2]);
      const left = x - 1;
      if (eyes === 'shut') {
        brush(left, 2, 4, 1, red[1]);
        return;
      }
      if (eyes === 'glad') {
        brush(left, 2, 1, 1, red[0]);
        brush(left + 1, 1, 2, 1, red[0]);
        brush(left + 3, 2, 1, 1, red[0]);
        return;
      }
      brush(left, 0, 4, 4, white[4]);
      brush(left + 2 + look[0], 1 + look[1], 2, 2, OUTLINE);
      brush(left, -1, 4, 1, red[1]);
    });
    brush(3, 14, 6, 1, red[0]);
    dots(brush, [[2, 13], [9, 13]], red[0]);
    if (mouth === 'open') {
      brush(3, 14, 6, 2, '#4a1020');
      brush(4, 16, 4, 1, '#4a1020');
      brush(5, 16, 2, 1, red[3]);
    }
  };
  const CALM_CRAB = { down: 0, spread: 0, tap: 0, leftUp: 0, rightUp: 0, leftOpen: true, rightOpen: true, lean: 0, eyes: 'open', look: [0, 0], mouth: 'smile' };
  const makeCrab = () => {
    const sheets = new Map();
    const sheetFor = (pose) => {
      const name = JSON.stringify(pose);
      if (!sheets.has(name)) {
        const { down, spread, tap, leftUp, rightUp, leftOpen, rightOpen, lean } = pose;
        const sheet = thingOf(CRAB_SHEET.wide, CRAB_SHEET.tall, (part) => {
          const brush = gridBrush(part, CRAB_SHEET.left, CRAB_SHEET.top, false);
          const onBody = (x, y, wide, tall, color) => brush(x + lean, y + down, wide, tall, color);
          drawCrabLegs(brush, down, spread, tap);
          [[-12, leftUp, leftOpen, false], [22, rightUp, rightOpen, true]].forEach(([x, up, isOpen, isRight]) => {
            const aside = isRight ? 1 : -1;
            const moved = Math.round(spread * 0.7) * aside;
            onBody(isRight ? 15 : -8, 9, 5, 3, red[2]);
            onBody((isRight ? 18 : -11) + Math.round(moved / 2), 5 - up, 4, 6 + up, red[2]);
            onBody(x - 1 + moved, 3 - up, 4, 4, red[isRight ? 2 : 3]);
            const onClaw = (left, top, wide, tall, color) => onBody(left + moved, top - up, wide, tall, color);
            drawClaw(onClaw, x, 0, isRight, isOpen);
          });
          drawCrabShell(onBody);
          drawCrabFace(onBody, pose);
        });
        sheets.set(name, sheet);
      }
      return sheets.get(name);
    };
    return (layer, x, floor, changes = {}) => {
      const pose = { ...CALM_CRAB, ...changes };
      const sheet = sheetFor(pose);
      layer.stamp(sheet, x - 6 - CRAB_SHEET.left, floor - 24 - CRAB_SHEET.top);
    };
  };
  const dancingCrab = (time) => {
    const beat = beatOf(time);
    const isUp = bounceOf(time) > 0.55;
    const side = beat % 2 === 0 ? 1 : -1;
    const isShowing = beat % 4 === 3; // both claws go up and snap
    const snaps = isShowing && inBeat(time) > 0.5;
    const high = isUp ? 4 : 1;
    const isGlad = beat === 3 || beat === 7;
    return {
      down: isUp ? 0 : 2,
      lean: isShowing ? 0 : side,
      leftUp: isShowing ? 5 : side < 0 ? high : -1,
      rightUp: isShowing ? 5 : side > 0 ? high : -1,
      leftOpen: !snaps,
      rightOpen: !snaps,
      tap: isUp ? side * ((beat % 3) + 1) : 0,
      eyes: isGlad ? 'glad' : isBlinkAt(time, [1.1, 4]) ? 'shut' : 'open',
      look: [-1, 0], // in the middle: at the edge an eye looks like a letter
      mouth: isShowing ? 'open' : 'smile',
    };
  };

  // ---- the two who dance, with arms that go up and down
  const DANCER_LOOKS = [
    { name: 'one', hair: 'orange', top: 'green', legs: 'brown', skin: 'light' },
    { name: 'two', hair: 'black', top: 'gold', legs: 'blue', skin: 'tan' },
  ];
  const drawDancerArm = (brush, side, height, cloth, hand) => {
    const at = (x, wide) => (side < 0 ? x : 11 - x - wide + 1);
    const color = cloth[side < 0 ? 3 : 2];
    if (height === 'low') {
      brush(at(0, 2), 11, 2, 5, color);
      brush(at(0, 2), 16, 2, 2, hand);
      return;
    }
    if (height === 'wide') {
      brush(at(-3, 5), 10, 5, 3, color);
      brush(at(-5, 2), 8, 2, 4, color);
      brush(at(-5, 2), 6, 2, 2, hand);
      return;
    }
    const top = height === 'high' ? 2 : 4;
    brush(at(-1, 3), 10, 3, 3, color);
    brush(at(-2, 2), top + 2, 2, 9 - top, color);
    brush(at(-2, 2), top, 2, 2, hand);
  };
  const makeDancer = (index, isFlipped) => {
    const { name, hair, top, legs: trousers, skin } = DANCER_LOOKS[index];
    const tone = SKIN_TONES[skin];
    const cloth = PALETTE[top];
    const actors = new Map();
    const lookFor = (back, front) => {
      const look = figure((brush, pose, drawLegsOf) => {
        drawLegsOf(PALETTE[trousers]);
        chest(brush, cloth, tone, { left: 'none', right: 'none', long: 8 });
        drawDancerArm(brush, -1, back, cloth, tone[3]);
        drawDancerArm(brush, 1, front, cloth, tone[3]);
        headOf(brush, pose, { skin: tone });
        shortHair(brush, PALETTE[hair]);
      });
      return { ...look, id: `rak-dancer-${name}-${back}-${front}` };
    };
    return (layer, x, floor, { back = 'up', front = 'up', ...pose } = {}) => {
      const key = `${back} ${front}`;
      if (!actors.has(key)) actors.set(key, actorOf(lookFor(back, front), isFlipped));
      const actor = actors.get(key);
      actor(layer, x, floor, pose);
    };
  };
  const ARM_STEPS = [['high', 'up'], ['up', 'high'], ['wide', 'high'], ['high', 'wide']];
  // Not everybody hears the beat at the same moment; late is a share of a beat.
  const laterBy = (time, late) => (time - late * BEAT + PARTY * 2) % PARTY;
  const dancingPose = (danceTime, shift) => {
    const time = laterBy(danceTime, shift * 0.2); // the second dancer comes after the first
    const beat = beatOf(time) + shift;
    const [back, front] = ARM_STEPS[beat % ARM_STEPS.length];
    const isUp = bounceOf(time) > 0.6;
    const legs = isUp ? 'stand' : beat % 2 === 0 ? 'stride' : 'push';
    const lift = beat % 4 === 3 ? Math.round(bounceOf(time) * 4) : isUp ? 1 : 0;
    return { back, front, legs, lift, sink: isUp ? 0 : 1, smiling: true, eyesClosed: beat % 4 === 1 && inBeat(time) < 0.25 };
  };

  // ---- the hens
  const makeHen = (side) => {
    const { body, head } = drawHen(side);
    return (layer, x, floor, { lift = 0, peck = 0 } = {}) => {
      const left = x - HEN_SPRITE.width / 2;
      const top = floor - HEN_SPRITE.floor - lift;
      layer.stamp(body, left, top);
      layer.stamp(head, left + (peck > 1 ? side : 0), top + peck);
    };
  };
  const dancingHen = (danceTime, shift) => {
    const time = laterBy(danceTime, 0.25 + shift * 0.25);
    const beat = (beatOf(time) + shift) % 4;
    const bounce = bounceOf(time);
    if (beat === 3) return { lift: Math.round(bounce * 5) };
    return { lift: beat === 1 ? Math.round(bounce * 2) : 0, peck: inBeat(time) < 0.45 ? 2 : 0 };
  };

  // ---- the string with the lamps
  const LAMP_RAMPS = [red, gold, green, blue];
  const LAMP_COUNT = 12;
  const sagAt = (x, sway = 0) => Math.round(Math.sin((x / 48) * Math.PI) ** 2 * (3 + sway));
  const drawLamp = (layer, x, y, index, { isLit = true, isBright = false } = {}) => {
    const ramp = LAMP_RAMPS[index % LAMP_RAMPS.length];
    if (isBright) withAlpha(layer, 0.22, () => fillDisc(layer, x + 1, y + 1, 3, ramp[3]));
    const color = isLit ? ramp[isBright ? 4 : 3] : ramp[0];
    layer.rect(x, y, 2, 3, color);
  };
  const isLampBright = (time, index) => (index + beatOf(laterBy(time, 0.6))) % 4 === 0;
  const drawLamps = (layer, time, { lit = LAMP_COUNT, sway = 0 } = {}) => {
    for (let x = 0; x < DEAL_PICTURE.width; x += 1) layer.dot(x, 2 + sagAt(x, sway), wood[1]);
    for (let i = 0; i < LAMP_COUNT; i += 1) {
      const x = 4 + i * 8;
      const order = Math.abs(i - 5.5) * 2; // from the middle to both ends
      const isLit = order < lit;
      drawLamp(layer, x, 3 + sagAt(x, sway), i, { isLit, isBright: isLit && isLampBright(time, i) });
    }
  };
  const drawBox = (layer) => layer.outlined((part) => drawWoodenBox(part, 27, 39, 42, 48));
  const drawMeadowAtNight = (layer) => {
    layer.rect(0, DEAL_PICTURE.ground - 5, DEAL_PICTURE.width, 60, grass[0]);
    layer.rect(0, DEAL_PICTURE.ground - 5, DEAL_PICTURE.width, 1, grass[1]);
  };
  const makeParty = () => ({
    box: drawnOnce(drawBox),
    crab: makeCrab(),
    dancers: [makeDancer(0, false), makeDancer(1, true)],
    hens: [makeHen(1), makeHen(-1)],
  });
  const DANCER_PLACES = [12, 84];
  const HEN_PLACES = [20, 76];
  const drawDance = (layer, { box, crab, dancers, hens }, time) => {
    layer.stamp(box);
    crab(layer, 48, 39, dancingCrab(time));
    dancers.forEach((dancer, i) => dancer(layer, DANCER_PLACES[i], GROUND, dancingPose(time, i * 2)));
    hens.forEach((hen, i) => hen(layer, HEN_PLACES[i], 51, dancingHen(time, i * 2)));
  };

  // 1 ---- everything lives
  const usual = {
    intro: 0,
    loop: PARTY,
    make() {
      const party = makeParty();
      return (layer, time) => {
        drawDarkSky(layer);
        drawStars(layer, time, PARTY);
        drawMeadowAtNight(layer);
        drawLamps(layer, time);
        drawDance(layer, party, time);
      };
    },
  };
  const CONFETTI_COUNT = 18;
  Array.from({ length: CONFETTI_COUNT }, (piece, i) => ({
    x: noiseAt(i, 41) * 96, start: noiseAt(i, 42), wide: 2 + noiseAt(i, 43) * 3, ramp: LAMP_RAMPS[i % 4],
  }));

  MOVING_PICTURES['sir-rave-of-the-crab-yes'] = usual;
}
