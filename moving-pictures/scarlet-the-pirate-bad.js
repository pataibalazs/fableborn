// Captain Forgetbeard has found an old boot: five moving versions of his picture of the evening.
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
  const isBetween = (time, from, to) => time >= from && time < to;

  // Eyes are closed for a moment, at these seconds.
  const isBlinkAt = (time, seconds) => seconds.some((second) => isBetween(time, second, second + 0.14));

  // Something that is drawn once and stamped often.
  const drawOnce = (draw, wide = WIDE, tall = TALL) => {
    const layer = new PixelLayer(wide, tall);
    draw(layer);
    return layer;
  };

  const outlinedOnce = (draw, wide = WIDE, tall = TALL) => drawOnce((layer) => layer.outlined(draw), wide, tall);

  const fadedTo = (layer, strength, paint) => {
    const { context } = layer;
    const before = context.globalAlpha;
    context.globalAlpha = before * clamp(strength, 0, 1);
    paint();
    context.globalAlpha = before;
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

  // One throw of small bits. Each one flies in an arc and is gone after "life" seconds.
  const drawThrow = (layer, age, { x, y, count, colors, speed = 30, gravity = 90, life = 0.8, spread = 1, seed = 0, size = 1, aim = 0 }) => {
    if (age <= 0 || age >= life) return;
    for (let i = 0; i < count; i += 1) {
      const ownLife = life * (0.6 + noiseAt(i, seed, 3) * 0.4);
      if (age > ownLife) continue;
      const side = (noiseAt(i, seed, 1) * 2 - 1) * spread + aim;
      const up = 0.55 + noiseAt(i, seed, 2) * 0.45;
      const nowX = x + side * speed * age;
      const nowY = y - up * speed * 1.5 * age + (gravity * age * age) / 2;
      layer.rect(nowX, nowY, size, size, colors[i % colors.length]);
    }
  };

  // ---- lines with a dark edge: arms, ropes, scarves
  // points: [[x, y]]. colorAt gives the color of a square along the way.
  const drawBand = (layer, points, size, colorAt) => {
    const places = [];
    points.slice(1).forEach(([toX, toY], i) => {
      const [fromX, fromY] = points[i];
      const steps = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY), 1);
      for (let step = 0; step < steps; step += 1) {
        const share = step / steps;
        places.push([Math.round(between(fromX, toX, share)), Math.round(between(fromY, toY, share))]);
      }
    });
    const [lastX, lastY] = points.at(-1);
    places.push([Math.round(lastX), Math.round(lastY)]);
    places.forEach(([x, y]) => {
      layer.rect(x - 1, y, size + 2, size, OUTLINE);
      layer.rect(x, y - 1, size, size + 2, OUTLINE);
    });
    places.forEach(([x, y], i) => {
      const { top, low } = colorAt(i, places.length);
      const topTall = Math.ceil(size / 2);
      layer.rect(x, y, size, topTall, top);
      layer.rect(x, y + topTall, size, size - topTall, low);
    });
  };

  const drawArm = (layer, points, ramp, skin = P.skin) => {
    drawBand(layer, points, 2, (i, count) => {
      const isHand = i >= count - 2;
      return isHand ? { top: skin[3], low: skin[3] } : { top: ramp[3], low: ramp[2] };
    });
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

  const MOON = { x: 82, y: 10, radius: 6 };
  const HOLE_DARK = '#1a0e1c';

  // The captain without his right arm, which is drawn apart. "bare" has no arm at all.
  const captainsOf = (look) => {
    const ownLook = (id, back) => ({ ...luckCaptain(look, { id, holds: () => {} }), back });
    return {
      withSpade: ownLook('captain-spade', look.back),
      withoutSpade: ownLook('captain-free', undefined),
    };
  };

  // Takes the left arm of a standing person away, and closes the edge behind it.
  const withoutLeftArm = (body, isFlipped) => {
    const left = SPRITE.footX - 6;
    const top = SPRITE.footY - 24;
    const columnOf = (x, wide) => left + (isFlipped ? 12 - x - wide : x);
    const copy = blankSprite((layer) => layer.stamp(body));
    copy.context.clearRect(columnOf(-1, 2), top + 13, 2, 5);
    copy.rect(columnOf(1, 1), top + 13, 1, 4, OUTLINE);
    return copy;
  };

  const bareBodies = new WeakMap();

  // hands: [left, right] measured from the feet, or undefined for an arm that hangs down.
  const putCaptain = (layer, captains, x, floor, { hasSpade = false, hands = [], isFlipped = false, lift = 0, sink = 0, drop = 0, lean = 0, headLean = 0, ...pose } = {}) => {
    const look = hasSpade ? captains.withSpade : captains.withoutSpade;
    const [leftHand, rightHand] = hands;
    const parts = partsOfPuppet(look, { ...STANDING, ...pose }, isFlipped);
    if (!bareBodies.has(parts.body)) bareBodies.set(parts.body, withoutLeftArm(parts.body, isFlipped));
    const body = leftHand ? bareBodies.get(parts.body) : parts.body;
    const nowX = Math.round(x);
    const nowFloor = Math.round(floor - lift);
    const bodyX = nowX + Math.round(lean);
    const bodyFloor = nowFloor + Math.round(sink);
    const left = nowX - SPRITE.footX;
    const top = nowFloor - SPRITE.footY;
    layer.stamp(parts.legs, left, top);
    layer.stamp(body, bodyX - SPRITE.footX, bodyFloor - SPRITE.footY);
    layer.stamp(parts.head, bodyX - SPRITE.footX + Math.round(headLean), bodyFloor - SPRITE.footY + Math.round(drop));
    const side = isFlipped ? -1 : 1;
    const shoulderOf = (right) => bodyX + (isFlipped ? -right - 2 : right);
    const handOf = ([right, down]) => [bodyX + (isFlipped ? -right - 2 : right), bodyFloor + down];
    if (leftHand) drawArm(layer, [[shoulderOf(-5), bodyFloor - 12], handOf(leftHand)], P.blue, SKIN_TONES.tan);
    if (rightHand) drawArm(layer, [[shoulderOf(4), bodyFloor - 12], handOf(rightHand)], P.blue, SKIN_TONES.tan);
    return { x: bodyX, floor: bodyFloor, side };
  };

  // The corners of his mouth hang down in the beard. x and floor are those of his head.
  const drawSadMouth = (layer, x, floor) => {
    const nowX = Math.round(x);
    const nowFloor = Math.round(floor);
    layer.rect(nowX - 1, nowFloor - 15, 3, 1, P.red[1]);
    [nowX - 2, nowX + 2].forEach((corner) => layer.rect(corner, nowFloor - 14, 1, 2, P.red[1]));
  };

  // ---- the place where he digs
  const seaOfNight = () => drawOnce((layer) => {
    drawEmptySky(layer);
    drawNightGrass(layer);
  });

  const drawNight = (layer, night, time, length) => {
    layer.stamp(night);
    drawStars(layer, time, length);
    drawPictureMoon(layer, MOON.x, MOON.y, MOON.radius);
  };

  // The hill of earth beside the hole. grown from 0 to 1.
  const drawEarthHill = (layer, grown) => {
    const middle = 78;
    const floor = 46;
    const corner = ([x, y]) => [middle + (x - middle) * grown, floor + (y - floor) * grown];
    const whole = [[62, 46], [73, 31], [79, 31], [94, 46]].map(corner);
    const lit = [[62, 46], [73, 31], [76, 31], [72, 46]].map(corner);
    layer.outlined((part) => {
      fillCorners(part, whole, P.dirt[2]);
      fillCorners(part, lit, P.dirt[3]);
    });
    const marks = [[74, 36], [80, 40], [70, 42], [86, 43]];
    marks.forEach((mark) => {
      const [x, y] = corner(mark);
      layer.rect(x, y, 2, 1, P.dirt[1]);
    });
  };

  // The hole, which opens from its middle. open from 0 to 1.
  const drawHole = (layer, open) => {
    const { x, y, halfWide } = LUCK_HOLE;
    const half = Math.round(halfWide * open);
    if (half < 2) return;
    fillLuckEllipse(layer, x, y, half + 1, 2 , P.dirt[3]);
    fillLuckEllipse(layer, x, y, half, 1 , HOLE_DARK);
  };

  const diggingPlace = () => drawOnce((layer) => {
    drawEarthHill(layer, 1);
    drawHole(layer, 1);
  });

  // Little pieces of earth roll down the hill now and then.
  const drawRollingEarth = (layer, time, length) => {
    for (let i = 0; i < 4; i += 1) {
      const share = ((time / length) * 2 + i * 0.27) % 1;
      if (share > 0.45) continue;
      const way = share / 0.45;
      const isLeft = i % 2 === 0;
      const startX = isLeft ? 73 : 79;
      const endX = isLeft ? 62 : 94;
      const x = between(startX, endX, way);
      const y = between(32, 45, way) - Math.abs(Math.sin(way * 12)) * 1.5;
      layer.rect(x, y, i === 1 ? 2 : 1, 1, P.dirt[4]);
    }
  };

  // ---- the boot
  // An upright leg with a light cuff and a dark opening, a heel, and a toe. In "open" the sole hangs off the toe.
  const BOOT_LEG = ['.ccccccc....', '.ckkkkkc....', '.ccccccc....', '..lnnnm.....', '..lnnnm.....', '..lnnnm.....', '..lnnnmm....', '..lnnnnnnn..', '..lnnnnnnnn.'];

  const BOOT_SOLES = {
    shut: [...BOOT_LEG, '..nnnnnnnnm.', '..sssssssss.', '..sss..ssss.'],
    open: [...BOOT_LEG, '..nnnnm.....', '..sssssp....', '..sss..ssss.'],
  };

  const bootSprites = () => {
    const colors = { c: P.plaster[2], k: HOLE_DARK, l: P.brown[4], n: P.brown[3], m: P.brown[2], s: P.black[3], p: P.pink[3] };
    const spriteOf = (rows) => outlinedOnce((part) => part.map(rows, colors, 1, 1), BOOT_SIZE.wide, BOOT_SIZE.tall);
    return {
      shut: spriteOf(BOOT_SOLES.shut),
      open: spriteOf(BOOT_SOLES.open),
      down: spriteOf([...BOOT_SOLES.shut].reverse()), // upside down, and nothing falls out but earth
      downOpen: spriteOf([...BOOT_SOLES.open].reverse()),
    };
  };

  const BOOT_SIZE = { wide: 14, tall: 14 };

  // The spade stands in the ground exactly where he carries it in the picture of the evening.
  const plantedSpade = () => outlinedOnce((part) => {
    const left = STAND - 6;
    const top = DEAL_PICTURE.ground - 24;
    part.rect(left - 5, top + 4, 2, 18, P.wood[3]);
    part.rect(left - 7, top + 2, 6, 2, P.wood[2]);
    part.rect(left - 7, top + 18, 6, 5, P.stone[4]);
    part.rect(left - 6, top + 23, 4, 1, P.stone[3]);
  });
  const STAND = 30; // where he stands in the picture of the evening

  const makeBootScene = (look) => {
    const captains = captainsOf(look);
    const night = seaOfNight();
    const place = diggingPlace();
    const boots = bootSprites();
    const spade = plantedSpade();
    return { captains, night, place, boots, spade };
  };

  // The boot hangs on his hand: "hand" is a place on the picture. turned: "shut", "open", "down" or "downOpen".
  const drawHeldBoot = (layer, boots, [handX, handY], turned = 'shut') => layer.stamp(boots[turned], handX - 1, handY - 9);

  const SHAKES = { from: 1.1, to: 2.3 }; // upside down: perhaps there is some gold in it

  const drawDisappointedCaptain = (layer, { captains, boots }, time, length) => {
    const isDown = isBetween(time, SHAKES.from - 0.15, SHAKES.to + 0.1);
    const isShaking = isBetween(time, SHAKES.from, SHAKES.to);
    const isLooking = isBetween(time, 2.6, 3.5);
    const sadness = keyedAt(time, [[3.5, 0], [3.8, 1, slowDown], [5.5, 1], [5.9, 0]]);
    const isSad = sadness > 0.5;
    const shake = isShaking ? Math.round(Math.sin((time - SHAKES.from) * 21) * 2.4) : 0;
    const breath = !isSad && waveAt(time, length, 2) > 0.35 ? 1 : 0;
    const high = keyedAt(time, [[0.8, 0], [0.95, -3], [2.4, -3], [2.6, 1], [3.5, 1], [3.8, 5], [5.5, 5], [5.9, 0]]);
    const hand = [7, -13 + shake + Math.round(high)];
    const sink = Math.round(sadness * 2) + breath;
    const { x, floor } = putCaptain(layer, captains, STAND, DEAL_PICTURE.ground, {
      hasSpade: true, sink, drop: isLooking ? 1 : 0, headLean: isLooking ? 2 : isSad ? 1 : 0, hands: [undefined, hand], eyesClosed: isBlinkAt(time, [0.6, 2.45]) || isBetween(time, 4, 4.7),
    });
    drawSadMouth(layer, x + (isLooking ? 2 : isSad ? 1 : 0), floor + (isLooking ? 1 : 0));
    const isFlapping = shake > 0 || isBetween(time, 4.9, 5.2);
    const turned = isDown ? (isFlapping ? 'downOpen' : 'down') : isFlapping ? 'open' : 'shut';
    drawHeldBoot(layer, boots, [x + 7, floor + hand[1]], turned);
    [1.2, 1.5, 1.8, 2.1].forEach((second, i) => drawThrow(layer, time - second, { x: x + 12, y: floor - 11, count: 4, colors: [P.dirt[4], P.dirt[3]], speed: 5, gravity: 110, life: 0.6, seed: i }));
    const sigh = shareOf(time, 3.85, 0.8); // and a long sigh
    if (sigh > 0 && sigh < 1) fadedTo(layer, (1 - sigh) * 0.8, () => layer.rect(x + 7 + sigh * 6, floor - 15 - sigh * 2, 2, 1, P.white[3]));
  };

  const drawBootScene = (layer, scene, time, length) => {
    drawNight(layer, scene.night, time, length);
    layer.stamp(scene.place);
    drawRollingEarth(layer, time, length);
    drawDisappointedCaptain(layer, scene, time, length);
  };

  // ---- the usual picture
  const usual = {
    intro: 0,
    loop: 6,
    make({ look }) {
      const scene = makeBootScene(look);
      return (layer, time) => drawBootScene(layer, scene, time, 6);
    },
  };

  MOVING_PICTURES['scarlet-the-pirate-bad'] = usual;
}
