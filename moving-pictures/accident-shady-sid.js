// The night watch has found the market of Shady Sid: five moving versions of LATE_PICTURES['accident-shady-sid'].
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
  const GUARD_LOOK = { hair: 'brown', top: 'red', legs: 'stone', hat: 'helmet', item: 'spear' };
  const GUARDS = [
    { look: { ...GUARD_LOOK, id: 'moving-guard-1' }, x: 60 },
    { look: { ...GUARD_LOOK, hair: 'black', id: 'moving-guard-2' }, x: 82 },
  ];
  const COINS = [[34, 42], [40, 43], [29, 43]];
  const LANTERN = [63, 3]; // it hangs on a pole that they have put into the ground
  const POLE_X = 71;
  const STALL_X = 8;

  // The stall, from its left post on.
  const drawStall = (part) => {
    part.rect(0, 34, 24, 3, P.wood[3]);
    part.rect(2, 37, 20, 10, P.wood[1]);
    [0, 22].forEach((left) => part.rect(left, 20, 2, 14, P.wood[2]));
    for (let i = 0; i < 6; i += 1) part.rect(-2 + i * 5, 16, 5, 6, i % 2 === 0 ? P.purple[2] : P.purple[1]);
  };
  const putStall = (layer, x, y) => putThing(layer, 'stall', [-2, 16, 30, 31], drawStall, x, y); // it stands completely still

  const putLanternPole = (layer, x = POLE_X, lift = 0) => putThing(layer, 'lantern pole', [-6, 0, 9, 47], (part) => {
    part.rect(0, 0, 2, 47, P.wood[2]);
    part.rect(0, 1, 1, 46, P.wood[3]);
    part.rect(-6, 1, 6, 1, P.stone[3]); // the hook
  }, x, -lift);
  const putSwingingLantern = (layer, time) => {
    const swing = Math.round(waveOf(time, ROUND, 2) * 1.2);
    putStreetLantern(layer, LANTERN[0] + swing, LANTERN[1], 1, Math.round(waveOf(time, ROUND, 4) * 0.8));
    putLanternPole(layer);
  };
  const putLostCoins = (layer, time) => COINS.forEach(([x, y], i) => {
    putCoin(layer, x, y);
    putSpark(layer, x + 1, y + 1, Math.min(2, sparkSize(time, ROUND, 1 + i * 1.7)));
  });
  // They look around. Their bodies do not breathe, because the spears stand on the ground.
  const putGuards = (layer, time) => {
    const [first, second] = GUARDS;
    const isLookingBack = isBetween(time % ROUND, 2.2, 3.4);
    const isBendingDown = isBetween(time % ROUND, 4, 5);
    putPerson(layer, first.look, first.x, GROUND, { isFlipped: true, headTurned: isLookingBack, eyesClosed: isBlink(time, ROUND, [0.8, 3, 5.4]) });
    putPerson(layer, second.look, second.x, GROUND, { isFlipped: true, eyesClosed: isBlink(time, ROUND, [1.9, 4.8]), nod: isBendingDown ? 1 : 0 });
  };
  const drawAfterwards = (layer, scene, time) => {
    layer.stamp(scene);
    twinkleStars(layer, time, ROUND);
    putStall(layer, STALL_X, 0);
    putSwingingLantern(layer, time);
    putLostCoins(layer, time);
    putGuards(layer, time);
  };

  const lively = {
    intro: 0,
    loop: ROUND,
    make() {
      const scene = drawnOnce(drawStreet);
      return (layer, time) => drawAfterwards(layer, scene, time);
    },
  };

  MOVING_PICTURES['accident-shady-sid'] = lively;
}
