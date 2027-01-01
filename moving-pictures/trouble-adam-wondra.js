// The mason has got the stones of the climbing wall: five moving versions of LATE_PICTURES['trouble-adam-wondra'].
{
  const P = PALETTE;
  const { width: WIDE, height: TALL, ground: GROUND } = DEAL_PICTURE;
  // ---- time
  const waveOf = (time, seconds, rounds = 1, shift = 0) => { // from -1 to 1, "rounds" times in "seconds"
    const turns = (time * rounds) / seconds + shift;
    return Math.sin(turns * Math.PI * 2);
  };
  const shareOf = (time, from, to) => clamp((time - from) / (to - from), 0, 1);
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
  // ---- Adam Wondra
  const ADAM = PICTURE_LOOKS['adam-wondra'];
  // One of the blocks of the mason, all of the same size.
  const putCutStone = (layer, x, y, hold) => putThing(layer, `cut stone ${hold}`, [0, 0, 11, 8], (part) => {
    part.rect(0, 0, 11, 8, P.stone[3]);
    part.rect(0, 0, 11, 1, P.stone[4]);
    part.rect(9, 1, 2, 7, P.stone[2]);
    if (hold) part.rect(3, 3, 3, 2, hold);
  }, x, y);
  const drawMeadow = (layer, sky, low) => LATE_TOOLS.drawDay(layer, { sky, low });
  // Some blades of grass that the wind moves.
  const waveGrass = (layer, time, loop, strength = 1) => {
    for (let i = 0; i < 9; i += 1) {
      const x = 3 + i * 11 + Math.floor(noiseAt(i, 71) * 5);
      const lean = Math.round(waveOf(time, loop, 2, -x / 96) * strength);
      layer.rect(x, 40, 1, 2, P.grass[2]);
      layer.rect(x + lean, 39, 1, 1, P.grass[3]);
    }
  };

  const ROUND = 6;
  const MASON = LATE_LOOKS.mason;
  const PILE = [[8, 39, P.red[3]], [20, 39], [32, 39], [14, 31], [26, 31, P.green[3]], [20, 23, P.gold[3]]];
  const MASON_AT = [58, GROUND];
  const ADAM_AT = [84, GROUND];

  const putPile = (layer, stones = PILE) => stones.forEach(([x, y, hold]) => putCutStone(layer, x, y, hold));
  const drawClearDay = (layer) => drawMeadow(layer, P.blue[3], P.blue[4]);
  const putSkyLife = (layer, time) => { // light bands of haze go by where the two blues meet
    for (let i = 0; i < 6; i += 1) {
      const x = i * 32 - 64 + (time / ROUND) * 64;
      layer.rect(x, 21, 15, 1, P.blue[4]);
      layer.rect(x + 3, 20, 8, 1, P.blue[4]);
    }
  };
  const putAtWork = (layer, time) => {
    const now = time % ROUND;
    const isHeaving = isBetween(now, 2.6, 3.2);
    const isTalking = isBetween(now, 0.9, 1.9) && waveOf(now, 0.5) > 0;
    putPerson(layer, MASON, ...MASON_AT, { isFlipped: true, smiling: !isTalking, mouthOpen: isTalking, eyesClosed: isHeaving || isBlink(now, ROUND, [0.5, 4.6]), sink: isHeaving ? 0 : 1 });
    const isLooking = isBetween(now, 3.5, 4.9);
    const sigh = isBetween(now, 1.6, 2.7) ? 1 : 0;
    putPerson(layer, ADAM, ...ADAM_AT, { isFlipped: true, eyesClosed: !isLooking || isBlink(now, ROUND, [4.2]), sink: sigh });
    const drop = shareOf(now, 4.9, 5.5);
    if (drop > 0 && drop < 1) layer.rect(73, 37 + drop * 9, 1, 1, P.white[4]); // a little foam falls from his mug
  };
  const drawWorkplace = (layer, sky, time) => {
    layer.stamp(sky);
    putSkyLife(layer, time);
    waveGrass(layer, time, ROUND);
    putPile(layer);
    const shine = shareOf(time % ROUND, 5, 5.7);
    if (shine > 0 && shine < 1) PILE.forEach(([x, y]) => {
      const at = -10 + shine * 60;
      if (at > x && at < x + 9) layer.rect(at, y, 2, 1, P.white[4]);
    });
    putAtWork(layer, time);
  };

  const lively = {
    intro: 0,
    loop: ROUND,
    make() {
      const sky = drawnOnce(drawClearDay);
      return (layer, time) => drawWorkplace(layer, sky, time);
    },
  };

  MOVING_PICTURES['trouble-adam-wondra'] = lively;
}
