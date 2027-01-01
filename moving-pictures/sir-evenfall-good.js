// Evening picture: the knight has beaten the dragon in its cave.
{
  // ==== small tools for everything that moves ====
  const P = PALETTE;
  const { width: WIDE, height: HIGH } = DEAL_PICTURE;
  const FULL_TURN = Math.PI * 2;

  // A wave between -1 and 1. One round takes "seconds".
  const wave = (time, seconds, shift = 0) => Math.sin(FULL_TURN * (time / seconds + shift));
  const shareIn = (time, from, to) => clamp((time - from) / (to - from), 0, 1);

  // How something gets from stop to stop: soft, even, falling, thrown up, or a bit too far and back.
  const soft = (share) => share * share * (3 - 2 * share);
  const falling = (share) => share * share;

  // The value at a moment, from a list of [moment, value, how it got there].
  const along = (time, stops) => {
    const next = stops.findIndex(([moment]) => time < moment);
    if (next === 0) return stops[0][1];
    if (next < 0) return stops.at(-1)[1];
    const [fromTime, from] = stops[next - 1];
    const [toTime, to, curve = soft] = stops[next];
    const share = curve(shareIn(time, fromTime, toTime));
    return from + (to - from) * share;
  };

  const drawn = (draw, wide = WIDE, high = HIGH) => {
    const layer = new PixelLayer(wide, high);
    draw(layer);
    return layer;
  };
  const drawnWithLine = (draw, wide = WIDE, high = HIGH) => drawn((layer) => layer.outlined(draw), wide, high);

  const faded = (layer, strength, draw) => {
    layer.context.globalAlpha = clamp(strength, 0, 1);
    draw();
    layer.context.globalAlpha = 1;
  };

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

  // Puffs that rise, grow and get thin. Each is [x, y, radius, strength].
  const drawPuffs = (layer, puffs, color = P.white[3]) => {
    puffs.forEach(([x, y, radius, strength]) => {
      faded(layer, strength, () => fillDisc(layer, Math.round(x), Math.round(y), Math.round(radius), color));
    });
  };
  const risingPuffs = (time, seconds, { x, y, count = 4, high = 20, sway = 2, grow = 3, strength = 0.42 }) => Array.from({ length: count }, (_, i) => {
    const share = (time / seconds + i / count) % 1;
    const side = Math.sin((share * 1.5 + i * 0.3) * FULL_TURN) * sway * share;
    const fade = Math.min(1, share * 6) * (1 - share);
    return [x + side, y - share * high, 1 + share * grow, fade * strength * 1.6];
  });

  // A coin that turns: 0 is its face, 2 its edge.
  const COIN_TURNS = [5, 3, 1, 3].map((across) => drawnWithLine((part) => {
    const left = 4 - Math.floor(across / 2);
    if (across === 5) {
      drawPictureCoin(part, 2, 2);
      return;
    }
    part.rect(left, 2, across, 5, P.gold[3]);
    part.rect(left, 2, 1, 5, P.gold[4]);
    if (across === 3) part.rect(left + 2, 2, 1, 5, P.gold[1]);
  }, 9, 9));
  const drawCoin = (layer, x, y, turn = 0) => {
    const index = ((Math.floor(turn) % 4) + 4) % 4;
    layer.stamp(COIN_TURNS[index], x - 2, y - 2);
  };

  // The hen Pip. "peck": 0 to 1, how deep her head is. "lift": how high she hops.
  const HENS = { right: drawHen(1), left: drawHen(-1) };
  const putMovingHen = (layer, x, floor, { isFlipped = false, peck = 0, lift = 0, sink = 0 } = {}) => {
    const { body, head } = isFlipped ? HENS.left : HENS.right;
    const side = isFlipped ? -1 : 1;
    const left = x - HEN_SPRITE.width / 2;
    const top = floor - HEN_SPRITE.floor - lift;
    layer.stamp(body, left, top + sink);
    layer.stamp(head, left + Math.round(peck * 2) * side, top + sink + Math.round(peck * 5));
  };

  // ==== the black knight, with a cape that flies and arms that move ====
  const CAPES = [[0, 0, 0, 0], [0, 0, -1, 0], [0, -1, -2, 0], [0, -1, -1, 0], [0, -2, -5, 1], [-1, -4, -8, 3]]; // how far each part is out, and how much higher the hem is
  const drawCape = (brush, [first, second, third, up]) => {
    const coat = P.black;
    brush(-3 + first, 10, 9 - first, 5, coat[2]);
    brush(-4 + second, 14 - Math.ceil(up / 3), 9 - second, 5, coat[2]);
    brush(-5 + third, 18 - up, 9 - third, 5, coat[2]);
    brush(-3 + first, 11, 1, 5, coat[3]);
    brush(-4 + second, 15 - Math.ceil(up / 3), 1, 5, coat[3]);
    brush(-5 + third, 19 - up, 1, 4, coat[3]);
    brush(-1 + third, 15, 1, 8 - up, coat[1]);
  };
  const drawBlade = (brush, x, y, long) => {
    brush(x, y, 2, long, P.white[4]);
    brush(x + 1, y + 1, 1, long - 1, P.white[1]);
  };
  const drawHilt = (brush, x, y) => {
    brush(x - 2, y, 6, 1, P.red[3]);
    brush(x, y + 1, 2, 3, P.wood[2]);
    brush(x, y + 4, 2, 1, P.red[3]);
  };
  const SWORD_ARMS = {
    front: (brush) => {
      drawBlade(brush, 14, -9, 19);
      drawHilt(brush, 14, 10);
      brush(10, 13, 2, 3, P.black[1]);
      brush(12, 11, 3, 2, P.black[3]);
      brush(12, 12, 3, 1, P.black[1]);
    },
    high: (brush) => {
      drawBlade(brush, 14, -19, 19);
      drawHilt(brush, 14, 0);
      brush(11, 3, 3, 8, P.black[2]);
      brush(11, 3, 1, 8, P.black[3]);
      brush(12, 1, 3, 3, P.black[3]);
    },
    slanted: (brush) => { // up and to the front
      for (let step = 0; step < 15; step += 1) {
        brush(16 + step, -1 - step, 2, 2, P.white[4]);
        brush(17 + step, -step, 1, 1, P.white[1]);
      }
      [[13, -2], [14, -1], [15, 0], [16, 1], [17, 2]].forEach(([x, y]) => brush(x, y, 2, 1, P.red[3]));
      brush(13, 2, 2, 2, P.wood[2]);
      brush(10, 7, 3, 4, P.black[2]);
      brush(11, 4, 3, 4, P.black[3]);
      brush(13, 2, 3, 3, P.black[3]);
    },
    forward: (brush) => {
      brush(17, 10, 13, 2, P.white[4]);
      brush(18, 11, 12, 1, P.white[1]);
      brush(16, 8, 1, 6, P.red[3]);
      brush(14, 10, 2, 2, P.wood[2]);
      brush(10, 11, 5, 3, P.black[3]);
      brush(10, 13, 5, 1, P.black[1]);
    },
    down: (brush) => { // the tip on the floor, the hand on the hilt
      brush(14, 11, 2, 13, P.white[4]);
      brush(15, 11, 1, 12, P.white[1]);
      brush(12, 10, 6, 1, P.red[3]);
      brush(14, 7, 2, 3, P.wood[2]);
      brush(10, 10, 3, 3, P.black[2]);
      brush(12, 8, 4, 2, P.black[3]);
    },
    none: (brush) => {
      brush(10, 11, 3, 5, P.black[2]);
      brush(10, 16, 3, 2, P.black[3]);
    },
    surprised: (brush) => { // both hands up, without a sword
      brush(10, 8, 3, 3, P.black[2]);
      brush(12, 4, 2, 5, P.black[3]);
      brush(-2, 8, 3, 3, P.black[2]);
      brush(-3, 4, 2, 5, P.black[3]);
    },
  };
  const SWORD_BEGINS = 12; // the sword of his own look is right of this
  const knightWith = (look, { cape = 0, arm = 'front', more = {} } = {}) => {
    const back = (brush) => drawCape(brush, CAPES[cape]);
    const front = (brush, pose) => {
      const withoutSword = (x, ...rest) => {
        if (x < SWORD_BEGINS) brush(x, ...rest);
      };
      look.front(withoutSword, pose);
      SWORD_ARMS[arm](brush);
    };
    const id = `moving-knight-${cape}-${arm}-${Object.keys(more).join('-')}`;
    return { ...look, ...more, id, raised: 'right', back, front };
  };
  const knightActor = (look, more = {}) => {
    const known = new Map();
    return (layer, x, floor, { cape = 0, arm = 'front', ...pose } = {}) => {
      const key = `${cape}-${arm}`;
      if (!known.has(key)) {
        const own = knightWith(look, { cape, arm, more });
        known.set(key, actorOf(own));
      }
      known.get(key)(layer, x, floor, pose);
    };
  };

  // ==== the whole dragon, with wings that beat ====
  const DRAGON_BODY = [
    '................................................', '................................................', '................................................',
    '................................................', '................................................', '................................................',
    '................................................', '................................................', '................................................',
    '................................................',
    '..............Hh................................',
    '.............HH.................................',
    '...........HHHh.................................',
    '.......llldHHh..................................',
    '......lggggdd...................................',
    '.....lggggggb...................................',
    '...llgggggggbdll...........................d....',
    '.llggggggegbbbdgglllll....................wYY...',
    'lgggggggggbbbadggggggggglll...............Yyyyy.',
    'ggggggggbbbbadgggggggggggggll............yyyyBB.',
    'aeeeeeebbbaaadgggggggggggggggll.........dyyBB...',
    '..aaaaaaaa..bgggggggggggggggggbll.....bbdBB.....',
    '.............abggbbggggggggbbbbgggllbbbdBd......',
    '..............wabbbaabbbbbbbbbaggggbbbaa........',
    '..............YYYaaYYbbYYyyybabbbbbbba..........',
    '...............yyYYYYYyyyyyyybaaaaaaa...........',
    '................yyyyyyyyyyy.....................',
    '...................yyyyy........................',
  ];
  const SHOULDER_ROW = 21;
  const WING_STARTS = [35, 33, 31, 28, 26, 25, 24, 23, 23, 23, 22, 22, 22, 21, 21, 21, 20, 21, 20, 19, 19, 19]; // the wing in front, row by row
  const WING_ENDS = [48, 48, 48, 48, 48, 48, 48, 48, 48, 48, 48, 48, 48, 48, 48, 48, 39, 39, 39, 38, 38, 29];
  const onlyColumns = (row, from, to) => [...row].map((letter, x) => (x >= from && x < to ? letter : '.')).join('');
  const wingRows = WING_STARTS.map((from, index) => onlyColumns(FLYING_DRAGON.rows[index], from, WING_ENDS[index]));
  const farWingRows = WING_STARTS.slice(0, 17).map((to, index) => {
    const row = onlyColumns(FLYING_DRAGON.rows[index], 16, to);
    return row.replace(/[^roOP]/g, '.');
  });
  // The wing for one moment of its beat: 1 is right up, 0 is flat, below 0 it is under the body.
  const beatenRows = (rows, beat) => {
    const placed = [];
    for (let up = -SHOULDER_ROW; up <= SHOULDER_ROW; up += 1) {
      const row = SHOULDER_ROW - Math.round(up / beat);
      if (rows[row] && up / beat >= 0) placed.push([SHOULDER_ROW - up, rows[row]]);
    }
    return placed;
  };
  const WING_BEATS = [1, 0.72, 0.34, -0.3, -0.62];
  const DRAGON_SPACE = { left: 4, top: 4, wide: 58, high: 48 };
  WING_BEATS.map((beat) => {
    const { left, top, wide, high } = DRAGON_SPACE;
    const putRows = (part, placed) => placed.forEach(([y, row]) => part.map([row], KNIGHT_ART_COLORS, left, top + y));
    return drawn((layer) => {
      layer.outlined((part) => {
        const farWing = beatenRows(farWingRows, beat);
        putRows(part, farWing);
      });
      layer.outlined((part) => {
        const nearWing = beatenRows(wingRows, beat);
        part.map(DRAGON_BODY, KNIGHT_ART_COLORS, left, top);
        putRows(part, nearWing);
      });
    }, wide, high);
  });

  // ==== the head of the dragon, cut into the head and the lower jaw ====
  const HEAD_LEFT = 35;
  const SPACE = 14; // rows above the drawing
  const TALL = 84;
  const JAW_ROWS = [38, 44];
  const JAW_END = 64; // the jaw hangs on the neck here
  const wholeHead = drawn((layer) => {
    const lastRow = GREAT_HEAD.rows.at(-1);
    const moreNeck = Array.from({ length: 18 }, (_, i) => (i % 5 === 1 ? lastRow.replaceAll('Y', 'y') : lastRow));
    const rows = [...GREAT_HEAD.rows, ...moreNeck];
    layer.outlined((part) => part.map(rows, KNIGHT_ART_COLORS, HEAD_LEFT, SPACE));
  }, WIDE, TALL);
  const jawTop = SPACE + JAW_ROWS[0];
  const jawHigh = JAW_ROWS[1] - JAW_ROWS[0];
  drawn((layer) => {
    layer.context.drawImage(wholeHead.canvas, 0, jawTop, JAW_END, jawHigh, 0, jawTop, JAW_END, jawHigh);
  }, WIDE, TALL);
  drawn((layer) => {
    layer.stamp(wholeHead);
    layer.context.clearRect(0, jawTop, JAW_END, jawHigh);
  }, WIDE, TALL);

  // 5 ==== the way home: the knight pulls the dragon and the gold through the sunset ====
  const wayHome = {
    intro: 0,
    loop: 8,
    make({ look }) {
      const LOOP = 8;
      const TILE = 96; // the near land is as wide as the picture, so it goes round without a seam
      const knight = knightActor(look);
      const SKY = [P.purple[1], P.purple[2], P.orange[1], P.orange[2], P.orange[3], P.orange[4]];
      const sky = drawn((layer) => {
        drawBandedSky(layer, SKY, 6);
        drawGlow(layer, 68, 30, 20, '255, 230, 150', 0.16);
        fillDisc(layer, 68, 30, 9, P.gold[4]);
      });
      const hillsOf = (color, edge, hills, floor) => drawn((layer) => {
        for (let x = 0; x < TILE; x += 1) {
          const heights = hills.map(([size, rounds, shift]) => size * Math.sin((x / TILE) * FULL_TURN * rounds + shift));
          const y = Math.round(floor - heights.reduce((sum, height) => sum + height, 0));
          layer.rect(x, y, 1, HIGH - y, color);
          layer.dot(x, y, edge);
        }
      });
      const farHills = hillsOf('#8a3550', '#b04a55', [[3, 1, 0.5], [2, 2, 2]], 32);
      const nearHills = hillsOf('#4c2a50', '#6d3a5c', [[2, 1, 3], [1.5, 3, 1]], 38);
      const addTown = (layer) => { // small houses and a tower on the hills
        [[12, 33], [22, 32], [60, 36], [70, 36]].forEach(([x, y]) => {
          layer.rect(x, y, 6, 6, '#3c2146');
          layer.rect(x - 1, y - 1, 8, 1, '#3c2146');
          layer.rect(x + 1, y - 2, 4, 1, '#3c2146');
          layer.rect(x + 2, y + 2, 2, 2, P.gold[3]);
        });
        layer.rect(34, 26, 5, 13, '#3c2146');
        layer.rect(33, 25, 7, 2, '#3c2146');
        layer.rect(36, 29, 1, 2, P.gold[3]);
      };
      addTown(nearHills);
      const ground = drawn((layer) => {
        layer.rect(0, 41, TILE, HIGH, P.grass[0]);
        layer.rect(0, 41, TILE, 1, P.grass[1]);
        layer.rect(0, 44, TILE, 6, P.dirt[3]);
        layer.rect(0, 44, TILE, 1, P.dirt[4]);
        layer.rect(0, 50, TILE, 1, P.dirt[2]);
        [[6, 47], [25, 46], [41, 48], [60, 46], [78, 48], [90, 46]].forEach(([x, y]) => layer.rect(x, y, 3, 1, P.dirt[2]));
        [[10, 43], [33, 42], [52, 43], [71, 42], [88, 43]].forEach(([x, y]) => {
          layer.dot(x, y, P.grass[2]);
          layer.dot(x + 2, y, P.grass[2]);
          layer.dot(x + 1, y - 1, P.grass[2]);
        });
      });
      const goRound = (layer, picture, moved) => {
        const shift = Math.floor(moved) % TILE;
        layer.stamp(picture, shift, 0);
        layer.stamp(picture, shift - TILE, 0);
      };
      const wheel = (layer, x, y, turn) => {
        layer.outlined((part) => fillDisc(part, x, y, 4, P.wood[2]));
        fillDisc(layer, x, y, 2, P.wood[1]);
        const isStraight = Math.floor(turn) % 2 === 0;
        const spokes = isStraight ? [[0, -3], [0, 3], [-3, 0], [3, 0]] : [[-2, -2], [2, 2], [-2, 2], [2, -2]];
        spokes.forEach(([right, down]) => layer.line(x, y, x + right, y + down, P.wood[4]));
        layer.dot(x, y, P.gold[3]);
      };
      // The load: gold, and the dragon that lies on it. Its head, its tail and its wing hang down.
      const droopAt = (x) => {
        if (x < 15) return 4;
        if (x < 20) return 19 - x;
        return x > 36 ? Math.round((x - 36) * 1.1) : 0;
      };
      const load = drawn((layer) => {
        drawGoldHeap(layer, 29, 25, 11, 36);
        layer.outlined((part) => {
          for (let x = 0; x < 48; x += 1) {
            DRAGON_BODY.forEach((row, y) => {
              const isOldEye = y === 17 && x === 9;
              const letter = isOldEye ? 'g' : row[x];
              const color = KNIGHT_ART_COLORS[letter];
              if (!color) return;
              part.dot(4 + x, 3 + y + droopAt(x), color);
            });
          }
        });
        layer.outlined((part) => {
          const near = beatenRows(wingRows, -0.45);
          near.forEach(([y, row]) => part.map([row.slice(20, 46)], KNIGHT_ART_COLORS, 24, 1 + y));
        });
        layer.map(['e.e', '.e.', 'e.e'], KNIGHT_ART_COLORS, 10, 24);
        layer.outlined((part) => part.rect(7, 28, 2, 3, P.red[3]));
      }, 64, 48);
      const cart = drawnWithLine((part) => {
        part.rect(0, 2, 51, 5, P.wood[3]);
        part.rect(0, 2, 51, 1, P.wood[4]);
        part.rect(0, 6, 51, 1, P.wood[2]);
        [9, 21, 33, 45].forEach((x) => part.rect(x, 2, 1, 5, P.wood[2]));
        part.rect(-4, 4, 4, 2, P.wood[2]);
      }, 60, 12);
      const BIRDS = [[18, 9, 0], [24, 12, 0.3], [13, 13, 0.6]];
      // Every four seconds a coin falls off, and the hen behind the cart has it.
      const drawHenBehind = (layer, time) => {
        const own = time % 4;
        const falls = shareIn(own, 1, 1.45);
        const isLying = own >= 1.45 && own < 1.62;
        if (falls > 0 && falls < 1) drawCoin(layer, 79 + falls * 4, 30 + falling(falls) * 15, own * 9);
        if (isLying) drawCoin(layer, 83, 45, 0);
        const peck = along(own, [[1.3, 0], [1.55, 1], [1.7, 1], [1.95, 0]]);
        const isRunning = peck === 0;
        const lift = isRunning ? arch((time * 3) % 1) * 2 : 0;
        putMovingHen(layer, 91, 50, { isFlipped: true, lift, peck });
      };
      return (layer, time) => {
        const way = (time / LOOP) * TILE * 2; // near land: two rounds
        layer.stamp(sky);
        goRound(layer, farHills, (time / LOOP) * TILE);
        BIRDS.forEach(([x, y, shift]) => {
          const isUp = wave(time, 0.8, shift) > 0;
          const placeX = Math.round(x + wave(time, LOOP, shift / 4) * 5);
          layer.rect(placeX - 2, y - (isUp ? 1 : 0), 2, 1, P.purple[0]);
          layer.rect(placeX + 1, y - (isUp ? 1 : 0), 2, 1, P.purple[0]);
          layer.dot(placeX, y, P.purple[0]);
        });
        goRound(layer, nearHills, (time / LOOP) * TILE);
        goRound(layer, ground, way);
        layer.rect(26, 47, 60, 1, 'rgba(40, 16, 40, .35)');
        layer.stamp(load, 25, 1); // the dragon lies still; only the wheels turn
        layer.stamp(cart, 28, 35);
        [36, 70].forEach((x) => wheel(layer, x, 43, way / 5));
        const snore = risingPuffs(time, 4, { x: 29, y: 21, count: 2, high: 15, sway: 2, grow: 2 });
        drawPuffs(layer, snore);
        layer.line(20, 34, 30, 39, P.orange[4]);
        layer.line(20, 35, 30, 40, P.orange[1]);
        const steps = TILE * 2 - way + 0.01;
        const stride = (steps * 7 * 14) / (TILE * 2); // fourteen steps in one round
        drawHenBehind(layer, time);
        knight(layer, 14, 47, { isFlipped: true, arm: 'front', cape: [2, 3, 4, 3][Math.floor(time * 2) % 4], legs: walkingLegs(stride), sink: Math.round(walkingSink(stride)) });
      };
    },
  };

  MOVING_PICTURES['sir-evenfall-good'] = wayHome;
}
