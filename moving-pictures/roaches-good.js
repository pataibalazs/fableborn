// The roaches have left the storeroom: the bread is whole, and the door is shut. Five moving versions.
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

  // Only what lies inside of this window is painted.
  const within = (layer, x, y, wide, tall, paint) => {
    const { context } = layer;
    context.save();
    context.beginPath();
    context.rect(x, y, wide, tall);
    context.clip();
    paint();
    context.restore();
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

  // The dark over everything. lights: [x, y, radius]; around them it stays bright and becomes a little golden.
  const drawDark = (layer, lights, { color = '14, 10, 44', most = 0.5, glow = '255, 176, 70', warmth = 0.14 } = {}) => {
    const steps = 6;
    for (let y = 0; y < TALL; y += 1) {
      for (let x = 0; x < WIDE; x += 1) {
        const shares = lights.map(([lightX, lightY, radius]) => 1 - Math.hypot(x - lightX, y - lightY) / radius);
        const brightest = Math.max(0, ...shares);
        const share = clamp(brightest * 1.5, 0, 1);
        const dither = ditherAt(x, y) * 0.6;
        const step = clamp(Math.round(share * steps + dither), 0, steps);
        const light = step / steps;
        const dark = most * (1 - light);
        const warm = warmth * light;
        if (light < 1) layer.dot(x, y, `rgba(${color}, ${dark})`);
        if (light > 0) layer.dot(x, y, `rgba(${glow}, ${warm})`);
      }
    }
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

  // A little star of light: one square, a cross, and one square again.
  const drawSparkle = (layer, x, y, share, color = '#ffffff') => {
    if (share <= 0 || share >= 1) return;
    const size = share > 0.3 && share < 0.7 ? 2 : 1;
    layer.rect(x - size + 1, y, size * 2 - 1, 1, color);
    layer.rect(x, y - size + 1, 1, size * 2 - 1, color);
  };

  const SHELL = { d: '#3d1826', b: '#5e2628', B: '#8f4229', L: '#d98a4a', h: '#56222a', K: '#fff1b8' };

  const CRUMB = ['#c99a62', '#e8c48a', '#f8e3b2'];

  // A roach from the side, 12 wide and 8 tall. step: 0 | 1, feelers: 0 | 1, isFat: after a big supper.
  const roachPainter = () => {
    const known = new Map();
    const FEELERS = [['..........aa', '........aa..'], ['.........a..', '........a...']];
    const LOWER = ['.a..aa', '.a...a'];
    const LEGS = [['.l..l..l....', 'l..l..l.....'], ['.l..l..l....', '..l..l..l...']];
    const rowsOf = (step, feelers, isFat) => {
      const back = isFat ? ['.BBBBBB', 'BLLLBBB', 'bBBBBBB', '.bbbbbb'] : ['..BBBB.', '.BLLLBB', 'bBBBBBB', '.bbbbbb'];
      return [
        ...FEELERS[feelers], back[0] + LOWER[feelers].slice(1), `${back[1]}haa..`, `${back[2]}hK...`, `${back[3]}hh...`, ...LEGS[step],
      ];
    };
    const drawRoach = (step, feelers, isFat, isFlipped) => drawnOnce((layer) => {
      const rows = rowsOf(step, feelers, isFat);
      layer.outlined((part) => {
        if (isFat) { // round like a little barrel
          const rounds = [[4, 1, 4], [2, 2, 8], [1, 3, 9], [1, 4, 10], [1, 5, 10], [1, 6, 10], [2, 7, 9], [3, 8, 7]];
          rounds.forEach(([x, y, wide]) => part.rect(isFlipped ? 16 - x - wide : x, y, wide, 1, y > 6 ? SHELL.b : SHELL.B));
          part.rect(isFlipped ? 9 : 4, 2, 3, 2, SHELL.L);
          part.rect(isFlipped ? 12 : 3, 4, 1, 2, SHELL.L);
        }
        part.map(rows, isFat ? { h: SHELL.h, K: SHELL.K } : SHELL, 2, 2, isFlipped);
      });
      layer.map(rows, { a: '#94553a', l: '#6e3230' }, 2, 2, isFlipped);
    }, 16, 12);
    return (layer, x, floor, { isFlipped = false, step = 0, feelers = 0, isFat = false } = {}) => {
      const key = [step, feelers, isFat, isFlipped].join();
      if (!known.has(key)) known.set(key, drawRoach(step, feelers, isFat, isFlipped));
      layer.stamp(known.get(key), Math.round(x) - 2, Math.round(floor) - 10);
    };
  };

  // A tiny roach from above, on a wall. way: up | right | down | left
  const tinyRoachPainter = () => {
    const STEPS = [['a.a', '.h.', 'bBb', 'bLb', '.b.'], ['a..a', '.hh.', '.Bb.', 'bLb.', '.b..']];
    const turned = (rows) => {
      const columns = [...rows[0]].map((letter, index) => index);
      const reversed = [...rows].reverse();
      return columns.map((column) => reversed.map((row) => row[column]).join(''));
    };
    const turns = { up: 0, right: 1, down: 2, left: 3 };
    const sprites = {};
    Object.entries(turns).forEach(([way, count]) => {
      sprites[way] = [0, 1].map((step) => {
        let rows = STEPS[0].map((row, index) => (index === 0 && step ? 'a..' : row));
        if (step) rows = ['..a', '.h.', 'bB.', '.Lb', '.b.'];
        for (let i = 0; i < count; i += 1) rows = turned(rows);
        return drawnOnce((layer) => layer.map(rows, { ...SHELL, a: '#2a1020' }, 0, 0), 5, 5);
      });
    });
    return (layer, x, y, way = 'up', step = 0) => {
      const isLying = way === 'left' || way === 'right';
      const left = Math.round(x) - (isLying ? 2 : 1);
      const top = Math.round(y) - (isLying ? 1 : 2);
      layer.stamp(sprites[way][step], left, top);
    };
  };

  // kind: long | round | small. bites: [x from the left, y from the top, radius]. The sprite has an edge of one square.
  const drawLoaf = (kind, bites = []) => {
    const { wide, tall } = { long: { wide: 13, tall: 6 }, round: { wide: 9, tall: 7 }, small: { wide: 6, tall: 4 } }[kind];
    return outlinedOnce((part) => {
      part.context.translate(1, 1);
      part.rect(2, 0, wide - 4, 1, P.orange[4]);
      part.rect(1, 1, wide - 2, 1, P.orange[4]);
      part.rect(0, 2, wide, tall - 3, P.orange[3]);
      part.rect(wide - 2, 2, 2, tall - 3, P.orange[2]);
      part.rect(0, tall - 1, wide, 1, P.orange[2]);
      if (kind === 'long') {
        [3, 6, 9].forEach((right) => {
          part.rect(right, 1, 1, 2, P.plaster[4]);
          part.rect(right - 1, 3, 1, 1, P.plaster[3]);
          part.rect(right + 1, 1, 1, 2, P.orange[2]);
        });
      }
      if (kind === 'round') {
        part.rect(4, 0, 1, 4, P.plaster[4]);
        part.rect(2, 2, 5, 1, P.plaster[4]);
        part.rect(5, 3, 1, 1, P.orange[2]);
      }
      if (kind === 'small') part.rect(2, 1, 2, 1, P.plaster[4]);
      bites.forEach(([middleX, middleY, radius]) => {
        if (radius <= 0) return;
        for (let y = 0; y < tall; y += 1) {
          for (let x = 0; x < wide; x += 1) {
            const distance = Math.hypot(x - middleX, y - middleY) + noiseAt(x, y, 3) * 0.8;
            if (distance < radius) part.context.clearRect(x, y, 1, 1);
            else if (distance < radius + 1.8 && part.context.getImageData(x + 1, y + 1, 1, 1).data[3] > 0) part.dot(x, y, CRUMB[noiseAt(x, y) > 0.4 ? 2 : 1]);
          }
        }
      });
    }, wide + 2, tall + 2);
  };

  const drawStoneRoom = (layer, floorTop) => {
    const wall = ['#4a4362', '#665e80', '#716a8b', '#7d7696'];
    const [joint, dark, light] = ['#38314e', '#594f70', '#695f80'];
    drawFlatWall(layer, { x: 0, y: 0, wide: WIDE, high: floorTop, ramp: wall, long: 12, course: 6 });
    layer.rect(0, floorTop - 1, WIDE, 1, joint);
    layer.rect(0, floorTop, WIDE, TALL - floorTop, dark);
    let y = floorTop;
    for (let row = 0; y < TALL; row += 1) {
      const tall = 3 + row;
      for (let x = -10 + (row % 2) * 9; x < WIDE; x += 18) {
        layer.rect(x, y, 17, tall - 1, noiseAt(x, row) > 0.5 ? light : dark);
        layer.rect(x + 17, y, 1, tall, joint);
      }
      layer.rect(0, y + tall - 1, WIDE, 1, joint);
      y += tall;
    }
  };

  // The lamp of the cellar. aside: how far it swings.
  const cellarLamp = () => {
    const sprite = outlinedOnce((part) => {
      part.rect(2, 1, 3, 1, P.stone[3]);
      part.rect(1, 2, 5, 1, P.stone[2]);
      part.rect(1, 3, 5, 4, P.gold[4]);
      part.rect(3, 3, 1, 4, '#ffffff');
      part.rect(1, 7, 5, 1, P.stone[2]);
    }, 7, 9);
    return (layer, x, top, aside = 0) => {
      const middle = x + 1 + Math.round(aside);
      layer.line(x + 1, 0, middle, top - 1, OUTLINE);
      layer.stamp(sprite, middle - 3, top - 1);
    };
  };

  const ROUND = 6; // seconds, the same for all five
  const SHELVES = [13, 25, 37];
  const MAN = { x: 50, floor: 49 };
  const LAMP = { x: 51, top: 6 };
  const DOOR = { x: 65, y: 8, wide: 24, tall: 36 };
  const LOAF_KINDS = ['long', 'round', 'long', 'small', 'round', 'long', 'small'];
  const LOAF_WIDTHS = { long: 13, round: 9, small: 6 };
  const PLUME = [P.white[2], P.white[3], P.white[4]];

  // ---- the man with the white mask. His right arm, the pot and the smoke are drawn apart, because they move.
  const inLayers = (id, layers) => ({
    id,
    isWithoutOutline: true, // each layer has its own
    animal(sprite, pose) {
      const left = SPRITE.footX - 6;
      const top = SPRITE.footY - 24;
      layers.forEach((draw) => sprite.outlined((part) => draw(gridBrush(part, left, top, false), pose)));
    },
  });
  const LEATHER = P.dirt;
  const coat = (brush, pose) => {
    const rows = TROUSER_ROWS[pose.legs];
    const colors = { P: P.black[2], p: P.black[1], K: P.brown[2], k: P.brown[1] };
    LOOK_TOOLS.paint(brush, rows, colors, 0, 24 - rows.length);
    brush(2, 9, 8, 1, LEATHER[3]);
    brush(1, 10, 10, 11, LEATHER[2]);
    brush(1, 10, 2, 11, LEATHER[3]);
    brush(9, 10, 2, 11, LEATHER[1]);
    brush(0, 16, 2, 5, LEATHER[3]);
    brush(10, 16, 2, 5, LEATHER[1]);
    brush(6, 10, 1, 11, LEATHER[0]);
    brush(1, 16, 10, 1, P.brown[0]);
    brush(6, 16, 2, 1, P.gold[3]);
  };
  const hangingArm = (brush) => {
    brush(-1, 10, 3, 6, LEATHER[2]);
    brush(-1, 10, 1, 6, LEATHER[3]);
    brush(1, 10, 1, 6, LEATHER[1]);
    brush(-1, 16, 3, 1, P.brown[3]);
    brush(-1, 17, 3, 1, P.brown[2]);
  };
  const maskedFace = (brush, pose) => {
    const skin = P.skin;
    brush(2, -1, 8, 1, skin[4]);
    brush(1, 0, 10, 8, skin[3]);
    brush(1, 1, 1, 7, skin[2]);
    brush(10, 1, 1, 7, skin[2]);
    [5, 8].forEach((x) => {
      if (pose.eyesClosed) brush(x, 5, 1, 1, skin[1]);
      else brush(x, 4, 1, 2, OUTLINE);
    });
    brush(4, 2, 2, 1, P.brown[1]);
    brush(8, 2, 2, 1, P.brown[1]);
    brush(1, 6, 3, 1, P.white[2]);
    brush(1, 8, 3, 1, P.white[2]);
    brush(3, 6, 8, 3, P.white[4]);
    brush(4, 9, 6, 1, P.white[2]);
    brush(6, 5, 2, 1, P.white[4]);
    brush(4, pose.mouthOpen ? 8 : 7, 7, 1, P.white[2]);
    brush(1, 1, 2, 4, P.brown[2]);
  };
  const wideHat = (brush) => {
    brush(3, -6, 6, 1, P.brown[3]);
    brush(2, -5, 8, 4, P.brown[2]);
    brush(2, -5, 3, 4, P.brown[3]);
    brush(9, -5, 1, 4, P.brown[1]);
    brush(2, -2, 8, 1, P.gold[2]);
    brush(-3, -1, 18, 1, P.brown[3]);
    brush(-3, 0, 18, 1, P.brown[1]);
  };
  const bald = (brush) => { // what is under the hat
    brush(2, -2, 8, 2, P.skin[3]);
    brush(3, -2, 3, 1, P.skin[4]);
    brush(1, -1, 2, 3, P.brown[2]);
  };

  const makeMan = () => {
    const withHat = actorOf(inLayers('csotany-jo-man', [coat, hangingArm, maskedFace, wideHat]));
    const withoutHat = actorOf(inLayers('csotany-jo-man-bald', [coat, maskedFace, bald]));
    const arm = armOf(LEATHER, P.brown);
    const hat = outlinedOnce((part) => wideHat(gridBrush(part, 5, 8, false)), 22, 11);
    const pot = outlinedOnce((part) => {
      part.rect(1, 1, 7, 5, P.stone[2]);
      part.rect(1, 1, 2, 5, P.stone[3]);
      part.rect(7, 1, 1, 5, P.stone[1]);
      part.rect(2, 6, 5, 1, P.stone[1]);
      [[3, 3], [5, 3], [4, 4]].forEach(([x, y]) => part.rect(x, y, 1, 1, P.orange[3]));
    }, 9, 8);
    const potAt = (handX, handY, swing) => [handX + Math.sin(swing) * 8, handY + Math.cos(swing) * 8];
    const drawPot = (layer, handX, handY, swing) => {
      const [x, y] = potAt(handX, handY, swing);
      layer.line(Math.round(handX), Math.round(handY), Math.round(x - 2), Math.round(y - 2), P.stone[3]);
      layer.line(Math.round(handX), Math.round(handY), Math.round(x + 2), Math.round(y - 2), P.stone[3]);
      layer.stamp(pot, x - 4, y - 3);
    };
    return { withHat, withoutHat, arm, hat, drawPot, potAt };
  };
  const HAND = { x: 11, y: -15 }; // of the right arm, from his feet

  const drawManWithPot = (man, layer, options, swing, hand = HAND) => {
    const { x = MAN.x, drop = 0 } = options;
    const handX = x + hand.x;
    const handY = MAN.floor + hand.y + drop;
    man.withHat(layer, x, MAN.floor, options);
    man.drawPot(layer, handX, handY, swing);
    man.arm(layer, x + 4, MAN.floor - 12 + drop, hand.x - 4, hand.y + 12);
    return man.potAt(handX, handY, swing);
  };

  // Smoke that rises from a place. It bends to where the pot has been.
  const drawSmoke = (layer, time, x, y, swing, strength = 1) => {
    const PUFFS = 6;
    for (let i = 0; i < PUFFS; i += 1) {
      const share = (((time / 3 + i / PUFFS) % 1) + 1) % 1;
      const aside = Math.sin(share * 5 + i * 1.3) * 1.6 * share + swing * share * 4;
      const radius = 1 + share * 2.4;
      const fade = (share < 0.12 ? share / 0.12 : 1 - share * 0.85) * strength;
      drawPuff(layer, x + aside, y - 3 - share * 26, radius, PLUME, fade);
    }
  };

  // ---- the storeroom
  const makeStoreroom = () => {
    const sky = drawnOnce((layer) => { // what is seen when the door is open
      layer.rect(0, 0, WIDE, TALL, '#232a68');
      layer.rect(0, 26, WIDE, 26, '#3c4488');
      [[69, 13], [74, 18], [84, 12], [80, 21], [71, 24]].forEach(([x, y]) => layer.dot(x, y, '#dfe4ff'));
      fillDisc(layer, 82, 17, 2, '#fff3cf');
      fillCorners(layer, [[60, 44], [70, 33], [80, 36], [94, 31], [94, 44]], '#2f5a5c');
      fillCorners(layer, [[70, 44], [86, 44], [80, 35], [78, 35]], '#a08a7c');
    });
    const room = drawnOnce((layer) => {
      drawStoneRoom(layer, 43);
      layer.outlined((part) => [2, 37].forEach((left) => { // the rack
        part.rect(left, 6, 3, 41, P.wood[2]);
        part.rect(left, 6, 1, 41, P.wood[3]);
      }));
      SHELVES.forEach((y) => {
        layer.outlined((part) => {
          part.rect(1, y, 40, 2, P.wood[3]);
          part.rect(1, y, 40, 1, P.wood[4]);
        });
        for (let left = 10; left < 38; left += 17) layer.rect(left, y + 1, 3, 1, P.wood[2]);
      });
    });
    const loafPlaces = [];
    SHELVES.forEach((floor, row) => {
      let x = 6;
      for (let i = row * 2; ; i += 1) {
        const kind = LOAF_KINDS[i % LOAF_KINDS.length];
        if (x + LOAF_WIDTHS[kind] > 38) return;
        loafPlaces.push({ x, floor, kind });
        x += LOAF_WIDTHS[kind] + 2;
      }
    });
    const loaves = drawnOnce((layer) => loafPlaces.forEach(({ x, floor, kind }) => {
      const loaf = drawLoaf(kind);
      layer.stamp(loaf, x - 1, floor - loaf.height + 1);
    }));
    const frame = drawnOnce((layer) => {
      layer.outlined((part) => {
        part.rect(61, 9, 32, 35, P.stone[3]);
        part.rect(64, 6, 26, 3, P.stone[3]);
        part.rect(68, 4, 18, 2, P.stone[3]);
        [[61, 15], [61, 27], [90, 15], [90, 27], [61, 38], [90, 38]].forEach(([x, y]) => part.rect(x, y, 3, 1, P.stone[1]));
      });
      layer.outlined((part) => {
        part.rect(65, 11, 24, 33, P.wood[2]);
        part.rect(68, 8, 18, 3, P.wood[2]);
      });
      layer.context.clearRect(65, 11, 24, 33);
      layer.context.clearRect(68, 8, 18, 3);
    });
    const leaf = drawnOnce((layer) => {
      layer.rect(65, 11, 24, 33, P.wood[2]);
      layer.rect(68, 8, 18, 3, P.wood[2]);
      [70, 76, 82].forEach((x) => layer.rect(x, 9, 1, 35, P.wood[1]));
      [66, 72, 78, 84].forEach((x) => layer.rect(x, 12, 1, 31, P.wood[3]));
      [15, 36].forEach((y) => {
        layer.rect(65, y, 24, 2, P.stone[2]);
        [67, 73, 79, 85].forEach((x) => layer.rect(x, y, 1, 1, P.stone[4]));
      });
    });
    const bar = outlinedOnce((part) => {
      part.rect(1, 1, 30, 4, P.wood[3]);
      part.rect(1, 1, 30, 1, P.wood[4]);
    }, 32, 6);
    const holders = outlinedOnce((part) => [66, 85].forEach((x) => part.rect(x, 24, 3, 6, P.stone[3])));
    const lock = outlinedOnce((part) => part.rect(1, 1, 2, 3, P.gold[3]), 4, 5);
    const night = drawnOnce((layer) => drawDark(layer, [[52, 14, 66]], { color: '14, 9, 40', most: 0.4, warmth: 0.13 }));
    const lamp = cellarLamp();
    return {
      small: roachPainter(),
      tiny: tinyRoachPainter(),
      loafPlaces,
      sky,
      // open: 0 - 1. barUp: how high the bar is above its place. passing: whoever is in the doorway.
      back(layer, { open = 0, barUp = 0, hasBar = true, shake = 0, passing = null } = {}) {
        layer.stamp(room);
        layer.stamp(loaves);
        if (open > 0) {
          const { x, y, wide, tall } = DOOR;
          layer.context.drawImage(sky.canvas, x, y, wide, tall, x, y, wide, tall);
          if (passing) within(layer, x, y, wide, tall, passing);
          const leafWide = Math.max(3, Math.round(wide * (1 - open)));
          const isNarrow = leafWide < 5;
          layer.context.imageSmoothingEnabled = false;
          layer.context.drawImage(leaf.canvas, x, y, wide, tall, x + wide - leafWide, y, leafWide, tall);
          layer.rect(x + wide - leafWide - 1, y + (isNarrow ? 0 : 3), 1, tall, OUTLINE);
        } else {
          layer.stamp(leaf, shake);
        }
        layer.stamp(frame);
        layer.stamp(holders);
        if (hasBar) layer.stamp(bar, 61 + shake, 24 - Math.round(barUp));
        if (open < 0.05) layer.stamp(lock, 67 + shake, 31);
      },
      lampAndNight(layer) {
        lamp(layer, LAMP.x, LAMP.top, 0);
        layer.stamp(night);
      },
      // Here and there a crust shines.
      shine(layer, time) {
        loafPlaces.forEach(({ x, floor }, index) => {
          if (index % 2) return;
          drawSparkle(layer, x + 3, floor - 5, againShare(time, ROUND, 0.4 + index * 0.62, 0.5), P.gold[4]);
        });
      },
    };
  };

  const quietSwing = (time) => wave(time, ROUND / 2) * 0.42;
  const drawQuietMan = (man, layer, time, strength = 1) => {
    const breath = wave(time, ROUND / 2, 0.3) > 0.2 ? 1 : 0;
    const eyesClosed = isBlinking(time, ROUND, 1.6) || isBlinking(time, ROUND, 1.95) || isBlinking(time, ROUND, 4.7);
    const swing = quietSwing(time);
    const [potX, potY] = drawManWithPot(man, layer, { drop: breath, eyesClosed }, swing);
    drawSmoke(layer, time, potX, potY, -swing * 2, strength);
  };

  // ---- 1: the pot swings, and there is peace
  const usual = {
    intro: 0,
    loop: ROUND,
    make() {
      const store = makeStoreroom();
      const man = makeMan();
      return (layer, time) => {
        store.back(layer);
        store.lampAndNight(layer);
        store.shine(layer, time);
        drawQuietMan(man, layer, time);
      };
    },
  };

  MOVING_PICTURES['roaches-good'] = usual;
}
