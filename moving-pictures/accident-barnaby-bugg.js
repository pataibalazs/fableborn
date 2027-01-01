// The window was open, and all the beetles flew away: five moving versions of LATE_PICTURES['accident-barnaby-bugg'].
{
  const P = PALETTE;
  const { width: WIDE, height: TALL, ground: GROUND } = DEAL_PICTURE;
  // ---- time
  const waveOf = (time, seconds, rounds = 1, shift = 0) => { // from -1 to 1, "rounds" times in "seconds"
    const turns = (time * rounds) / seconds + shift;
    return Math.sin(turns * Math.PI * 2);
  };
  const isBetween = (time, from, to) => time >= from && time < to;
  // True for a moment at every one of the seconds of a round.
  const isBlink = (time, loop, seconds) => {
    const now = time % loop;
    return seconds.some((second) => now >= second && now < second + 0.15);
  };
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
  Array.from({ length: 26 }, (_, i) => { // the places of drawEveningOutside
    const x = Math.floor(noiseAt(i, 3) * WIDE);
    const y = Math.floor(noiseAt(i, 4) * 26);
    return { x, y, isBright: i % 4 === 0, shift: noiseAt(i, 5), rounds: 1 + Math.floor(noiseAt(i, 6) * 2) };
  });
  // A beetle that flies, as small as in the picture of today. flap: 0 or 1.
  const putFlier = (layer, x, y, color, flap, isFlipped = false) => {
    const left = Math.round(x);
    const top = Math.round(y);
    layer.rect(left, top, 4, 3, P[color][3]);
    layer.rect(left, top + 2, 4, 1, P[color][2]);
    layer.dot(left + (isFlipped ? 0 : 3), top + 1, OUTLINE);
    layer.dot(left + (isFlipped ? 2 : 1), top + 1, OUTLINE);
    [0, 3].forEach((right) => {
      if (flap) layer.rect(left + right, top - 2, 2, 2, P.white[4]);
      else layer.rect(left + right + (right ? 1 : -1), top, 2, 1, P.white[4]);
    });
  };
  // ---- the small museum room, where something went wrong
  const ROOM_CASES = [6, 26];
  const drawEmptyRoom = (layer) => {
    drawEveningRoom(layer);
    ROOM_CASES.forEach((x) => layer.outlined((part) => {
      part.rect(x, 24, 16, 12, P.blue[4]);
      part.rect(x + 1, 25, 5, 10, P.white[4]);
      part.rect(x - 1, 36, 18, 3, P.wood[3]);
      part.rect(x + 1, 39, 14, 8, P.wood[2]);
    }));
  };

  const ROUND = 6;
  const WINDOW_X = 50;
  const AWAY = [[34, 17], [43, 13], [55, 10], [60, 14], [26, 11]]; // where the beetles of today's picture are
  const GUBERT_AT = [78, GROUND];

  const putWindow = (layer, time, { shutter = 4, closed = 0 } = {}) => {
    putThing(layer, `window ${shutter} ${closed}`, [-16, 0, 36, 24], (part) => {
      part.rect(0, 4, 18, 16, P.wood[4]);
      part.rect(2, 6, 14, 12, P.blue[0]);
      if (closed > 0) {
        part.rect(2, 6, closed, 12, P.wood[3]);
        for (let y = 8; y < 18; y += 3) part.rect(2, y, closed, 1, P.wood[2]);
        return;
      }
      part.rect(-1 - shutter, 5, shutter, 15, P.wood[3]);
      for (let y = 8; y < 19; y += 4) part.rect(-1 - shutter, y, Math.max(1, shutter - 1), 1, P.wood[2]);
    }, WINDOW_X, 0);
    if (closed > 8) return;
    const isBright = (shift) => waveOf(time, ROUND, 2, shift) > -0.5;
    if (closed < 3) layer.dot(WINDOW_X + 5, 9, isBright(0) ? P.white[4] : P.blue[3]);
    layer.dot(WINDOW_X + 12, 13, isBright(0.4) ? P.white[4] : P.blue[3]);
  };
  const wayOfBeetle = (i, time) => { // small loops around its place
    const [x, y] = AWAY[i];
    const turns = 1 + (i % 2);
    const right = waveOf(time, ROUND, turns, i * 0.2) * (2.5 + i * 0.4);
    const down = waveOf(time, ROUND, turns * 2, i * 0.3) * 1.8;
    return [x + right, y + down, waveOf(time, ROUND, turns, i * 0.2 + 0.25) < 0];
  };
  const flapOf = (time, i) => (waveOf(time, 0.2, 1, i * 0.37) > 0 ? 1 : 0);
  const drawAfterwards = (layer, room, look, time) => {
    const now = time % ROUND;
    layer.stamp(room);
    putWindow(layer, now);
    AWAY.forEach((_, i) => {
      const [x, y, isFlipped] = wayOfBeetle(i, now);
      putFlier(layer, x, y, 'red', flapOf(time, i), isFlipped);
    });
    const isLooking = isBetween(now, 1.2, 2.6);
    const sigh = isBetween(now, 3.4, 4.6) ? 1 : 0;
    putPerson(layer, look, ...GUBERT_AT, { isFlipped: true, eyesClosed: !isLooking || isBlink(now, ROUND, [1.9]), sink: sigh });
  };

  const lively = {
    intro: 0,
    loop: ROUND,
    make({ look }) {
      const room = drawnOnce(drawEmptyRoom);
      return (layer, time) => drawAfterwards(layer, room, look, time);
    },
  };

  MOVING_PICTURES['accident-barnaby-bugg'] = lively;
}
