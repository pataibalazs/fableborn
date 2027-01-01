// The people have pulled down the statue of the king. Five moving versions.
{
  const P = PALETTE;

  const WIDE = 96;

  const TALL = 52;

  // From -1 to 1 and back again in so many seconds.
  const wave = (time, seconds, shift = 0) => {
    const turns = time / seconds + shift;
    return Math.sin(turns * Math.PI * 2);
  };

  // How far something is that happens once in every round, from 0 to 1. Before and after it stands at 1.
  const againShare = (time, every, at, length) => {
    const since = (((time - at) % every) + every) % every;
    return clamp(since / length, 0, 1);
  };

  const isBlinking = (time, every, at) => {
    const share = againShare(time, every, at, 0.16);
    return share < 1;
  };

  const isBetween = (time, from, to) => time >= from && time < to;

  const mix = (from, to, share) => from + (to - from) * share;

  const drawnOnce = (draw, wide = WIDE, tall = TALL) => {
    const layer = new PixelLayer(wide, tall);
    draw(layer);
    return layer;
  };

  const outlinedOnce = (draw, wide = WIDE, tall = TALL, line = OUTLINE) => {
    const layer = new PixelLayer(wide, tall);
    layer.outlined(draw, line);
    return layer;
  };

  // Somebody who can move: every pose is drawn once. drop: how much lower the head is, sink: the body, lift: the feet are higher.
  const actorOf = (look, drawParts = personSprite) => {
    const known = new Map();
    const partsOf = (pose, isFlipped) => {
      const key = JSON.stringify([pose, isFlipped]);
      if (!known.has(key)) {
        const parts = drawParts(look, pose, isFlipped, 1);
        known.set(key, parts);
        forgetDrawings(look);
      }
      return known.get(key);
    };
    return (layer, x, floor, options = {}) => {
      const { isFlipped = false, legs = 'stand', isSmiling = false, eyesClosed = false, mouthOpen = false, headTurned = false } = options;
      const { sink = 0, drop = 0, aside = 0, lift = 0 } = options;
      const pose = { ...STANDING, legs, eyesClosed, mouthOpen, headTurned, smiling: isSmiling };
      const parts = partsOf(pose, isFlipped);
      const left = Math.round(x) - SPRITE.footX;
      const top = Math.round(floor - lift) - SPRITE.footY;
      const bodyTop = top + Math.round(sink);
      layer.stamp(parts.legs, left, top);
      layer.stamp(parts.body, left, bodyTop);
      layer.stamp(parts.head, left + Math.round(aside), bodyTop + Math.round(drop));
    };
  };

  // For actorOf: both arms are left out, they are drawn with armOf. look.paint(brush) adds something on the clothes.
  const partsWithoutArms = (look, pose, isFlipped) => {
    const parts = drawPerson(look, { ...pose, armsHidden: true }, isFlipped, 1);
    const brush = gridBrush(parts.body, SPRITE.footX - 6, SPRITE.footY - 24, isFlipped);
    look.paint?.(brush);
    return parts;
  };

  // An arm from the shoulder (x, y) to a hand that is so far away.
  const armOf = (cloth, skin = PALETTE.skin) => {
    const known = new Map();
    const middle = 30;
    const drawArm = (wayX, wayY) => outlinedOnce((part) => {
      const steps = Math.max(Math.abs(wayX), Math.abs(wayY), 1);
      for (let step = 0; step <= steps; step += 1) {
        const x = middle + Math.round((wayX * step) / steps);
        const y = middle + Math.round((wayY * step) / steps);
        const isHand = step > steps - 2;
        const ramp = isHand ? skin : cloth;
        const tone = isHand ? 3 : 2;
        part.rect(x - 1, y - 1, 3, 3, ramp[tone]);
        part.rect(x - 1, y - 1, 3, 1, ramp[3]);
      }
    }, middle * 2, middle * 2);
    return (layer, x, y, wayX, wayY) => {
      const right = Math.round(wayX);
      const down = Math.round(wayY);
      const key = `${right},${down}`;
      if (!known.has(key)) known.set(key, drawArm(right, down));
      const left = Math.round(x) - middle;
      const top = Math.round(y) - middle;
      layer.stamp(known.get(key), left, top);
    };
  };

  // The legs and the body of somebody who has walked so far.
  const walkPose = (way) => {
    const drawings = ['pass', 'push', 'stride', 'reach'];
    const step = Math.floor(Math.abs(way) / 2.4) % drawings.length;
    const legs = drawings[step];
    const sink = legs === 'stride' ? 1 : 0;
    return { legs, sink };
  };

  // Bands of colour from the top, [first row, colour]. A row of single dots joins two of them.
  const drawSky = (layer, bands) => {
    bands.forEach(([top, color], index) => {
      layer.rect(0, top, WIDE, TALL - top, color);
      if (index === 0) return;
      for (let x = 0; x < WIDE; x += 2) layer.dot(x, top - 1, color);
    });
  };

  // A soft round cloud, [x, y, radius] in three tones, the light comes from the top left.
  const drawPuff = (layer, x, y, radius, [dark, usual, light], strength = 1) => {
    const size = Math.round(radius);
    if (size < 1 || strength <= 0) return;
    layer.context.globalAlpha = Math.min(1, strength);
    fillDisc(layer, Math.round(x), Math.round(y), size, dark);
    if (size > 1) fillDisc(layer, Math.round(x - 0.5), Math.round(y - 1), size - 1, usual);
    if (size > 3) fillDisc(layer, Math.round(x - size * 0.3), Math.round(y - size * 0.4), Math.round(size * 0.4), light);
    layer.context.globalAlpha = 1;
  };

  // The king of the game, and how he looks in marble.
  const KING_IN_MARBLE = {
    id: 'evening-marble-king', hair: 'brown', beard: 'brown', top: 'red', legs: 'white', hat: 'lateGoldCrown', back: LATE_TOOLS.cloak(PALETTE.red),
    front: (brush) => {
      brush(3, 12, 6, 1, PALETTE.gold[2]);
      brush(5, 13, 2, 2, PALETTE.gold[4]);
    },
  };

  // From the lines around it to the brightest light.
  const MARBLE = ['#6a4e64', '#b99a9c', '#d8bcb0', '#f0dac4', '#fdeed8', '#fffaf0'];

  // Only how bright a square is counts, not its colour.
  const intoMarble = (layer) => {
    const { width, height } = layer;
    const image = layer.context.getImageData(0, 0, width, height);
    const tones = MARBLE.map((color) => [1, 3, 5].map((from) => parseInt(color.slice(from, from + 2), 16)));
    const { data } = image;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      const bright = (data[i] * 0.45 + data[i + 1] * 0.4 + data[i + 2] * 0.15) / 255;
      const step = [0.16, 0.27, 0.4, 0.56, 0.76].filter((limit) => bright > limit).length;
      [data[i], data[i + 1], data[i + 2]] = tones[step];
    }
    const marble = new PixelLayer(width, height);
    marble.context.putImageData(image, 0, 0);
    return marble;
  };

  // For actorOf: somebody of marble, with his brows, the lines of his beard and the shade under his crown.
  const partsOfMarble = (look, pose, isFlipped) => {
    const parts = personSprite(look, pose, isFlipped, 1);
    const legs = intoMarble(parts.legs);
    const body = intoMarble(parts.body);
    const head = intoMarble(parts.head);
    const [, shade, , light] = MARBLE;
    const chisel = (x, y, wide, tall, color) => head.rect(x, y, wide, tall, color);
    chisel(19, 26, 10, 1, shade);
    chisel(22, 30, 5, 1, light);
    chisel(23, 35, 4, 1, shade);
    [[20, 34, 4], [22, 37, 2], [25, 37, 2], [28, 34, 3]].forEach(([x, y, tall]) => chisel(x, y, 1, tall, shade));
    return { legs, body, head };
  };

  // The stone the statue stands on, with a golden crown on the front. x is its middle.
  const drawMarbleBase = (layer, x, floor) => {
    const [line, shade, usual, light, bright] = MARBLE;
    const tall = 13;
    const half = 12;
    layer.outlined((part) => {
      part.rect(x - half + 2, floor - tall, half * 2 - 4, tall, usual);
      part.rect(x - half + 2, floor - tall, 3, tall, light);
      part.rect(x + half - 5, floor - tall, 3, tall, shade);
      part.rect(x - half, floor - tall, half * 2, 3, light);
      part.rect(x - half, floor - tall, half * 2, 1, bright);
      part.rect(x - half, floor - 3, half * 2, 3, usual);
      part.rect(x - half, floor - 3, half * 2, 1, light);
    }, line);
    layer.rect(x - 3, floor - 6, 6, 2, P.gold[2]);
    [-3, 0, 2].forEach((right) => layer.rect(x + right, floor - 8, 1, 2, P.gold[2]));
  };

  // Plain houses at the end of the square: [x, wide, height of the wall]
  const drawHouses = (layer, floor, houses, [wall, roof, window]) => {
    houses.forEach(([x, wide, tall]) => {
      const roofTall = Math.round(wide * 0.45);
      layer.rect(x, floor - tall, wide, tall, wall);
      for (let row = 0; row < roofTall; row += 1) {
        const inset = Math.round((row / roofTall) * (wide / 2));
        layer.rect(x - 1 + inset, floor - tall - row - 1, wide + 2 - inset * 2, 1, roof);
      }
      if (!window) return;
      [Math.round(wide * 0.22), Math.round(wide * 0.62)].forEach((right) => layer.rect(x + right, floor - tall + 3, 2, 3, window));
    });
  };

  const drawSquare = (layer, top, [edge, usual, line]) => {
    layer.rect(0, top, WIDE, TALL - top, usual);
    layer.rect(0, top, WIDE, 1, edge);
    const lines = [[6, 3, 14], [40, 4, 18], [72, 3, 12], [22, 7, 16], [60, 7, 20]];
    lines.forEach(([x, down, wide]) => layer.rect(x, top + down, wide, 1, line));
  };

  const KING_LOOK = {
    hair: 'brown', beard: 'brown', top: 'red', legs: 'white', hat: 'lateGoldCrown',
    paint: (brush) => {
      brush(3, 12, 6, 1, PALETTE.gold[2]);
      brush(5, 13, 2, 2, PALETTE.gold[4]);
    },
  };

  // For actorOf: the king in his cloak, but without his arms, which are drawn apart.
  const partsOfKing = (look, pose, isFlipped) => {
    const parts = partsWithoutArms(look, pose, isFlipped);
    const legs = new PixelLayer(SPRITE.width, SPRITE.height);
    const drawCloak = LATE_TOOLS.cloak(PALETTE.red);
    legs.outlined((part) => drawCloak(gridBrush(part, SPRITE.footX - 6, SPRITE.footY - 24, isFlipped)));
    legs.stamp(parts.legs);
    return { ...parts, legs };
  };

  // A drawing that is turned around one of its points, square by square. The point is in the middle of the new layer.
  const turnedOnce = (sprite, pivotX, pivotY, angle, size = 80) => {
    const turned = new PixelLayer(size, size);
    const { width, height } = sprite;
    const from = sprite.context.getImageData(0, 0, width, height);
    const to = turned.context.createImageData(size, size);
    const middle = size / 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const right = x + 0.5 - middle;
        const down = y + 0.5 - middle;
        const sourceX = Math.floor(pivotX + right * cos + down * sin);
        const sourceY = Math.floor(pivotY - right * sin + down * cos);
        const isInside = sourceX >= 0 && sourceY >= 0 && sourceX < width && sourceY < height;
        if (!isInside) continue;
        const source = (sourceY * width + sourceX) * 4;
        const target = (y * size + x) * 4;
        for (let part = 0; part < 4; part += 1) to.data[target + part] = from.data[source + part];
      }
    }
    turned.context.putImageData(to, 0, 0);
    return turned;
  };

  // The king of marble on his back, seen from the side: x is where his shoes are.
  const drawLyingBody = (layer, x, floor) => {
    const [line, shade, usual, light, bright, shine] = MARBLE;
    layer.outlined((part) => {
      part.rect(x + 3, floor - 3, 20, 3, usual);
      part.rect(x + 3, floor - 1, 20, 1, shade);
      part.rect(x, floor - 9, 3, 8, light);
      part.rect(x, floor - 9, 3, 1, bright);
      part.rect(x + 3, floor - 7, 9, 5, light);
      part.rect(x + 3, floor - 7, 9, 1, shine);
      part.rect(x + 3, floor - 4, 9, 1, shade);
      part.rect(x + 11, floor - 9, 11, 7, usual);
      part.rect(x + 11, floor - 9, 11, 1, bright);
      part.rect(x + 11, floor - 9, 1, 7, shade);
      part.rect(x + 14, floor - 7, 8, 3, light);
      part.rect(x + 14, floor - 4, 8, 1, shade);
      part.rect(x + 13, floor - 10, 4, 3, bright);
    }, line);
  };

  // x is where his beard begins.
  const drawLyingHead = (layer, x, floor) => {
    const [line, shade, usual, light, bright, shine] = MARBLE;
    layer.outlined((part) => {
      part.rect(x, floor - 11, 3, 6, usual);
      part.rect(x, floor - 9, 3, 1, shade);
      part.rect(x, floor - 7, 3, 1, shade);
      part.rect(x + 2, floor - 12, 9, 10, usual);
      part.rect(x + 3, floor - 12, 7, 6, bright);
      part.rect(x + 3, floor - 12, 7, 1, shine);
      part.rect(x + 5, floor - 13, 2, 1, shine);
      part.rect(x + 3, floor - 4, 8, 1, shade);
      part.rect(x + 11, floor - 13, 3, 11, light);
      part.rect(x + 11, floor - 13, 1, 11, shade);
      [13, 8, 4].forEach((up) => part.rect(x + 14, floor - up, 3, 2, bright));
    }, line);
    layer.rect(x + 8, floor - 11, 1, 2, line);
    layer.rect(x + 3, floor - 10, 1, 2, shade);
  };

  const ROUND = 6; // seconds, the same for all five
  const SKY = [[0, '#2c2c64'], [9, '#514680'], [18, '#8a5c88'], [26, '#c87c7c']];
  const GROUND = ['#a87c80', '#7c5c70', '#6c5064'];
  const HOUSES = [[-5, 18, 12], [34, 15, 10], [52, 17, 12], [82, 18, 13]];
  const BASE = { x: 18, floor: 45, top: 32 };
  const LYING = { x: 34, floor: 48 };
  const KING = { x: 84, floor: 49 };
  const ROPE = '#c89a5c';
  const DUST = ['#a88c98', '#cdb4b4', '#ecdccf'];
  const STARS = [[8, 5], [24, 12], [39, 3], [57, 9], [70, 4], [88, 11]];

  const drawLeaf = (layer, x, y, turn) => {
    const isFlat = Math.floor(turn) % 2 === 0;
    layer.rect(x, y, isFlat ? 4 : 2, isFlat ? 2 : 3, P.orange[2]);
    layer.rect(x + 1, y, isFlat ? 2 : 1, 1, P.orange[4]);
  };

  const makeSquare = () => {
    const scene = drawnOnce((layer) => {
      drawSky(layer, SKY);
      drawHouses(layer, 41, HOUSES, ['#6c4a70', '#4c3458', null]);
      drawSquare(layer, 41, GROUND);
      drawMarbleBase(layer, BASE.x, BASE.floor);
    });
    const lying = drawnOnce((layer) => {
      layer.rect(35, 48, 38, 2, 'rgba(30, 16, 44, .3)');
      drawLyingBody(layer, LYING.x, LYING.floor);
      drawLyingHead(layer, LYING.x + 22, LYING.floor);
      layer.rect(48, 37, 1, 11, ROPE);
      layer.line(48, 48, 54, 51, ROPE);
    });
    const headOnly = drawnOnce((layer) => drawLyingHead(layer, 1, 15), 20, 18);
    // the statue as it stood, turned step by step around his right shoe
    const standing = new PixelLayer(SPRITE.width, SPRITE.height);
    const figure = partsOfMarble(KING_IN_MARBLE, { ...STANDING }, false);
    [figure.legs, figure.body, figure.head].forEach((part) => standing.stamp(part, 0, 0));
    forgetDrawings(KING_IN_MARBLE);
    const STEPS = 30;
    const turnedStatues = Array.from({ length: STEPS + 1 }, (nothing, step) => turnedOnce(standing, SPRITE.footX + 5, SPRITE.footY, (step / STEPS) * (Math.PI / 2)));
    const king = actorOf(KING_LOOK, partsOfKing);
    const kingArm = armOf(P.red);
    return {
      headOnly,
      standing,
      back(layer, time) {
        layer.stamp(scene);
        STARS.forEach(([x, y], index) => { // the first stars of the evening
          const shine = wave(time, index % 2 ? ROUND : ROUND / 2, index * 0.37);
          if (shine > -0.2) layer.dot(x, y, shine > 0.6 ? '#fff4dc' : '#a890b8');
        });
      },
      // The statue while it falls. share: 0 is upright, 1 is on the ground.
      falling(layer, share, aside = 0) {
        const step = Math.round(clamp(share, 0, 1) * STEPS);
        const slide = clamp((share - 0.35) / 0.65, 0, 1);
        const x = mix(BASE.x + 5, LYING.x, slide) + aside;
        const y = mix(BASE.top, LYING.floor, slide * slide);
        layer.stamp(turnedStatues[step], Math.round(x) - 40, Math.round(y) - 40);
      },
      // Where his chest is, for the rope.
      chestAt(share) {
        const angle = clamp(share, 0, 1) * (Math.PI / 2);
        const slide = clamp((share - 0.35) / 0.65, 0, 1);
        const x = mix(BASE.x + 5, LYING.x, slide) + Math.sin(angle) * 13;
        const y = mix(BASE.top, LYING.floor, slide * slide) - Math.cos(angle) * 13;
        return [Math.round(x), Math.round(y)];
      },
      lying(layer) { // stone and rope lie still
        layer.stamp(lying);
        layer.line(54, 51, 42, 50, ROPE);
        layer.line(42, 50, 30, 50, ROPE);
        layer.rect(28, 49, 2, 1, ROPE);
        layer.rect(28, 51, 2, 1, ROPE);
      },
      king,
      kingArm,
      // The king with his arms hanging down, or wherever they are.
      kingWithArms(layer, x, floor, options, [left, right]) {
        const { sink = 0, lift = 0 } = options;
        const shoulder = floor - 12 + sink - lift;
        king(layer, x, floor, options);
        kingArm(layer, x - 4, shoulder, left[0], left[1]);
        kingArm(layer, x + 4, shoulder, right[0], right[1]);
      },
    };
  };
  const HANGING = [[-1, 5], [1, 5]];

  // The wind is in his cloak.
  const drawHem = (layer, x, floor, time) => {
    const blow = (wave(time, ROUND / 4) + 1) * 1.5;
    for (let up = 0; up < 9; up += 1) {
      const wide = Math.round(clamp(blow * (1 - up / 9) + Math.sin(up + time * (Math.PI * 4) / (ROUND / 3)) * 0.6, 0, 3));
      if (wide < 1) continue;
      layer.rect(x + 10, floor - 3 - up, wide, 1, P.red[2]);
      layer.rect(x + 10 + wide, floor - 3 - up, 1, 1, OUTLINE);
    }
  };

  // He breathes, he looks, and then he sighs: the shoulders go up and then deep down.
  const drawQuietKing = (square, layer, time) => {
    const inRound = ((time % ROUND) + ROUND) % ROUND;
    const isLooking = isBetween(inRound, 0.5, 2.1) && !isBlinking(time, ROUND, 1.3);
    const breathIn = isBetween(inRound, 2.3, 2.9);
    const isSighing = isBetween(inRound, 2.9, 4);
    const isShaking = isBetween(inRound, 4.5, 5.5);
    const shake = isShaking ? Math.round(wave(inRound - 4.5, 0.5)) : 0;
    const sink = isSighing ? 1 : 0;
    const drop = isSighing ? 1 : breathIn ? -1 : 0;
    square.kingWithArms(layer, KING.x, KING.floor, { isFlipped: true, eyesClosed: !isLooking, sink, drop, aside: shake, mouthOpen: isBetween(inRound, 2.9, 3.4) }, HANGING);
    drawHem(layer, KING.x, KING.floor, time);
    const breath = shareOf(inRound, 2.95, 0.9);
    if (breath > 0 && breath < 1) drawPuff(layer, KING.x - 8 - breath * 6, KING.floor - 16 - breath * 3, 1 + breath * 1.4, DUST, 0.6 * (1 - breath));
  };
  // Leaves that the wind takes across the square.
  const drawWindLeaf = (layer, time) => {
    [[0, 28, 11], [0.38, 19, 9], [0.7, 34, 14]].forEach(([shift, height, waves]) => {
      const share = (((time / ROUND + shift) % 1) + 1) % 1;
      const x = Math.round(104 - share * 122);
      const y = Math.round(height + Math.sin(share * waves) * 5 + share * 8);
      drawLeaf(layer, x, y, share * 18);
    });
  };

  // Dust where the heavy marble has hit the ground.
  const drawImpact = (layer, since, length = 1.5, toTheRight = 1) => { // toTheRight: how far it may go on that side
    const share = shareOf(since, 0, length);
    if (share <= 0 || share >= 1) return;
    const spread = slowDown(share);
    for (let i = 0; i < 22; i += 1) {
      const place = noiseAt(i, 1);
      const way = (place - 0.5) * 46;
      const lean = place > 0.5 ? toTheRight : 1;
      const x = 54 + ((place - 0.5) * 36 + way * spread) * lean;
      const y = 48 - noiseAt(i, 2) * 5 - spread * (4 + noiseAt(i, 3) * 15 * lean);
      const radius = (2 + noiseAt(i, 4) * 4) * (0.6 + spread * 0.7);
      drawPuff(layer, x, y, radius, DUST, (1 - share) * 0.95);
    }
    for (let i = 0; i < 12; i += 1) { // small pieces
      const side = noiseAt(i, 7) - 0.5;
      const way = side * 70 * (side > 0 ? toTheRight : 1);
      const up = 10 + noiseAt(i, 8) * 20;
      const y = 46 - arch(clamp(share * 1.4, 0, 1)) * up;
      const size = i % 3 ? 1 : 2;
      if (share < 0.7) layer.rect(54 + way * share * 1.3, y, size, size, MARBLE[2 + (i % 3)]);
    }
  };

  // ---- 2: heave, heave, heave
  const PULLERS = [
    { look: { hair: 'black', beard: 'black', top: 'orange', legs: 'black', skin: 'tan' }, cloth: 'orange', skin: 'tan', x: 58, floor: 48 },
    { look: { hair: 'gold', top: 'teal', skirt: true }, cloth: 'teal', skin: 'light', x: 72, floor: 49 },
    { look: { hair: 'orange', top: 'green', legs: 'brown', hat: 'straw' }, cloth: 'green', skin: 'light', x: 87, floor: 50 },
  ];
  const story = {
    intro: 4,
    loop: ROUND,
    make() {
      const square = makeSquare();
      const people = PULLERS.map(({ look }) => actorOf(look, partsWithoutArms));
      const arms = PULLERS.map(({ cloth, skin }) => armOf(P[cloth], SKIN_TONES[skin]));
      const TIP = 1.5;
      const HIT = 2.15;
      const HEAVES = [[0.15, 0.06], [0.6, 0.12], [1.05, 0.19]];
      const tiltAt = (time) => {
        if (time >= TIP) {
          const fall = shareOf(time, TIP, HIT - TIP);
          return fall ** 2.2;
        }
        let tilt = 0;
        HEAVES.forEach(([at, far]) => {
          tilt = Math.max(tilt, arch(shareOf(time, at, 0.42)) * far);
        });
        return tilt;
      };
      return (layer, time) => {
        const beat = time - this.intro;
        square.back(layer, beat);
        if (beat >= 0) {
          square.lying(layer);
          drawQuietKing(square, layer, beat);
          drawWindLeaf(layer, beat);
          return;
        }
        const tilt = tiltAt(time);
        const isRunning = time > TIP + 0.05;
        const pull = HEAVES.some(([at]) => isBetween(time, at, at + 0.3)) ? 1 : 0;
        if (time < HIT) square.falling(layer, tilt);
        else square.lying(layer);
        if (!isRunning) { // the rope goes through all the hands
          const [chestX, chestY] = square.chestAt(tilt);
          const handY = PULLERS[0].floor - 12;
          layer.line(chestX - 5, chestY, chestX + 4, chestY + 1, ROPE);
          layer.line(chestX + 4, chestY + 1, 50 + pull * 2, handY + (pull ? 0 : 1), ROPE);
          layer.line(50 + pull * 2, handY + (pull ? 0 : 1), 95, handY + 3, ROPE);
        }
        PULLERS.forEach(({ x, floor }, index) => {
          const begin = TIP + 0.05 + (2 - index) * 0.05;
          const run = Math.max(0, time - begin) * 66;
          const atX = x + run;
          if (atX > 110) return;
          if (isRunning) {
            const isUp = Math.floor(time * 8 + index) % 2;
            arms[index](layer, atX - 4, floor - 12, -4, isUp ? -5 : -7);
            people[index](layer, atX, floor, { ...walkPose(run + index * 3), mouthOpen: true });
            arms[index](layer, atX + 4, floor - 12, 4, isUp ? -7 : -5);
            return;
          }
          const lean = pull * 2;
          const pose = pull ? 'push' : 'stand';
          people[index](layer, atX + lean, floor, { isFlipped: true, legs: pose, sink: pull, eyesClosed: pull === 1, aside: pull });
          arms[index](layer, atX + lean + 2, floor - 12 + pull, -8, 1);
          arms[index](layer, atX + lean - 3, floor - 11 + pull, -7, 0);
        });
        if (tilt > 0.12 && time < HIT) { // crumbs fall from the base
          for (let i = 0; i < 6; i += 1) {
            const fall = shareOf(time, TIP + i * 0.05, 0.4);
            if (fall > 0 && fall < 1) layer.rect(20 + i * 2 + fall * 3, 32 + fall * fall * 14, 1, 1, MARBLE[3]);
          }
        }
        drawImpact(layer, time - HIT);
        const come = shareOf(time, 2.75, 1.05);
        if (come > 0) {
          const x = mix(108, KING.x, slowDown(come));
          const isWalking = come < 1;
          square.kingWithArms(layer, x, KING.floor, { isFlipped: true, mouthOpen: isWalking, ...(isWalking ? walkPose(x) : {}), eyesClosed: !isWalking }, HANGING);
        }
      };
    },
  };

  MOVING_PICTURES['statue-fine-bad'] = story;
}
