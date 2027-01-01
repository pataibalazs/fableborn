// The investment of Brock Chain goes up: five moving versions of his picture of the evening.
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

  // Something that is drawn once and stamped often.
  const drawOnce = (draw, wide = WIDE, tall = TALL) => {
    const layer = new PixelLayer(wide, tall);
    draw(layer);
    return layer;
  };

  const outlinedOnce = (draw, wide = WIDE, tall = TALL) => drawOnce((layer) => layer.outlined(draw), wide, tall);

  Array.from({ length: 26 }, (_, i) => ({
    x: Math.floor(noiseAt(i, 3) * WIDE),
    y: Math.floor(noiseAt(i, 4) * 26),
    isBright: i % 4 === 0,
    rounds: 1 + (i % 3),
    shift: noiseAt(i, 9),
  }));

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

  // ---- his large coin. It turns in four quarters.
  const BIG_COIN = ['..gggg..', '.gyyyyg.', 'gyybbyyg', 'gyybyyyg', 'gyybbyyg', 'gyybbyyg', '.gyyyyg.', '..gggg..'];

  const BIG_COIN_SIDE = ['..gg..', '.gyyg.', '.gyyg.', '.gbyg.', '.gbyg.', '.gyyg.', '.gyyg.', '..gg..'];
  const BIG_COIN_EDGE = ['.gg.', '.yg.', '.yg.', '.yg.', '.yg.', '.yg.', '.yg.', '.gg.'];

  const bigCoins = () => {
    const colors = { g: P.gold[2], y: P.gold[3], b: P.gold[0] };
    return [BIG_COIN, BIG_COIN_SIDE, BIG_COIN_EDGE, BIG_COIN_SIDE].map((rows) => {
      const wide = rows[0].length;
      const shift = (8 - wide) / 2;
      return outlinedOnce((part) => part.map(rows, colors, 1 + shift, 1), 10, 10);
    });
  };

  // x and y are its middle.
  const drawBigCoin = (layer, coins, x, y, turn = 0) => {
    const quarter = ((Math.floor(turn) % 4) + 4) % 4;
    layer.stamp(coins[quarter], Math.round(x) - 5, Math.round(y) - 5);
  };

  const COIN_IN_HAND = { right: 12, up: 10 }; // its middle, measured from his feet
  const HAND_WITH_COIN = [6, -8];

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
    good: [[42, 27], [53, 23], [58, 25], [70, 13], [74, 15], [80, 10], [85, 5]]};

  const STAND_X = 16;

  const BARS = [2, 3, 5, 8, 12, 18, 27];

  const makeSuccess = (look) => {
    const brocks = brockOf(look);
    const coins = bigCoins();
    const room = roomWithBoard();
    return { brocks, coins, room };
  };

  const drawBar = (layer, i, high, isLit = false) => {
    const { x, y, tall } = LUCK_BOARD;
    const nowHigh = Math.round(high);
    if (nowHigh <= 0) return;
    const left = x + 5 + i * 7;
    const top = y + tall - 3 - nowHigh;
    layer.rect(left, top, 5, nowHigh, P.gold[3]);
    layer.rect(left, top, 1, nowHigh, P.gold[4]);
    layer.rect(left + 4, top, 1, nowHigh, P.gold[1]);
    if (isLit) layer.rect(left + 1, top, 3, 2, P.gold[4]);
  };

  const drawArrowHead = (layer, up, right = 0) => {
    const corners = [[79, 2], [91, 1], [90, 13]].map(([x, y]) => [x + right, y - up]);
    layer.outlined((part) => fillCorners(part, corners, P.green[3]));
  };

  const drawGoodChart = (layer, time, length, points = CHARTS.good) => {
    const running = ((time / length) * 2) % 1; // a light runs through the bars and up the line
    BARS.forEach((high, i) => {
      const age = running * 1.7 - i / BARS.length;
      const jump = age > 0 && age < 0.2 ? Math.round(arch(age / 0.2) * 2) : 0;
      const low = i === BARS.length - 1 ? 0 : jump;
      drawBar(layer, i, high + low, jump > 0);
    });
    const isPushed = running > 0.86;
    const up = isPushed ? 1 : 0;
    drawChartLine(layer, points, P.green, { lightAt: running * 1.15 - 0.05 });
    drawArrowHead(layer, up);
  };

  const drawProudBrock = (layer, { brocks, coins }, time, length, x = STAND_X) => {
    const flip = (time - 2.3) / 0.8;
    const isFlipping = flip > 0 && flip < 1;
    const nod = isBetween(time, 0.5, 0.75) || isBetween(time, 1, 1.25) || isBetween(time, 4.3, 4.55) ? 1 : 0;
    const breath = waveAt(time, length, 2) > 0.3 ? 1 : 0;
    const isCrouching = isBetween(time, 2.15, 2.3) || isBetween(time, 3.1, 3.22);
    const handUp = isFlipping ? 3 : isCrouching ? -1 : 0;
    const placed = putBrock(layer, brocks, x, DEAL_PICTURE.ground, { smiling: true, sink: breath, drop: nod, hands: [undefined, [HAND_WITH_COIN[0], HAND_WITH_COIN[1] - handUp]] });
    const coinX = placed.x + COIN_IN_HAND.right;
    const coinY = placed.floor - COIN_IN_HAND.up - (isFlipping ? arch(flip) * 22 + 1 : handUp);
    drawBigCoin(layer, coins, coinX, coinY, isFlipping ? flip * 12 : 0);
    drawGleam(layer, placed.x + 2, placed.floor - 16 + nod, (time - 4.7) / 0.45); // his teeth
    drawGleam(layer, coinX - 2, coinY - 2, (time - 1.5) / 0.5);
  };

  const drawSuccess = (layer, scene, time, length) => {
    layer.stamp(scene.room);
    drawGoodChart(layer, time, length);
    drawProudBrock(layer, scene, time, length);
  };

  // ---- the usual picture
  const usual = {
    intro: 0,
    loop: 6,
    make({ look }) {
      const scene = makeSuccess(look);
      return (layer, time) => drawSuccess(layer, scene, time, 6);
    },
  };

  MOVING_PICTURES['griselda-the-witch-good'] = usual;
}
