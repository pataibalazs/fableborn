// The evening on which the gold mine has fallen in: eight people sit in the deep around one light, and wait.
{
  const P = PALETTE;
  const { width, height } = DEAL_PICTURE;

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
  const isMouthOpen = (time, talks) => talks.some(([start, length]) => isDuring(time, start, length) && Math.floor((time - start) * 7) % 3 !== 2);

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

  // ---- four neighbours who talk to each other
  TOWNSPEOPLE.map((look) => ({ actor: actorOf(look), sleeve: PALETTE[look.top] }));
  // "front" is the hand on the side to which somebody looks, "back" is the other one: [forward from the middle, up].
  const handsOf = (isFlipped, { front = [5, 8], back = [-5, 8] }) => {
    const placed = ([forward, up]) => [isFlipped ? -forward - 1 : forward - 1, up];
    return isFlipped ? { left: placed(front), right: placed(back) } : { left: placed(back), right: placed(front) };
  };

  // ---- today's picture
  const MINERS = [['brown', 'blue'], ['red', 'green'], ['black', 'purple'], ['gold', 'red'], ['brown', 'orange'], ['black', 'blue'], ['red', 'dirt'], ['gold', 'green']];
  const miners = MINERS.map(([hair, top]) => ({ hair, sleeve: P[top], actor: actorOf({ hair, top, legs: 'brown', hat: 'minerLamp' }) }));
  const PLACES = [
    { index: 0, x: 21, floor: 37 }, { index: 2, x: 39, floor: 37 }, { index: 4, x: 57, floor: 37 }, { index: 6, x: 75, floor: 37 },
    { index: 1, x: 10, floor: 44, isSitting: true }, { index: 3, x: 28, floor: 44, isSitting: true }, { index: 5, x: 86, floor: 44, isSitting: true }, { index: 7, x: 68, floor: 44, isSitting: true },
  ];
  const LAMP = { x: 48, floor: 44 };
  const cave = layerOf((layer) => {
    layer.rect(0, 0, width, height, '#5a4858');
    [[4, 6, 14], [30, 2, 12], [62, 5, 16], [82, 14, 10], [14, 18, 9]].forEach(([x, y, wide]) => {
      layer.rect(x, y, wide, 5, '#665264');
      layer.rect(x, y + 5, wide, 1, '#463648');
    });
    layer.rect(0, 36, width, 16, '#4a3a4c');
  });
  // The dark with a hole of light in it. Every size is drawn once and then kept.
  const darks = new Map();
  const darkWith = (radius, most = 0.62, warmth = 0.2) => {
    const size = Math.round(radius / 2) * 2;
    const key = [size, most, warmth].join();
    if (darks.has(key)) return darks.get(key);
    const dark = layerOf((layer) => {
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const away = Math.hypot(x - LAMP.x, y - 36) / Math.max(1, size);
          const light = size < 2 ? 0 : clamp((1 - away) * 1.5, 0, 1);
          const step = Math.round(light * 6) / 6;
          if (step < 1) layer.dot(x, y, `rgba(14, 10, 44, ${most * (1 - step)})`);
          if (step > 0) layer.dot(x, y, `rgba(255, 176, 70, ${warmth * step})`);
        }
      }
    });
    darks.set(key, dark);
    return dark;
  };
  const drawSeat = (layer, x, floor, isFlipped, foot) => { // the legs of somebody who sits
    const leftOf = (right, wide) => (isFlipped ? x - right - wide : x + right);
    layer.outlined((part) => {
      part.rect(leftOf(-6, 18), floor - 4, 18, 4, P.brown[2]);
      part.rect(leftOf(-6, 18), floor - 4, 18, 1, P.brown[3]);
      part.rect(leftOf(12 - foot, 3), floor - 6, 3, 6, P.brown[1]);
    });
  };
  const sitter = new PixelLayer(SPRITE.width, SPRITE.height);
  const quickSitter = quickOf(sitter);
  const HIPS = SPRITE.footY - 6;
  const drawHug = (part, x, floor, sleeve, isFlipped, rub) => { // it is cold down there
    const box = (right, up, wide, tall, color) => part.rect(isFlipped ? x - right - wide : x + right, floor - up, wide, tall, color);
    box(-6, 14, 2, 4, sleeve[2]);
    box(4, 14, 2, 4, sleeve[1]);
    box(-5, 11, 10, 2, sleeve[3]);
    box(5, 12 + rub, 1, 2, P.skin[3]);
    box(-6, 13 - rub, 1, 2, P.skin[3]);
  };
  const drawMiner = (layer, { index, x, floor, isSitting = false }, { foot = 0, isFlipped = x > LAMP.x, front, back, rub, ...pose } = {}) => {
    const { actor, sleeve } = miners[index];
    const isHugging = rub !== undefined;
    const hasArms = Boolean(front || back) || isHugging;
    const drawArmsOf = (onto, atX, atFloor) => {
      if (!hasArms) return;
      if (isHugging) {
        onto.outlined((part) => drawHug(part, atX, atFloor + (pose.sink ?? 0), sleeve, isFlipped, rub));
        return;
      }
      const hands = handsOf(isFlipped, { front, back });
      onto.outlined((part) => drawArms(part, atX, atFloor + (pose.sink ?? 0), sleeve, hands));
    };
    if (!isSitting) {
      actor(layer, x, floor, { ...pose, isFlipped, isWithoutArms: hasArms });
      drawArmsOf(layer, x, floor);
      return;
    }
    drawSeat(layer, x, floor, isFlipped, foot);
    sitter.context.clearRect(0, 0, SPRITE.width, SPRITE.height);
    actor(quickSitter, SPRITE.footX, SPRITE.footY, { ...pose, isFlipped, isWithoutArms: hasArms });
    drawArmsOf(quickSitter, SPRITE.footX, SPRITE.footY);
    layer.context.drawImage(sitter.canvas, 0, 0, SPRITE.width, HIPS, x - SPRITE.footX, floor - 3 - HIPS, SPRITE.width, HIPS);
  };
  const drawLantern = (layer, { light = 1 } = {}) => {
    const { x, floor } = LAMP;
    layer.outlined((part) => {
      part.rect(x - 1, floor - 9, 3, 1, P.stone[4]);
      part.rect(x - 2, floor - 8, 5, 1, P.stone[2]);
      part.rect(x - 2, floor - 7, 5, 5, light > 0 ? P.gold[4] : P.stone[1]);
      part.rect(x - 2, floor - 2, 5, 2, P.stone[2]);
    });
    if (light <= 0) return;
    const tall = light > 1 ? 4 : 3;
    layer.rect(x, floor - 3 - tall + 1, 1, tall, P.white[4]);
    layer.rect(x - 1, floor - 3, 3, 1, P.orange[3]);
  };
  const flickerOf = (time, loop) => (waveOf(time, loop, 5) > 0.2 ? 1 : 0) + (waveOf(time, loop, 11, 0.3) > 0.7 ? 1 : 0);
  const QUIET = [
    { blinks: [0.8, 4.9], turns: [[5.6, 1.3]], talks: [] }, { blinks: [2.1, 6.6], turns: [], talks: [], rubs: [4.2, 1.6] }, { blinks: [1.5, 5.3], turns: [[2.6, 1.1]], talks: [] }, { blinks: [3.3, 7.1], turns: [], talks: [[0.5, 0.9]] },
    { blinks: [0.3, 3.9], turns: [[1.2, 1]], talks: [] }, { blinks: [2.8, 6.1], turns: [[6.3, 0.9]], talks: [], rubs: [1.1, 1.6] }, { blinks: [1.1, 4.4], turns: [], talks: [[5.7, 0.8]] }, { blinks: [3.6, 5.9], turns: [], talks: [] },
  ];
  const quietPose = (index, time, loop) => {
    const { blinks, turns, talks, rubs } = QUIET[index];
    const isRubbing = Boolean(rubs) && isDuring(time, ...rubs); // he is cold
    const rub = Math.floor(time * 6) % 2;
    return {
      isBlink: isBlinking(time, loop, blinks), isTurned: turns.some(([start, length]) => isDuring(time, start, length)),
      isTalking: isMouthOpen(time, talks), sink: breathOf(time, loop, 2 + (index % 2), index * 0.17),
      foot: index === 3 && isDuring(time, 3, 1.4) ? Math.floor(time * 5) % 2 : 0,
      ...(isRubbing ? { rub } : {}),
    };
  };
  const drawDrip = (layer, x, time, start) => { // a drop, and its small splash
    const since = time - start;
    if (since < 0 || since > 1) return;
    const y = since * since * 110;
    if (y < 48) layer.rect(x, y, 1, 2, P.blue[4]);
    else if (since < 0.85) [-1, 1].forEach((side) => layer.dot(x + side * (1 + (since - 0.66) * 12), 47 - arch((since - 0.66) / 0.19) * 2, P.blue[4]));
  };
  // The cave becomes darker than the people in it, so that every face stays well seen.
  const drawInLight = (layer, radius, { caveDark = 0.62, peopleDark = 0.16 }, drawPeople) => {
    layer.stamp(darkWith(radius, caveDark, 0.16));
    drawPeople();
    layer.stamp(darkWith(radius, peopleDark, 0.1));
  };
  const drawWaiting = (layer, time, loop) => {
    const quick = quickOf(layer);
    layer.stamp(cave);
    drawInLight(layer, 56, {}, () => PLACES.forEach((place) => drawMiner(quick, place, quietPose(place.index, time, loop))));
    const flicker = flickerOf(time, loop);
    drawLantern(quick, { light: flicker > 0 ? 2 : 1 });
    drawGlow(layer, LAMP.x, 39, 12 + flicker, '255, 214, 120', 0.12);
    drawDrip(layer, 2, time, 2.3);
    drawDrip(layer, 93, time, 6.2);
  };
  const usual = {
    intro: 0,
    loop: 8,
    make: () => (layer, time) => drawWaiting(layer, time, 8),
  };
  const FLAME = { x: 48, y: 31 };
  Array.from({ length: 15 }, (_, size) => layerOf((layer) => {
    const radius = size * 5;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const away = Math.hypot(x - FLAME.x, (y - FLAME.y) * 1.15);
        const light = radius < 1 ? 0 : clamp((1 - away / radius) * 3.4, 0, 1);
        const step = Math.round(light * 5) / 5;
        if (step < 1) layer.dot(x, y, `rgba(12, 8, 34, ${0.96 * (1 - step)})`);
        if (step > 0) layer.dot(x, y, `rgba(255, 168, 60, ${0.16 * step})`);
      }
    }
  }));

  MOVING_PICTURES['cole-digwell-bad'] = usual;
}
