// Evening picture: Madame Dusa has looked at three townspeople, and now they are made of gold.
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

  // Eyes are closed for a short time at each of these moments.
  const blinksAt = (time, moments) => moments.some((moment) => isIn(time, moment, moment + 0.14));
  // The chest goes down for a while in every breath. 1 or 0 squares.
  const breathOf = (time, seconds, shift = 0) => (wave(time, seconds, shift) > 0.25 ? 1 : 0);

  // A small star of light that opens and closes.
  const drawGlint = (layer, x, y, share, color = P.white[4]) => {
    if (share <= 0 || share >= 1) return;
    const size = Math.round(Math.sin(share * Math.PI) * 2);
    layer.dot(x, y, color);
    if (size < 1) return;
    layer.rect(x - 1, y, 3, 1, color);
    layer.rect(x, y - 1, 1, 3, color);
    if (size < 2) return;
    layer.dot(x - 2, y, color);
    layer.dot(x + 2, y, color);
  };
  // Each place shines once in a round of "seconds", one after the other.
  const drawGlints = (layer, time, places, seconds) => {
    places.forEach(([x, y], index) => {
      const own = (time / seconds + index * 0.382) % 1;
      drawGlint(layer, x, y, own / 0.12);
    });
  };

  // ==== the room ====
  const STANDS = [44, 62, 81];
  const MEN = [TOWNSPEOPLE[0], TOWNSPEOPLE[1], SCRATCHING_MAN];
  const STATUE_FLOOR = 43;
  const DUSA_X = 19;
  const DUSA_FLOOR = 48;
  const makeRoom = () => drawn((layer) => {
    drawEveningRoom(layer, P.purple);
    STANDS.forEach((x) => drawStand(layer, x, 46, P.wood));
  });
  const figureOf = (look) => standingFigure(look, { isFlipped: true });
  const putSprite = (layer, sprite, x, floor) => layer.stamp(sprite, x - SPRITE.footX, floor - SPRITE.footY);
  const SHINES = [[37, 22], [68, 32], [91, 26], [48, 36], [57, 24], [83, 38]];
  // A band of light runs over a statue. share: 0 to 1
  const makeShiny = (statue) => [0, 1, 2, 3, 4, 5, 6].map((step) => {
    const copy = drawn((layer) => layer.stamp(statue), SPRITE.width, SPRITE.height);
    const { context } = copy;
    context.globalCompositeOperation = 'source-atop';
    for (let y = 0; y < SPRITE.height; y += 1) copy.rect(14 + step * 5 - Math.floor(y / 3) + 8, y, 3, 1, P.gold[4]);
    const outline = drawn((layer) => layer.stamp(statue), SPRITE.width, SPRITE.height);
    const { data } = outline.context.getImageData(0, 0, SPRITE.width, SPRITE.height);
    for (let y = 0; y < SPRITE.height; y += 1) {
      for (let x = 0; x < SPRITE.width; x += 1) {
        const place = (y * SPRITE.width + x) * 4;
        const isDark = data[place + 3] > 0 && data[place] < 60;
        if (isDark) copy.dot(x, y, OUTLINE);
      }
    }
    return copy;
  });
  const makeStatues = () => MEN.map((look) => {
    const plain = asGoldenStatue(figureOf(look));
    return { plain, shiny: makeShiny(plain) };
  });
  const putStatue = (layer, { plain, shiny }, x, share = 0) => {
    const isShining = share > 0 && share < 1;
    putSprite(layer, isShining ? shiny[Math.floor(share * 7)] : plain, x, STATUE_FLOOR);
  };
  const putStatues = (layer, statues, time, seconds) => statues.forEach((statue, index) => {
    const own = (time / seconds + 1 - index * 0.12) % 1;
    putStatue(layer, statue, STANDS[index], own / 0.1);
  });

  // ==== Madame Dusa with snakes that can move. Her grid: x 0-11 is the body, y 0 the top of the head, y 24 the floor ====
  const BOX = { wide: 84, high: 80, left: 36, top: 44 };
  const SNAKES = [
    { looks: -1, hasTongue: true, usual: [[1, 0], [-3, 2], [-4, 6], [-7, 8]], up: [[1, 0], [-3, -2], [-5, -6], [-9, -9]] },
    { looks: 1, hasTongue: true, usual: [[9, 0], [13, 1], [14, 3], [17, 2]], up: [[9, 0], [13, -2], [15, -6], [18, -9]] },
    { looks: -1, hasTongue: false, usual: [[2, -1], [-1, 4], [-1, 11], [-4, 15], [-7, 15]], up: [[2, -1], [1, -4], [0, -8], [-1, -12], [-3, -15]] },
    { looks: 1, hasTongue: false, usual: [[9, -1], [10, 4], [10, 7], [13, 9]], up: [[9, -1], [9, -6], [9, -11], [12, -15]] },
  ];
  const brushOn = (layer) => (x, y, wide, high, color) => layer.rect(BOX.left + x, BOX.top + y, wide, high, color);
  const wayAlong = (points) => {
    const squares = [];
    points.slice(1).forEach(([toX, toY], index) => {
      const [fromX, fromY] = points[index];
      const steps = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY));
      for (let step = 0; step < steps; step += 1) {
        const x = Math.round(fromX + ((toX - fromX) * step) / steps);
        const y = Math.round(fromY + ((toY - fromY) * step) / steps);
        squares.push([x, y]);
      }
    });
    return [...squares, points.at(-1)];
  };
  // golden: 0 to 1, how much of it has turned to gold, from its head on. tongue: how far it is out
  const drawSnake = (layer, points, { looks, tongue, golden, isBlinking }) => {
    const squares = wayAlong(points);
    const [endX, endY] = points.at(-1);
    const from = looks > 0 ? endX - 1 : endX - 2;
    const isGoldFrom = squares.length * (1 - golden);
    layer.outlined((part) => {
      const brush = brushOn(part);
      squares.forEach(([x, y], index) => {
        const isRing = index % 4 === 3;
        const ramp = index >= isGoldFrom && golden > 0 ? [P.gold[2], P.gold[3], P.gold[4]] : [P.blue[2], P.blue[3], P.gold[3]];
        brush(x, y, 2, 2, isRing ? ramp[2] : ramp[0]);
        if (!isRing) brush(x, y, 1, 1, ramp[1]);
      });
      const head = golden > 0 ? [P.gold[2], P.gold[3], P.gold[4]] : [P.blue[2], P.blue[3], P.blue[4]];
      brush(from, endY - 1, 5, 3, head[1]);
      brush(from + (looks > 0 ? 0 : 1), endY - 2, 4, 1, head[1]);
      brush(from, endY + 1, 5, 1, head[0]);
      brush(from + 1, endY - 2, 2, 1, head[2]);
    });
    const bare = brushOn(layer);
    const eye = looks > 0 ? from + 3 : from + 1;
    if (!isBlinking) bare(eye, endY - 1, 1, 1, OUTLINE);
    if (tongue > 0) bare(looks > 0 ? from + 5 : from - tongue, endY, tongue, 1, P.red[3]);
  };
  const DUSA_SKIN = SKIN_TONES.tan;
  const DUSA_ARMS = {
    down: (part, x) => {
      part(x, 11, 2, 7, DUSA_SKIN[3]);
      part(x + 1, 12, 1, 6, DUSA_SKIN[2]);
    },
    wide: (part, x) => { // both arms to the sides and up
      const isLeft = x < 5;
      part(isLeft ? -2 : 9, 11, 5, 2, DUSA_SKIN[3]);
      part(isLeft ? -4 : 12, 7, 2, 5, DUSA_SKIN[3]);
      part(isLeft ? -3 : 13, 8, 1, 4, DUSA_SKIN[2]);
    },
    front: (part, x) => { // both hands hold something before her
      const isLeft = x < 5;
      part(isLeft ? 1 : 9, 11, 2, 4, DUSA_SKIN[3]);
      part(isLeft ? 2 : 9, 14, isLeft ? 9 : 5, 2, DUSA_SKIN[3]);
    },
    candle: (part, x) => {
      if (x < 5) {
        DUSA_ARMS.down(part, x);
        return;
      }
      part(9, 11, 4, 2, DUSA_SKIN[3]);
      part(12, 9, 2, 3, DUSA_SKIN[3]);
    },
  };
  const drawDress = (layer, arms) => {
    const cloth = P.white;
    layer.outlined((part) => {
      const brush = brushOn(part);
      brush(5, 9, 2, 2, DUSA_SKIN[2]);
      brush(3, 10, 6, 2, DUSA_SKIN[3]);
      brush(3, 11, 6, 5, cloth[3]);
      brush(7, 11, 2, 5, cloth[2]);
      for (let y = 16; y < 24; y += 1) {
        const spread = Math.round(((y - 15) / 8) * 3);
        const from = 3 - spread;
        const wide = 6 + spread * 2;
        brush(from, y, wide, 1, cloth[3]);
        brush(from + 1, y, 1, 1, cloth[4]);
        brush(from + wide - 3, y, 3, 1, cloth[2]);
      }
      [18, 20, 22].forEach((y) => brush(5, y, 1, 2, cloth[2]));
      brush(3, 15, 6, 1, P.gold[3]);
    });
    [1, 9].forEach((x) => layer.outlined((part) => DUSA_ARMS[arms](brushOn(part), x)));
  };
  const drawFace = (layer, { eyes, mouth }) => {
    const { headOf, dots } = LOOK_TOOLS;
    layer.outlined((part) => {
      const brush = brushOn(part);
      const pose = { ...STANDING, eyesClosed: eyes === 'closed', smiling: mouth === 'smile', mouthOpen: mouth === 'open' };
      headOf(brush, pose, { skin: DUSA_SKIN, lips: P.red[2], lashes: true, chin: 4 });
      dots(brush, [[4, 6], [9, 6]], P.pink[2]);
      if (eyes === 'gold') [5, 8].forEach((x) => brush(x, 4, 1, 2, P.gold[4]));
      if (eyes === 'wide') {
        [4, 8].forEach((x) => brush(x, 3, 2, 3, P.white[4]));
        [5, 8].forEach((x) => brush(x, 4, 1, 1, OUTLINE));
      }
    });
  };
  const drawTopOfHair = (layer) => {
    layer.outlined((part) => {
      const brush = brushOn(part);
      brush(1, -2, 10, 3, P.blue[2]);
      brush(2, -3, 8, 1, P.blue[3]);
      brush(1, 0, 2, 4, P.blue[2]);
      brush(9, 0, 2, 2, P.blue[2]);
    });
    const bare = brushOn(layer);
    [[3, -3], [2, -1], [1, 1], [8, -3], [9, -1]].forEach(([x, y]) => bare(x, y, 1, 2, P.gold[3]));
    bare(6, -3, 1, 3, P.blue[1]);
  };
  const dusaParts = new Map(); // every part is drawn once and then only stamped
  const dusaPart = (key, draw) => {
    if (!dusaParts.has(key)) dusaParts.set(key, drawn(draw, BOX.wide, BOX.high));
    return dusaParts.get(key);
  };
  // snakes: for each of the four { x, y: how far its head is from its place, up: 0 to 1, to: another way, toShare, tongue, golden, isBlinking }
  const putDusa = (layer, x, floor, { snakes = [], arms = 'down', eyes = 'open', mouth = 'smile', headX = 0, headY = 0, lift = 0, looks } = {}) => {
    const left = x - 6 - BOX.left;
    const top = floor - 24 - BOX.top - lift;
    const stampSnake = (index) => {
      const { usual, up, looks: usualLooks, hasTongue } = SNAKES[index];
      const { x: moveX = 0, y: moveY = 0, up: upShare = 0, to = usual, toShare = 0, tongue = hasTongue ? 2 : 0, golden = 0, isBlinking = false } = snakes[index] ?? {};
      const points = usual.map(([pointX, pointY], step) => {
        const weight = step / (usual.length - 1);
        const [upX, upY] = up[step];
        const [toX, toY] = to[step];
        const newX = pointX + (upX - pointX) * upShare + (toX - pointX) * toShare + moveX * weight;
        const newY = pointY + (upY - pointY) * upShare + (toY - pointY) * toShare + moveY * weight;
        return [Math.round(newX), Math.round(newY)];
      });
      const goldStep = Math.round(golden * 8) / 8;
      const options = { looks: looks?.[index] ?? usualLooks, tongue, golden: goldStep, isBlinking };
      const key = `${points.join(' ')}|${Object.values(options).join(' ')}`;
      layer.stamp(dusaPart(key, (part) => drawSnake(part, points, options)), left + headX, top + headY);
    };
    stampSnake(0);
    stampSnake(1);
    layer.stamp(dusaPart(`dress ${arms}`, (part) => drawDress(part, arms)), left, top);
    stampSnake(2);
    layer.stamp(dusaPart(`face ${eyes} ${mouth}`, (part) => drawFace(part, { eyes, mouth })), left + headX, top + headY);
    stampSnake(3);
    layer.stamp(dusaPart('hair', drawTopOfHair), left + headX, top + headY);
  };
  // All four sway, each in its own rhythm, and flick their tongues now and then.
  const swayingSnakes = (time, loop, much = 1.4) => SNAKES.map(({ hasTongue }, index) => {
    const seconds = loop / [2, 3, 2, 3][index];
    const own = (time / loop + index * 0.27) % 1;
    const isFlicking = isIn(own, 0.1, 0.16) || isIn(own, 0.2, 0.26) || isIn(own, 0.62, 0.68);
    const usualTongue = hasTongue ? 2 : 0;
    return {
      x: wave(time, seconds, index * 0.23) * much, y: wave(time, seconds, index * 0.23 + 0.25) * much,
      tongue: isFlicking ? 2 - usualTongue : usualTongue, isBlinking: isIn(own, 0.45, 0.47),
    };
  });
  const calmDusa = (time, loop) => {
    const own = time % loop;
    return { snakes: swayingSnakes(time, loop), eyes: blinksAt(own, [1.1, 3.9, 4.2]) ? 'closed' : 'open', headY: breathOf(time, loop / 2) };
  };

  // 1 ==== the picture of today is alive ====
  const alive = {
    intro: 0,
    loop: 6,
    make() {
      const room = makeRoom();
      const statues = makeStatues();
      return (layer, time) => {
        layer.stamp(room);
        putStatues(layer, statues, time, 6);
        drawGlints(layer, time, SHINES, 6);
        putDusa(layer, DUSA_X, DUSA_FLOOR, calmDusa(time, 6));
      };
    },
  };

  MOVING_PICTURES['madame-dusa'] = alive;
}
