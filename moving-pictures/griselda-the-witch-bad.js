// The investment of Brock Chain goes down: five moving versions of his picture of the evening.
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
  const fallDown = (share) => share * share;
  const isBetween = (time, from, to) => time >= from && time < to;

  // Something that is drawn once and stamped often.
  const drawOnce = (draw, wide = WIDE, tall = TALL) => {
    const layer = new PixelLayer(wide, tall);
    draw(layer);
    return layer;
  };

  const fadedTo = (layer, strength, paint) => {
    const { context } = layer;
    const before = context.globalAlpha;
    context.globalAlpha = before * clamp(strength, 0, 1);
    paint();
    context.globalAlpha = before;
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

  // Brock Chain without the large coin, which is drawn apart. The pose says how high his dark glasses are, and if the crown is on.
  const brockOf = (look) => {
    const { front: frontWithoutCoin } = luckBrockWithoutCoin(look);
    const face = (brush, pose) => {
      const top = 5 - (pose.glassesUp ?? 0) + (pose.isGlum ? 1 : 0); // on a sad evening they have slipped down
      brush(3, top, 9, 1, OUTLINE);
      brush(3, top, 4, 2, OUTLINE);
      brush(8, top, 4, 2, OUTLINE);
      if (!pose.isGlum) [4, 9].forEach((x) => brush(x, top, 1, 1, P.gold[3]));
      if (pose.mouthOpen) return;
      if (!pose.isGlum) {
        brush(5, 8, 4, 1, P.white[4]);
        return;
      }
      const { tan } = SKIN_TONES;
      brush(5, 8, 4, 1, tan[3]);
      brush(6, 9, 3, 1, P.red[0]); // the corners of his mouth hang down
      [5, 9].forEach((corner) => brush(corner, 10, 1, 1, P.red[0]));
      if (pose.glassesUp) return;
      [4, 8].forEach((x) => { // he looks over them with tired eyes
        brush(x, 4, 3, 2, P.white[4]);
        brush(x + 1, 5, 1, 1, OUTLINE);
        brush(x, 3, 3, 1, tan[2]);
      });
    };
    const plain = { ...look, front: frontWithoutCoin, face };
    return {
      crowned: { ...plain, id: 'picture-brock' },
      bare: { ...plain, id: 'picture-brock-bare', hat: undefined },
    };
  };

  const armlessBrocks = new WeakMap();

  // He is round: both sleeves are one square further out than those of others.
  const withoutSleeves = (body, sides) => {
    const left = SPRITE.footX - 6;
    const top = SPRITE.footY - 24;
    const copy = blankSprite((layer) => layer.stamp(body));
    if (sides[0]) {
      copy.context.clearRect(left - 2, top + 13, 3, 5);
      copy.rect(left, top + 13, 1, 4, OUTLINE);
    }
    if (sides[1]) {
      copy.context.clearRect(left + 11, top + 13, 4, 5);
      copy.rect(left + 11, top + 13, 1, 4, OUTLINE);
    }
    return copy;
  };

  // hands: [left, right] measured from the feet, undefined for an arm that hangs down. hidesLegs for a seat or a cart.
  const putBrock = (layer, brocks, x, floor, { hands = [], hasCrown = true, hidesLegs = false, lift = 0, sink = 0, drop = 0, lean = 0, headLean = 0, ...pose } = {}) => {
    const look = hasCrown ? brocks.crowned : brocks.bare;
    const parts = partsOfPuppet(look, { ...STANDING, ...pose }, false);
    const sides = [Boolean(hands[0]), Boolean(hands[1])];
    const key = sides.join();
    if (!armlessBrocks.has(parts.body)) armlessBrocks.set(parts.body, {});
    const known = armlessBrocks.get(parts.body);
    known[key] ??= withoutSleeves(parts.body, sides);
    const nowX = Math.round(x);
    const bodyX = nowX + Math.round(lean);
    const bodyFloor = Math.round(floor - lift) + Math.round(sink);
    if (!hidesLegs) layer.stamp(parts.legs, nowX - SPRITE.footX, Math.round(floor - lift) - SPRITE.footY);
    layer.stamp(known[key], bodyX - SPRITE.footX, bodyFloor - SPRITE.footY);
    layer.stamp(parts.head, bodyX - SPRITE.footX + Math.round(headLean), bodyFloor - SPRITE.footY + Math.round(drop));
    const shoulders = [[-6, -12], [5, -12]];
    hands.forEach((hand, i) => {
      if (!hand) return;
      const [shoulderX, shoulderY] = shoulders[i];
      drawArm(layer, [[bodyX + shoulderX, bodyFloor + shoulderY], [bodyX + hand[0], bodyFloor + hand[1]]], P.purple, SKIN_TONES.tan);
    });
    return { x: bodyX, floor: bodyFloor };
  };

  // ---- the room and the board
  const roomWithBoard = () => drawOnce((layer) => {
    drawEveningRoom(layer);
    drawLuckBoard(layer);
  });

  // A line of the chart, as it is in the picture. "to" says how much of it is there, and "lightAt" is a bright place that runs along it.
  const drawChartLine = (layer, points, ramp, { to = 1, lightAt = -1 } = {}) => {
    const places = [];
    points.slice(1).forEach(([toX, toY], i) => {
      const [fromX, fromY] = points[i];
      const steps = Math.max(Math.abs(Math.round(toX - fromX)), Math.abs(Math.round(toY - fromY)), 1);
      for (let step = 0; step <= steps; step += 1) places.push([Math.round(between(fromX, toX, step / steps)), Math.round(between(fromY, toY, step / steps))]);
    });
    const count = Math.max(1, Math.round(places.length * to));
    const shown = places.slice(0, count);
    shown.forEach(([x, y]) => {
      layer.rect(x - 1, y, 3, 3, OUTLINE);
      layer.rect(x, y - 1, 1, 5, OUTLINE);
    });
    shown.forEach(([x, y], i) => {
      const isLit = Math.abs(i / places.length - lightAt) < 0.035;
      layer.rect(x, y, 1, 2, ramp[isLit ? 4 : 3]);
      layer.dot(x, y + 2, ramp[isLit ? 3 : 2]);
    });
    return shown.at(-1);
  };

  const CHARTS = { // both have seven points, so one can become the other
    bad: [[42, 13], [49, 8], [54, 14], [60, 11], [67, 27], [70, 24], [74, 48]],
  };

  // ---- the hole in the floor
  const drawFloorHole = (layer, open = 1) => {
    const middle = 73;
    const corners = [[64, 46], [82, 46], [79, 49], [84, 51], [62, 51], [66, 49]].map(([x, y]) => [middle + (x - middle) * open, y]);
    layer.outlined((part) => fillCorners(part, corners, '#1a0e1c'));
  };

  const STAND_X = 19;

  const makeFailure = (look) => {
    const brocks = brockOf(look);
    const room = roomWithBoard();
    const place = drawOnce((layer) => {
      layer.stamp(room);
      drawFloorHole(layer);
    });
    return { brocks, room, place };
  };

  // Everything runs down the line and falls into the hole.
  const drawBadChart = (layer, time, length) => {
    const running = ((time / length) * 3) % 1;
    const shiver = waveAt(time, length, 6) > 0.8 ? 1 : 0;
    const points = CHARTS.bad.map(([x, y], i) => [x, y + (i === 5 ? shiver : 0)]);
    drawChartLine(layer, points, P.red, { lightAt: running * 1.3 });
    const fall = (running * 1.3 - 0.92) / 0.3;
    if (fall > 0 && fall < 1) drawThrow(layer, fall * 0.4, { x: 74, y: 47, count: 4, colors: [P.red[4], P.gold[4]], speed: 14, life: 0.4, seed: 9 });
    const plank = waveAt(time, length, 2) > 0.5 ? 1 : 0;
    layer.rect(66, 46 + plank, 4, 1, P.wood[4]);
  };

  // Pieces of the floor still fall in now and then.
  const drawFallingBits = (layer, time, length) => {
    [[64, 0.1], [80, 0.45], [70, 0.75]].forEach(([x, shift], i) => {
      const share = ((time / length) * 2 + shift) % 1;
      if (share > 0.14) return;
      const y = 46 + fallDown(share / 0.14) * 4;
      layer.rect(x, y, i === 1 ? 2 : 1, 1, P.wood[3]);
    });
  };

  const drawBrokeBrock = (layer, { brocks }, time, length, x = STAND_X) => {
    const breath = waveAt(time, length, 2) > 0.3 ? 1 : 0;
    const isShrugging = isBetween(time, 3.3, 4.4);
    const isLooking = isBetween(time, 1, 2.6);
    const isChecking = isBetween(time, 1.5, 2.5); // is there nothing at all in his hand?
    const shrug = isShrugging ? [[-10, -13], [9, -13]] : [undefined, isChecking ? [8, -11] : undefined];
    const sink = isShrugging ? 0 : 1 + breath; // his shoulders hang
    const placed = putBrock(layer, brocks, x, DEAL_PICTURE.ground, { sink, hands: shrug, headLean: isLooking ? 1 : 0, drop: isChecking ? 1 : isShrugging ? 1 : 0, isGlum: true });
    const sigh = shareOf(time, 4.8, 0.8);
    if (sigh > 0 && sigh < 1) fadedTo(layer, (1 - sigh) * 0.8, () => layer.rect(placed.x + 8 + sigh * 6, placed.floor - 14 - sigh * 2, 2, 1, P.white[3]));
  };

  const drawFailure = (layer, scene, time, length) => {
    layer.stamp(scene.place);
    drawBadChart(layer, time, length);
    drawFallingBits(layer, time, length);
    drawBrokeBrock(layer, scene, time, length);
  };

  // ---- the usual picture
  const usual = {
    intro: 0,
    loop: 6,
    make({ look }) {
      const scene = makeFailure(look);
      return (layer, time) => drawFailure(layer, scene, time, 6);
    },
  };

  MOVING_PICTURES['griselda-the-witch-bad'] = usual;
}
