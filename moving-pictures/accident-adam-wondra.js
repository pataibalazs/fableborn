// A storm has broken the climbing wall of Adam Wondra: five moving versions of LATE_PICTURES['accident-adam-wondra'].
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
  const putPuff = (layer, x, y, radius, strength, color = P.white[2]) => {
    if (strength <= 0 || radius < 0) return;
    withStrength(layer, strength, () => fillDisc(layer, Math.round(x), Math.round(y), Math.round(radius), color));
  };
  // ---- Adam Wondra
  const ADAM = PICTURE_LOOKS['adam-wondra'];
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
  const STORM = [P.stone[1], P.stone[2]];
  const LIT_STORM = [P.stone[2], P.stone[3]];
  const FLASH_AT = 2.2; // once in a round, and only for a moment
  const HOLDS = [[10, 40, P.red[3]], [20, 36, P.green[3]], [12, 28, P.gold[3]], [26, 42, P.blue[3]], [9, 21, P.purple[4]]];
  const RUBBLE = [[44, 40, 9, 7], [54, 43, 6, 4], [38, 43, 6, 4]];
  const ADAM_AT = [76, GROUND];
  const BOLT = [[0, 0, 5, 4], [-2, 4, 5, 4], [-4, 8, 8, 3], [-1, 11, 4, 4], [-3, 15, 4, 4], [-4, 19, 2, 4]];

  const putBolt = (layer, x, y, thin = 0, color = P.gold[4]) => BOLT.forEach(([right, down, wide, tall]) => {
    layer.rect(x + right + thin, y + down, Math.max(1, wide - thin * 2), tall, color);
  });
  const drawStump = (layer) => {
    layer.outlined((part) => { // what is left of the wall
      for (let row = 0; row < 30; row += 1) {
        const wide = 34 - Math.floor(row * 0.8) - (row % 5 === 0 ? 3 : 0);
        part.rect(6, 46 - row, wide, 1, row % 7 === 0 ? P.stone[2] : P.stone[3]);
      }
    });
    HOLDS.forEach(([x, y, color]) => layer.rect(x, y, 3, 2, color));
  };
  const putRubble = (layer, [x, y, wide, tall]) => putThing(layer, `rubble ${wide}`, [0, 0, wide, tall], (part) => {
    part.rect(0, 0, wide, tall, P.stone[3]);
    part.rect(0, 0, wide, 1, P.stone[4]);
  }, x, y);
  // The lower edge of the dark clouds goes by.
  const putClouds = (layer, time, [dark, low] = STORM) => {
    for (let x = 0; x < WIDE; x += 1) {
      const edge = waveOf(x / WIDE + time / ROUND, 1, 2) * 1.6 + waveOf(x / WIDE - time / ROUND, 1, 3, 0.3) * 1.2;
      const down = Math.round(edge);
      if (down > 0) layer.rect(x, 22, 1, down, dark);
      if (down < 0) layer.rect(x, 22 + down, 1, -down, low);
    }
  };
  const putCrumbs = (layer, time, begins) => begins.forEach((begin, i) => { // small stones roll down the slope
    const share = shareOf(time % ROUND, begin, begin + 1.1);
    if (share <= 0 || share >= 1) return;
    const x = 22 + i * 6 + share * (20 - i * 3);
    const slope = 46 - (40 - Math.min(40, x)) / 0.8;
    const hop = Math.abs(Math.sin(share * Math.PI * 4)) * 2;
    layer.rect(x, Math.min(46, slope - 2) - hop, 2, 2, P.stone[4]);
  });
  const sadAdam = (layer, time) => {
    const now = time % ROUND;
    const isLooking = isBetween(now, 2.4, 3.9);
    const sigh = isBetween(now, 4.2, 5.2) ? 1 : 0;
    const isShaking = isBetween(now, FLASH_AT, FLASH_AT + 0.5);
    const lean = isShaking ? Math.round(waveOf(now, 0.16) * 0.7) : 0;
    putPerson(layer, ADAM, ...ADAM_AT, { isFlipped: true, eyesClosed: !isLooking, sink: sigh, lean });
  };
  const drawAftermath = (layer, { sky, litSky, stump }, time) => {
    const now = time % ROUND;
    const isFlash = isBetween(now, FLASH_AT, FLASH_AT + 0.2); // the clouds light up with the lightning
    layer.stamp(isFlash ? litSky : sky);
    putClouds(layer, now, isFlash ? LIT_STORM : STORM);
    waveGrass(layer, now, ROUND, 2);
    if (isFlash) putBolt(layer, 27, 0, now < FLASH_AT + 0.14 ? 0 : 1);
    layer.stamp(stump);
    RUBBLE.forEach((stone) => putRubble(layer, stone));
    putCrumbs(layer, now, [1.1, 3.2]);
    const smoke = shareOf(now, FLASH_AT + 0.15, FLASH_AT + 2.2);
    if (smoke > 0 && smoke < 1) putPuff(layer, 24 + smoke * 4, 20 - smoke * 9, 1 + smoke * 2, (1 - smoke) * 0.5, P.stone[4]);
    sadAdam(layer, now);
  };
  const makeScene = () => ({ sky: drawnOnce((layer) => drawMeadow(layer, ...STORM)), litSky: drawnOnce((layer) => drawMeadow(layer, ...LIT_STORM)), stump: drawnOnce(drawStump) });

  const lively = {
    intro: 0,
    loop: ROUND,
    make() {
      const scene = makeScene();
      return (layer, time) => drawAftermath(layer, scene, time);
    },
  };

  MOVING_PICTURES['accident-adam-wondra'] = lively;
}
