// Lightning wins the race of the snails: five moving versions of the picture of Nanette Slick.
{
  const P = PALETTE;
  const WIDE = 96;
  const TALL = 52;
  const TURN = Math.PI * 2;

  // A number between -1 and 1 that goes up and down "rounds" times in "length" seconds.
  const waveAt = (time, length, rounds = 1, shift = 0) => {
    const turns = (time / length) * rounds + shift;
    return Math.sin(turns * TURN);
  };

  // Where something is at a moment. keys: [[second, value, curve of the way to it]], from early to late.
  const keyedAt = (time, keys) => {
    const [firstSecond, firstValue] = keys[0];
    if (time <= firstSecond) return firstValue;
    const next = keys.findIndex(([second]) => second > time);
    if (next < 0) return keys.at(-1)[1];
    const [fromSecond, fromValue] = keys[next - 1];
    const [toSecond, toValue, curve = smooth] = keys[next];
    const share = (time - fromSecond) / (toSecond - fromSecond);
    const eased = curve(share);
    return fromValue + (toValue - fromValue) * eased;
  };
  const fallDown = (share) => share * share;
  const isBetween = (time, from, to) => time >= from && time < to;

  // Eyes are closed for a moment, at these seconds.
  const isBlinkAt = (time, seconds) => seconds.some((second) => isBetween(time, second, second + 0.14));

  // Something that is drawn once and stamped often.
  const drawOnce = (draw, wide = WIDE, tall = TALL) => {
    const layer = new PixelLayer(wide, tall);
    draw(layer);
    return layer;
  };

  // ---- the night
  // The sky of the evening pictures without its stars.
  const drawEmptySky = (layer) => {
    layer.rect(0, 0, WIDE, 18, P.blue[0]);
    layer.rect(0, 18, WIDE, 14, '#24296b');
    layer.rect(0, 32, WIDE, TALL, P.blue[1]);
  };

  const drawNightGrass = (layer) => {
    const top = DEAL_PICTURE.ground - 5;
    layer.rect(0, top, WIDE, TALL, P.grass[0]);
    layer.rect(0, top, WIDE, 1, P.grass[1]);
  };

  const STARS = Array.from({ length: 26 }, (_, i) => ({
    x: Math.floor(noiseAt(i, 3) * WIDE),
    y: Math.floor(noiseAt(i, 4) * 26),
    isBright: i % 4 === 0,
    rounds: 1 + (i % 3),
    shift: noiseAt(i, 9),
  }));

  // The stars of the evening pictures, each at its own rhythm.
  const drawStars = (layer, time, length, lowest = 26) => {
    STARS.forEach(({ x, y, isBright, rounds, shift }) => {
      if (y > lowest) return;
      const light = waveAt(time, length, rounds, shift);
      const usual = isBright ? P.white[4] : P.white[0];
      const weaker = isBright ? P.white[1] : P.black[3];
      const color = light < -0.72 ? weaker : usual;
      layer.dot(x, y, color);
      if (isBright && light > 0.985) [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([right, down]) => layer.dot(x + right, y + down, P.white[0]));
    });
  };

  // ---- small lights and bits
  // A gleam: a point, a cross, a large cross and back. share from 0 to 1.
  const drawGleam = (layer, x, y, share, color = P.white[4]) => {
    if (share <= 0 || share >= 1) return;
    const size = Math.round(arch(share) * 2);
    layer.dot(x, y, color);
    for (let i = 1; i <= size; i += 1) {
      layer.dot(x - i, y, color);
      layer.dot(x + i, y, color);
      layer.dot(x, y - i, color);
      layer.dot(x, y + i, color);
    }
  };

  // ---- people whose legs, body and head move on their own
  const knownParts = new WeakMap();

  const partsOfPuppet = (look, pose, isFlipped) => {
    if (!knownParts.has(look)) knownParts.set(look, new Map());
    const known = knownParts.get(look);
    const key = JSON.stringify([pose, isFlipped]);
    if (!known.has(key)) {
      known.set(key, personSprite(look, pose, isFlipped, 1));
      forgetDrawings(look);
    }
    return known.get(key);
  };

  // lift: how high above the floor, sink: how much lower the body is, drop: how much lower the head is, lean: how far forward.
  const putPuppet = (layer, look, x, floor, { isFlipped = false, lift = 0, sink = 0, drop = 0, lean = 0, headLean = 0, ...pose } = {}) => {
    const { legs, body, head } = partsOfPuppet(look, { ...STANDING, ...pose }, isFlipped);
    const left = Math.round(x) - SPRITE.footX;
    const top = Math.round(floor - lift) - SPRITE.footY;
    const bodyTop = top + Math.round(sink);
    layer.stamp(legs, left, top);
    layer.stamp(body, left + Math.round(lean), bodyTop);
    layer.stamp(head, left + Math.round(lean + headLean), bodyTop + Math.round(drop));
  };

  // ---- a snail whose eyes, neck and shell move. Without a pose it is exactly the snail of drawSnail.
  const makeSnail = (radius, ramp, { eyeWide, stalkWide = 1, skin = P.skin } = {}) => {
    const usualEye = radius > 8 ? 3 : radius > 6 ? 2 : 1;
    return { radius, ramp, eyeWide: eyeWide ?? usualEye, stalkWide, skin, known: new Map() };
  };

  const snailSize = (radius) => ({ wide: radius * 2 + 90, tall: radius * 3 + 50, footX: radius + 30, footY: radius * 3 + 46 });

  // eyes: [near, far], how far each one is from its usual place. out and down: where the head goes. ripple: 0 to 4, for the foot that creeps.
  // gaze: where the pupils look, as [right, down].
  const paintSnail = (layer, snail, pose) => {
    const { radius, ramp, eyeWide, stalkWide, skin } = snail;
    const { eyes = [[0, 0], [0, 0]], out = 0, down = 0, stretch = 0, ripple = -1, isBlinking = false, hasShell = true, isChewing = false, gaze = [0, 0], tail = 0 } = pose;
    const { white } = P;
    const { footX: x, footY: floor } = snailSize(radius);
    const footTall = Math.max(2, Math.round(radius / 3));
    const neckWide = Math.max(3, Math.round(radius * 0.55));
    const neckLeft = radius - 1 + stretch;
    const usualTop = footTall + Math.round(radius * 1.1);
    const top = usualTop - down;
    const stalkTall = Math.max(2, Math.round(radius * 0.4));
    const farStalk = neckLeft + neckWide - 1;
    const roots = [farStalk - Math.max(3, Math.round(neckWide * 0.7)), farStalk];
    const putOn = (part) => (left, up, wide, tall, color) => part.rect(x + left, floor - up, wide, tall, color);
    const headX = Math.round(out);
    const tips = roots.map((left, i) => [left + headX + Math.round(eyes[i][0]), top + stalkTall - Math.round(eyes[i][1])]);
    layer.outlined((part) => {
      const put = putOn(part);
      put(-radius - 4 + tail, 1, radius + 4 - tail, 1, skin[2]);
      put(-radius - 1, footTall, radius * 2 + neckWide + stretch, footTall, skin[2]);
      put(-radius - 1, footTall, radius * 2 + neckWide + stretch, 1, skin[3]);
      if (!hasShell) put(-radius + 1, footTall + 1, radius * 2 - 1, 2, skin[3]);
      for (let up = footTall + 1; up < top; up += 1) {
        const bend = Math.round(headX * ((up - footTall) / (top - 1 - footTall)));
        put(neckLeft + bend, up, neckWide, 1, skin[3]);
      }
      put(neckLeft + 1 + headX, top, neckWide - 2, 1, skin[4]);
      put(neckLeft, footTall, neckWide, footTall, skin[2]);
      tips.forEach(([tipX, tipUp], i) => {
        const rootX = roots[i] + headX;
        const steps = Math.max(Math.abs(tipX - rootX), Math.abs(tipUp - top), 1);
        for (let step = 0; step <= steps; step += 1) put(Math.round(between(rootX, tipX, step / steps)), Math.round(between(top, tipUp, step / steps)), stalkWide, stalkWide, skin[3]);
      });
      if (eyeWide > 3) tips.forEach(([tipX, tipUp]) => put(tipX - 1, tipUp + eyeWide - 1, eyeWide, eyeWide, white[4]));
      if (hasShell) drawSnailShell(part, x, floor - footTall - radius + 1, radius, ramp);
    });
    const put = putOn(layer);
    if (ripple >= 0) for (let left = -radius; left < radius + neckWide - 1; left += 1) if ((((left - ripple) % 5) + 5) % 5 === 0) put(left, 1, 1, 1, skin[1]);
    if (isChewing) put(neckLeft + headX + neckWide - 2, top - 3, 2, 1, skin[0]);
    tips.forEach(([tipX, tipUp]) => {
      const eyeLeft = eyeWide > 2 ? tipX - 1 : tipX;
      const eyeTall = Math.max(2, eyeWide);
      const eyeTop = tipUp + 2 + Math.max(0, eyeWide - 3);
      put(eyeLeft, eyeTop, eyeWide, eyeTall, isBlinking ? skin[2] : white[4]);
      if (eyeWide > 3 && !isBlinking) put(eyeLeft, eyeTop - eyeTall + 1, eyeWide, 1, white[2]);
      if (isBlinking || eyeWide < 2) return;
      const pupilLeft = eyeLeft + eyeWide - (eyeWide > 2 ? 2 : 1);
      const pupilWide = eyeWide > 4 ? 2 : 1;
      put(pupilLeft + gaze[0], eyeTop - 1 - gaze[1], pupilWide, eyeWide > 4 ? 2 : Math.max(1, eyeWide - 1), OUTLINE);
    });
  };

  const snailSprite = (snail, pose) => {
    const key = JSON.stringify(pose);
    const { known, radius } = snail;
    if (!known.has(key)) {
      const { wide, tall } = snailSize(radius);
      known.set(key, drawOnce((layer) => paintSnail(layer, snail, pose), wide, tall));
    }
    return known.get(key);
  };

  // Whole squares, so the same pose is drawn only once.
  const wholePose = ({ eyes = [[0, 0], [0, 0]], out = 0, down = 0, stretch = 0, ...rest }) => ({
    eyes: eyes.map(([right, low]) => [Math.round(right) + 0, Math.round(low) + 0]),
    out: Math.round(out) + 0,
    down: Math.round(down) + 0,
    stretch: Math.round(stretch) + 0,
    ...rest,
  });

  const putSnail = (layer, snail, x, floor, { isFlipped = false, ...pose } = {}) => {
    const sprite = snailSprite(snail, wholePose(pose));
    const { wide, footX, footY } = snailSize(snail.radius);
    const left = isFlipped ? Math.round(x) - (wide - footX - 1) : Math.round(x) - footX;
    const top = Math.round(floor) - footY;
    if (!isFlipped) {
      layer.stamp(sprite, left, top);
      return;
    }
    const { context } = layer;
    context.save();
    context.translate(left + wide, top);
    context.scale(-1, 1);
    context.drawImage(sprite.canvas, 0, 0);
    context.restore();
  };

  const rippleAt = (way) => ((Math.floor(way) % 5) + 5) % 5;

  // Two eyes that sway a little, each in its own rhythm.
  const swayingEyes = (time, length, size = 1) => [[waveAt(time, length, 2) * size, 0], [waveAt(time, length, 3) * size, 0]];

  // ---- the race from the side. The world goes on to the left, so the camera can go with the snails.
  const GATE_X = 60;

  const LANES = { thunder: 44, lightning: 50 };
  const WINNER_X = 62;
  const SECOND_X = 38;

  const makeRace = () => {
    const sky = drawOnce((layer) => {
      drawEmptySky(layer);
      drawNightGrass(layer);
    });
    const ground = drawOnce((layer) => drawTrack(layer, 40));
    const gate = drawOnce((layer) => drawFinishGate(layer, 4, 20, 10, 42), 30, TALL);
    const line = drawOnce((layer) => drawChecks(layer, 0, 41, 6, 11), 6, TALL);
    return {
      sky, ground, gate, line,
      lightning: makeSnail(8, P.gold),
      thunder: makeSnail(6, P.blue),
    };
  };

  const drawRacePlace = (layer, race, time, length, camera = 0) => {
    const shift = Math.round(camera);
    layer.stamp(race.sky);
    drawStars(layer, time, length);
    drawPictureMoon(layer, 42, 9, 5);
    const first = Math.floor((shift - 3) / 14) * 14 + 3;
    layer.outlined((part) => {
      for (let x = first - shift; x < WIDE; x += 14) part.rect(x, 33, 2, 7, P.wood[3]);
      part.rect(0, 35, WIDE, 2, P.wood[2]);
    });
    const tile = ((-shift % WIDE) + WIDE) % WIDE;
    layer.stamp(race.ground, tile, 0);
    if (tile > 0) layer.stamp(race.ground, tile - WIDE, 0);
    layer.stamp(race.gate, GATE_X - 4 - shift, 0);
    layer.stamp(race.line, GATE_X + 18 - shift, 0);
  };

  const CHEER = [[0, 0], [0.18, 5, slowDown], [0.36, 0, fallDown]];

  // Today's picture, and everybody in it is alive.
  const drawVictory = (layer, race, look, time, length) => {
    drawRacePlace(layer, race, time, length);
    const looksBack = isBetween(time, 3.1, 4.4);
    const blueEyes = looksBack ? [[1, 0], [2, 0]] : swayingEyes(time, length);
    const pant = Math.max(0, waveAt(time, length, 6)) * 1.4;
    putSnail(layer, race.thunder, SECOND_X, LANES.thunder, { eyes: blueEyes, down: pant, ripple: rippleAt((time / length) * 10), isBlinking: isBlinkAt(time, [1.3, 2.7, 5.1]) });
    const proud = isBetween(time, 1, 2.6) ? [[-1, -2], [1, -2]] : looksBack ? [[-3, 0], [-2, 0]] : swayingEyes(time, length);
    putSnail(layer, race.lightning, WINNER_X, LANES.lightning, { eyes: proud, ripple: rippleAt((time / length) * 10), isBlinking: isBlinkAt(time, [0.5, 1.7, 2.1, 3.6, 5.4]), gaze: looksBack ? [-1, 0] : [0, 0] });
    const lift = keyedAt(time - 1.1, CHEER) + keyedAt(time - 1.6, CHEER) + keyedAt(time - 4.6, CHEER);
    const breath = waveAt(time, length, 2) > 0.4 ? 1 : 0;
    putPuppet(layer, look, 14, 45, { smiling: true, lift, sink: lift > 0 ? 0 : breath, eyesClosed: isBlinkAt(time, [0.6, 3, 5.6]) });
    drawGleam(layer, WINNER_X - 4, 38, (time - 2.7) / 0.5);
  };

  // ---- the usual picture
  const usual = {
    intro: 0,
    loop: 6,
    make({ look }) {
      const race = makeRace();
      return (layer, time) => drawVictory(layer, race, look, time, 6);
    },
  };

  MOVING_PICTURES['nanette-slick-good'] = usual;
}
