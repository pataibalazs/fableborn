// Lightning stops for a salad: five moving versions of the picture of Nanette Slick.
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

  Array.from({ length: 26 }, (_, i) => ({
    x: Math.floor(noiseAt(i, 3) * WIDE),
    y: Math.floor(noiseAt(i, 4) * 26),
    isBright: i % 4 === 0,
    rounds: 1 + (i % 3),
    shift: noiseAt(i, 9),
  }));

  Array.from({ length: 12 }, (_, i) => {
    const angle = (i / 12) * TURN;
    return { right: Math.cos(angle), down: Math.sin(angle), isShort: i % 2 === 1 };
  });

  // ---- a snail whose eyes, neck and shell move. Without a pose it is exactly the snail of drawSnail.
  const makeSnail = (radius, ramp, { eyeWide, stalkWide = 1, skin = P.skin } = {}) => {
    const usualEye = 1;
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

  // Two eyes that sway a little, each in its own rhythm.
  const swayingEyes = (time, length, size = 1) => [[waveAt(time, length, 2) * size, 0], [waveAt(time, length, 3) * size, 0]];

  // ---- the way from above
  const TRAILS = {
    thunder: [[0, 19], [73, 19]],
    lightning: [[0, 11], [16, 11], [23, 14], [27, 20], [28, 30], [30, 40], [34, 45], [44, 46]],
  };

  const makeGarden = () => {
    const place = drawOnce((layer) => {
      layer.rect(0, 0, WIDE, TALL, P.grass[1]);
      for (let i = 0; i < 30; i += 1) layer.rect(Math.floor(noiseAt(i, 31) * WIDE), Math.floor(noiseAt(i, 32) * TALL), 2, 1, P.grass[0]);
      layer.rect(0, 5, WIDE, 19, TRACK_GROUND[0]);
      layer.rect(0, 6, WIDE, 17, TRACK_GROUND[2]);
      drawChecks(layer, 70, 6, 6, 17);
      layer.outlined((part) => part.rect(38, 32, 55, 17, P.dirt[1]));
      [36, 41, 46].forEach((y) => layer.rect(39, y, 53, 1, P.dirt[0]));
      layer.rect(38, 31, 55, 1, P.wood[3]);
    });
    return { place, lightning: makeSnail(5, P.gold), thunder: makeSnail(5, P.blue) };
  };

  const trailPlaces = (trail) => trail.slice(1).flatMap(([toX, toY], i) => {
    const [fromX, fromY] = trail[i];
    const steps = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY));
    return Array.from({ length: steps }, (_, step) => [Math.round(between(fromX, toX, step / steps)), Math.round(between(fromY, toY, step / steps))]);
  });

  const TRAIL_PLACES = { thunder: trailPlaces(TRAILS.thunder), lightning: trailPlaces(TRAILS.lightning) };

  // The shining way of a snail, up to "share". A light runs along it at "lightAt".
  const drawTrail = (layer, places, share, lightAt = -1) => {
    const count = Math.round(places.length * share);
    places.slice(0, count).forEach(([x, y], i) => {
      const isLit = Math.abs(i / places.length - lightAt) < 0.04;
      layer.dot(x, y, isLit ? P.white[4] : P.white[2]);
      layer.dot(x, y + 1, isLit ? P.white[3] : P.white[1]);
    });
  };

  const LETTUCES = [65, 76, 87];

  const BED_FLOOR = 47;

  // Today's picture: the whole way from above.
  const drawSalad = (layer, garden, time, length) => {
    const { place, lightning, thunder } = garden;
    layer.stamp(place);
    const light = ((time / length) * 2) % 1;
    drawTrail(layer, TRAIL_PLACES.thunder, 1, light * 1.2 - 0.1);
    drawTrail(layer, TRAIL_PLACES.lightning, 1, light * 1.2 - 0.1);
    const isLooking = isBetween(time, 2.2, 3.6);
    const blueHop = keyedAt(time, [[0.6, 0], [0.75, 3, slowDown], [0.9, 0, fallDown], [1.05, 3, slowDown], [1.2, 0, fallDown]]);
    putSnail(layer, thunder, 83, 20 - blueHop, { eyes: isLooking ? [[-3, 0], [-3, 0]] : swayingEyes(time, length) });
    // three bites, and a rest
    const bite = ((time % 1) < 0.5 ? arch((time % 1) / 0.5) : 0) * (isBetween(time, 1, 2) || isBetween(time, 2, 3) || isBetween(time, 4, 5) ? 1 : 0);
    const isChewing = bite === 0 && time > 1 && Math.floor(time * 5) % 2 === 0;
    const shake = bite > 0.8 ? 1 : 0;
    LETTUCES.forEach((x, i) => drawLettuce(layer, x + (i === 0 ? shake : 0), BED_FLOOR, 4, i === 0 ? 3.6 : 0));
    putSnail(layer, lightning, 49, BED_FLOOR, { eyes: swayingEyes(time, length), out: bite * 3, down: bite * 2, isBlinking: isBlinkAt(time, [0.4, 3.4, 5.5]) });
    if (isChewing && time < 5.5) layer.dot(61 + (Math.floor(time * 5) % 4), 41, P.leaf[4]);
  };

  // ---- the usual picture
  const usual = {
    intro: 0,
    loop: 6,
    make() {
      const garden = makeGarden();
      return (layer, time) => drawSalad(layer, garden, time, 6);
    },
  };

  MOVING_PICTURES['nanette-slick-bad'] = usual;
}
