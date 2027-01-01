// The beautiful statue of the king is ready, and the people are proud of it. Five moving versions.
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

  // Up and down again, once in every round.
  const againArch = (time, every, at, length) => {
    const share = againShare(time, every, at, length);
    return arch(share);
  };

  const isBlinking = (time, every, at) => {
    const share = againShare(time, every, at, 0.16);
    return share < 1;
  };

  const isBetween = (time, from, to) => time >= from && time < to;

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

  const stampFaded = (layer, sprite, strength, x = 0, y = 0) => {
    if (strength <= 0) return;
    layer.context.globalAlpha = Math.min(1, strength);
    layer.stamp(sprite, x, y);
    layer.context.globalAlpha = 1;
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

  // Bands of colour from the top, [first row, colour]. A row of single dots joins two of them.
  const drawSky = (layer, bands) => {
    bands.forEach(([top, color], index) => {
      layer.rect(0, top, WIDE, TALL - top, color);
      if (index === 0) return;
      for (let x = 0; x < WIDE; x += 2) layer.dot(x, top - 1, color);
    });
  };

  // A little star of light: one square, a cross, and one square again.
  const drawSparkle = (layer, x, y, share, color = '#ffffff') => {
    if (share <= 0 || share >= 1) return;
    const size = share > 0.3 && share < 0.7 ? 2 : 1;
    layer.rect(x - size + 1, y, size * 2 - 1, 1, color);
    layer.rect(x, y - size + 1, 1, size * 2 - 1, color);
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
    const chisel = (x, y, wide, tall, color) => head.rect(isFlipped ? SPRITE.width - x - wide : x, y, wide, tall, color);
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

  const ROUND = 6; // seconds, the same for all five
  const SKY = [[0, '#6a5aa4'], [7, '#a870a4'], [14, '#e48c84'], [21, '#ffb870'], [28, '#ffd894']];
  const GROUND = ['#e8b488', '#c48c74', '#b47c68'];
  const HOUSES = [[-5, 20, 13], [16, 15, 10], [66, 15, 11], [82, 20, 14]];
  const STATUE = { x: 48, floor: 33 };
  const CROWN_TOP = 4; // the first row of his crown
  const PETALS = ['#ff7f9c', '#ffffff', '#ffd35e'];

  const FARMER = { id: 'szobor-farmer', hair: 'orange', top: 'green', legs: 'brown', hat: 'straw', item: 'sack' };
  const LADY = { id: 'szobor-lady', hair: 'black', top: 'purple', skirt: true, raised: 'right' };
  const GRANDPA = { id: 'szobor-grandpa', hair: 'white', beard: 'white', top: 'blue', legs: 'brown' };
  const GIRL = { id: 'szobor-girl', hair: 'gold', top: 'pink', skirt: true, build: 'child' };
  const PLACES = { farmer: [9, 50], lady: [25, 49], grandpa: [72, 49], girl: [87, 50] };

  const drawFlowers = (part) => {
    part.rect(4, 7, 2, 6, P.green[2]);
    part.rect(1, 5, 7, 3, P.green[2]);
    [[1, 3, 0], [4, 2, 1], [6, 4, 2], [3, 5, 0]].forEach(([x, y, tone]) => part.rect(x, y, 2, 2, PETALS[tone]));
  };

  const makeSquare = () => {
    const sky = drawnOnce((layer) => drawSky(layer, SKY));
    const town = drawnOnce((layer) => {
      drawHouses(layer, 41, HOUSES, ['#a8646c', '#7c4660', '#ffe08c']);
      drawSquare(layer, 41, GROUND);
    });
    const glow = drawnOnce((layer) => drawGlow(layer, 48, 17, 24, '255, 246, 214', 0.12));
    const base = drawnOnce((layer) => drawMarbleBase(layer, 48, 46));
    const flowers = outlinedOnce(drawFlowers, 10, 14);
    const king = actorOf(KING_IN_MARBLE, partsOfMarble);
    const actors = { farmer: actorOf(FARMER), lady: actorOf(LADY), grandpa: actorOf(GRANDPA), girl: actorOf(GIRL) };
    const ladyArm = armOf(P.purple);
    return {
      actors,
      ladyArm,
      flowers,
      king,
      sky: (layer) => layer.stamp(sky),
      town(layer, time) {
        layer.stamp(town);
        HOUSES.forEach(([x, wide, tall], house) => [0.22, 0.62].forEach((place, side) => { // somebody walks past the lamps
          const isDim = againShare(time, ROUND, house * 1.3 + side * 2.6, 0.5) < 1;
          if (isDim) layer.rect(x + Math.round(wide * place), 41 - tall + 3, 2, 3, '#f0b070');
        }));
      },
      glow: (layer, strength) => stampFaded(layer, glow, strength),
      base: (layer) => layer.stamp(base),
      statue(layer, options = {}) {
        king(layer, STATUE.x, STATUE.floor, options);
      },
      // A light that runs over the marble, and a star on the crown.
      gleam(layer, time, at) {
        const share = againShare(time, ROUND, at, 0.9);
        if (share >= 1) return;
        const row = 6 + share * 26;
        for (let up = 0; up < 5; up += 1) {
          const x = 42 + up * 2;
          const y = Math.round(row - up);
          const { data } = layer.context.getImageData(x, y, 2, 1);
          const isMarble = data[0] > 200 && data[2] > 160;
          if (isMarble) layer.rect(x, y, 2, 1, '#ffffff');
        }
        drawSparkle(layer, 43, CROWN_TOP + 2, clamp(share * 1.6, 0, 1));
      },
      // The lady and her flowers: lift is how high she holds them.
      lady(layer, x, floor, options, lift = 0, sway = 0) {
        const { sink = 0 } = options;
        actors.lady(layer, x, floor, options);
        const handX = x + 9 + Math.round(sway);
        const handY = floor - 11 + sink - Math.round(lift);
        layer.stamp(flowers, handX - 5, handY - 11);
        ladyArm(layer, x + 4, floor - 12 + sink, handX - x - 4, handY - floor + 12 - sink);
      },
    };
  };

  // How everybody stands there in the evening, and what they do.
  const drawQuietPeople = (square, layer, time, { hasHat = true } = {}) => {
    const { farmer, grandpa, girl } = square.actors;
    const breathOf = (shift) => (wave(time, ROUND / 2, shift) > 0.2 ? 1 : 0);
    const offer = clamp(againArch(time, ROUND, 1.2, 2.2) * 1.5, 0, 1);
    square.lady(layer, PLACES.lady[0], PLACES.lady[1], {
      isSmiling: true, drop: offer > 0.3 ? 0 : breathOf(0.1), eyesClosed: isBlinking(time, ROUND, 0.9) || isBlinking(time, ROUND, 4.6),
    }, offer * 4);
    if (hasHat) {
      const nod = againArch(time, ROUND, 3.9, 0.4) + againArch(time, ROUND, 4.4, 0.4);
      farmer(layer, PLACES.farmer[0], PLACES.farmer[1], { isSmiling: true, drop: Math.max(breathOf(0.5), nod > 0.4 ? 1 : 0), eyesClosed: isBlinking(time, ROUND, 2.4) || isBlinking(time, ROUND, 5.4) });
    }
    const looksAtGirl = isBetween(time % ROUND, 2.9, 4.4);
    grandpa(layer, PLACES.grandpa[0], PLACES.grandpa[1], {
      isSmiling: true, isFlipped: true, headTurned: looksAtGirl, drop: breathOf(0.8), eyesClosed: isBlinking(time, ROUND, 2.85) || isBlinking(time, ROUND, 4.4),
    });
    const hop = againArch(time, ROUND, 2.6, 0.4) + againArch(time, ROUND, 3.05, 0.4) + againArch(time, ROUND, 3.5, 0.4);
    girl(layer, PLACES.girl[0], PLACES.girl[1], { isSmiling: true, isFlipped: true, lift: hop * 4, drop: hop > 0 ? 0 : breathOf(0.3), eyesClosed: isBlinking(time, ROUND, 1.5) || isBlinking(time, ROUND, 5) });
  };
  const quietGlow = (time) => 0.8 + wave(time, ROUND) * 0.2;

  // ---- 1: everybody looks up to it
  const usual = {
    intro: 0,
    loop: ROUND,
    make() {
      const square = makeSquare();
      return (layer, time) => {
        square.sky(layer);
        square.town(layer, time);
        square.glow(layer, quietGlow(time));
        square.base(layer);
        square.statue(layer);
        square.gleam(layer, time, 0.2);
        drawQuietPeople(square, layer, time);
      };
    },
  };

  MOVING_PICTURES['statue-fine-good'] = usual;
}
