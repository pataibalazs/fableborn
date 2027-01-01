// The evening of Zark Muckerberg: every house is in the network, and the people talk less to each other.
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
  const drawPhone = (part, x, y, light = NET[3]) => {
    part.rect(x, y, 4, 7, PALETTE.black[1]);
    part.rect(x + 1, y + 1, 2, 5, light);
  };
  const drawPodium = (layer, x, floor = 48) => {
    const { wood } = PALETTE;
    layer.outlined((part) => {
      part.rect(x - 4, floor - 8, 9, 8, wood[2]);
      part.rect(x - 8, floor - 10, 17, 3, wood[3]);
      part.rect(x - 8, floor - 10, 17, 1, wood[4]);
    });
  };

  // ---- the town in the network
  const HOUSES = [[4, 33], [22, 35], [62, 35], [80, 33]];
  const SCREEN_LIGHTS = [P.blue[4], P.blue[4], NET[3], P.blue[4], NET[4], P.blue[4], P.white[3], P.blue[4]];
  const MIDDLE = 48;
  const PODIUM_TOP = 38;
  const KNOT = 16; // where the strings meet, behind his head
  const zark = actorOf(zarkLook('moving-zark'));
  const screenLight = (time, loop, index) => {
    const tick = Math.floor((time / loop) * 24 + index * 2.6);
    const place = Math.floor(noiseAt(tick % 24, index + 2) * SCREEN_LIGHTS.length);
    return SCREEN_LIGHTS[place];
  };
  const drawHouse = (layer, [x, y], light) => drawSmallHouse(layer, x, y, light);
  const drawOrb = (layer, x, y, time, loop, radius = 3) => {
    const swell = waveOf(time, loop, 2) > 0.5 ? 1 : 0;
    drawGlow(layer, x, y, 7 + swell, '147, 216, 246', 0.12);
    fillDisc(layer, x, y, radius, P.blue[4]);
    layer.rect(x - 2, y - 2, 2, 1, P.white[4]);
    layer.rect(x + 1, y + 2, 2, 1, P.blue[3]);
  };
  // His hands are measured on his own grid: x 13 and y 13 is where he usually holds the phone.
  const drawZark = (layer, x, floor, { hand = [13, 13], otherHand = [0, 16], tick = 0, ...pose }) => {
    const sink = pose.sink ?? 0;
    const left = Math.round(x) - 6;
    const top = Math.round(floor) - 24 + sink;
    zark(layer, x, floor, pose);
    layer.outlined((part) => {
      const [handX, handY] = hand;
      const [otherX, otherY] = otherHand;
      drawArm(part, [left, top + 11], [left + otherX, top + otherY], BARE);
      drawPhone(part, left + handX + 1, top + handY - 5);
      drawArm(part, [left + 10, top + 12], [left + handX, top + handY], BARE);
    });
    const phoneX = left + hand[0] + 2;
    const phoneY = top + hand[1] - 4;
    const post = tick % 5; // what he looks at runs up the screen
    layer.rect(phoneX, phoneY + 4 - post, 2, 1, NET[4]);
    layer.rect(phoneX, phoneY + 4 - ((post + 2) % 5), 1, 1, P.white[4]);
  };
  const drawPulse = (layer, from, to, share) => {
    const [fromX, fromY] = from;
    const [toX, toY] = to;
    [0, 0.03, 0.06].forEach((behind, index) => {
      const place = share - behind;
      if (place < 0 || place > 1) return;
      const x = between(fromX, toX, place);
      const y = between(fromY, toY, place);
      layer.rect(x, y, index === 0 ? 2 : 1, 1, index === 0 ? P.white[4] : P.white[2]);
    });
  };
  const nightSky = layerOf(drawEveningOutside);
  const zarkInPeace = (time, loop) => {
    const isLookingAround = isDuring(time, loop * 0.55, 0.9);
    const isShowing = isDuring(time, loop * 0.55 - 0.3, 1.5);
    return {
      sink: breathOf(time, loop, 2),
      hand: isShowing ? [13, 11] : [13, 13],
      isTurned: isLookingAround,
      isBlink: isBlinking(time, loop, [0.9, loop * 0.55 - 0.1, loop - 0.6]),
      isSmiling: true,
      tick: Math.floor((time / loop) * 20),
    };
  };
  const PULSES = [{ rounds: 2, shift: 0 }, { rounds: 3, shift: 0.4 }, { rounds: 2, shift: 0.55 }, { rounds: 3, shift: 0.1 }];
  const drawStrings = (layer, time, loop) => HOUSES.forEach(([x, y], index) => {
    const { rounds, shift } = PULSES[index];
    const share = ((time / loop) * rounds + shift) % 1;
    layer.line(x + 6, y - 5, MIDDLE, KNOT, P.blue[4]);
    drawPulse(layer, [x + 6, y - 5], [MIDDLE, KNOT], share * 1.3);
  });
  const drawNetworkTown = (layer, time, loop, pose = zarkInPeace(time, loop)) => {
    const quick = quickOf(layer);
    layer.stamp(nightSky);
    drawTwinkle(layer, time, loop);
    drawStrings(layer, time, loop);
    HOUSES.forEach((house, index) => drawHouse(quick, house, screenLight(time, loop, index)));
    drawPodium(quick, MIDDLE);
    drawOrb(layer, MIDDLE, 5, time, loop);
    drawZark(quick, MIDDLE, PODIUM_TOP, pose);
  };

  const usual = {
    intro: 0,
    loop: 6,
    make: () => (layer, time) => drawNetworkTown(layer, time, 6),
  };

  MOVING_PICTURES['zark-muckerberg'] = usual;
}
