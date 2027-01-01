// Granny Turbo has run a record: five moving versions of her picture of the evening.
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

  const SPARK_WAYS = Array.from({ length: 12 }, (_, i) => {
    const angle = (i / 12) * TURN;
    return { right: Math.cos(angle), down: Math.sin(angle), isShort: i % 2 === 1 };
  });

  // A firework from the ground up to its last falling sparks. share from 0 to 1.
  const drawRocket = (layer, { x, y, from, ramp, reach = 7 }, share) => {
    if (share <= 0 || share >= 1) return;
    const climb = 0.28;
    if (share < climb) {
      const risen = slowDown(share / climb);
      const nowY = between(from, y, risen);
      layer.dot(x, nowY, P.gold[4]);
      layer.rect(x, nowY + 1, 1, 2, P.gold[2]);
      layer.dot(x + (Math.round(nowY) % 2), nowY + 4, P.gold[0]);
      return;
    }
    const age = (share - climb) / (1 - climb);
    const open = slowDown(clamp(age * 1.8, 0, 1));
    const sunk = age * age * 7;
    SPARK_WAYS.forEach(({ right, down, isShort }, i) => {
      const far = reach * (isShort ? 0.66 : 1) * open;
      const long = age < 0.45 ? 3 : 1;
      if (age > 0.7 && i % 3 === 0) return;
      if (age > 0.86 && i % 2 === 0) return;
      for (let step = 0; step < long; step += 1) {
        const place = Math.max(0, far - step);
        const isHead = step === 0;
        const tone = age < 0.3 ? 4 : age < 0.62 ? 3 : 2;
        const color = ramp[isHead ? tone : tone - 1];
        layer.dot(x + right * place, y + down * place + sunk, color);
      }
    });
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
    good: { left: 8, wides: [21, 40, 20], second: 18, first: 46, third: 79, cup: 62 }};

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

  const PLACES = PODIUMS.good;

  const makeParty = (look) => {
    const night = NIGHT_WITH_GRASS();
    const steps = podiumSteps(PLACES);
    const cup = CUP_SPRITE();
    const granny = grannyOf(look);
    return { night, steps, cup, granny };
  };

  const PARTY_ROCKETS = [
    { x: 7, y: 9, from: 40, ramp: P.red, rounds: 2, shift: 0.3, reach: 6 },
    { x: 88, y: 9, from: 40, ramp: P.blue, rounds: 2, shift: 0.82, reach: 6 },
  ];

  const drawPartyRockets = (layer, time, length) => {
    PARTY_ROCKETS.forEach(({ rounds, shift, ...rocket }) => {
      const share = ((time / length) * rounds + shift) % 1;
      drawRocket(layer, rocket, share * 1.25);
    });
  };

  const drawPartyGuests = (layer, time, length) => {
    const [second, , third] = TOWNSPEOPLE;
    const breath = waveAt(time, length, 2) > 0.3 ? 1 : 0;
    const thirdBreath = waveAt(time, length, 2, 0.4) > 0.3 ? 1 : 0;
    const isLookingUp = isBetween(time, length * 0.55, length * 0.8);
    putTownsman(layer, second, PLACES.second, 36, {
      sink: breath, hands: clappingHands(time, 0.6, 2.2) ?? clappingHands(time, 4.2, 5.4), eyesClosed: isBlinkAt(time, [2.9]), smiling: true,
    });
    putTownsman(layer, third, PLACES.third, 38, {
      isFlipped: true, headTurned: isLookingUp, sink: thirdBreath, hands: clappingHands(time, 1.8, 3), eyesClosed: isBlinkAt(time, [1.2, 3.25, 4.75]), smiling: true,
    });
  };

  const HAPPY_HOP = [[0, 0], [1.3, 0], [1.45, -1], [1.7, 5, slowDown], [1.95, 0, fallDown], [2.05, -1], [2.25, 0]];

  const drawHappyGranny = (layer, granny, time, length, x = PLACES.first, floor = 25) => {
    const hop = keyedAt(time, HAPPY_HOP);
    const lift = Math.max(0, hop);
    const crouch = Math.max(0, -hop);
    const breath = waveAt(time, length, 3, 0.2) > 0.4 ? 1 : 0;
    const eyes = isBetween(time, 2.9, 4) ? 'ahead' : 'front';
    drawLyingScarf(layer, x, floor, time, length, { flutter: 0.55, lift: lift * 0.7 });
    putPuppet(layer, granny, x, floor, { lift, sink: crouch, drop: lift > 0 ? 0 : breath, eyes, eyesClosed: isBlinkAt(time, [0.5, 2.8, 4.9]) });
  };

  const drawParty = (layer, { night, steps, cup, granny }, time, length, { withCup = true, withGranny = true } = {}) => {
    layer.stamp(night);
    drawStars(layer, time, length);
    drawPartyRockets(layer, time, length);
    drawPartyGuests(layer, time, length);
    layer.stamp(steps.second);
    layer.stamp(steps.third);
    layer.stamp(steps.first);
    if (withGranny) drawHappyGranny(layer, granny, time, length);
    if (!withCup) return;
    layer.stamp(cup, PLACES.cup - 10, 10);
    drawCupGleam(layer, PLACES.cup, 26, time - 3.2);
  };

  // ---- the usual picture
  const usual = {
    intro: 0,
    loop: 6,
    make({ look }) {
      const party = makeParty(look);
      return (layer, time) => drawParty(layer, party, time, 6);
    },
  };

  MOVING_PICTURES['granny-purl-good'] = usual;
}
