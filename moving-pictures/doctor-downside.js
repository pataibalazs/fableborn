// The evening of Doctor Downside: three houses are up in the air, and a neighbour, too.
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

  // ---- Doctor Downside as in cast/visitor-looks.js, but without arms, rope and stone: they are drawn apart
  const DOCTOR_TOP = 15; // the row of his own grid where the top of his head is, because he hangs head down
  const DOCTOR_SKIN = SKIN_TONES.tan;
  const DOCTOR_LONG = 5; // he is so much taller than others when he stands
  const doctorLook = (id, { isUpright = false } = {}) => ({
    ...LOOK_TOOLS.figure((brush, pose) => {
      const { black, brown, white, red, gold, teal } = PALETTE;
      const turned = (x, y, wide, tall, color) => brush(x, isUpright ? y : DOCTOR_TOP - y - tall + 1, wide, tall, color);
      turned(2, 20, 4, 7, black[3]);
      turned(7, 20, 4, 7, black[2]);
      turned(2, 27, 5, 2, brown[2]);
      turned(7, 27, 5, 2, brown[1]);
      LOOK_TOOLS.chest(turned, white, DOCTOR_SKIN, { left: 'none', right: 'none' });
      turned(1, 10, 10, 12, white[3]);
      turned(1, 10, 2, 12, white[4]);
      turned(8, 11, 3, 11, white[2]);
      turned(5, 10, 3, 7, red[3]);
      turned(5, 17, 1, 5, white[1]);
      turned(2, 16, 8, 3, black[2]); // the belt that does it
      turned(4, 16, 4, 3, gold[3]);
      turned(5, 17, 2, 1, teal[4]);
      LOOK_TOOLS.headOf(turned, pose, { skin: DOCTOR_SKIN });
      LOOK_TOOLS.shortHair(turned, black);
    }, isUpright ? DOCTOR_LONG : 0),
    id,
  });
  const doctorSprites = new Map();
  const doctorSprite = (isUpright, { isFlipped = false, isSmiling = false, isBlink = false, isTalking = false }) => {
    const key = [isUpright, isFlipped, isSmiling, isBlink, isTalking].join();
    if (!doctorSprites.has(key)) {
      const look = doctorLook(`moving-doctor-${isUpright}`, { isUpright });
      const pose = { ...STANDING, smiling: isSmiling, eyesClosed: isBlink, mouthOpen: isTalking };
      const { legs, body, head } = personSprite(look, pose, isFlipped, 1);
      const whole = new PixelLayer(SPRITE.width, SPRITE.height);
      [legs, body, head].forEach((part) => whole.stamp(part));
      doctorSprites.set(key, whole);
    }
    return doctorSprites.get(key);
  };
  // Places on his own grid: x from his back to his front, y from the top of his head to his feet.
  const doctorPlace = (x, floor, isFlipped) => (gridX, gridY, wide = 2, tall = 2) => {
    const left = Math.round(x) - 6;
    const top = Math.round(floor) - 24;
    return [isFlipped ? left + 12 - gridX - wide : left + gridX, top + DOCTOR_TOP - gridY - tall + 1];
  };
  const DOCTOR_SLEEVE = [PALETTE.white[1], PALETTE.white[1], PALETTE.white[2]];
  const DOCTOR_HANDS = { hand: [13, 13], otherHand: [-1, 16] };
  const drawDoctorsStone = (layer, x, floor) => layer.outlined((part) => { // x is the middle of the stone
    const { stone, black } = PALETTE;
    part.rect(x - 4, floor - 8, 8, 8, stone[2]);
    part.rect(x - 4, floor - 8, 8, 1, stone[4]);
    part.rect(x + 2, floor - 8, 2, 8, stone[3]);
    part.rect(x - 1, floor - 10, 2, 2, black[3]);
  });
  const drawDoctor = (layer, x, floor, { hand = DOCTOR_HANDS.hand, otherHand = DOCTOR_HANDS.otherHand, ropeTo, isBeltOn = false, holding, ...pose }) => {
    const { isFlipped = false } = pose;
    const at = doctorPlace(x, floor, isFlipped);
    const sprite = doctorSprite(false, pose);
    if (ropeTo) {
      const from = at(0, 13);
      layer.line(...from, ...ropeTo, PALETTE.gold[2]);
    }
    layer.stamp(sprite, Math.round(x) - SPRITE.footX, Math.round(floor) - SPRITE.footY);
    layer.outlined((part) => {
      holding?.(part, at);
      drawArm(part, at(0, 11), at(...otherHand), DOCTOR_SLEEVE, DOCTOR_SKIN);
      drawArm(part, at(9, 12), at(...hand), DOCTOR_SLEEVE, DOCTOR_SKIN);
    });
    const light = at(5, 17, 2, 1);
    if (isBeltOn) layer.rect(...light, 2, 1, PALETTE.white[4]);
  };

  // ---- the meadow with the houses on ropes, as in deals/evening-places.js
  const MEADOW_EDGES = [[0, 40, 24, 36], [24, 36, 60, 38], [60, 38, 96, 35]];
  const drawMeadow = (layer) => {
    const { grass } = PALETTE;
    fillCorners(layer, [[0, 40], [24, 36], [60, 38], [96, 35], [96, 52], [0, 52]], grass[1]);
    MEADOW_EDGES.forEach((edge) => layer.line(...edge, grass[2]));
  };
  const drawMeadowShadow = (layer, x, y, wide, height) => { // the higher something is, the smaller is its shadow
    const less = clamp(Math.round(height / 12), 0, 3);
    layer.rect(x + less, y, wide - less * 2, 1, 'rgba(20, 10, 40, .4)');
    layer.rect(x + less + 2, y + 1, wide - less * 2 - 4, 1, 'rgba(20, 10, 40, .4)');
  };
  const drawSlackRope = (layer, [fromX, fromY], [toX, toY], slack, color = PALETTE.gold[1]) => {
    const steps = Math.ceil(Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY), 1));
    for (let step = 0; step <= steps; step += 1) {
      const share = step / steps;
      const x = between(fromX, toX, share) + arch(share) * slack;
      const y = between(fromY, toY, share);
      layer.dot(x, y, color);
    }
  };
  const ROPED_HOUSES = [{ x: 2, y: 22, ground: 43, light: PALETTE.gold[3] }, { x: 19, y: 10, ground: 46, light: PALETTE.blue[4] }, { x: 35, y: 24, ground: 43, light: PALETTE.gold[4] }];
  // "down" is how much lower than usual the house is, "aside" how far it swings.
  const drawRopedHouse = (layer, { x, y, ground, light }, { down = 0, aside = 0, earth = 1 } = {}) => {
    const { brown, wood } = PALETTE;
    const top = Math.round(y + down);
    const left = Math.round(x + aside);
    const slack = Math.max(0, Math.min(5, down * 0.5));
    drawMeadowShadow(layer, left, ground, 13, ground - top - 9);
    drawSlackRope(layer, [left + 2, top + 9], [x - 1, ground], -slack);
    drawSlackRope(layer, [left + 11, top + 9], [x + 14, ground], slack);
    if (earth > 0) layer.outlined((part) => { // some earth came along
      part.rect(left, top + 9, 14, 2, brown[2]);
      part.rect(left + 3, top + 11, 8, 1, brown[1]);
    });
    drawSmallHouse(layer, left + 1, top, light);
    layer.outlined((part) => [x - 2, x + 13].forEach((peg) => part.rect(peg, ground - 2, 2, 4, wood[3])));
  };

  // ---- today's picture
  const nightSky = layerOf(drawEveningOutside);
  const meadow = layerOf(drawMeadow);
  const WOMAN = { index: 1, x: 59, floor: 38, stone: [55, 45] };
  const DOCTOR = { x: 81, floor: 50, stone: 92 };
  const FLOATING = [{ rounds: 2, shift: 0, high: 1.6 }, { rounds: 1, shift: 0.35, high: 2.2 }, { rounds: 2, shift: 0.55, high: 1.5 }];
  const WINDOW_LIGHTS = [[P.gold[3], P.gold[4], P.gold[3], P.gold[3]], [P.blue[4], P.blue[4], P.blue[4], P.blue[3]], [P.gold[4], P.gold[4], P.plaster[4], P.gold[4]]];
  const windowLight = (time, loop, index) => {
    const tick = Math.floor((time / loop) * 20 + index * 1.7) % 20;
    const place = Math.floor(noiseAt(tick, index + 11) * 4);
    return WINDOW_LIGHTS[index][place];
  };
  const floatOf = (time, loop, { rounds, shift, high }) => waveOf(time, loop, rounds, shift) * high;
  const drawWomansStone = (layer) => {
    const { stone } = P;
    layer.outlined((part) => {
      part.rect(52, 44, 6, 5, stone[2]);
      part.rect(52, 44, 6, 1, stone[4]);
    });
  };
  const drawFloatingWoman = (layer, time, loop, { down = 0, aside = 0, ...more } = {}) => {
    const floor = WOMAN.floor + down;
    const x = WOMAN.x + aside;
    const paddle = waveOf(time, loop, 4);
    const legs = paddle > 0.3 ? 'push' : 'stand';
    drawMeadowShadow(layer, 54, 48, 13, 47 - floor);
    layer.line(x, floor - 2, ...WOMAN.stone, P.gold[2]);
    drawWomansStone(layer);
    drawNeighbour(layer, WOMAN.index, x, floor, {
      legs,
      isSmiling: true,
      isBlink: isBlinking(time, loop, [1.4, 5.1]),
      front: [7, 9 + paddle * 2],
      back: [-7, 9 - paddle * 2],
      ...more,
    });
  };
  const doctorInPeace = (time, loop) => ({
    isFlipped: true,
    isSmiling: isDuring(time, loop * 0.5, loop * 0.3),
    isBlink: isBlinking(time, loop, [0.8, loop * 0.48, loop - 1.2]),
    isBeltOn: waveOf(time, loop, 4) > 0.6,
    hand: [13, 13 + waveOf(time, loop, 2) * 1.4],
    otherHand: [-1, 16 + waveOf(time, loop, 2, 0.3) * 1.2],
  });
  const drawDoctorOnRope = (layer, down, pose, aside = 0) => {
    const ropeTo = [DOCTOR.stone - 1, 40];
    drawDoctor(layer, DOCTOR.x + aside, DOCTOR.floor + down, { ...pose, ropeTo });
    drawDoctorsStone(layer, DOCTOR.stone, DOCTOR.floor);
  };
  const drawMeadowEvening = (layer, time, loop, { doctor = doctorInPeace(time, loop), woman = {} } = {}) => {
    const quick = quickOf(layer);
    layer.stamp(nightSky);
    drawTwinkle(layer, time, loop);
    layer.stamp(meadow);
    ROPED_HOUSES.forEach((house, index) => {
      const down = floatOf(time, loop, FLOATING[index]);
      const aside = waveOf(time, loop, 1, 0.2 + index * 0.3) * 0.8;
      drawRopedHouse(quick, { ...house, light: windowLight(time, loop, index) }, { down, aside });
    });
    const womanDown = waveOf(time, loop, 2, 0.15) * 1.6;
    drawFloatingWoman(quick, time, loop, { down: womanDown, aside: waveOf(time, loop, 1, 0.6) * 1.2, ...woman });
    const doctorDown = waveOf(time, loop, 2, 0.7) * 1.3;
    drawDoctorOnRope(quick, doctorDown, doctor);
  };
  const USUAL_LOOP = 8;

  // ==== how it came to this: the doctor switches the belt on, and one after the other goes up
  const STORY_ROUND = 6; // after the story the picture of today goes its round a little quicker
  const STORY = { intro: 4, flip: 0.9, lifts: [2.5, 2.15, 1.8], woman: 1.45, standing: 48 };
  const liftShare = (time, start) => overshoot(shareOf(time, start + 0.3, 0.75));
  const isRattling = (time, start) => isDuring(time, start, 0.3);
  const rattle = (time) => (Math.floor(time * 16) % 2 === 0 ? 1 : 0);
  const drawCrumbs = (layer, x, y, since, lowest) => {
    for (let i = 0; i < 7; i += 1) {
      const crumbX = x + 1 + i * 2 + (noiseAt(i, 31) - 0.5) * 5 * since;
      const crumbY = y + 40 * since * since + noiseAt(i, 32) * 3;
      if (crumbY < lowest) layer.rect(crumbX, crumbY, i % 3 === 0 ? 2 : 1, 1, P.brown[3]);
    }
  };
  const turnedSideways = (layer, sprite, middleX, middleY) => { // a quarter round to the left
    const { context } = layer;
    context.save();
    context.setTransform(0, -1, 1, 0, Math.round(middleX), Math.round(middleY));
    context.drawImage(sprite.canvas, -SPRITE.footX, 14 - SPRITE.footY);
    context.restore();
  };
  const drawStandingDoctor = (layer, x, floor, { handUp, ...pose }) => {
    const sprite = doctorSprite(true, { isFlipped: true, ...pose });
    layer.stamp(sprite, x - SPRITE.footX, floor - SPRITE.footY);
    const top = floor - 24 - DOCTOR_LONG;
    layer.outlined((part) => {
      drawArm(part, [x + 4, top + 11], [x + 5, top + 17], DOCTOR_SLEEVE, DOCTOR_SKIN);
      drawArm(part, [x - 5, top + 12], [x - between(1, 9, handUp), top + between(16, 6, handUp)], DOCTOR_SLEEVE, DOCTOR_SKIN);
    });
  };
  const drawStory = (layer, time) => {
    const quick = quickOf(layer);
    const { intro, flip, lifts, woman, standing } = STORY;
    const calm = smooth(shareOf(time, intro - 0.5, 0.5)); // everything ends where the round begins
    layer.stamp(nightSky);
    drawTwinkle(layer, roundOf(time - intro, USUAL_LOOP), USUAL_LOOP);
    layer.stamp(meadow);
    ROPED_HOUSES.forEach((house, index) => {
      const start = lifts[index];
      const lowest = house.ground - 9 - house.y;
      const first = floatOf(0, USUAL_LOOP, FLOATING[index]);
      const down = between(lowest, first * calm, liftShare(time, start));
      const aside = isRattling(time, start) ? rattle(time) : waveOf(0, USUAL_LOOP, 1, 0.2 + index * 0.3) * 0.8 * calm;
      const isUp = time > start + 0.3;
      drawRopedHouse(quick, { ...house, light: windowLight(0, USUAL_LOOP, index) }, { down, aside, earth: isUp ? 1 : 0 });
      const since = time - start - 0.35;
      if (since > 0 && since < 0.9) drawCrumbs(layer, house.x, house.y + down + 12, since, house.ground);
    });
    // the neighbour: first she looks, and then her feet leave the ground
    const isGoingUp = time > woman;
    const lifted = overshoot(shareOf(time, woman, 0.8));
    const firstDown = waveOf(0, USUAL_LOOP, 2, 0.15) * 1.6;
    const down = between(10, firstDown * calm, lifted);
    const kick = Math.sin(time * 15);
    const fear = isDuring(time, woman - 0.1, 1.3);
    const waving = { front: [8, 15 + kick * 2], back: [-8, 15 - kick * 2], legs: kick > 0 ? 'push' : 'stand', isTalking: true, isSmiling: false };
    const waiting = { front: [5, 8], back: [-5, 8], legs: 'stand', isSmiling: time < flip };
    const pose = fear ? waving : waiting;
    const after = time > woman + 1.2 ? {} : pose;
    drawFloatingWoman(quick, 0, USUAL_LOOP, { down, aside: isGoingUp ? waveOf(0, USUAL_LOOP, 1, 0.6) * 1.2 * lifted : 0, isBlink: isDuring(time, 0.4, 0.14), ...after });
    // the doctor
    const since = time - flip;
    const turning = shareOf(since, 0, 0.3);
    const downAtFirst = waveOf(0, USUAL_LOOP, 2, 0.7) * 1.3;
    if (since < 0) {
      const handUp = smooth(shareOf(time, 0.1, 0.25)) - smooth(shareOf(time, 0.55, 0.2));
      drawDoctorsStone(quick, DOCTOR.stone, DOCTOR.floor);
      drawStandingDoctor(quick, DOCTOR.x - 2, standing, { handUp, isSmiling: true, isTalking: isMouthOpen(time, [[0.15, 0.4]]) });
      if (time > 0.72) fillDisc(layer, DOCTOR.x - 2, standing - 12, 2, P.white[4]);
    } else if (turning < 1) {
      const middleY = between(34, 27, turning) - arch(turning) * 5;
      drawDoctorsStone(quick, DOCTOR.stone, DOCTOR.floor);
      turnedSideways(layer, doctorSprite(true, { isFlipped: true, isTalking: true }), DOCTOR.x, middleY);
    } else {
      const settled = overshoot(shareOf(since, 0.3, 0.6));
      const doctorDown = between(-5, downAtFirst, settled);
      const joy = arch(shareOf(since, 0.4, 1.6)) * 3;
      drawDoctorOnRope(quick, doctorDown, { ...doctorInPeace(0, USUAL_LOOP), isSmiling: true, hand: [13, 13 - joy * 2], isBeltOn: Math.floor(time * 5) % 2 === 0 });
    }
    // rings of light run out of the belt over the meadow
    [0.05, 0.45, 0.85].forEach((later) => {
      const ring = (since - later) * 52;
      if (ring < 8 || ring > 85) return;
      for (let step = -9; step <= 9; step += 1) {
        const angle = Math.PI + step * 0.07;
        const ringX = DOCTOR.x + Math.cos(angle) * ring;
        const ringY = 28 + Math.sin(angle) * ring * 0.8;
        if (ringY < 46) layer.dot(ringX, ringY, P.teal[4]);
      }
    });
  };
  const story = {
    intro: STORY.intro,
    loop: STORY_ROUND,
    make: () => (layer, time) => {
      if (time < STORY.intro) drawStory(layer, time);
      else drawMeadowEvening(layer, ((time - STORY.intro) / STORY_ROUND) * USUAL_LOOP, USUAL_LOOP);
    },
  };

  MOVING_PICTURES['doctor-downside'] = story;
}
