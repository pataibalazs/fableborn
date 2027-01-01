// The birds of Old Finch have eaten the beetles: five moving versions of LATE_PICTURES['trouble-barnaby-bugg'].
{
  const P = PALETTE;
  const { width: WIDE, height: TALL, ground: GROUND } = DEAL_PICTURE;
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
  // Draws only inside a rectangle.
  const withinFrame = (layer, [x, y, wide, tall], draw) => {
    const inside = new PixelLayer(WIDE, TALL);
    draw(inside);
    layer.context.drawImage(inside.canvas, x, y, wide, tall, x, y, wide, tall);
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
  const STEPS = ['stride', 'push', 'pass', 'reach'];
  // The pose of somebody who walks: one step is as long as "stepLength" squares.
  const walkingPose = (way, stepLength = 7) => {
    const steps = Math.abs(way) / stepLength;
    const step = Math.floor(steps * 4) % 4;
    return { legs: STEPS[step], sink: step === 0 ? 1 : 0 };
  };
  // The value of the first rule that is true: rules are [isTrue, value].
  const firstOf = (rules, otherwise) => {
    const rule = rules.find(([isTrue]) => isTrue);
    return rule ? rule[1] : otherwise;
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
  // A bird as large as in the picture of today: x, y is the left edge of its body and the top of its head.
  const putBird = (layer, x, y, color, { peck = 0, blink = false, hop = 0, wing = 0, turned = false, isFlipped = false, open = false, tail = 0 } = {}) => {
    const ramp = P[color];
    putThing(layer, `bird ${color} ${peck} ${blink} ${wing} ${turned} ${open} ${tail}`, [-8, -7, 22, 20], (part) => {
      const headX = 2 + peck;
      const headY = peck * 3;
      part.rect(-7, 2 - tail, 3, 2, ramp[2]);
      part.rect(-4, 2, 8, 5, ramp[3]);
      part.rect(-4, 6, 7, 1, ramp[2]);
      if (peck) part.rect(1, 2, 4, 4, ramp[3]);
      part.rect(headX, headY, 5, 4, ramp[3]);
      part.rect(headX + 1, headY - 1, 3, 1, ramp[4]);
      if (turned) {
        part.rect(headX + 1, headY + 2, 2, 2, P.orange[3]);
        if (!blink) [0, 3].forEach((right) => part.rect(headX + right, headY + 1, 1, 1, OUTLINE));
      } else {
        part.rect(headX + 5, headY + 1, 2, open ? 1 : 2, P.orange[3]);
        if (open) part.rect(headX + 5, headY + 3, 2, 1, P.orange[2]);
        if (!blink) part.rect(headX + 2, headY + 1, 1, 1, OUTLINE);
      }
      if (wing === 0) part.rect(-3, 3, 4, 2, ramp[2]);
      if (wing === 1) fillCorners(part, [[-4, 3], [1, 3], [-1, -5], [-6, -6]], ramp[2]);
      if (wing === 2) fillCorners(part, [[-4, 3], [1, 3], [-1, 10], [-6, 10]], ramp[2]);
      if (wing !== 2) [-2, 1].forEach((leg) => part.rect(leg, 7, 1, 2, P.orange[2]));
    }, x + 4, y - hop, isFlipped);
  };
  const GUBERT_AT = [80, GROUND];
  const GUESTS = [[9, 15, 'blue'], [29, 15, 'red'], [46, 38, 'gold']];
  // The places of the birds in the swarm, measured from its middle: row after row, like a lens.
  [[4, -8], [6, -4], [7, 0], [6, 4], [4, 8]].flatMap(([count, down], row) => Array.from({ length: count }, (_, i) => {
    const seed = row * 8 + i;
    const right = (i - (count - 1) / 2) * 7 + (noiseAt(seed, 51) - 0.5) * 3;
    return { seed, right, down: down + (noiseAt(seed, 52) - 0.5) * 2 };
  }));

  // ---- the largest of all
  const THEY_RUN = 5.2;
  const CHASE = 4;
  const bigBug = {
    intro: THEY_RUN,
    loop: CHASE,
    make({ look }) {
      const room = drawnOnce(drawEmptyRoom);
      return (layer, time) => {
        const isChase = time >= 3.9;
        layer.stamp(room);
        if (!isChase) {
          const sees = [1, 1.35, 1.7]; // one after another they turn their heads
          const places = [[53, 38], [40, 38], [27, 38]];
          GUESTS.forEach(([x, y, color], i) => {
            const order = [1, 2, 0][i];
            const goal = places[[1, 2, 0][i]];
            const hopWay = softly(shareOf(time, 2.3 + order * 0.15, 2.9 + order * 0.15));
            const [birdX, birdY] = arcAt(hopWay, [x, y], goal, y > 30 ? 4 : 8);
            const isFlying = hopWay > 0 && hopWay < 1;
            const wing = firstOf([[!isFlying, 0], [waveOf(time, 0.2) > 0, 1]], 2);
            const alert = isBetween(time, sees[order], sees[order] + 0.25) ? 2 : 0;
            const isHungry = time > 3.3 && waveOf(time, 0.3, 1, i * 0.3) > 0;
            putBird(layer, birdX, birdY, color, { wing, hop: alert, turned: time < 2.2 && order !== 0 && time > sees[order] + 0.5, blink: isBlink(time, 99, [2, 2.15]), peck: time < 0.9 && order === 0 && isBetween(time, 0.3, 0.55) ? 1 : 0, open: isHungry });
          });
          const pokes = isBetween(time, 3.35, 3.5);
          const isAfraid = time > 2.1;
          const looksAtHimself = isBetween(time, 2.1, 2.7);
          const jump = valueAt(time, [[3.45, 0], [3.6, 7], [3.85, 0]]);
          putPerson(layer, look, ...GUBERT_AT, { isFlipped: !looksAtHimself, lift: jump, eyesClosed: time < 1.6 || isBetween(time, 2.3, 2.4), mouthOpen: isAfraid && !looksAtHimself, lean: pokes ? 1 : 0 });
          if (isBetween(time, 2.7, 3.5)) [[-9, 26], [8, 24]].forEach(([right, y], i) => layer.rect(80 + right, y + ((time - 2.7) * 9 + i * 3) % 8, 1, 2, P.blue[4])); // sweat
          return;
        }
        // he runs in a circle: in front to the left, and behind the cases to the right
        const chase = ((time - 3.9) / CHASE) % 1;
        const placeAt = (way) => {
          const share = ((way % 1) + 1) % 1;
          const isInFront = share < 0.5;
          const part = isInFront ? share * 2 : share * 2 - 1;
          const x = isInFront ? 80 - part * 100 : -20 + part * 130;
          return { isInFront, x, floor: isInFront ? 50 : 44 };
        };
        const runners = [{ kind: 'gubert', behind: 0 }, { kind: 'gold', behind: 0.1 }, { kind: 'blue', behind: 0.17 }, { kind: 'red', behind: 0.24 }]
          .map((runner) => ({ ...runner, place: placeAt(chase - runner.behind) }));
        const putRunner = ({ kind, place, behind }) => {
          const { x, floor, isInFront } = place;
          if (kind === 'gubert') {
            const pose = walkingPose(Math.abs(x), 9);
            const hop = pose.sink ? 0 : 1;
            putPerson(layer, look, x, floor, { isFlipped: isInFront, mouthOpen: true, lean: isInFront ? -1 : 1, lift: hop, ...pose });
            [0, 1].forEach((i) => { // drops of sweat stay behind
              const way = (time * 2 + i * 0.5) % 1;
              layer.rect(x + (isInFront ? 7 : -8) + (isInFront ? way * 5 : -way * 5), floor - 22 - Math.sin(way * Math.PI) * 4, 1, 2, P.blue[4]);
            });
            return;
          }
          const hop = Math.abs(waveOf(time, 0.5, 1, behind * 5)) * 4;
          putBird(layer, x - 4, floor - 9, kind, { hop, wing: hop > 2 ? 1 : 0, open: waveOf(time, 0.4, 1, behind * 3) > 0, isFlipped: isInFront });
        };
        const isNewTurn = time < THEY_RUN;
        const shown = isNewTurn ? runners.map((runner) => (runner.kind !== 'gubert' && time - 3.9 < runner.behind * CHASE ? { ...runner, waits: true } : runner)) : runners;
        const ready = shown.map((runner) => {
          if (!runner.waits) return runner;
          const index = ['gold', 'blue', 'red'].indexOf(runner.kind);
          const from = [53, 40, 27][index] + 4; // it turns around and runs with the others
          const way = shareOf(time, 3.9, 3.9 + runner.behind * CHASE);
          return { ...runner, place: { isInFront: way > 0.5, x: from + (80 - from) * way, floor: 47 + way * 3 } };
        });
        ready.filter(({ place }) => !place.isInFront).forEach(putRunner);
        withinFrame(layer, [0, 20, 46, 28], (inside) => { // the cases stand in front of those who run behind
          ROOM_CASES.forEach((x) => putThing(inside, 'empty case', [-2, -1, 21, 26], (part) => {
            part.rect(0, 0, 16, 12, P.blue[4]);
            part.rect(1, 1, 5, 10, P.white[4]);
            part.rect(-1, 12, 18, 3, P.wood[3]);
            part.rect(1, 15, 14, 8, P.wood[2]);
          }, x, 24));
        });
        ready.filter(({ place }) => place.isInFront).forEach(putRunner);
      };
    },
  };

  MOVING_PICTURES['trouble-barnaby-bugg'] = bigBug;
}
