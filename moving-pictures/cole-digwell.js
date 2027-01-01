// The evening of the gold mine: the miners dug all day, and they found gold.
{
  const P = PALETTE;
  const { ground } = DEAL_PICTURE;

  // ---- a layer whose outlined() is quick enough for every frame: the boxes are remembered, and drawn first a bit larger in dark
  const quickOf = (layer) => {
    const quick = Object.create(layer);
    quick.outlined = (draw, color = OUTLINE) => {
      const boxes = [];
      const part = Object.create(PixelLayer.prototype);
      part.rect = (x, y, wide, tall, fill) => boxes.push([Math.round(x), Math.round(y), Math.round(wide), Math.round(tall), fill]);
      draw(part);
      boxes.forEach(([x, y, wide, tall]) => {
        layer.rect(x - 1, y, wide + 2, tall, color);
        layer.rect(x, y - 1, wide, tall + 2, color);
      });
      boxes.forEach(([x, y, wide, tall, fill]) => layer.rect(x, y, wide, tall, fill));
    };
    return quick;
  };
  const layerOf = (draw) => { // a drawing that is made once
    const layer = new PixelLayer(DEAL_PICTURE.width, DEAL_PICTURE.height);
    draw(layer);
    return layer;
  };

  // ---- time
  const waveOf = (time, loop, rounds, shift = 0) => Math.sin(((time * rounds) / loop + shift) * Math.PI * 2);
  const isDuring = (time, start, length) => time >= start && time < start + length;
  const roundOf = (time, length) => ((time % length) + length) % length;
  const isBlinking = (time, loop, moments) => moments.some((moment) => isDuring(roundOf(time, loop), moment, 0.14));
  const breathOf = (time, loop, rounds, shift = 0) => (waveOf(time, loop, rounds, shift) > 0.25 ? 1 : 0);

  // ---- people whose legs, body and head move on their own. Every pose is drawn once and then kept.
  const CUT = { neck: SPRITE.footY - 14, feet: SPRITE.footY - 6};
  const pieceOf = (whole, left, top, wide, tall) => {
    const piece = new PixelLayer(SPRITE.width, SPRITE.height);
    piece.context.drawImage(whole.canvas, left, top, wide, tall, left, top, wide, tall);
    return piece;
  };
  const wholeOf = (look, pose, isFlipped) => {
    const { legs, body, head } = personSprite(look, pose, isFlipped, 1);
    const whole = new PixelLayer(SPRITE.width, SPRITE.height);
    [legs, body, head].forEach((part) => whole.stamp(part));
    return whole;
  };
  // Whoever draws himself in one piece (look.animal) is cut at the neck and above the feet.
  const cutApart = (look, pose, isFlipped) => {
    const { width, height } = SPRITE;
    const isHeadFlipped = pose.headTurned ? !isFlipped : isFlipped;
    const whole = wholeOf(look, pose, isFlipped);
    const headSource = wholeOf(look, pose, isHeadFlipped);
    const body = pieceOf(whole, 0, 0, width, CUT.feet);
    body.context.clearRect(0, 0, width, CUT.neck);
    const head = pieceOf(headSource, 0, 0, width, CUT.neck);
    const legs = pieceOf(whole, 0, CUT.feet, width, height - CUT.feet);
    return { legs, body, head };
  };
  const actorOf = (look) => {
    const drawings = new Map();
    const partsOfPose = (pose, isFlipped) => {
      const key = [pose.legs, pose.eyesClosed, pose.mouthOpen, pose.headTurned, pose.smiling, pose.armsHidden, pose.handsHidden, isFlipped].join();
      if (!drawings.has(key)) {
        const parts = look.animal ? cutApart(look, pose, isFlipped) : personSprite(look, pose, isFlipped, 1);
        drawings.set(key, parts);
      }
      return drawings.get(key);
    };
    return (layer, x, floor, { isFlipped = false, legs = 'stand', isSmiling = false, isBlink = false, isTalking = false, isTurned = false, isWithoutArms = false, sink = 0, nod = 0, lean = 0, behindHead } = {}) => {
      const pose = { ...STANDING, legs, smiling: isSmiling, eyesClosed: isBlink, mouthOpen: isTalking, headTurned: isTurned, armsHidden: isWithoutArms, handsHidden: isWithoutArms };
      const parts = partsOfPose(pose, isFlipped);
      const left = Math.round(x) - SPRITE.footX;
      const top = Math.round(floor) - SPRITE.footY;
      layer.stamp(parts.legs, left, top);
      layer.stamp(parts.body, left, top + sink);
      behindHead?.();
      layer.stamp(parts.head, left + lean, top + sink + nod);
    };
  };

  // ---- an arm from the shoulder to the hand, for somebody who is drawn without arms. Two squares thick.
  const SHOULDER = { left: -6, right: 4, up: 13 };
  const drawArm = (part, [fromX, fromY], [toX, toY], sleeve, skin = PALETTE.skin) => {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY)) - 1));
    for (let step = 0; step < steps; step += 1) {
      const share = step / steps;
      const x = between(fromX, toX, share);
      const y = between(fromY, toY, share);
      part.rect(x, y, 2, 2, sleeve[2]);
    }
    part.rect(toX, toY, 2, 2, skin[3]);
  };
  // Hands are measured from the feet of somebody: [to the right, up].
  const drawArms = (part, x, floor, sleeve, { left = [-6, 8], right = [4, 8] }) => {
    const at = ([toRight, up]) => [Math.round(x) + toRight, Math.round(floor) - up];
    if (left) drawArm(part, at([SHOULDER.left, SHOULDER.up]), at(left), sleeve);
    if (right) drawArm(part, at([SHOULDER.right, SHOULDER.up]), at(right), sleeve);
  };

  // ---- the stars of drawEveningOutside(): one after the other goes out for a moment, and a few shine
  const STARS = Array.from({ length: 26 }, (_, i) => {
    const x = Math.floor(noiseAt(i, 3) * DEAL_PICTURE.width);
    const y = Math.floor(noiseAt(i, 4) * 26);
    const sky = y < 18 ? PALETTE.blue[0] : '#24296b';
    return { x, y, sky, rounds: 1 + (i % 3), shift: noiseAt(i, 9) };
  });
  const drawTwinkle = (layer, time, loop, isFree = () => true) => STARS.forEach(({ x, y, sky, rounds, shift }) => { // isFree: nothing stands before the star
    if (!isFree(x, y)) return;
    const light = waveOf(time, loop, rounds, shift);
    if (light > 0.75) layer.dot(x, y, sky);
    if (light < -0.85) layer.dot(x, y, PALETTE.white[4]);
  });

  // ---- four neighbours who talk to each other
  TOWNSPEOPLE.map((look) => ({ actor: actorOf(look), sleeve: PALETTE[look.top] }));
  // "front" is the hand on the side to which somebody looks, "back" is the other one: [forward from the middle, up].
  const handsOf = (isFlipped, { front = [5, 8], back = [-5, 8] }) => {
    const placed = ([forward, up]) => [isFlipped ? -forward - 1 : forward - 1, up];
    return isFlipped ? { left: placed(front), right: placed(back) } : { left: placed(back), right: placed(front) };
  };

  // ---- Cole Digwell, with arms of his own, and his pick
  const cole = actorOf({ hair: 'black', beard: 'black', top: 'dirt', legs: 'black', hat: 'minerLamp' });
  const PICK_LONG = 18;
  const drawPick = (part, x, y, angle, along = 7) => { // the hand is at x, y; angle 0 stands upright, more falls to the right
    const up = [Math.sin(angle), -Math.cos(angle)];
    const side = [Math.cos(angle), Math.sin(angle)];
    for (let step = -along; step < PICK_LONG - along; step += 1) part.rect(x + up[0] * step, y + up[1] * step, 1, 1, PALETTE.wood[3]);
    for (let wide = -5; wide <= 5; wide += 1) {
      const far = PICK_LONG - along - wide * wide * 0.09;
      const headX = x + up[0] * far + side[0] * wide;
      const headY = y + up[1] * far + side[1] * wide;
      const isEnd = Math.abs(wide) > 3;
      part.rect(headX, headY, isEnd ? 1 : 2, isEnd ? 1 : 2, PALETTE.stone[isEnd ? 2 : 4]);
    }
  };
  const drawCole = (layer, x, floor, { front = [5, 8], back = [-5, 8], pick, along, holding, ...pose } = {}) => {
    const { isFlipped = false, sink = 0 } = pose;
    const hands = handsOf(isFlipped, { front, back });
    const side = isFlipped ? -1 : 1;
    cole(layer, x, floor, { ...pose, isWithoutArms: true });
    const braceTop = Math.round(floor) + sink - 11;
    [-3, 2].forEach((right) => layer.rect(Math.round(x) + right, braceTop, 1, 5, PALETTE.wood[1]));
    layer.outlined((part) => {
      const handX = Math.round(x) + (isFlipped ? -front[0] : front[0]);
      const handY = Math.round(floor) + sink - front[1];
      if (pick !== undefined) drawPick(part, handX, handY, pick * side, along);
      holding?.(part, handX, handY);
      drawArms(part, x, floor + sink, PALETTE.dirt, hands);
    });
  };

  // ---- today's picture
  const HILL_ROWS = 36;
  const drawHill = (layer, middle = 28) => {
    const moved = middle - 28;
    layer.outlined((part) => {
      for (let row = 0; row < HILL_ROWS; row += 1) {
        const half = 10 + Math.round(row * 0.55);
        part.rect(middle - half, ground - HILL_ROWS + row, half * 2, 1, row % 7 < 2 ? P.stone[3] : P.stone[2]);
      }
      part.rect(16 + moved, 24, 24, 23, OUTLINE);
      part.rect(14 + moved, 22, 3, 25, P.wood[3]);
      part.rect(39 + moved, 22, 3, 25, P.wood[3]);
      part.rect(12 + moved, 20, 32, 3, P.wood[4]);
    });
  };
  const isOpenSky = (middle) => (x, y) => {
    const isBehindMoon = Math.hypot(x - 84, y - 8) < 6;
    const half = 12 + Math.max(0, y - 10) * 0.55;
    const isBehindHill = y > 8 && Math.abs(x - middle) < half;
    return !isBehindMoon && !isBehindHill;
  };
  const night = (middle) => layerOf((layer) => {
    drawEveningOutside(layer);
    drawPictureMoon(layer, 84, 8, 4);
    drawHill(layer, middle);
  });
  const CART_COINS = [[1, -5], [6, -6], [11, -5]];
  const drawCart = (layer, x, { turn = 0, hops = [0, 0, 0], coins = CART_COINS, floor = ground } = {}) => {
    const top = floor - 9;
    coins.forEach(([right, up], index) => layer.outlined((part) => drawPictureCoin(part, x + right, top + up - Math.round(hops[index] ?? 0))));
    layer.outlined((part) => {
      part.rect(x, top, 16, 9, P.wood[3]);
      part.rect(x, top, 16, 1, P.wood[4]);
      part.rect(x, top + 5, 16, 1, P.wood[2]);
    });
    layer.outlined((part) => [3, 11].forEach((right) => part.rect(x + right, floor - 2, 3, 3, P.black[2])));
    const spoke = Math.floor(turn / 2) % 2; // the wheels turn
    [3, 11].forEach((right) => layer.dot(x + right + 1 + (spoke ? 1 : -1), floor - 1, P.stone[3]));
  };
  const drawGlint = (layer, x, y, strength) => { // a small star of four points
    if (strength <= 0) return;
    const long = strength > 0.6 ? 2 : 1;
    layer.rect(x - long, y, long * 2 + 1, 1, P.white[4]);
    layer.rect(x, y - long, 1, long * 2 + 1, P.white[4]);
  };
  const glintAt = (time, start) => arch(shareOf(time, start, 0.45));
  const COLE_X = 58;
  const CART_X = 74;
  const PICK_HAND = [8, 11];
  const drawWarmWay = (layer, time, loop, share = 1) => { // somewhere deep inside there is still a light
    const light = 1 + (waveOf(time, loop, 7) > 0 ? 1 : 0) + (waveOf(time, loop, 17) > 0.5 ? 1 : 0);
    drawGlow(layer, 28, 42, Math.round((6 + light) * share), '255, 170, 70', 0.12);
    layer.rect(27, 40, 2, 3, P.gold[light > 1 ? 4 : 3]);
    layer.dot(27 + (waveOf(time, loop, 11) > 0 ? 1 : 0), 39, P.orange[3]); // the tip of the flame
    layer.rect(26, 43, 4, 1, P.stone[2]);
  };
  const coleAtRest = (time, loop) => { // he leans on his pick, wipes his forehead, and looks at his gold
    const wipe = smooth(shareOf(time, 2.3, 0.3)) - smooth(shareOf(time, 3.6, 0.35));
    const swipe = wipe > 0.9 ? Math.round(Math.abs(Math.sin((time - 2.6) * 5))) : 0;
    const isLookingBack = isDuring(time, 5.3, 1.2);
    const tap = isDuring(time, 6.9, 0.7) ? Math.floor((time - 6.9) * 6) % 2 : 0;
    return {
      front: PICK_HAND, pick: 0, along: 11 - tap * 1,
      back: [between(-5, -7, wipe) + swipe, between(8, 23, wipe)], // the hand goes to the brim of the hat
      isSmiling: true, isTurned: isLookingBack, isBlink: isBlinking(time, loop, [0.9, 4.6, 7]),
      sink: breathOf(time, loop, 3),
    };
  };
  const drawRest = (layer, time, loop, scene) => {
    const quick = quickOf(layer);
    layer.stamp(scene);
    drawTwinkle(layer, time, loop, isOpenSky(28));
    drawWarmWay(layer, time, loop);
    drawCart(quick, CART_X);
    drawCole(quick, COLE_X, ground, coleAtRest(time, loop));
    [[76, 34, 0.5], [87, 34, 4.1], [82, 33, 6]].forEach(([x, y, start]) => drawGlint(layer, x, y, glintAt(time, start)));
  };
  const usual = {
    intro: 0,
    loop: 8,
    make: () => {
      const scene = night();
      return (layer, time) => drawRest(layer, time, 8, scene);
    },
  };
  Array.from({ length: 46 }, (_, i) => {
    const far = noiseAt(i, 75) ** 1.5;
    const isFar = far > 0.35;
    const high = isFar ? 3 : 6 + noiseAt(i, 78) * 12;
    return { x: 90 - far * 78, y: 46 - (1 - far) * 11 * noiseAt(i, 76) + far * noiseAt(i, 79) * 5, start: far * 0.9 + noiseAt(i, 77) * 0.25, high, isFar };
  }).sort((one, other) => one.y - other.y);

  MOVING_PICTURES['cole-digwell'] = usual;
}
