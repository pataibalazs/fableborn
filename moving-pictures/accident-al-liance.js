// The evening on which the friends of Al Liance have had a quarrel at dinner. All of them go home.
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

  // ---- steps: which drawing of the legs belongs to a way, and how much the body sinks in it
  const STEPS = ['reach', 'stride', 'push', 'pass'];
  const walkAt = (way) => {
    const step = Math.floor(Math.abs(way) / 3) % STEPS.length;
    const legs = STEPS[step];
    const sink = legs === 'stride' ? 1 : 0;
    return { legs, sink };
  };

  // ---- four neighbours who talk to each other
  TOWNSPEOPLE.map((look) => ({ actor: actorOf(look), sleeve: PALETTE[look.top] }));

  // ---- the kings at the table. Their crowns are drawn apart, because they can jump.
  const KINGS = FOREIGN_KINGS.map(({ x, top, beard }) => ({
    x, sleeve: PALETTE[top], beard: PALETTE[beard], isFlipped: x > 48, actor: actorOf({ hair: 'white', top, beard }),
  }));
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

  // ---- the room with the red curtains
  layerOf((layer) => drawEveningRoom(layer, PALETTE.red));

  // The friends of Al Liance have had a quarrel at dinner, see "accident-al-liance": the soup is everywhere, and the kings go home.
  // To be put into the block of src/deals/trouble-pictures.js, before LATE_PICTURES['accident-al-liance'] = drawQuarrelDinner.
  const DOOR = { left: 2, right: 82, top: 11, wide: 12, tall: 31 };
  const SOUP = P.orange;

  // An open door with the night behind it: this is the way home.
  const drawOpenDoor = (layer, x, { hasMoon = false } = {}) => {
    const { top, wide, tall } = DOOR;
    const isLeft = x < width / 2;
    layer.outlined((part) => part.rect(x - 2, top - 2, wide + 4, tall + 2, P.wood[3]));
    layer.rect(x, top, wide, tall, P.blue[0]);
    layer.rect(x, top + 14, wide, tall - 14, '#24296b');
    layer.rect(x, top + 24, wide, tall - 24, P.grass[0]);
    layer.rect(x, top + 24, wide, 1, P.grass[1]);
    layer.rect(x + 3, top + 27, 6, tall - 27, P.brown[2]); // the path
    [[2, 9], [9, 12], [5, 16]].forEach(([right, down]) => layer.dot(x + right, top + down, P.white[4]));
    if (hasMoon) fillDisc(layer, x + 7, top + 5, 2, P.plaster[4]);
    layer.outlined((part) => { // the door itself stands open
      const leaf = isLeft ? x + wide + 1 : x - 4;
      part.rect(leaf, top - 1, 3, tall + 3, P.wood[2]);
      part.rect(isLeft ? leaf + 2 : leaf, top + 15, 1, 2, P.gold[3]);
    });
  };
  const drawQuarrelRoom = (layer) => {
    drawEveningRoom(layer, P.red);
    drawOpenDoor(layer, DOOR.left);
    drawOpenDoor(layer, DOOR.right, { hasMoon: true });
  };

  // The table with the bowl that has been turned over. The soup runs over the edge.
  const TABLE = { x: 32, y: 36, wide: 32 };
  // A bowl that lies on its side: on the left its small foot, on the right its open mouth. x is its left edge and y the table.
  const drawBowlOnItsSide = (part, x, y) => {
    part.rect(x, y - 8, 1, 5, P.white[1]); // the foot
    part.rect(x + 1, y - 8, 1, 5, P.white[2]);
    [[2, 7], [3, 9], [4, 9], [5, 11]].forEach(([right, tall]) => part.rect(x + right, y - 6 - (tall - 1) / 2, 1, tall, P.white[3]));
    part.rect(x + 7, y - 12, 3, 13, P.white[4]); // the rim
    part.rect(x + 6, y - 11, 5, 11, P.white[4]);
    part.rect(x + 8, y - 11, 1, 11, P.black[2]); // it is hollow
    part.rect(x + 7, y - 10, 3, 9, P.black[2]);
    part.rect(x + 7, y - 4, 3, 3, SOUP[2]);
    part.rect(x + 8, y - 3, 4, 2, SOUP[3]);
    part.rect(x + 8, y - 1, 7, 1, SOUP[3]);
  };
  const drawQuarrelTable = (layer) => {
    const { x, y, wide } = TABLE;
    layer.outlined((part) => {
      part.rect(x, y, wide, 3, P.wood[4]);
      part.rect(x + 3, y + 3, wide - 6, 9, P.wood[2]);
    });
    layer.outlined((part) => drawBowlOnItsSide(part, x, y));
    layer.rect(x + 6, y, 20, 2, SOUP[3]);
    layer.rect(x + 9, y, 9, 1, SOUP[4]);
    [[7, 5], [12, 9], [18, 4], [23, 7]].forEach(([right, long]) => layer.rect(x + right, y + 1, 2, long, SOUP[3]));
    layer.rect(x + 8, 48, 12, 2, SOUP[3]);
    layer.rect(x + 10, 48, 4, 1, SOUP[4]);
  };
  const drawSleeve = (part, [fromX, fromY], [toX, toY], ramp) => { // two squares thick, with a hand
    const steps = Math.max(1, Math.abs(toX - fromX), Math.abs(toY - fromY));
    for (let step = 0; step < steps; step += 1) part.rect(between(fromX, toX, step / steps), between(fromY, toY, step / steps), 2, 2, ramp[2]);
    part.rect(toX, toY, 2, 2, P.skin[3]);
  };
  // Places on a king: forward from his middle, up from his feet. He looks to the right, or to the left if he is flipped.
  const kingBrush = (part, x, floor, isFlipped) => (forward, up, wide, tall, color) => part.rect(isFlipped ? x - forward - wide : x + forward, floor - up, wide, tall, color);
  const drawAngryBrows = (layer, x, floor, isFlipped) => {
    const brush = kingBrush(layer, x, floor, isFlipped);
    [[-2, 21], [-1, 20], [2, 20], [3, 21]].forEach(([forward, up]) => brush(forward, up, 1, 1, P.brown[1]));
  };
  const drawCrownAt = (layer, x, floor, isFlipped, higher = 0) => layer.outlined((part) => {
    const brush = kingBrush(part, x, floor - higher, isFlipped);
    brush(-4, 26, 8, 3, P.gold[3]);
    [-4, -1, 3].forEach((spike) => brush(spike, 28, 1, 2, P.gold[3]));
    brush(-4, 24, 8, 1, P.gold[1]);
  });
  const drawSuitcase = (part, x, y) => { // x and y are the hand that holds it
    part.rect(x - 1, y + 1, 4, 1, P.black[3]);
    part.rect(x - 4, y + 3, 10, 6, P.brown[3]);
    part.rect(x - 4, y + 3, 10, 1, P.brown[4]);
    [-2, 3].forEach((right) => part.rect(x + right, y + 3, 1, 6, P.gold[3]));
  };
  // The soup has hit the one king in the chest and on the crown.
  const drawSoupOnRobe = (layer, x, floor, isFlipped) => {
    const brush = kingBrush(layer, x, floor, isFlipped);
    brush(-2, 14, 5, 1, SOUP[3]);
    brush(-4, 13, 8, 3, SOUP[3]);
    brush(-3, 10, 6, 2, SOUP[3]);
    brush(-2, 8, 1, 3, SOUP[3]);
    brush(1, 8, 1, 4, SOUP[3]);
    brush(-2, 13, 3, 1, SOUP[4]);
    [[-5, 9], [3, 9]].forEach(([forward, up]) => brush(forward, up, 1, 1, SOUP[3]));
  };
  const drawSoupOnCrown = (layer, x, floor, isFlipped) => {
    const brush = kingBrush(layer, x, floor, isFlipped);
    brush(-4, 26, 3, 2, SOUP[3]);
    brush(-4, 24, 1, 4, SOUP[3]);
  };
  // The bowl has landed upside down on the points of the other one's crown, and the soup drips from its rim.
  const drawBowlTurnedOver = (part, x, y) => { // x is its middle and y its rim
    part.rect(x - 2, y - 6, 5, 2, P.white[1]); // its foot is up
    part.rect(x - 3, y - 4, 7, 1, P.white[3]);
    part.rect(x - 4, y - 3, 9, 2, P.white[3]);
    part.rect(x + 2, y - 4, 2, 1, P.white[2]);
    part.rect(x + 2, y - 3, 3, 2, P.white[2]);
    part.rect(x - 5, y - 1, 11, 2, P.white[4]);
  };
  const drawBowlOnKing = (layer, x, floor, isFlipped, higher = 0) => {
    const middle = isFlipped ? x - 1 : x;
    layer.outlined((part) => drawBowlTurnedOver(part, middle, floor - 30 - higher));
    const brush = kingBrush(layer, x, floor, isFlipped);
    const rimBrush = kingBrush(layer, x, floor - higher, isFlipped);
    rimBrush(-6, 30, 2, 2, SOUP[3]);
    rimBrush(5, 30, 1, 3, SOUP[3]);
    brush(-6, 28, 1, 9, SOUP[3]);
    [[-3, 2], [0, 3]].forEach(([forward, wide]) => brush(forward, 28, wide, 2, OUTLINE)); // the shadow under the bowl
  };

  // Al Liance has no friends any more, and one of his feathers hangs down.
  ({
    ...LOOK_TOOLS.figure((brush, pose, legs) => {
      const skin = SKIN_TONES.tan;
      legs(P.brown);
      LOOK_TOOLS.chest(brush, P.green, skin, { left: 'none', right: 'none' });
      for (let step = 0; step < 7; step += 1) brush(2 + step, 10 + step, 3, 1, P.gold[3]);
      brush(8, 16, 2, 2, P.gold[3]);
      LOOK_TOOLS.headOf(brush, pose, { skin });
      LOOK_TOOLS.shortHair(brush, P.brown);
      brush(1, -2, 10, 2, P.green[3]);
    })});
  const drawSadFeathers = (layer, x, floor) => layer.outlined((part) => {
    [[-4, 31, P.red], [-2, 30, P.gold], [0, 31, P.blue]].forEach(([right, up, ramp]) => part.rect(x + right, floor - up, 2, 6, ramp[3]));
    part.rect(x + 4, floor - 27, 3, 2, P.pink[3]);
    part.rect(x + 6, floor - 26, 2, 5, P.pink[3]);
  });

  // ---- today's picture
  const room = layerOf(drawQuarrelRoom);
  const wetTable = layerOf(drawQuarrelTable);
  const FRIEND = { x: 48, floor: 43 };
  const BLUE_KING = { index: 0, x: 21, floor: 48, isFlipped: true, ramp: P.blue, hasSoup: true };
  const PURPLE_KING = { index: 2, x: 74, floor: 48, isFlipped: false, ramp: P.purple, hasBowl: true };
  // Hands are measured forward from the middle of a king and up from his feet.
  const HANGING = [-5, 8];
  const CARRYING = [9, 9];
  const placeOf = (x, floor, isFlipped, [forward, up]) => [Math.round(isFlipped ? x - forward - 1 : x + forward - 1), Math.round(floor - up)];
  const drawCross = (layer, king, { x = king.x, floor = king.floor, isFlipped = king.isFlipped, front = CARRYING, back = HANGING, hasSuitcase = true, hasSoup = king.hasSoup, hasBowl = king.hasBowl, isAngry = true, crownUp = 0, sink = 0, nod = 0, ...pose } = {}) => {
    const { actor } = KINGS[king.index];
    const place = Math.round(x);
    const ground = Math.round(floor);
    const isHeadFlipped = pose.isTurned ? !isFlipped : isFlipped;
    const headFloor = ground + sink + nod;
    actor(layer, place, ground, { ...pose, isFlipped, sink, nod, isWithoutArms: true });
    if (hasSoup) drawSoupOnRobe(layer, place, ground + sink, isFlipped);
    drawCrownAt(layer, place, headFloor, isHeadFlipped, (hasBowl ? 0 : Math.round(crownUp)) - 1);
    if (hasSoup) drawSoupOnCrown(layer, place, headFloor - Math.round(crownUp), isHeadFlipped);
    if (hasBowl) drawBowlOnKing(layer, place, headFloor, isHeadFlipped, Math.round(crownUp));
    if (isAngry) drawAngryBrows(layer, place, headFloor, isHeadFlipped);
    const shoulders = ground + (hasSuitcase ? 0 : sink); // what he carries does not go up and down with his breath
    const hand = placeOf(place, shoulders, isFlipped, front);
    layer.outlined((part) => {
      if (hasSuitcase) drawSuitcase(part, ...hand);
      drawSleeve(part, placeOf(place, shoulders, isFlipped, [5, 13]), hand, king.ramp);
      drawSleeve(part, placeOf(place, shoulders, isFlipped, [-5, 13]), placeOf(place, shoulders, isFlipped, back), king.ramp);
    });
  };
  const drawLonelyFriend = (layer, { x = FRIEND.x, floor = FRIEND.floor, front = [9, 11], back = [-9, 11], hasFeathers = true, holding, sink = 0, nod = 0, ...pose } = {}) => {
    const shoulders = floor + sink;
    if (hasFeathers) drawSadFeathers(layer, x, shoulders + nod);
    friend(layer, x, floor, { ...pose, sink, nod });
    layer.outlined((part) => {
      holding?.(part);
      const at = ([right, up]) => [Math.round(x + right - 1), Math.round(shoulders - up)];
      drawSleeve(part, at([-5, 13]), at(back), P.green);
      drawSleeve(part, at([5, 13]), at(front), P.green);
    });
  };
  // The soup drops from the edge of the table: a drop grows, hangs for a moment, and falls.
  const DROPS = [{ x: 44, from: 46, to: 48, start: 0.6 }, { x: 55, from: 44, to: 49, start: 2.9 }, { x: 39, from: 42, to: 49, start: 5.2 }];
  const drawDrops = (layer, time, loop) => DROPS.forEach(({ x, from, to, start }) => {
    const since = roundOf(time - start, loop);
    if (since > 1.1) return;
    const fallen = shareOf(since, 0.7, 0.25) ** 2;
    const y = Math.round(between(from, to, fallen));
    if (fallen < 1) layer.rect(x, y, 2, since < 0.35 ? 1 : 2, SOUP[3]);
    else layer.rect(x - 1, to, 4, 1, SOUP[4]);
  });
  const USUAL_LOOP = 8;
  const drawClosedDoor = (layer, x) => {
    const { top, wide, tall } = DOOR;
    const isLeft = x < width / 2;
    layer.outlined((part) => part.rect(x - 2, top - 2, wide + 4, tall + 2, P.wood[3]));
    layer.rect(x, top, wide, tall, P.wood[2]);
    [4, 8].forEach((right) => layer.rect(x + right, top, 1, tall, P.wood[1]));
    [6, 23].forEach((down) => layer.rect(x, top + down, wide, 2, P.stone[2]));
    layer.rect(isLeft ? x + wide - 3 : x + 1, top + 15, 2, 2, P.gold[3]);
  };
  const closedRoom = layerOf((layer) => {
    drawEveningRoom(layer, P.red);
    drawClosedDoor(layer, DOOR.left);
    drawClosedDoor(layer, DOOR.right);
  });
  layerOf((layer) => layer.outlined((part) => {
    const { x, y, wide } = TABLE;
    part.rect(x, y, wide, 3, P.wood[4]);
    part.rect(x + 3, y + 3, wide - 6, 9, P.wood[2]);
  }));

  // ==== the great moment: both doors slam, the lights go out, and he lights a candle for himself alone
  const MOMENT = { intro: 4, loop: 6, slam: 1.5, match: 2.7, candle: [59, 36] };
  const drawCandle = (layer, lean, size) => {
    const [x, y] = MOMENT.candle;
    layer.outlined((part) => {
      part.rect(x - 3, y - 1, 7, 1, P.gold[2]);
      part.rect(x - 1, y - 7, 3, 6, P.plaster[4]);
      part.rect(x + 1, y - 7, 1, 6, P.plaster[2]);
    });
    if (size <= 0) return;
    const tall = size > 1 ? 4 : 2;
    layer.rect(x, y - 9, 1, 2, P.orange[3]);
    layer.rect(x - 1 + Math.round(lean * 0.5), y - 8 - tall / 2, 3, tall / 2 + 1, P.gold[3]);
    layer.rect(x + Math.round(lean), y - 8 - tall, 1, tall, P.gold[4]);
  };
  const moment = {
    intro: MOMENT.intro,
    loop: MOMENT.loop,
    make: () => {
      const night = layerOf((layer) => { // the room without its guests
        layer.stamp(closedRoom);
        layer.rect(0, 0, width, height, 'rgba(16, 14, 52, .62)');
      });
      const glowOf = (radius) => layerOf((layer) => drawGlow(layer, 55, 27, radius, '255, 190, 96', 0.1));
      const glows = [glowOf(30), glowOf(32)];
      // He walks to the wall, then along it through the door, and the frame of the door hides him little by little.
      const drawGoingKing = (layer, quick, king, side, time) => {
        const { context } = layer;
        const gone = shareOf(time, 0.2, 1.15);
        const walked = gone * 31;
        const back = Math.round(smooth(shareOf(gone, 0, 0.45)) * 6);
        const step = gone > 0 ? walkAt(walked * 1.2) : { legs: 'stand', sink: 0 };
        context.save();
        context.beginPath();
        if (side < 0) context.rect(DOOR.left, 0, width, height);
        else context.rect(0, 0, DOOR.right + DOOR.wide, height);
        context.clip();
        drawCross(quick, king, { ...step, x: king.x + side * walked, floor: king.floor - back, isBlink: isDuring(time, 0.05, 0.13) });
        context.restore();
      };
      return (layer, time) => {
        const { intro, loop, slam, match } = MOMENT;
        const quick = quickOf(layer);
        const inRound = roundOf(time - intro, loop);
        const isLoop = time >= intro;
        const since = time - slam;
        const isShut = since >= 0;
        const isDark = time > slam + 0.6;
        const isLit = time > match;
        if (isDark) layer.stamp(night);
        else layer.stamp(isShut ? closedRoom : room);
        // his sigh bends the flame, and then it stands up again
        const sigh = isLoop ? smooth(shareOf(inRound, 2.2, 0.2)) - smooth(shareOf(inRound, 3, 0.5)) : 0;
        const flicker = Math.floor(noiseAt(Math.floor((isLoop ? inRound : time) * 2), 71) * 2);
        if (isLit) layer.stamp(glows[sigh > 0.5 ? 0 : flicker]);
        const jolt = isDuring(since, 0, 0.3) ? arch(shareOf(since, 0, 0.3)) * 3 : 0;
        const isStartled = isDuring(since, 0, 0.6);
        const striking = smooth(shareOf(time, match - 0.45, 0.25)) - smooth(shareOf(time, match + 0.25, 0.3));
        const isLooking = isDuring(time, 0.3, 1.2);
        const isWatchingFeather = isDuring(time, match, 1.2);
        const isSighing = isLoop && isDuring(inRound, 2.1, 1);
        const isAwake = isLoop ? inRound < 1.6 || inRound > 4.2 : isLooking || isStartled || isWatchingFeather || striking > 0;
        drawLonelyFriend(quick, {
          floor: FRIEND.floor - jolt,
          isFlipped: isLooking && time < 0.9,
          front: [between(9, 11, striking), between(isStartled ? 20 : 11, 15, striking)],
          back: [-9, isStartled ? 20 : 11],
          isBlink: !isAwake || isBlinking(inRound, loop, [0.7, 5.1]),
          isTalking: isStartled || isSighing,
          nod: isAwake ? 0 : 1,
          sink: isLoop ? (isSighing ? 1 : breathOf(inRound, loop, 2)) : 0,
        });
        layer.stamp(wetTable, 0, isDuring(since, 0, 0.1) ? -1 : 0);
        drawDrops(layer, isLoop ? (inRound / loop) * USUAL_LOOP : 0, USUAL_LOOP);
        if (time > slam + 0.9) drawCandle(quick, sigh * 3, isLit ? (sigh > 0.6 ? 1 : 2) : 0);
        if (isShut && since < 0.5) [DOOR.left, DOOR.right].forEach((door) => { // dust falls from the frames
          for (let crumb = 0; crumb < 8; crumb += 1) {
            const x = door - 2 + crumb * 2.2;
            const y = 8 + 130 * since * since * (0.6 + noiseAt(crumb, 72)) + noiseAt(crumb, 73) * 4;
            if (y < 46) layer.rect(x, y, crumb % 2 === 0 ? 2 : 1, 1, P.plaster[2]);
          }
        });
        if (!isShut) {
          drawGoingKing(layer, quick, BLUE_KING, -1, time);
          drawGoingKing(layer, quick, PURPLE_KING, 1, time);
        }
      };
    },
  };

  MOVING_PICTURES['accident-al-liance'] = moment;
}
