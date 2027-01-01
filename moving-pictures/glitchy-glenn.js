// Evening picture: the house of Glitchy Glenn has loaded only to the half, and so has he.
{
  // ==== small tools for everything that moves ====
  const P = PALETTE;
  const { width: WIDE, height: HIGH } = DEAL_PICTURE;
  const FULL_TURN = Math.PI * 2;

  // A wave between -1 and 1. One round takes "seconds".
  const wave = (time, seconds, shift = 0) => Math.sin(FULL_TURN * (time / seconds + shift));
  const isIn = (time, from, to) => time >= from && time < to;

  const drawn = (draw, wide = WIDE, high = HIGH) => {
    const layer = new PixelLayer(wide, high);
    draw(layer);
    return layer;
  };
  const drawnWithLine = (draw, wide = WIDE, high = HIGH) => drawn((layer) => layer.outlined(draw), wide, high);

  // Eyes are closed for a short time at each of these moments.
  const blinksAt = (time, moments) => moments.some((moment) => isIn(time, moment, moment + 0.14));

  // ==== people ====
  // Somebody who can walk, blink, breathe and hop. Every pose is drawn only once.
  const actorOf = (look) => {
    const known = new Map();
    const partsOf = (pose, isFlipped) => {
      const key = `${JSON.stringify(pose)}${isFlipped}`;
      if (!known.has(key)) {
        const parts = personSprite(look, { ...STANDING, ...pose }, isFlipped, 1);
        known.set(key, parts);
      }
      return known.get(key);
    };
    return (layer, x, floor, { legs = 'stand', isFlipped = false, isBlinking = false, isSmiling = false, isTalking = false, isLookingBack = false, lift = 0, sink = 0, nod = 0 } = {}) => {
      const pose = { legs, eyesClosed: isBlinking, smiling: isSmiling, mouthOpen: isTalking, headTurned: isLookingBack };
      const parts = partsOf(pose, isFlipped);
      const left = x - SPRITE.footX;
      const top = floor - SPRITE.footY - lift;
      layer.stamp(parts.legs, left, top);
      layer.stamp(parts.body, left, top + sink);
      layer.stamp(parts.head, left, top + sink + nod);
    };
  };
  // The chest goes down for a while in every breath. 1 or 0 squares.
  const breathOf = (time, seconds, shift = 0) => (wave(time, seconds, shift) > 0.25 ? 1 : 0);

  // Somebody with both arms somewhere else than hanging down. drawArms(brush) draws them on the grid of the people.
  const withBothArms = (look, drawArms) => ({
    id: look.id,
    isWithoutOutline: true,
    animal: (layer, pose) => {
      const left = SPRITE.footX - 6;
      const top = SPRITE.footY - 24 + bodyDropOf(pose);
      const person = drawCastPerson({ ...look, raised: 'right' }, pose, false);
      person.context.clearRect(left - 1, top + 12, 2, 7); // the other arm
      person.rect(left + 1, top + 13, 1, 5, OUTLINE);
      layer.stamp(person);
      layer.outlined((part) => drawArms((x, y, wide, high, color) => part.rect(left + x, top + y, wide, high, color)));
    },
  });

  // Some of the stars of drawEveningOutside go out and come back.
  const drawTwinkle = (layer, time, seconds, count = 26) => {
    for (let i = 0; i < count; i += 1) {
      if (i % 3 === 1) continue;
      const x = Math.floor(noiseAt(i, 3) * WIDE);
      const y = Math.floor(noiseAt(i, 4) * 26);
      const light = wave(time, seconds / (1 + (i % 3)), noiseAt(i, 9));
      const sky = y < 18 ? P.blue[0] : '#24296b';
      if (light > 0.8) layer.dot(x, y, P.white[3]);
      if (light < -0.75) layer.dot(x, y, sky);
    }
  };

  // The hen Pip. "peck": 0 to 1, how deep her head is. "lift": how high she hops.
  ({ right: drawHen(1), left: drawHen(-1) });

  const HOUSE = { x: 11, floor: 46, half: 30};
  const GLENN_X = 76;
  const GLENN_FLOOR = 50;
  const CYAN = '#3fe0e8';
  const MAGENTA = '#e83fc0';
  const LINES = { edge: '#c9ffff', line: '#2f8fa8', fill: '#142a4d', bright: '#5fd0e0' };

  // ==== the house, whole and as a drawing of lines ====
  const wholeHouse = drawnWithLine((part) => drawGlennsHouse(part, HOUSE.x, HOUSE.floor));
  const filledSquares = (layer) => {
    const { data } = layer.context.getImageData(0, 0, layer.width, layer.height);
    return (x, y) => x >= 0 && y >= 0 && x < layer.width && y < layer.height && data[(y * layer.width + x) * 4 + 3] > 0;
  };
  const asLines = (source) => {
    const isFilled = filledSquares(source);
    return drawn((layer) => {
      for (let y = 0; y < source.height; y += 1) {
        for (let x = 0; x < source.width; x += 1) {
          if (!isFilled(x, y)) continue;
          const isEdge = !isFilled(x + 1, y) || !isFilled(x - 1, y) || !isFilled(x, y - 1) || !isFilled(x, y + 1);
          const isLine = (x - HOUSE.half) % 6 === 0 || y % 6 === 0;
          const inner = isLine ? LINES.line : LINES.fill;
          layer.dot(x, y, isEdge ? LINES.edge : inner);
        }
      }
    }, source.width, source.height);
  };
  const lineHouse = asLines(wholeHouse);
  // A part of a picture, in its own place.
  const putPart = (layer, source, x, y, wide, high) => {
    if (wide <= 0 || high <= 0) return;
    layer.context.drawImage(source.canvas, x, y, wide, high, x, y, wide, high);
  };
  const brightHouse = drawn((layer) => {
    layer.stamp(wholeHouse);
    layer.context.globalCompositeOperation = 'source-in';
    layer.rect(0, 0, WIDE, HIGH, LINES.bright);
  });
  const CELLS = []; // the cells between the lines on the right
  for (let row = 1; row < 8; row += 1) {
    for (let column = 0; column < 4; column += 1) CELLS.push([HOUSE.half + column * 6, row * 6]);
  }
  // Now and then a cell tries to load: it lights up, shows its piece of the house, and is lost again.
  const drawCells = (layer, time, seconds, tries = 7) => {
    for (let i = 0; i < tries; i += 1) {
      const own = (time / seconds + i / tries) % 1;
      const share = own / 0.2;
      if (share >= 1) continue;
      const [x, y] = CELLS[Math.floor(noiseAt(i, 21) * CELLS.length)];
      if (share < 0.15 || share > 0.85) {
        putPart(layer, brightHouse, x + 1, y + 1, 5, 5);
      } else putPart(layer, wholeHouse, x + 1, y + 1, 5, 5);
    }
  };
  const halfHouse = drawn((layer) => {
    putPart(layer, wholeHouse, 0, 0, HOUSE.half, HIGH);
    putPart(layer, lineHouse, HOUSE.half, 0, WIDE - HOUSE.half, HIGH);
  });
  const drawEdgeLine = (layer, x, time, strength = 1) => { // the white line where loading has stopped
    layer.rect(x, 6, 1, 41, P.white[4]);
    const pulse = wave(time, 3) * 0.5 + 0.5;
    drawGlow(layer, x + 1, 26, 8 + Math.round(pulse * 2), '79, 224, 224', 0.1 * strength);
    const run = (time / 3) % 1;
    layer.rect(x - 1, 6 + Math.round(run * 38), 3, 3, LINES.edge);
  };
  const drawWarmWindow = (layer, time) => { // a candle behind the left window
    const light = wave(time, 1.5) + wave(time, 1, 0.3);
    if (light > 0.9) layer.rect(16, 25, 2, 3, P.white[4]);
    if (light < -1.1) layer.rect(16, 25, 6, 1, P.gold[3]);
  };

  // ==== Glenn: a plain villager whose picture is cut into strips ====
  const VILLAGER = { hair: 'brown', top: 'green', legs: 'brown', id: 'moving-glenn' };
  const VILLAGER_UP = withBothArms({ ...VILLAGER, id: 'moving-glenn-up' }, (brush) => {
    brush(10, 9, 3, 4, P.green[2]);
    brush(12, 5, 2, 5, P.green[2]);
    brush(12, 3, 2, 2, P.skin[3]);
    brush(-1, 9, 3, 4, P.green[3]);
    brush(-2, 5, 2, 5, P.green[3]);
    brush(-2, 3, 2, 2, P.skin[4]);
  });
  const glennActors = { down: actorOf(VILLAGER), up: actorOf(VILLAGER_UP) };
  const STRIPS = [[-6, 36, 0], [30, 3, 5], [33, 5, 0], [38, 2, -6], [40, 4, 0], [44, 3, 4], [47, 9, 0]]; // [y, height, shift]
  const glennWhole = new PixelLayer(SPRITE.width, SPRITE.height + 6);
  // broken: 1 as today, 0 whole. jitter: further squares for every second strip
  const putGlenn = (layer, x, floor, { arms = 'down', broken = 1, jitter = 0, lift = 0, hasDashes = true, ...pose } = {}) => {
    glennWhole.clear();
    glennActors[arms](glennWhole, SPRITE.footX, SPRITE.footY + 6, pose);
    const left = x - SPRITE.footX;
    const top = floor - SPRITE.footY - lift;
    STRIPS.forEach(([y, high, shift], index) => {
      const more = shift === 0 ? 0 : jitter * (index % 2 ? 1 : -1);
      const moved = Math.round(shift * broken + more);
      layer.context.drawImage(glennWhole.canvas, 0, y + 6, SPRITE.width, high, left + moved, top + y, SPRITE.width, high);
    });
    if (broken < 0.5 || !hasDashes) return;
    const dashes = [[12, 31, 5, CYAN], [34, 39, 4, MAGENTA], [14, 45, 4, CYAN]];
    dashes.forEach(([dashX, dashY, long, color], index) => layer.rect(left + dashX + jitter * (index % 2 ? 2 : -2), top + dashY, long, 1, color));
  };
  // Mostly he is still; three times in a round his strips jump.
  const jitterAt = (own) => {
    if (isIn(own, 1.9, 2)) return 2;
    if (isIn(own, 2, 2.12)) return -1;
    return isIn(own, 4.5, 4.62) ? 1 : 0;
  };
  const calmGlenn = (time, loop) => {
    const own = time % loop;
    return { jitter: jitterAt(own), isBlinking: blinksAt(own, [0.8, 3.1, 5.2]), sink: breathOf(time, loop / 2), isFlipped: isIn(own, 2.9, 4.5) };
  };
  const makeEvening = () => drawn((layer) => drawEveningOutside(layer));

  // 1 ==== the picture of today is alive ====
  const alive = {
    intro: 0,
    loop: 6,
    make() {
      const evening = makeEvening();
      return (layer, time) => {
        layer.stamp(evening);
        drawTwinkle(layer, time, 6);
        layer.stamp(halfHouse);
        drawWarmWindow(layer, time);
        drawCells(layer, time, 6);
        drawEdgeLine(layer, HOUSE.half, time);
        putGlenn(layer, GLENN_X, GLENN_FLOOR, calmGlenn(time, 6));
      };
    },
  };

  MOVING_PICTURES['glitchy-glenn'] = alive;
}
