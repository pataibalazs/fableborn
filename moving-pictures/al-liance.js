// The evening of Al Liance: he has a friend in every country, and one of them is on the way.
{
  const P = PALETTE;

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
  Array.from({ length: 26 }, (_, i) => {
    const x = Math.floor(noiseAt(i, 3) * DEAL_PICTURE.width);
    const y = Math.floor(noiseAt(i, 4) * 26);
    const sky = y < 18 ? PALETTE.blue[0] : '#24296b';
    return { x, y, sky, rounds: 1 + (i % 3), shift: noiseAt(i, 9) };
  });

  // ---- four neighbours who talk to each other
  TOWNSPEOPLE.map((look) => ({ actor: actorOf(look), sleeve: PALETTE[look.top] }));
  // "front" is the hand on the side to which somebody looks, "back" is the other one: [forward from the middle, up].
  const handsOf = (isFlipped, { front = [5, 8], back = [-5, 8] }) => {
    const placed = ([forward, up]) => [isFlipped ? -forward - 1 : forward - 1, up];
    return isFlipped ? { left: placed(front), right: placed(back) } : { left: placed(back), right: placed(front) };
  };

  // ---- the kings at the table. Their crowns are drawn apart, because they can jump.
  const KINGS = FOREIGN_KINGS.map(({ x, top, beard }) => ({
    x, sleeve: PALETTE[top], beard: PALETTE[beard], isFlipped: x > 48, actor: actorOf({ hair: 'white', top, beard }),
  }));
  const drawCrownOn = (layer, x, floor, isFlipped) => layer.outlined((part) => { // as if it was worn by somebody with the feet there
    const { gold } = PALETTE;
    const left = Math.round(x) - 6;
    const top = Math.round(floor) - 24;
    const box = (gridX, gridY, wide, tall, color) => part.rect(isFlipped ? left + 12 - gridX - wide : left + gridX, top + gridY, wide, tall, color);
    box(2, -2, 8, 3, gold[3]);
    [2, 5, 9].forEach((spike) => box(spike, -4, 1, 2, gold[3]));
    box(2, 0, 8, 1, gold[1]);
  });
  const drawKing = (layer, index, x, floor, { crownUp = 0, crownAside = 0, front = [5, 8], back = [-5, 8], holding, hasCrown = true, ...pose } = {}) => {
    const { actor, sleeve } = KINGS[index];
    const isFlipped = pose.isFlipped ?? KINGS[index].isFlipped;
    const isHeadFlipped = pose.isTurned ? !isFlipped : isFlipped;
    const sink = pose.sink ?? 0;
    const nod = pose.nod ?? 0;
    const hands = handsOf(isFlipped, { front, back });
    actor(layer, x, floor, { ...pose, isFlipped, isWithoutArms: true });
    if (hasCrown) drawCrownOn(layer, x + crownAside, floor + sink + nod - crownUp, isHeadFlipped);
    layer.outlined((part) => {
      holding?.(part, isFlipped);
      drawArms(part, x, floor + sink, sleeve, hands);
    });
  };
  const FEATHERS = [[2, -7, PALETTE.red], [4, -6, PALETTE.gold], [6, -7, PALETTE.blue], [8, -6, PALETTE.pink]];
  // ---- their friend, as in cast/visitor-looks.js, but his arms and feathers are drawn apart
  const friendLook = {
    ...LOOK_TOOLS.figure((brush, pose, legs) => {
      const { brown, green, gold } = PALETTE;
      const skin = SKIN_TONES.tan;
      legs(brown);
      LOOK_TOOLS.chest(brush, green, skin, { left: 'none', right: 'none' });
      for (let step = 0; step < 7; step += 1) brush(2 + step, 10 + step, 3, 1, gold[3]);
      brush(8, 16, 2, 2, gold[3]);
      LOOK_TOOLS.headOf(brush, pose, { skin });
      LOOK_TOOLS.shortHair(brush, brown);
      brush(1, -2, 10, 2, green[3]);
    }),
    id: 'friend-at-the-table',
  };
  const friend = actorOf(friendLook);
  const drawFriend = (layer, x, floor, { front = [7, 11], back = [-5, 8], feathersUp = [0, 0, 0, 0], holding, ...pose } = {}) => {
    const { isFlipped = false, isTurned = false, sink = 0, nod = 0 } = pose;
    const isHeadFlipped = isTurned ? !isFlipped : isFlipped;
    const left = Math.round(x) - 6;
    const top = Math.round(floor) - 24 + sink + nod;
    layer.outlined((part) => FEATHERS.forEach(([gridX, gridY, ramp], index) => {
      const featherX = isHeadFlipped ? left + 10 - gridX : left + gridX;
      part.rect(featherX, top + gridY - feathersUp[index], 2, 6, ramp[3]);
    }));
    friend(layer, x, floor, pose);
    const hands = handsOf(isFlipped, { front, back });
    layer.outlined((part) => {
      holding?.(part);
      drawArms(part, x, floor + sink, [null, null, PALETTE.green[3]], hands);
    });
  };

  // ---- the room with the red curtains
  const hall = layerOf((layer) => drawEveningRoom(layer, PALETTE.red));
  const drawHall = (layer, time, loop) => { // the folds of the curtains sway a little
    const { red } = PALETTE;
    layer.stamp(hall);
    for (let x = 12; x < DEAL_PICTURE.width; x += 12) {
      layer.rect(x, 12, 1, 29, red[1]);
      for (let y = 12; y < 41; y += 1) {
        const sway = waveOf(time, loop, 1, x / 50 - y / 80) * ((y - 12) / 20);
        layer.rect(x + sway, y, 1, 1, red[0]);
      }
    }
  };
  const drawPlate = (layer, x, y, soup = PALETTE.orange[3], isFull = true) => {
    const { white } = PALETTE;
    layer.outlined((part) => {
      part.rect(x, y, 9, 2, white[4]);
      part.rect(x + 1, y + 2, 7, 2, white[2]);
    });
    if (isFull) layer.rect(x + 1, y, 7, 1, soup);
  };
  const drawPlateSteam = (layer, x, y, time, loop, shift) => { // x is where it rises, between two heads
    for (let puff = 0; puff < 2; puff += 1) {
      const share = ((time / loop) * 4 + puff / 2 + shift) % 1;
      const isSeen = share < 0.85;
      if (isSeen) layer.rect(x + Math.sin(share * 6 + shift * 9), y - 2 - share * 10, 2, 1, PALETTE.white[share < 0.4 ? 3 : 1]);
    }
  };

  // ---- today's picture
  const PLATES = [18, 36, 56, 74];
  const FRIEND_X = 48;
  const KING_FLOOR = 44;
  const FRIEND_FLOOR = 43;
  const table = layerOf((layer) => {
    layer.outlined((part) => {
      part.rect(2, 36, 92, 3, P.wood[4]);
      part.rect(5, 39, 86, 11, P.wood[2]);
    });
  });
  const STEAM = [20, 38, 56, 74];
  const drawSpoon = (part, handX, handY, isFlipped, up) => { // it hangs into the plate, or points to the mouth
    const isAtMouth = up > 0.5;
    if (!isAtMouth) {
      part.rect(handX, handY + 1, 1, 3, P.stone[4]);
      part.rect(handX, handY + 3, 2, 2, P.white[2]);
      return;
    }
    part.rect(isFlipped ? handX + 1 : handX - 2, handY, 3, 1, P.stone[4]);
    part.rect(isFlipped ? handX + 3 : handX - 3, handY - 1, 2, 2, P.orange[3]);
  };
  // From the plate to the mouth and back: 0 is the plate, 1 the mouth.
  const spoonAt = (share) => {
    if (share < 0.25) return 0;
    if (share < 0.45) return smooth((share - 0.25) / 0.2);
    if (share < 0.6) return 1;
    if (share < 0.8) return 1 - smooth((share - 0.6) / 0.2);
    return 0;
  };
  const MEALS = [{ rounds: 2, shift: 0.9 }, { rounds: 2, shift: 0.35 }, { rounds: 2, shift: 0.1 }, { rounds: 2, shift: 0.6 }];
  const KING_LOOKS = [[3.1, 0.9], [5.6, 0.8], [1.2, 0.9], [6.4, 0.9]]; // when he turns to his neighbour
  const eatingPose = (time, loop, index) => {
    const { rounds, shift } = MEALS[index];
    const share = ((time / loop) * rounds + shift) % 1;
    const up = spoonAt(share);
    const [turnStart, turnLong] = KING_LOOKS[index];
    const isChatting = isDuring(time, turnStart, turnLong) && up === 0;
    const { isFlipped } = KINGS[index];
    const front = [between(9, 7, up), between(14, 16, up)];
    const handX = (x) => x + (isFlipped ? -front[0] - 1 : front[0] - 1);
    return {
      front,
      isSmiling: up < 0.5,
      isTalking: (up > 0.8 && share < 0.5) || (isChatting && Math.floor(time * 7) % 3 !== 2),
      isTurned: isChatting,
      nod: up > 0.6 && share < 0.55 ? 1 : 0,
      sink: breathOf(time, loop, 3, index * 0.27),
      isBlink: isBlinking(time, loop, [0.7 + index * 0.9, 4.3 + index * 0.8]),
      spoonFor: (x, floor) => (part) => drawSpoon(part, handX(x), floor - Math.round(front[1]), isFlipped, up),
    };
  };
  const drawEatingKing = (layer, index, x, time, loop) => {
    const { spoonFor, ...pose } = eatingPose(time, loop, index);
    drawKing(layer, index, x, KING_FLOOR, { ...pose, holding: spoonFor(x, KING_FLOOR) });
  };
  const friendInPeace = (time, loop) => { // he talks first to the one side and then to the other
    const isTurned = time > loop * 0.5;
    const talks = [[0.6, 1.3], [4.7, 1.4]];
    const talk = talks.find(([start, length]) => isDuring(time, start, length));
    const lifted = talk ? smooth(shareOf(time, talk[0], 0.25)) - smooth(shareOf(time, talk[0] + talk[1] - 0.25, 0.25)) : 0;
    const beat = Math.sin(time * 8) * lifted;
    const hand = [between(6, 9, lifted), between(11, 16, lifted) + beat * 1.5];
    return {
      isFlipped: isTurned, front: hand, back: [-5, 9], isSmiling: true, isTalking: isMouthOpen(time, talks),
      isBlink: isBlinking(time, loop, [2.4, loop * 0.5 - 0.07, 6.9]), sink: breathOf(time, loop, 2),
      feathersUp: FEATHERS.map((_, index) => (waveOf(time, loop, 4, index * 0.2) > 0.7 ? 1 : 0)),
    };
  };
  const drawSupper = (layer, time, loop) => {
    const quick = quickOf(layer);
    drawHall(layer, time, loop);
    drawFriend(quick, FRIEND_X, FRIEND_FLOOR, friendInPeace(time, loop));
    KINGS.forEach(({ x }, index) => drawEatingKing(quick, index, x, time, loop));
    layer.stamp(table);
    PLATES.forEach((x, index) => {
      drawPlate(quick, x, 32);
      drawPlateSteam(layer, STEAM[index], 32, time, loop, index * 0.3);
    });
  };
  const usual = {
    intro: 0,
    loop: 8,
    make: () => (layer, time) => drawSupper(layer, time, 8),
  };
  Array.from({ length: 22 }, (_, i) => ({ x: 24 + noiseAt(i, 61) * 48, aside: (noiseAt(i, 62) - 0.5) * 60, up: 22 + noiseAt(i, 63) * 34, isGold: i % 3 === 0 }));
  Array.from({ length: 11 }, (_, i) => Math.PI + (i / 10) * Math.PI);

  MOVING_PICTURES['al-liance'] = usual;
}
