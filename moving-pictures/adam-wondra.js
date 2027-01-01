// The climbing hall of Adam Wondra with its bar, and the business is good: five moving versions of drawBarNight.
{
  const P = PALETTE;
  const { width: WIDE, height: TALL} = DEAL_PICTURE;
  // ---- time
  const waveOf = (time, seconds, rounds = 1, shift = 0) => { // from -1 to 1, "rounds" times in "seconds"
    const turns = (time * rounds) / seconds + shift;
    return Math.sin(turns * Math.PI * 2);
  };
  const shareOf = (time, from, to) => clamp((time - from) / (to - from), 0, 1);
  const softly = (share) => share * share * (3 - 2 * share);
  const isBetween = (time, from, to) => time >= from && time < to;
  // The value at a time, softly from one key to the next: [[second, value], ...]
  const valueAt = (time, keys) => {
    const next = keys.findIndex(([second]) => second > time);
    if (next === 0) return keys[0][1];
    if (next < 0) return keys[keys.length - 1][1];
    const [from, start] = keys[next - 1];
    const [to, end] = keys[next];
    const share = softly(shareOf(time, from, to));
    return start + (end - start) * share;
  };
  // An arc from one place to another; "high" is how far it goes above the straight way.
  const arcAt = (share, [fromX, fromY], [toX, toY], high) => {
    const x = fromX + (toX - fromX) * share;
    const y = fromY + (toY - fromY) * share;
    const lift = high * 4 * share * (1 - share);
    return [x, y - lift];
  };
  // True for a moment at every one of the seconds of a round.
  const isBlink = (time, loop, seconds) => {
    const now = time % loop;
    return seconds.some((second) => now >= second && now < second + 0.15);
  };
  const breathOf = (time, loop, rounds, shift = 0) => (waveOf(time, loop, rounds, shift) > 0.25 ? 1 : 0);
  // ---- things: small drawings with one outline, drawn once for every key. box: [left, top, wide, tall] around its own 0, 0.
  const thingsDrawn = new Map();
  const drawOutlined = ([left, top, wide, tall], draw) => {
    const sprite = new PixelLayer(wide + 2, tall + 2);
    sprite.outlined((part) => {
      part.context.translate(1 - left, 1 - top);
      draw(part);
    });
    return sprite;
  };
  const putThing = (layer, key, box, draw, x, y, isFlipped = false) => {
    const ownKey = `${key}${isFlipped ? '<' : ''}`;
    if (!thingsDrawn.has(ownKey)) {
      const drawing = drawOutlined(box, draw);
      thingsDrawn.set(ownKey, isFlipped ? mirrored(drawing) : drawing);
    }
    const [left, top, wide] = box;
    const ownLeft = isFlipped ? 1 - left - wide : left;
    layer.stamp(thingsDrawn.get(ownKey), Math.round(x) + ownLeft - 1, Math.round(y) + top - 1);
  };
  const withStrength = (layer, strength, draw) => {
    const { context } = layer;
    const before = context.globalAlpha;
    context.globalAlpha = before * clamp(strength, 0, 1);
    draw();
    context.globalAlpha = before;
  };
  // A drawing that is made once, as large as the picture.
  const drawnOnce = (draw) => {
    const layer = new PixelLayer(WIDE, TALL);
    draw(layer);
    return layer;
  };
  // ---- people
  const figuresDrawn = new Map();
  const partsOfFigure = (look, isFlipped, pose) => {
    const key = JSON.stringify([look.id ?? look, isFlipped, pose]);
    if (!figuresDrawn.has(key)) {
      const parts = personSprite(look, { ...STANDING, ...pose }, isFlipped, 1);
      figuresDrawn.set(key, parts);
      forgetDrawings(look);
    }
    return figuresDrawn.get(key);
  };
  // sink: the body is lower, nod: only the head is lower, lift: the feet are above the floor, lean: body and head are further right.
  const putPerson = (layer, look, x, floor, { isFlipped = false, sink = 0, nod = 0, lift = 0, lean = 0, ...pose } = {}) => {
    const { legs, body, head } = partsOfFigure(look, isFlipped, pose);
    const left = Math.round(x) - SPRITE.footX;
    const top = Math.round(floor - lift) - SPRITE.footY;
    layer.stamp(legs, left, top);
    layer.stamp(body, left + lean, top + sink);
    layer.stamp(head, left + lean, top + sink + nod);
  };
  // ---- light and air
  const putSpark = (layer, x, y, size, color = P.white[4]) => { // a star with four points: size 0 is nothing, 3 the largest
    const left = Math.round(x);
    const top = Math.round(y);
    const reach = Math.round(size) - 1;
    if (reach < 0) return;
    layer.rect(left - reach, top, reach * 2 + 1, 1, color);
    layer.rect(left, top - reach, 1, reach * 2 + 1, color);
  };
  // Something flashes up at a place once in a round: the size of the star at this time.
  const sparkSize = (time, loop, second, seconds = 0.5) => {
    const since = (time % loop) - second;
    if (since < 0 || since > seconds) return 0;
    return 3 * Math.sin((since / seconds) * Math.PI);
  };
  const putPuff = (layer, x, y, radius, strength, color = P.white[2]) => {
    if (strength <= 0 || radius < 0) return;
    withStrength(layer, strength, () => fillDisc(layer, Math.round(x), Math.round(y), Math.round(radius), color));
  };
  // ---- the climbers, seen from behind
  const CLIMBER_BOX = [-16, -16, 34, 42];
  const climberLimb = (part, [fromX, fromY], [toX, toY], ramp) => {
    part.line(fromX, fromY, toX, toY, ramp[3]);
    part.line(fromX + 1, fromY, toX + 1, toY, ramp[2]);
  };
  // The climber is at x, y (the middle of the hair); hands and feet are where the holds are, on the picture.
  // face: -1 or 1 when the head is turned to this side, otherwise 0.
  const putClimber = (layer, { hair, top, hasLongHair = false, hat }, x, y, { hands, feet, face = 0, eyesClosed = false }) => {
    const own = ([holdX, holdY]) => [Math.round(holdX) - Math.round(x), Math.round(holdY) - Math.round(y)];
    const sprite = drawOutlined(CLIMBER_BOX, (part) => {
      const hairRamp = P[hair];
      const topRamp = P[top];
      feet.map(own).forEach(([footX, footY], i) => {
        climberLimb(part, [-3 + i * 4, 12], [footX, footY], P.brown);
        part.rect(footX - 1, footY, 4, 2, P.black[3]);
      });
      hands.map(own).forEach(([handX, handY], i) => {
        climberLimb(part, [-5 + i * 8, 7], [handX, handY], topRamp);
        part.rect(handX, handY - 1, 2, 2, P.skin[3]);
      });
      part.rect(-4, 6, 8, 7, topRamp[3]);
      part.rect(2, 6, 2, 7, topRamp[2]);
      part.rect(-2, 5, 4, 1, P.skin[2]);
      part.rect(-5, 2, 10, 2, P.skin[3]);
      part.rect(-4, -1, 8, 6, hairRamp[2]);
      part.rect(-3, -2, 6, 1, hairRamp[3]);
      part.rect(-3, -1, 3, 2, hairRamp[3]);
      if (hasLongHair) part.rect(-3, 5, 6, 4, hairRamp[2]);
      if (hat) {
        part.rect(-4, -3, 8, 4, P[hat][2]);
        part.rect(-3, -3, 3, 2, P[hat][3]);
      }
      if (face !== 0) { // the side of the face
        const left = face < 0 ? -5 : 1;
        part.rect(left, 1, 4, 4, P.skin[3]);
        if (!eyesClosed) part.rect(face < 0 ? -4 : 3, 2, 1, 2, OUTLINE);
      }
      part.rect(1, 10, 2, 3, P.gold[2]); // the bag with the chalk
    });
    const [left, top0] = CLIMBER_BOX;
    layer.stamp(sprite, Math.round(x) + left - 1, Math.round(y) + top0 - 1);
  };
  const sittersDrawn = new Map();
  // Somebody who sits on the floor with the legs to the front. kick: how high the foot is.
  const putSitter = (layer, look, x, floor, { isFlipped = false, kick = 0, sink = 0, ...pose } = {}) => {
    const key = JSON.stringify([look, isFlipped, pose]);
    const hips = SPRITE.footY - 6;
    if (!sittersDrawn.has(key)) {
      const { body, head } = partsOfFigure(look, isFlipped, pose);
      const upper = new PixelLayer(SPRITE.width, hips);
      upper.stamp(body);
      upper.stamp(head);
      sittersDrawn.set(key, upper);
    }
    layer.stamp(sittersDrawn.get(key), x - SPRITE.footX, floor - 3 - hips + sink);
    putThing(layer, `sitting legs ${kick}`, [-8, -7, 20, 8], (part) => {
      part.rect(-4, -3, 12, 3, P.brown[3]);
      part.rect(8, -5 - kick, 3, 5, P.black[3]);
    }, x, floor, isFlipped);
  };
  // ---- Adam Wondra
  const ADAM = PICTURE_LOOKS['adam-wondra'];
  // A white cloud of chalk.
  const putChalk = (layer, x, y, since, seconds = 0.8) => {
    const share = since / seconds;
    if (share <= 0 || share >= 1) return;
    for (let i = 0; i < 4; i += 1) {
      const right = (noiseAt(i, 41) - 0.5) * 9 * share;
      const down = (noiseAt(i, 42) - 0.3) * 7 * share;
      putPuff(layer, x + right, y + down, share * 2, (1 - share) * 0.75, P.white[4]);
    }
  };

  const ROUND = 6;
  const GUEST = PICTURE_LOOKS['bar-guest'];
  const [FIRST, SECOND, SITTER] = TOWNSPEOPLE;
  const BLONDE = { ...SECOND, hasLongHair: true };
  const FIRST_AT = [32, 4];
  const BLONDE_AT = [62, 6];
  const FIRST_POSE = { hands: [[-7, -4], [7, 0]], feet: [[-5, 17], [6, 14]] };
  const BLONDE_POSE = { hands: [[-6, -5], [8, -3]], feet: [[-3, 18], [7, 15]] };
  const GUEST_AT = [21, 50];
  const ADAM_AT = [49, 50];

  const drawCounter = (layer) => layer.outlined((part) => {
    part.rect(-2, 37, 16, 2, P.wood[4]);
    part.rect(-2, 39, 15, 9, P.wood[2]);
    part.rect(6, 39, 1, 9, P.wood[1]);
    drawMug(part, 2, 32);
  });
  const placesOf = ([x, y], { hands, feet }) => ({ hands: hands.map(([right, down]) => [x + right, y + down]), feet: feet.map(([right, down]) => [x + right, y + down]) });
  const mixed = (share, [fromX, fromY], [toX, toY]) => [fromX + (toX - fromX) * share, fromY + (toY - fromY) * share];

  // The two on the wall: the body moves between the holds, and once in a round a hand goes into the chalk.
  const putClimbers = (layer, time) => {
    const now = time % ROUND;
    const [x, y] = [FIRST_AT[0] + waveOf(now, ROUND, 1) * 1.3, FIRST_AT[1] + breathOf(now, ROUND, 2)];
    const first = placesOf(FIRST_AT, FIRST_POSE);
    const toBag = valueAt(now, [[0.5, 0], [0.9, 1], [1.4, 1], [1.8, 0]]);
    first.hands[1] = mixed(toBag, first.hands[1], [x + 4, y + 11]);
    const face = isBetween(now, 3.2, 4.6) ? 1 : 0;
    putClimber(layer, FIRST, x, y, { ...first, face, eyesClosed: isBlink(now, ROUND, [3.9]) });
    putChalk(layer, x + 5, y + 11, now - 1.15);
    const [otherX, otherY] = [BLONDE_AT[0] + waveOf(now, ROUND, 1, 0.5) * 1.3, BLONDE_AT[1] + breathOf(now, ROUND, 2, 0.5)];
    const other = placesOf(BLONDE_AT, BLONDE_POSE);
    const stepping = valueAt(now, [[2, 0], [2.3, 1], [2.7, 1], [3, 0]]);
    other.feet[1] = mixed(stepping, other.feet[1], [BLONDE_AT[0] + 9, BLONDE_AT[1] + 11]);
    const shaking = isBetween(now, 4.9, 5.6) ? Math.sign(waveOf(now, 0.28)) : 0;
    const isLoose = valueAt(now, [[4.6, 0], [4.9, 1], [5.6, 1], [5.9, 0]]);
    other.hands[0] = mixed(isLoose, other.hands[0], [otherX - 9 + shaking, otherY + 10]);
    putClimber(layer, BLONDE, otherX, otherY, { ...other, face: isBetween(now, 3.6, 4.4) ? -1 : 0 });
  };

  // They talk, and their mugs meet.
  const putBar = (layer, time) => {
    const now = time % ROUND;
    const reach = Math.round(valueAt(now, [[2.2, 0], [2.45, -1], [2.6, 2], [2.85, 2], [3.2, 0]]));
    const isTalking = isBetween(now, 0.5, 1.9) && waveOf(now, 0.46) > -0.1;
    const isAnswering = isBetween(now, 3.9, 5.2) && waveOf(now, 0.5) > -0.1;
    putPerson(layer, GUEST, ...GUEST_AT, { lean: Math.max(0, reach), smiling: !isAnswering, mouthOpen: isAnswering, eyesClosed: isBlink(now, ROUND, [0.3, 3.5]), sink: breathOf(now, ROUND, 2, 0.15) });
    putPerson(layer, ADAM, ...ADAM_AT, { isFlipped: true, lean: -Math.max(0, reach), smiling: !isTalking, mouthOpen: isTalking, eyesClosed: isBlink(now, ROUND, [2, 4.7]), sink: breathOf(now, ROUND, 2, 0.15) });
    putSpark(layer, 35, 38, sparkSize(now, ROUND, 2.58, 0.35));
    const splash = shareOf(now, 2.62, 3.05);
    if (splash > 0 && splash < 1) [[-5, 7], [4, 9]].forEach(([way, high]) => {
      const [x, y] = arcAt(splash, [35, 36], [35 + way, 42], high);
      layer.rect(x, y, 1, 1, P.white[4]);
    });
  };
  const putWatcher = (layer, time) => {
    const now = time % ROUND;
    const isClapping = isBetween(now, 1, 2);
    const kick = isClapping && waveOf(now, 0.4) > 0 ? 1 : 0;
    putSitter(layer, SITTER, 80, 45, { smiling: true, kick, eyesClosed: isBlink(now, ROUND, [0.6, 3.4, 5]), headTurned: isBetween(now, 3.7, 4.9), sink: breathOf(now, ROUND, 2, 0.6) });
  };
  const putFoam = (layer, time) => { // one drop runs down the mug on the counter
    const now = (time % ROUND) / ROUND;
    layer.rect(3, 34 + Math.floor(now * 3), 1, 1, P.white[4]);
  };

  const lively = {
    intro: 0,
    loop: ROUND,
    make() {
      const hall = drawnOnce(drawBoulderHall);
      const counter = drawnOnce(drawCounter);
      return (layer, time) => {
        layer.stamp(hall);
        putClimbers(layer, time);
        putWatcher(layer, time);
        layer.stamp(counter);
        putFoam(layer, time);
        putBar(layer, time);
      };
    },
  };

  MOVING_PICTURES['adam-wondra'] = lively;
}
