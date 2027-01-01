// The evening on which lightning has hit the network of Zark Muckerberg: it is broken, and the people talk to each other again.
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

  // ---- Zark as in cast/night-looks.js, but without arms: they are drawn apart, because they move
  const NET = ['#0f2350', '#1c4594', '#2c68d0', '#5d94ee', '#a5c6fa'];
  const BARE = PALETTE.skin.slice(1); // his arms have no sleeves
  const LEAVES = [[1, 0], [3, -1], [5, -2], [7, -1], [9, 0]];
  const drawZarksClothes = (brush) => {
    const { white } = PALETTE;
    brush(1, 10, 10, 13, white[3]);
    brush(1, 10, 2, 13, white[4]);
    for (let step = 0; step < 10; step += 1) brush(1 + step, 10 + Math.floor(step * 1.1), 3, 2, NET[2]);
    [4, 7].forEach((x) => brush(x, 17, 1, 6, white[1]));
  };
  const drawZarksHair = (brush) => {
    const { brown } = PALETTE;
    const { dots } = LOOK_TOOLS;
    brush(1, -1, 9, 3, brown[2]);
    brush(1, 1, 2, 4, brown[2]);
    dots(brush, [[2, -2], [4, -2], [6, -2], [8, -2], [2, 0], [4, 0], [6, 0], [8, 0]], brown[3]);
    dots(brush, [[3, -1], [5, -1], [7, -1]], brown[4]);
  };
  const drawWreath = (brush) => LEAVES.forEach(([x, y]) => brush(x, y, 2, 1, PALETTE.gold[3]));
  const zarkLook = (id, { drawHair = drawZarksHair, onHead = drawWreath } = {}) => ({
    ...LOOK_TOOLS.figure((brush, pose, legs) => {
      const { white, skin } = PALETTE;
      legs(white);
      LOOK_TOOLS.chest(brush, white, skin, { left: 'none', right: 'none', sleeve: skin });
      drawZarksClothes(brush);
      LOOK_TOOLS.headOf(brush, pose, { skin });
      drawHair(brush);
      onHead(brush);
    }),
    id,
  });
  const drawPodium = (layer, x, floor = 48) => {
    const { wood } = PALETTE;
    layer.outlined((part) => {
      part.rect(x - 4, floor - 8, 9, 8, wood[2]);
      part.rect(x - 8, floor - 10, 17, 3, wood[3]);
      part.rect(x - 8, floor - 10, 17, 1, wood[4]);
    });
  };

  // ---- four neighbours who talk to each other
  const NEIGHBOURS = TOWNSPEOPLE.map((look) => ({ actor: actorOf(look), sleeve: PALETTE[look.top] }));
  // "front" is the hand on the side to which somebody looks, "back" is the other one: [forward from the middle, up].
  const handsOf = (isFlipped, { front = [5, 8], back = [-5, 8] }) => {
    const placed = ([forward, up]) => [isFlipped ? -forward - 1 : forward - 1, up];
    return isFlipped ? { left: placed(front), right: placed(back) } : { left: placed(back), right: placed(front) };
  };
  const drawNeighbour = (layer, index, x, floor, { front, back, isBackArmBehind = false, ...pose }) => {
    const { actor, sleeve } = NEIGHBOURS[index];
    const isFlipped = pose.isFlipped ?? false;
    const sink = pose.sink ?? 0;
    const hands = handsOf(isFlipped, { front, back });
    const backSide = isFlipped ? 'right' : 'left';
    const backArm = { left: null, right: null, [backSide]: hands[backSide] };
    const frontArms = isBackArmBehind ? { ...hands, [backSide]: null } : hands;
    if (isBackArmBehind) layer.outlined((part) => drawArms(part, x, floor + sink, sleeve, backArm));
    actor(layer, x, floor, { ...pose, isWithoutArms: true });
    layer.outlined((part) => drawArms(part, x, floor + sink, sleeve, frontArms));
  };
  // While somebody talks, the front hand goes along. Whoever laughs shuts the eyes and shakes.
  const talkingPose = (time, loop, { talks = [], laughs = [], blinks = [], shift = 0 }) => {
    const talk = talks.find(([start, length]) => isDuring(time, start, length));
    const isLaughing = laughs.some(([start, length]) => isDuring(time, start, length));
    const beat = talk ? Math.sin((time - talk[0]) * 9) : 0;
    const lifted = talk ? smooth(shareOf(time, talk[0], 0.2)) - smooth(shareOf(time, talk[0] + talk[1] - 0.2, 0.2)) : 0;
    const shake = isLaughing ? Math.floor(time * 7) % 2 : 0;
    return {
      front: [between(5, 9, lifted), between(8, 12 + beat * 2, lifted)],
      isTalking: isMouthOpen(time, talks) || (isLaughing && shake === 0),
      isSmiling: true,
      isBlink: isLaughing || isBlinking(time, loop, blinks),
      sink: isLaughing ? shake : breathOf(time, loop, 2, shift),
    };
  };

  // ---- the town after the lightning
  const nightSky = layerOf(drawEveningOutside);
  const WARM_LIGHTS = [P.gold[4], P.gold[4], P.gold[3], P.gold[4], P.gold[4], P.plaster[4]];
  const candleLight = (time, loop, index) => {
    const tick = Math.floor((time / loop) * 18 + index * 2.5) % 18;
    const place = Math.floor(noiseAt(tick, index + 5) * WARM_LIGHTS.length);
    return WARM_LIGHTS[place];
  };
  const ROPES = [{ from: [8, 28], to: [16, 43], rounds: 2, shift: 0 }, { from: [88, 28], to: [81, 43], rounds: 3, shift: 0.3 }];
  const cloud = new PixelLayer(46, 16);
  cloud.outlined((part) => {
    [[8, 8, 5], [18, 6, 5], [29, 7, 5], [37, 9, 4]].forEach(([x, y, radius]) => fillDisc(part, x, y, radius, P.stone[1]));
    part.rect(4, 9, 37, 5, P.stone[1]);
    [[8, 5, 4], [18, 3, 4], [29, 4, 4]].forEach(([x, y, half]) => part.rect(x - half, y, half * 2, 2, P.stone[2]));
  });
  Array.from({ length: 34 }, (_, i) => ({
    angle: (i / 34) * Math.PI * 2 + noiseAt(i, 51) * 0.3,
    far: 14 + noiseAt(i, 52) * 40,
    fall: 5 + noiseAt(i, 53) * 7,
    rounds: 1 + Math.floor(noiseAt(i, 54) * 3),
    shift: noiseAt(i, 55),
    isGold: i % 3 === 0,
  }));
  Array.from({ length: 13 }, (_, i) => ({ x: 6 + noiseAt(i, 71) * 84, y: 4 + noiseAt(i, 72) * 28, rounds: 1 + (i % 2), shift: noiseAt(i, 73), isGold: i % 2 === 0 }));

  // ==== the joke: Zark wants to join the two ends himself
  const JOKE = { intro: 4, loop: 6, touch: 2.2, x: 48, floor: 38 };
  const JOKERS = [{ x: 21 }, { x: 33, isFlipped: true }, { x: 64 }, { x: 76, isFlipped: true }];
  const drawWildHair = (brush) => {
    const { brown } = P;
    brush(1, 0, 10, 3, brown[2]);
    brush(1, 1, 2, 4, brown[2]);
    // every lock stands on its own: [x at the head, x at the tip, highest row]
    [[1, -4, -1], [2, -2, -5], [4, 2, -8], [6, 6, -9], [8, 10, -7], [9, 13, -4], [10, 15, 0]].forEach(([foot, tip, top], index) => {
      const long = 2 - top;
      for (let row = 0; row < long; row += 1) {
        const x = Math.round(between(foot, tip, row / long));
        brush(x, 1 - row, row > long - 3 ? 1 : 2, 1, index % 2 === 0 ? brown[2] : brown[3]);
      }
      brush(tip, top + 1, 1, 1, brown[4]);
    });
  };
  const carefulZark = actorOf(zarkLook('zark-with-ropes'));
  const wildZark = actorOf(zarkLook('zark-after-it', { drawHair: drawWildHair, onHead: () => {} }));
  const drawFlyingWreath = (layer, x, y, turn) => layer.outlined((part) => {
    const isFlat = Math.floor(turn) % 2 === 0;
    if (isFlat) { // a little crooked
      part.rect(x - 5, y, 5, 2, P.gold[3]);
      part.rect(x, y + 1, 5, 2, P.gold[3]);
      part.rect(x - 3, y, 1, 1, P.gold[4]);
      part.rect(x + 2, y + 1, 1, 1, P.gold[4]);
    }
    else {
      part.rect(x - 1, y - 4, 2, 9, P.gold[3]);
      part.rect(x - 1, y - 4, 1, 9, P.gold[4]);
    }
  });
  const drawSmokePuff = (layer, x, y, radius, strength) => {
    layer.context.globalAlpha = strength;
    fillDisc(layer, x, y, radius, P.stone[3]);
    layer.context.globalAlpha = 1;
  };
  const joke = {
    intro: JOKE.intro,
    loop: JOKE.loop,
    make: () => (layer, time) => {
      const { intro, loop, touch, x, floor } = JOKE;
      const quick = quickOf(layer);
      const now = roundOf(time - intro, loop);
      const isLoop = time >= intro;
      const since = time - touch;
      const isHit = since > 0;
      const isShaking = isDuring(since, 0, 0.6);
      layer.stamp(nightSky);
      drawTwinkle(layer, now, loop);
      [[2, 33], [82, 33]].forEach((house, index) => drawSmallHouse(quick, ...house, candleLight(now, loop, index)));
      // his hands: first apart, then a little try, and then together
      const firstTry = arch(shareOf(time, 0.9, 0.5)) * 4;
      const joined = smooth(shareOf(time, touch - 0.35, 0.35)) * 10;
      const thrown = slowDown(shareOf(since, 0.6, 0.25));
      const dropped = smooth(shareOf(since, 1.1, 0.4));
      const apart = 12 - firstTry - joined;
      const lifted = between(21, 30, joined / 10); // over his head, where the ball of the network was
      const handUp = between(between(lifted, 20, thrown), 8, dropped);
      const handOut = between(between(apart, 12, thrown), 6, dropped);
      const tremble = isShaking ? Math.round(Math.sin(time * 45)) : 0;
      const isFlinching = isLoop && isDuring(now, 3.1, 0.4);
      const sink = isLoop ? breathOf(now, loop, 2) : 0;
      const handsY = floor - handUp + sink - (isFlinching ? 4 : 0);
      const leftHand = [x - handOut - 1 + tremble, handsY];
      const rightHand = [x + handOut - 1 + tremble, handsY];
      // the ropes: in his hands until it hits him
      ROPES.forEach((rope, index) => {
        const [fromX, fromY] = rope.from;
        const isHeld = since < 0.6;
        const hand = index === 0 ? leftHand : rightHand;
        const falling = clamp((since - 0.6) / 0.6, 0, 1) ** 2;
        const rest = index === 0 ? [16, 46] : [80, 46];
        const end = isHeld ? [hand[0] + 1, hand[1] + 1] : [between(hand[0], rest[0], falling), between(hand[1], rest[1], falling)];
        layer.line(fromX, fromY, ...end, isShaking ? P.white[4] : P.blue[4]);
        const isSparking = isHeld && Math.floor(time * 10 + index * 2) % 4 === 0;
        if (isSparking) layer.rect(end[0] - 1, end[1] - 3, 2, 2, P.white[4]);
      });
      drawPodium(quick, x);
      const isLooking = isDuring(time, 0.3, 0.5) || isDuring(time, 1.5, 0.3);
      const actor = isHit ? wildZark : carefulZark;
      const drawHisArms = () => quick.outlined((part) => {
        drawArm(part, [x - 6 + tremble, floor - 13 + sink], leftHand, BARE);
        drawArm(part, [x + 4 + tremble, floor - 12 + sink], rightHand, BARE);
      });
      const areHandsOverHead = joined > 2 && thrown < 0.5;
      if (areHandsOverHead) drawHisArms(); // they are behind his head then
      const blinkAfter = isDuring(since, 0.9, 0.15) || isDuring(since, 1.2, 0.15);
      actor(quick, x + tremble, floor, {
        sink,
        isTurned: isLooking,
        isSmiling: !isHit,
        isTalking: isShaking || isFlinching,
        isBlink: blinkAfter || (isLoop && isBlinking(now, loop, [0.8, 1.1, 4.4])),
      });
      if (!areHandsOverHead) drawHisArms();
      if (isShaking) for (let i = 0; i < 9; i += 1) { // sparks all around him
        const angle = i * 0.7 + Math.floor(time * 12) * 0.9;
        const far = 11 + (i % 3) * 3;
        const sparkX = x + Math.cos(angle) * far;
        const sparkY = floor - 14 + Math.sin(angle) * far;
        layer.rect(sparkX, sparkY, i % 2 === 0 ? 2 : 1, 1, i % 2 === 0 ? P.gold[4] : P.white[4]);
      }
      if (isFlinching && now < 3.3) [[6, 0], [8, -2], [7, 2], [9, 1]].forEach(([right, down]) => layer.dot(x + right, handsY + down, P.gold[4]));
      // the wreath flies up and comes down again, over one ear
      if (isHit) {
        const flight = clamp(since / 1.5, 0, 1);
        const wreathY = flight < 1 ? floor - 27 - arch(flight) * 14 + flight * 1 : floor - 27 + sink;
        const wreathX = x + flight * 2;
        drawFlyingWreath(quick, wreathX, wreathY, flight < 1 ? flight * 9 : 0);
      }
      // smoke comes out of his hair
      const smokeStart = touch + 0.7;
      if (time > smokeStart) for (let puff = 0; puff < 3; puff += 1) {
        const share = ((isLoop ? now : loop + time - intro) / 3 + puff / 3) % 1;
        const puffX = x - 3 + puff * 3 + waveOf(share, 1, 1) * 2;
        const isFaint = share > 0.6;
        drawSmokePuff(layer, puffX, floor - 31 - share * 8, share < 0.25 ? 1 : 2, isFaint ? 0.25 : 0.5);
      }
      JOKERS.forEach((person, index) => {
        const isFlipped = person.isFlipped ?? false;
        const isLeftOfHim = person.x < x;
        const isWatching = !isLoop;
        const isLaughing = isDuring(since, 1, 1.2) || (isLoop && (isDuring(now, 3.4, 0.9) || isDuring(now, 0, 0.6)));
        const isPointing = isLaughing && index % 2 === 0;
        const shake = isLaughing ? Math.floor(time * 7 + index * 0.5) % 2 : 0;
        const talk = talkingPose(now, loop, { talks: [[1.2 + index * 0.5, 0.8], [4.6 + (index % 2) * 0.4, 0.6]], blinks: [2.5 + index * 0.2] });
        const isStartled = isDuring(since, 0, 0.9);
        const watching = { isSmiling: false, isTalking: isStartled, isBlink: isBlinking(time, 9, [0.5 + index * 0.2]), sink: 0, front: [5, 8] };
        const laughing = { isSmiling: true, isBlink: true, isTalking: shake === 0, sink: shake, front: isPointing ? [10, 12] : [5, 11] };
        const calm = isWatching ? watching : talk;
        const pose = isLaughing ? laughing : calm;
        const looksRight = isWatching || isLaughing ? isLeftOfHim : !isFlipped;
        drawNeighbour(quick, index, person.x, ground, { ...pose, isFlipped: !looksRight });
      });
    },
  };

  MOVING_PICTURES['accident-zark-muckerberg'] = joke;
}
