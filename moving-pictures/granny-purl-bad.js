// Granny Turbo has not won a step: five moving versions of her picture of the evening.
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

  Array.from({ length: 12 }, (_, i) => {
    const angle = (i / 12) * TURN;
    return { right: Math.cos(angle), down: Math.sin(angle), isShort: i % 2 === 1 };
  });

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

  // Somebody from the town. hands: where the left and the right hand are, measured from the feet.
  const putTownsman = (layer, look, x, floor, { hands, ...moves } = {}) => {
    const { lift = 0, sink = 0, lean = 0 } = moves;
    putPuppet(layer, look, x, floor, { ...moves, armsHidden: Boolean(hands) });
    if (!hands) return;
    const baseX = Math.round(x) + Math.round(lean);
    const baseY = Math.round(floor - lift) + Math.round(sink);
    const shoulders = [[-5, -12], [4, -12]];
    hands.forEach(([handX, handY], i) => {
      const [shoulderX, shoulderY] = shoulders[i];
      const shoulder = [baseX + shoulderX, baseY + shoulderY];
      const hand = [baseX + handX, baseY + handY];
      drawArm(layer, [shoulder, hand], P[look.top]);
    });
  };

  const SCARF_STRIPES = (i) => {
    const ramp = Math.floor(i / 3) % 2 ? P.gold : P.red;
    return { top: ramp[3], low: ramp[2] };
  };

  const SAD_BROWS = [[4, 4], [5, 3], [6, 3], [8, 3], [9, 3], [10, 4]];
  const PUPILS = { front: [1, 0, 2], ahead: [2, 0, 2], back: [0, 0, 2], up: [1, 0, 1], down: [1, 1, 2] };

  // Granny Turbo without the loose end of her scarf, which is drawn apart. The pose says where she looks ("eyes") and if she is sad.
  const grannyOf = (look) => {
    const wrap = (brush, left, top, wide, tall, shift) => {
      for (let x = 0; x < wide; x += 1) {
        const ramp = Math.floor((x + shift) / 3) % 2 ? P.gold : P.red;
        brush(left + x, top, 1, tall, ramp[2]);
        brush(left + x, top, 1, Math.ceil(tall / 2), ramp[3]);
      }
    };
    const face = (brush, pose) => {
      const [right, down, tall] = PUPILS[pose.eyes ?? 'front'];
      [4, 8].forEach((x) => {
        brush(x, 5, 3, 3, P.white[4]);
        if (pose.eyesClosed) brush(x, 6, 3, 1, P.grey[1]);
        else brush(x + right, 5 + down, 1, tall, OUTLINE);
      });
      brush(7, 5, 1, 1, P.gold[1]);
      brush(2, 5, 2, 1, P.gold[1]);
      wrap(brush, -1, 11, 14, 3, 2);
      wrap(brush, 0, 9, 12, 2, 0);
      if (!pose.isSad) return;
      brush(2, 8, 9, 2, P.skin[3]);
      brush(6, 8, 3, 1, P.skin[1]);
      [5, 9].forEach((corner) => brush(corner, 9, 1, 1, P.skin[1]));
      SAD_BROWS.forEach(([x, y]) => brush(x, y, 1, 1, P.grey[0]));
    };
    return { ...look, id: 'picture-turbo-granny', item: undefined, face };
  };

  const drawScarf = (layer, points) => drawBand(layer, points, 3, SCARF_STRIPES);

  // The loose end as it lies behind her in the picture. "flutter" from 0 to 1 lifts it.
  const drawLyingScarf = (layer, x, floor, time, length, { flutter = 0, isFlipped = false, lift = 0 } = {}) => {
    const side = isFlipped ? -1 : 1;
    const shape = [[6, 6], [10, 6], [11, 3], [14, 3], [16, 3]];
    const points = shape.map(([back, up], i) => {
      const swing = waveAt(time, length, 3, -i * 0.12);
      const raised = Math.max(0, swing) * flutter * i * 1.1;
      const startX = isFlipped ? x - 2 : x;
      return [startX - back * side, floor - up - raised - lift];
    });
    drawScarf(layer, points);
  };

  // ---- the three steps
  const CUP_SPRITE = () => drawOnce((layer) => drawLuckCup(layer, 10, 16), 21, 18);

  const PODIUMS = {
    bad: { left: 28, wides: [18, 30, 18], second: 37, first: 53, third: 85, cup: 67 },
  };

  // The steps alone, each one on a layer of its own.
  const podiumSteps = ({ left, wides, tops = [37, 26, 39] }) => {
    const [secondTop, firstTop, thirdTop] = tops;
    const [secondWide, firstWide, thirdWide] = wides;
    const firstX = left + secondWide;
    const thirdX = firstX + firstWide;
    return {
      second: drawOnce((layer) => drawLuckStep(layer, { x: left, top: secondTop, wide: secondWide, digit: 2 })),
      third: drawOnce((layer) => drawLuckStep(layer, { x: thirdX, top: thirdTop, wide: thirdWide, digit: 3 })),
      first: drawOnce((layer) => drawLuckStep(layer, { x: firstX, top: firstTop, wide: firstWide, digit: 1 })),
    };
  };

  const HANDS_APART = [[-7, -10], [6, -10]];
  const HANDS_TOGETHER = [[-2, -10], [1, -10]];

  // Somebody claps between these seconds, otherwise the arms hang down.
  const clappingHands = (time, from, to) => {
    if (!isBetween(time, from, to)) return undefined;
    const beat = (time - from) * 2.5;
    const isTogether = beat % 1 > 0.45;
    return isTogether ? HANDS_TOGETHER : HANDS_APART;
  };

  // A beam of light runs over the cup.
  const drawCupGleam = (layer, x, floor, age) => {
    drawGleam(layer, x - 3, floor - 10, age / 0.5);
    drawGleam(layer, x + 2, floor - 7, (age - 0.22) / 0.5, P.gold[4]);
  };

  const NIGHT_WITH_GRASS = () => drawOnce((layer) => {
    drawEmptySky(layer);
    drawNightGrass(layer);
  });

  // A tear that forms at her glasses and falls. "share" from 0 to 1.
  const drawTear = (layer, x, floor, share) => {
    if (share <= 0 || share >= 1) return;
    if (share < 0.45) {
      layer.rect(x - 3, floor - 11, 1, 2, P.blue[3]);
      layer.dot(x - 3, floor - 9, P.blue[4]);
      return;
    }
    const fallen = fallDown((share - 0.45) / 0.55);
    layer.rect(x - 3, floor - 10 + fallen * 9, 1, 2, P.blue[4]);
  };

  const PLACES = PODIUMS.bad;

  const GRANNY_X = 15;

  const makeEvening = (look) => {
    const night = NIGHT_WITH_GRASS();
    const steps = podiumSteps(PLACES);
    const cup = CUP_SPRITE();
    const granny = grannyOf(look);
    return { night, steps, cup, granny };
  };

  const SIGH = [[0, 0], [2.6, 0], [3.1, -1], [3.5, -1], [3.9, 1], [4.9, 1], [5.4, 0]]; // she breathes in, and everything sinks

  const drawSadGranny = (layer, granny, time, length, x = GRANNY_X, floor = DEAL_PICTURE.ground) => {
    const sigh = keyedAt(time, SIGH);
    const isLookingUp = isBetween(time, 1, 2.5);
    drawLyingScarf(layer, x, floor, time, length, { flutter: 0.15 });
    putPuppet(layer, granny, x, floor, {
      isSad: true, eyes: isLookingUp ? 'up' : 'down', sink: sigh > 0.5 ? 1 : 0, drop: sigh < -0.5 ? -1 : 0, eyesClosed: isBlinkAt(time, [0.9, 2.5, 3.9, 5.6]),
    });
    drawTear(layer, x, floor + (sigh > 0.5 ? 1 : 0), time / 2.2);
    drawTear(layer, x, floor, (time - 3.8) / 2.2);
  };

  const drawWinners = (layer, { steps, cup }, time, length) => {
    const [second, winner, third] = TOWNSPEOPLE;
    const hop = keyedAt(time, [[0.4, 0], [0.55, 1], [0.75, 0], [0.95, 1], [1.15, 0]]);
    const isWaving = isBetween(time, 2.6, 4.4);
    const wave = Math.round(waveAt(time - 2.6, 0.6) * 2);
    const hands = isWaving ? [[-6, -6], [8 + wave, -18]] : undefined;
    const isLookingDown = isBetween(time, 4.6, 5.6);
    putTownsman(layer, second, PLACES.second, 36, { sink: waveAt(time, length, 2) > 0.3 ? 1 : 0, hands: clappingHands(time, 0.4, 2), eyesClosed: isBlinkAt(time, [2.8]) });
    putTownsman(layer, third, PLACES.third, 38, { isFlipped: true, sink: waveAt(time, length, 2, 0.45) > 0.3 ? 1 : 0, hands: clappingHands(time, 2.9, 4.5), eyesClosed: isBlinkAt(time, [1.4, 5]) });
    Object.values(steps).forEach((step) => layer.stamp(step));
    putTownsman(layer, winner, PLACES.first, 25, { smiling: true, lift: hop, hands, headTurned: isLookingDown, eyesClosed: isBlinkAt(time, [2.1, 4.5]) });
    layer.stamp(cup, PLACES.cup - 10, 10);
    drawCupGleam(layer, PLACES.cup, 26, time - 5);
  };

  const drawEveningScene = (layer, scene, time, length) => {
    layer.stamp(scene.night);
    drawStars(layer, time, length);
    drawWinners(layer, scene, time, length);
    drawSadGranny(layer, scene.granny, time, length);
  };

  // ---- the usual picture
  const usual = {
    intro: 0,
    loop: 6,
    make({ look }) {
      const scene = makeEvening(look);
      return (layer, time) => drawEveningScene(layer, scene, time, 6);
    },
  };

  MOVING_PICTURES['granny-purl-bad'] = usual;
}
