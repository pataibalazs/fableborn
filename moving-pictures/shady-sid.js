// The night market of Shady Sid, and the business is good: five moving versions of drawNightMarket.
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
  Array.from({ length: 26 }, (_, i) => { // the places of drawEveningOutside
    const x = Math.floor(noiseAt(i, 3) * WIDE);
    const y = Math.floor(noiseAt(i, 4) * 26);
    return { x, y, isBright: i % 4 === 0, shift: noiseAt(i, 5), rounds: 1 + Math.floor(noiseAt(i, 6) * 2) };
  });
  // ---- coins
  const COIN_TURNS = [5, 3, 1, 3]; // how wide it is while it turns
  const putCoin = (layer, x, y, turn = 0) => { // x and y are its corner when it is flat to us, turn counts quarters
    const step = Math.abs(Math.floor(turn)) % 4;
    const wide = COIN_TURNS[step];
    const inset = (5 - wide) / 2;
    putThing(layer, `coin ${step}`, [0, 0, 5, 5], (part) => {
      if (wide === 5) {
        drawPictureCoin(part, 0, 0);
        return;
      }
      part.rect(inset, 0, wide, 5, P.gold[wide === 1 ? 2 : 3]);
      if (wide === 3) part.rect(inset + (step === 1 ? 2 : 0), 1, 1, 3, P.gold[1]);
    }, x, y);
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
  // The one who buys. arm: 0 hangs down, 1 is stretched out, 2 is thrown up.
  const BUYER = LOOK_TOOLS.figure((brush, { arm = 1, look = 0, step = 0, isNight = false }) => {
    const cloth = P.brown;
    const skin = SKIN_TONES.light;
    drawRobe(brush, cloth, step);
    if (arm === 1) {
      brush(9, 14, 5, 2, cloth[3]);
      brush(14, 14, 2, 2, skin[3]);
    }
    drawHood(brush, cloth);
    brush(5, 3, 5, 5, skin[2]);
    if (!isNight) [5, 8].forEach((x) => brush(x + look, 4, 1, 2, OUTLINE));
    if (arm === 2) [-2, 12].forEach((x) => {
      brush(x, 5, 2, 9, cloth[3]);
      brush(x, 3, 2, 2, skin[3]);
    });
  });
  BUYER.id = 'moving-buyer';
  // ---- the lane of the night market, without its people and without the lantern
  const LANE = { walls: 62, far: 2, centerX: 60, horizon: 17 };
  const drawEmptyLane = (layer, { hasStalls = true } = {}) => {
    const { walls, far, centerX, horizon } = LANE;
    const see = cameraAt(centerX, horizon);
    drawEndOfLane(layer, see, { far, walls });
    drawDeepWall(layer, see, { X: -walls, far, ramp: LANE_STONES });
    drawDeepWall(layer, see, { X: walls, far, ramp: LANE_STONES });
    drawCobbles(layer, see, { far, ramp: LANE_GROUND, wide: walls });
    if (hasStalls) {
      drawDeepStall(layer, see, { side: 1, wall: walls, near: 0.75, far: 1.5, cloth: P.green, goods: [P.red, P.gold, P.blue] });
      drawDeepStall(layer, see, { side: -1, wall: walls, near: 0.9, far: 1.7, cloth: P.red, goods: [P.gold, P.green] });
    }
    layer.rect(0, 0, WIDE, TALL, 'rgba(18, 12, 48, .18)');
  };
  // The lantern on the wall. strength: 0 is out, 1 is as usual.
  const putWallLantern = (layer, x, y, strength, flame = 0) => {
    const radius = Math.round(15 * Math.min(1, strength)) + (strength > 1 ? 1 : 0);
    if (strength > 0.1) drawGlow(layer, x, y + 2, radius, '255, 196, 100', 0.1);
    const isOn = strength > 0.3;
    putThing(layer, `lantern ${isOn} ${flame}`, [-7, -4, 9, 8], (part) => {
      part.rect(-7, -4, 7, 1, P.stone[3]);
      part.rect(-1, -4, 1, 3, P.stone[3]);
      part.rect(-1, 0, 3, 4, isOn ? P.gold[4] : P.black[3]);
      if (isOn) part.rect(flame - 1, 3, 1, 1, P.gold[3]);
      part.rect(-1, -1, 3, 1, P.wood[1]);
    }, x, y);
  };
  // A window at the end of the lane: somebody there is awake, or not.
  const putLaneWindow = (layer, x, y, isLit) => {
    if (isLit) return;
    layer.rect(x, y, 2, 2, P.blue[1]);
    layer.rect(x + 3, y, 1, 2, P.blue[1]);
    layer.rect(x, y + 3, 2, 2, P.blue[1]);
    layer.rect(x + 3, y + 3, 1, 2, P.blue[1]);
  };

  const ROUND = 6; // seconds of a quiet round
  const SID_AT = [28, 49];
  const BUYER_AT = [66, 49];
  const PALM_AT = [54, 35]; // the corner of the coin that he holds between his fingers
  const LANTERN_AT = [10, 14];
  const MEDALS = [[27, 41], [31, 41], [35, 41]]; // in the open coat
  const LANE_WINDOWS = [[53, 10], [64, 10]];

  const drawAir = (layer, scene, time, { strength = 1, isAwake = true } = {}) => {
    layer.stamp(scene);
    const [left, right] = LANE_WINDOWS;
    putLaneWindow(layer, ...left, true);
    putLaneWindow(layer, ...right, isAwake);
    const flame = Math.round(waveOf(time, ROUND, 4)); // only the flame moves, its light on the wall is steady
    putWallLantern(layer, ...LANTERN_AT, strength, flame);
  };

  // The coin of the buyer, in his fingers or so many squares above them.
  const putBuyersCoin = (layer, { height = 0, turn = 0, sink = 0 } = {}) => {
    const [x, y] = PALM_AT;
    putCoin(layer, x, y + sink - height, turn);
    if (height < 1) layer.rect(x + 2, y + sink + 4, 2, 1, SKIN_TONES.tan[3]); // his thumb
  };
  // The two of them, a coin in the air, and the things in the coat that shine.
  const drawTrade = (layer, time) => {
    const now = time % ROUND;
    const isBlinking = isBlink(now, ROUND, [1.1, 4.3]);
    const look = Math.round(valueAt(now, [[2.4, 0], [2.6, 1], [3.3, 1], [3.5, 0], [4.9, 0], [5.1, -1], [5.6, -1], [5.8, 0]]));
    putPerson(layer, SID, ...SID_AT, { coat: 13, look, eyes: isBlinking ? 0 : 1, sink: breathOf(now, ROUND, 2) });
    MEDALS.forEach(([x, y], i) => putSpark(layer, x, y, Math.min(2, sparkSize(now, ROUND, 1.6 + i * 0.25))));
    const buyerLook = isBetween(now, 3.9, 4.9) ? 1 : 0;
    const buyerSink = breathOf(now, ROUND, 2, 0.4);
    putPerson(layer, BUYER, ...BUYER_AT, { isFlipped: true, look: buyerLook, sink: buyerSink });
    const tossed = shareOf(now, 0.3, 1.3);
    const height = 12 * 4 * tossed * (1 - tossed);
    putBuyersCoin(layer, { height, turn: tossed * 8, sink: buyerSink });
  };

  const lively = {
    intro: 0,
    loop: ROUND,
    make() {
      const scene = drawnOnce((layer) => drawEmptyLane(layer));
      return (layer, time) => {
        const isAwake = !isBetween(time, 3.2, 5.1);
        drawAir(layer, scene, time, { isAwake });
        drawTrade(layer, time);
      };
    },
  };

  MOVING_PICTURES['shady-sid'] = lively;
}
