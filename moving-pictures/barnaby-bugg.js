// The beetle museum of Gubert is full of children: five moving versions of drawBeetleMuseum.
{
  const P = PALETTE;
  const { width: WIDE, height: TALL} = DEAL_PICTURE;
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
  // The value of the first rule that is true: rules are [isTrue, value].
  const firstOf = (rules, otherwise) => {
    const rule = rules.find(([isTrue]) => isTrue);
    return rule ? rule[1] : otherwise;
  };
  // ---- the museum of the beetles
  const CASES = [
    { x: 4, light: '#ffe9b0', beetles: ['green', 'red', 'blue', 'purple', 'orange', 'gold'] },
    { x: 35, light: '#c9f0ff', beetles: ['purple', 'orange', 'gold', 'teal', 'green', 'red'] },
    { x: 66, light: '#e8d2ff', beetles: ['teal', 'green', 'red', 'blue', 'purple', 'orange'] },
  ];
  // Every beetle of the three cabinets: its colour, its place and its horns.
  const BEETLES = CASES.flatMap(({ x, beetles }, place) => beetles.map((color, i) => {
    const column = i % 2;
    const shelf = Math.floor(i / 2);
    return { color, place, column, shelf, index: place * 6 + i, x: x + 7 + column * 11, y: 10 + shelf * 12, hasOneHorn: (shelf + column) % 2 === 1 };
  }));
  // A beetle from above. step: 0 or 1, feelers: -1 to 1, arms: which front legs are up ('', 'left', 'right', 'both').
  const putBeetle = (layer, x, y, color, { hasOneHorn = false, step = 0, feelers = 0, arms = '' } = {}) => {
    const ramp = P[color];
    putThing(layer, `beetle ${color} ${hasOneHorn} ${step} ${feelers} ${arms}`, [-6, -7, 13, 13], (part) => {
      part.rect(-2, -1, 5, 5, ramp[2]);
      part.rect(-1, 4, 3, 1, ramp[2]);
      part.rect(-2, -1, 2, 3, ramp[3]);
      part.dot(-1, -1, ramp[4]);
      part.rect(2, 0, 1, 4, ramp[1]);
      part.rect(-1, -3, 3, 2, P.black[1]);
    }, x, y);
    const left = Math.round(x);
    const top = Math.round(y);
    layer.rect(left, top, 1, 4, ramp[0]);
    const isUp = (side) => arms === 'both' || arms === side;
    [[-4, 'left'], [4, 'right']].forEach(([right, side], i) => {
      const way = i ? 1 : -1;
      if (isUp(side)) {
        layer.dot(left + right, top - 1, OUTLINE);
        layer.dot(left + right + way, top - 2, OUTLINE);
        layer.dot(left + right + way, top - 3, OUTLINE);
      } else layer.dot(left + right, top + (step === 1 && i === 0 ? 1 : 0), OUTLINE);
      layer.dot(left + right, top + 3 + (step && i === 1 ? 1 : 0), OUTLINE);
    });
    if (hasOneHorn) {
      layer.dot(left, top - 5, OUTLINE);
      layer.dot(left + feelers, top - 6, OUTLINE);
    } else [-2, -1, 1, 2].forEach((right) => layer.dot(left + right + (Math.abs(right) === 2 ? feelers : 0), top - 5, OUTLINE));
    if (color === 'red') [[-1, 1], [1, 1], [-1, 3], [1, 3]].forEach(([right, down]) => layer.dot(left + right, top + down, P.black[1]));
  };
  const putGlass = (layer, x, shift = 0) => { // light on the glass of a cabinet
    for (let i = 0; i < 9; i += 1) {
      layer.dot(x + 4 + i, 36 - i, 'rgba(255, 255, 255, .45)');
      if (i < 5) layer.dot(x + 7 + i, 36 - i, 'rgba(255, 255, 255, .3)');
    }
    if (shift <= 0 || shift >= 1) return;
    withinFrame(layer, [x + 2, 4, 22, 35], (inside) => { // a wide shine goes by
      const from = -30 + shift * 62;
      for (let row = 0; row < 35; row += 1) inside.rect(from + 30 - row * 0.8 - 6, row + 4 - 4, 4, 1, 'rgba(255, 255, 255, .28)');
    });
  };
  const drawDarkMuseum = (layer) => {
    layer.rect(0, 0, WIDE, TALL, '#17142e');
    layer.rect(0, 42, WIDE, 10, '#231d3e');
  };
  // A child from behind. arms: '', 'left', 'right', 'both' are up; lean and lift in squares.
  const putChild = (layer, { hair, top }, x, floor, { arms = '', lean = 0, lift = 0, sink = 0, legs = 0 } = {}) => {
    const hairRamp = P[hair];
    const topRamp = P[top];
    const isUp = (side) => arms === 'both' || arms === side;
    putThing(layer, `child ${hair} ${top} ${arms} ${lean} ${sink} ${legs}`, [-11, -29, 23, 29], (part) => {
      const crown = -24 + sink;
      const head = lean * 2;
      part.rect(-5 + head, crown + 5, 10, 3, P.skin[3]);
      part.rect(-4 + head, crown + 1, 8, 9, hairRamp[2]);
      part.rect(-3 + head, crown, 6, 1, hairRamp[3]);
      part.rect(-3 + head, crown + 1, 3, 3, hairRamp[3]);
      part.rect(-2 + lean, crown + 10, 4, 1, P.skin[2]);
      part.rect(-4 + lean, crown + 11, 8, 8 - sink, topRamp[2]);
      part.rect(-4 + lean, crown + 11, 3, 8 - sink, topRamp[3]);
      if (isUp('left')) {
        part.rect(-7 + lean, crown + 4, 2, 9, topRamp[3]);
        part.rect(-7 + lean, crown + 2, 2, 2, P.skin[3]);
      } else {
        part.rect(-6 + lean, crown + 12, 2, 6, topRamp[3]);
        part.rect(-6 + lean, crown + 18, 2, 1, P.skin[3]);
      }
      if (isUp('right')) {
        part.rect(5 + lean, crown + 4, 2, 9, topRamp[1]);
        part.rect(5 + lean, crown + 2, 2, 2, P.skin[3]);
      } else {
        part.rect(4 + lean, crown + 12, 2, 6, topRamp[1]);
        part.rect(4 + lean, crown + 18, 2, 1, P.skin[2]);
      }
      const leftTall = legs === 1 ? 3 : 5;
      const rightTall = legs === 2 ? 3 : 5;
      part.rect(-4, -5, 3, leftTall - 1, P.brown[2]);
      part.rect(1, -5, 3, rightTall - 1, P.brown[1]);
      part.rect(-4, leftTall - 6, 3, 1, P.black[2]);
      part.rect(1, rightTall - 6, 3, 1, P.black[2]);
    }, x, floor - lift);
  };

  const ROUND = 6;
  const GUBERT_AT = [82, 50];
  const BOY = { hair: 'brown', top: 'blue' };
  const BOY_AT = [48, 51];

  const makeMuseum = () => drawnOnce((layer) => {
    drawDarkMuseum(layer);
    CASES.forEach(({ x, light }) => drawLitCabinet(layer, x, light, []));
  });
  // When a beetle moves its legs, and when its feelers.
  const liveliness = ({ index }, time) => {
    const begin = noiseAt(index, 41) * (ROUND - 1);
    const isWalking = isBetween(time, begin, begin + 0.8);
    const step = isWalking && waveOf(time, 0.32) > 0 ? 1 : 0;
    const feelTime = noiseAt(index, 42) * (ROUND - 0.9);
    const isFeeling = isBetween(time, feelTime, feelTime + 0.8);
    const feelers = isFeeling ? Math.round(waveOf(time, 0.4)) : 0;
    return { step, feelers };
  };
  const putBeetles = (layer, time) => BEETLES.forEach((beetle) => {
    const { x, y, color, hasOneHorn } = beetle;
    putBeetle(layer, x, y, color, { hasOneHorn, ...liveliness(beetle, time) });
  });
  const putShines = (layer, time) => CASES.forEach(({ x }, i) => putGlass(layer, x, shareOf(time, 0.8 + i * 1.7, 1.9 + i * 1.7)));
  const putGubert = (layer, look, time, more = {}) => {
    const isTalking = isBetween(time, 2.7, 3.7) && waveOf(time, 0.5) > 0;
    putPerson(layer, look, ...GUBERT_AT, { isFlipped: true, smiling: !isTalking, mouthOpen: isTalking, eyesClosed: isBlink(time, ROUND, [0.9, 4.4]), sink: breathOf(time, ROUND, 2), ...more });
  };
  const drawOpenMuseum = (layer, museum, look, time) => {
    const now = time % ROUND;
    layer.stamp(museum);
    putBeetles(layer, now);
    putShines(layer, now);
    putGubert(layer, look, now);
    const isPointing = isBetween(now, 1.5, 2.9);
    const isOnToes = isBetween(now, 4.2, 5.4);
    const lean = firstOf([[isBetween(now, 0.4, 1.3), -1], [isBetween(now, 3.2, 4), 1]], 0);
    putChild(layer, BOY, ...BOY_AT, { arms: isPointing ? 'right' : '', lean, lift: isOnToes ? 1 : 0 });
  };

  const lively = {
    intro: 0,
    loop: ROUND,
    make({ look }) {
      const museum = makeMuseum();
      return (layer, time) => drawOpenMuseum(layer, museum, look, time);
    },
  };

  MOVING_PICTURES['barnaby-bugg'] = lively;
}
