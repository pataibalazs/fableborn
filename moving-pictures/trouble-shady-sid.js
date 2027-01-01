// There is a lamp in every street now, and the secret market is gone: five moving versions of LATE_PICTURES['trouble-shady-sid'].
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
  const EVENING_STARS = Array.from({ length: 26 }, (_, i) => { // the places of drawEveningOutside
    const x = Math.floor(noiseAt(i, 3) * WIDE);
    const y = Math.floor(noiseAt(i, 4) * 26);
    return { x, y, isBright: i % 4 === 0, shift: noiseAt(i, 5), rounds: 1 + Math.floor(noiseAt(i, 6) * 2) };
  });
  const twinkleStars = (layer, time, loop) => {
    EVENING_STARS.forEach(({ x, y, isBright, shift, rounds }) => {
      const light = waveOf(time, loop, rounds, shift);
      if (light > 0.75) layer.dot(x, y, isBright ? P.white[1] : P.white[3]);
      if (light < -0.9) layer.dot(x, y, P.blue[1]);
    });
  };
  // ---- the people of the night market
  const NIGHT_CLOTH = ['#0d0a18', '#1f1a33', '#332b4b', '#4d4368', '#6b6088'];
  const drawRobe = (brush, cloth, step) => {
    brush(1, 10, 10, 14, cloth[2]);
    brush(0, 15, 12, 9, cloth[2]);
    brush(1, 11, 2, 12, cloth[3]);
    brush(9, 12, 2, 12, cloth[1]);
    brush(5, 11, 1, 13, cloth[1]);
    if (step > 0) brush(7, 23, 5, 1, P.black[1]); // the tip of a shoe
    if (step < 0) brush(1, 23, 5, 1, P.black[1]);
  };
  const drawHood = (brush, cloth) => {
    brush(1, -2, 10, 12, cloth[2]);
    brush(0, 1, 12, 9, cloth[2]);
    brush(2, -3, 7, 1, cloth[2]);
    brush(1, -1, 2, 9, cloth[3]);
    brush(4, 1, 7, 8, OUTLINE);
    brush(5, 0, 5, 1, OUTLINE);
  };
  // Shady Sid. coat: how far it is open, from 0 to 13. eyes: 0 closed, 1 as usual, 2 wide. look: where the eyes go, -1 to 1.
  const SID = LOOK_TOOLS.figure((brush, { coat = 13, eyes = 1, look = 0, step = 0 }) => {
    const skin = SKIN_TONES.tan;
    drawRobe(brush, NIGHT_CLOTH, step);
    drawHood(brush, NIGHT_CLOTH);
    if (eyes > 0) [5, 8].forEach((x) => brush(x + look, eyes > 1 ? 3 : 4, 2, eyes > 1 ? 2 : 1, P.gold[4]));
    if (coat > 0) {
      brush(3, 11, coat, 11, P.red[1]);
      brush(3, 11, coat, 1, P.red[2]);
      [4, 8, 12].forEach((x, i) => {
        if (x + 3 > 3 + coat) return;
        brush(x + 1, 13, 1, 2, P.gold[2]);
        brush(x, 15, 3, 3, P.gold[3]);
        brush(x + 1, 16, 1, 1, P.white[4]);
        brush(x, 19, 2, 3, [P.green, P.purple, P.blue][i][3]);
      });
      brush(1 + coat, 10, 3, 13, NIGHT_CLOTH[3]);
    }
    brush(3 + coat, 14, 2, 2, skin[3]);
  }, 1);
  SID.id = 'moving-sid';
  // ---- the evening street of the night market
  const drawStreet = (layer) => drawEveningOutside(layer);
  const LANTERN_SHINE = 'rgba(232, 154, 37, .4)';
  // The square lantern of the evening street. strength: 0 is out, 1 is as usual, a bit more is a flicker.
  const putStreetLantern = (layer, x, y, strength = 1, flame = 0) => {
    const radius = Math.round(9 * strength);
    if (radius > 1) fillDisc(layer, x + 2, y + 3, radius, LANTERN_SHINE);
    const isOn = strength > 0.3;
    putThing(layer, `street lantern ${isOn} ${flame}`, [-1, -1, 7, 9], (part) => {
      part.rect(0, 0, 5, 7, isOn ? P.gold[4] : P.black[3]);
      part.rect(-1, -1, 7, 1, P.black[2]);
      part.rect(-1, 7, 7, 1, P.black[2]);
      if (!isOn) return;
      part.rect(2 + flame, 3, 1, 3, P.white[4]);
      part.rect(1, 6, 3, 1, P.gold[3]);
    }, x, y);
  };

  const ROUND = 6;
  const LAMPS = [6, 38, 70];
  const LAMP_Y = 8;
  const MAN = LATE_TOOLS.townsman(0);
  const WOMAN = LATE_TOOLS.townsman(1);
  const CAPTAIN = LATE_LOOKS.lamps;
  const WOMAN_X = 51;
  const CAPTAIN_X = 77;

  const drawPoles = (layer) => LAMPS.forEach((x) => layer.outlined((part) => part.rect(x + 1, 14, 3, 33, P.wood[2])));
  const drawLampStreet = (layer) => {
    drawStreet(layer);
    drawPoles(layer);
  };
  const putLamps = (layer, time, strengths = [1, 1, 1]) => LAMPS.forEach((x, i) => {
    putStreetLantern(layer, x, LAMP_Y, strengths[i], Math.round(waveOf(time, ROUND, 3 + i, i * 0.4) * 0.9));
  });
  // Two people under the lamps, who are not afraid any more, and the captain.
  const putHappyPeople = (layer, time) => {
    const now = time % ROUND;
    const isTalking = isBetween(now, 1.3, 2.3) && waveOf(now, 0.5) > -0.2;
    const isAnswering = isBetween(now, 2.7, 3.6) && waveOf(now, 0.45) > -0.2;
    const isSeeing = isBetween(now, 3.9, 5.2);
    putPerson(layer, MAN, 24, GROUND, { smiling: !isTalking, mouthOpen: isTalking, eyesClosed: isBlink(now, ROUND, [0.9, 4.4]), sink: breathOf(now, ROUND, 2) });
    putPerson(layer, WOMAN, WOMAN_X, GROUND, { smiling: !isAnswering, mouthOpen: isAnswering, isFlipped: isBetween(now, 1.1, 3.8), eyesClosed: isBlink(now, ROUND, [2, 5.3]), sink: breathOf(now, ROUND, 2, 0.35) });
    putPerson(layer, CAPTAIN, CAPTAIN_X, GROUND, { isFlipped: true, smiling: true, headTurned: isSeeing, eyesClosed: isBlink(now, ROUND, [0.4, 3.2]) });
  };

  const lively = {
    intro: 0,
    loop: ROUND,
    make() {
      const scene = drawnOnce(drawLampStreet);
      return (layer, time) => {
        layer.stamp(scene);
        twinkleStars(layer, time, ROUND);
        putLamps(layer, time);
        putHappyPeople(layer, time);
      };
    },
  };

  MOVING_PICTURES['trouble-shady-sid'] = lively;
}
