// Captain Forgetbeard has found a treasure: five moving versions of his picture of the evening.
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

  // Only what lies inside this box is painted.
  const insideBox = (layer, { x, y, wide, tall }, paint) => {
    const { context } = layer;
    context.save();
    context.beginPath();
    context.rect(Math.round(x), Math.round(y), Math.round(wide), Math.round(tall));
    context.clip();
    paint();
    context.restore();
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

  // ---- the gold
  const COIN_TURNS = [
    (part, x, y) => drawPictureCoin(part, x, y),
    (part, x, y) => { part.rect(x + 1, y, 3, 5, P.gold[3]); part.rect(x + 3, y, 1, 5, P.gold[1]); },
    (part, x, y) => part.rect(x + 2, y, 1, 5, P.gold[2]),
    (part, x, y) => { part.rect(x + 1, y, 3, 5, P.gold[3]); part.rect(x + 1, y, 1, 5, P.gold[4]); },
  ];

  const coinSprites = () => COIN_TURNS.map((draw) => outlinedOnce((part) => draw(part, 1, 1), 7, 7));

  // x and y are the left top corner of the coin itself, and turn counts the quarters.
  const drawCoin = (layer, coins, x, y, turn = 0) => {
    const sprite = coins[((Math.floor(turn) % 4) + 4) % 4];
    layer.stamp(sprite, x - 1, y - 1);
  };

  const goldHeap = () => drawOnce((layer) => drawLuckHeap(layer, LUCK_HOLE.x, LUCK_HOLE.y + 1, [3, 5, 7, 9, 10]));
  const HEAP_GLEAMS = [[62, 41], [69, 44], [65, 39], [58, 46], [72, 47], [66, 45]];

  const drawHeapGleams = (layer, time, length, up = 0) => {
    HEAP_GLEAMS.forEach(([x, y], i) => {
      const start = (i * length) / HEAP_GLEAMS.length;
      drawGleam(layer, x, y - up, (time - start) / 0.55);
    });
  };

  const drawFrontOfHole = (layer) => {
    const { x, y, halfWide } = LUCK_HOLE;
    layer.rect(x - halfWide, y + 1, halfWide * 2 + 1, 1, P.dirt[3]);
    layer.rect(x - halfWide + 4, y + 2, halfWide * 2 - 7, 1, P.dirt[3]);
  };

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

  const makeTreasure = (look) => {
    const captains = captainsOf(look);
    const night = seaOfNight();
    const place = diggingPlace();
    const heap = goldHeap();
    const coins = coinSprites();
    const spade = plantedSpade();
    return { captains, night, place, heap, coins, spade };
  };

  // He throws his first coin into the air and catches it again.
  const TOSS = { start: 3.2, length: 0.9 };

  const drawTreasureHeap = (layer, { heap }, time, length, { up = 0 } = {}) => {
    const { x, y } = LUCK_HOLE;
    const light = waveAt(time, length, 2) > 0 ? 17 : 16;
    drawGlow(layer, x, y - 6, light);
    insideBox(layer, { x: 0, y: 0, wide: WIDE, tall: y + 2 }, () => layer.stamp(heap, 0, up));
    drawHeapGleams(layer, time, length, -up);
  };

  const drawRollingCoin = (layer, coins, time, from) => { // one coin runs down from the top
    const age = time - from;
    if (age <= 0 || age >= 1.1) return;
    const share = age / 1.1;
    const x = 65 - share * 15;
    const y = 36 + share * 9 - Math.abs(Math.sin(share * Math.PI * 3)) * 3;
    drawCoin(layer, coins, x, y, age * 12);
  };

  const drawHappyCaptain = (layer, { captains, coins }, time, length) => {
    const toss = (time - TOSS.start) / TOSS.length;
    const isTossing = toss > 0 && toss < 1;
    const windUp = isBetween(time, TOSS.start - 0.14, TOSS.start) || isBetween(time, TOSS.start + TOSS.length, TOSS.start + TOSS.length + 0.14);
    const breath = waveAt(time, length, 2) > 0.35 ? 1 : 0;
    const handDown = windUp ? 2 : 0;
    const swing = isTossing || windUp ? 0 : Math.round(waveAt(time, length, 1));
    const hand = [7, -13 + handDown + swing];
    const { x, floor } = putCaptain(layer, captains, STAND, DEAL_PICTURE.ground, {
      hasSpade: true, sink: breath, drop: isTossing ? -1 : 0, hands: [undefined, hand], eyesClosed: isBlinkAt(time, [0.9, 2.6, 5.1]), mouthOpen: isTossing,
    });
    const height = isTossing ? arch(toss) * 13 : 0;
    const turn = isTossing ? toss * 12 : 0;
    const coinY = floor + hand[1] - 5 - height;
    drawCoin(layer, coins, x + 7, coinY, turn);
    drawGleam(layer, x + 8, coinY + 1, (time - 1.5) / 0.5);
  };

  const drawTreasureScene = (layer, scene, time, length) => {
    drawNight(layer, scene.night, time, length);
    layer.stamp(scene.place);
    drawRollingEarth(layer, time, length);
    drawTreasureHeap(layer, scene, time, length);
    drawRollingCoin(layer, scene.coins, time, 1.2);
    drawFrontOfHole(layer);
    drawHappyCaptain(layer, scene, time, length);
  };

  // ---- the usual picture
  const usual = {
    intro: 0,
    loop: 6,
    make({ look }) {
      const scene = makeTreasure(look);
      return (layer, time) => drawTreasureScene(layer, scene, time, 6);
    },
  };

  MOVING_PICTURES['scarlet-the-pirate-good'] = usual;
}
