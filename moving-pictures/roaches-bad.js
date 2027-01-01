// Roaches are in the storeroom, and they eat the bread. Five moving versions.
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

  // Somebody small who goes from point to point and always waits a little. The last point is followed by the first one.
  const crawlAt = (time, seconds, points, shift = 0) => {
    const turn = (((time / seconds + shift) % 1) + 1) % 1;
    const place = turn * points.length;
    const index = Math.floor(place);
    const [fromX, fromY] = points[index];
    const [toX, toY] = points[(index + 1) % points.length];
    const walked = clamp((place - index - 0.35) / 0.55, 0, 1);
    const isWalking = walked > 0 && walked < 1;
    const x = mix(fromX, toX, walked);
    const y = mix(fromY, toY, walked);
    const isAcross = Math.abs(toX - fromX) >= Math.abs(toY - fromY);
    const across = toX > fromX ? 'right' : 'left';
    const along = toY > fromY ? 'down' : 'up';
    const way = isAcross ? across : along;
    return { x, y, way, isWalking };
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

  const drawBarrel = (layer, x, floor) => {
    layer.outlined((part) => {
      part.rect(x + 1, floor - 15, 12, 15, P.wood[2]);
      part.rect(x, floor - 12, 14, 9, P.wood[2]);
      part.rect(x + 2, floor - 15, 3, 15, P.wood[3]);
      [x + 5, x + 9].forEach((left) => part.rect(left, floor - 15, 1, 15, P.wood[1]));
      part.rect(x + 1, floor - 15, 12, 1, P.wood[4]);
      [floor - 13, floor - 4].forEach((y) => {
        part.rect(x, y, 14, 2, P.stone[2]);
        part.rect(x + 2, y, 3, 1, P.stone[4]);
      });
    });
  };

  const drawSack = (layer, x, floor, isTorn = false) => {
    layer.outlined((part) => {
      part.rect(x + 4, floor - 16, 6, 2, P.plaster[2]);
      part.rect(x + 5, floor - 14, 4, 1, P.dirt[2]);
      part.rect(x + 2, floor - 13, 10, 2, P.plaster[1]);
      part.rect(x + 1, floor - 11, 12, 5, P.plaster[1]);
      part.rect(x, floor - 6, 14, 6, P.plaster[1]);
      part.rect(x + 2, floor - 11, 3, 9, P.plaster[2]);
      part.rect(x + 11, floor - 8, 2, 8, P.plaster[0]);
      part.rect(x + 6, floor - 12, 1, 4, P.plaster[0]);
    });
    if (!isTorn) return;
    layer.outlined((part) => part.rect(x + 5, floor - 7, 5, 4, P.dirt[0]));
    layer.outlined((part) => {
      part.rect(x + 6, floor - 5, 3, 3, P.gold[3]);
      part.rect(x + 3, floor - 2, 9, 1, P.gold[3]);
      part.rect(x + 1, floor - 1, 13, 1, P.gold[2]);
      [4, 8, 11].forEach((right) => part.rect(x + right, floor - 2, 1, 1, P.gold[4]));
    });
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
  const LAMP = { x: 47, top: 9 };
  const ROUND_LOAF = { left: 36, top: 31 };
  const LONG_LOAF = { left: 46, top: 32 };

  const drawCellar = (layer) => {
    drawStoneRoom(layer, 40);
    [[-8, 34], [32, 32], [70, 34]].forEach(([x, wide]) => { // vaults
      for (let column = 0; column < wide; column += 1) {
        const share = (column + 0.5) / wide - 0.5;
        const top = Math.round(6 + 13 * (share * 2) ** 4);
        layer.rect(x + column, top, 1, 40 - top, '#2c2544');
        layer.rect(x + column, top - 2, 1, 2, P.stone[3]);
        layer.dot(x + column, top, OUTLINE);
      }
    });
  };

  const drawBasket = (layer) => layer.outlined((part) => {
    part.rect(36, 40, 24, 8, P.wood[3]);
    part.rect(35, 39, 26, 2, P.wood[4]);
    for (let x = 38; x < 60; x += 4) part.rect(x, 41, 2, 7, P.wood[2]);
  });

  const makeCellar = () => {
    const room = drawnOnce(drawCellar);
    const things = drawnOnce((layer) => {
      [2, 17].forEach((x) => drawBarrel(layer, x, 44));
      drawBarrel(layer, 9, 30);
      drawSack(layer, 80, 44);
    });
    const sacks = [false, true].map((isTorn) => drawnOnce((layer) => drawSack(layer, 66, 47, isTorn)));
    const basket = drawnOnce(drawBasket);
    const roundLoaves = [0, 1.6, 2.4, 3].map((radius) => drawLoaf('round', [[1, 1, radius]]));
    const longLoaves = [0, 2, 3, 4].map((radius) => drawLoaf('long', [[11, 1, radius]]));
    const night = drawnOnce((layer) => drawDark(layer, [[48, 14, 48]], { color: '14, 9, 40', most: 0.6, warmth: 0.14 }));
    return {
      small: roachPainter(),
      tiny: tinyRoachPainter(),
      lamp: cellarLamp(),
      room: (layer) => layer.stamp(room),
      things: (layer, isTorn = true) => {
        layer.stamp(things);
        layer.stamp(sacks[isTorn ? 1 : 0]);
      },
      // eaten: 0 - 3, how much of the bread is gone
      bread(layer, eatenRound = 3, eatenLong = 3) {
        layer.stamp(basket);
        layer.stamp(roundLoaves[eatenRound], ROUND_LOAF.left, ROUND_LOAF.top);
        layer.stamp(longLoaves[eatenLong], LONG_LOAF.left, LONG_LOAF.top);
      },
      night: (layer) => layer.stamp(night), // the lamp hangs still, so the dark stands still, too
    };
  };

  const EYES = [[74, 20, 0.9], [80, 24, 2.3], [88, 19, 3.8], [1, 22, 5]]; // x, y, when they close
  const drawEyes = (layer, time, count = EYES.length) => EYES.slice(0, count).forEach(([x, y, at], index) => {
    const isAsleep = againShare(time, ROUND, at, 0.45) < 1;
    if (isAsleep) return;
    const look = wave(time, ROUND, index * 0.3) > 0.4 ? 1 : 0;
    layer.dot(x + look, y, '#ffd96a');
    layer.dot(x + 2 + look, y, '#ffd96a');
  });

  // [points of the way, where the walk begins]. The first point is the place in the picture of today.
  const ON_FLOOR = [
    { points: [[24, 51], [30, 51], [27, 51]], isFlipped: false },
    { points: [[62, 51], [56, 51], [60, 51]], isFlipped: true },
    { points: [[82, 51], [77, 51], [84, 51]], isFlipped: true },
    { points: [[5, 51], [9, 51], [3, 51]], isFlipped: false },
    { points: [[18, 29], [14, 29], [20, 29]], isFlipped: false },
  ];
  const ON_WALL = [
    { points: [[30, 18], [30, 12], [26, 12], [30, 12]], way: 'up' },
    { points: [[66, 12], [66, 17], [66, 9]], way: 'down' },
    { points: [[68, 24], [68, 19], [68, 28]], way: 'up' },
    { points: [[29, 30], [29, 35], [29, 27]], way: 'down' },
    { points: [[65, 33], [65, 28], [65, 31]], way: 'up' },
    { points: [[86, 36], [86, 32], [84, 32], [86, 32]], way: 'up' },
    { points: [[74, 38], [70, 38], [76, 38]], way: 'left' },
  ];

  const stepOf = (time, isWalking) => (isWalking ? Math.floor(time * 9) % 2 : 0);

  const drawWalker = (cellar, layer, time, { points, isFlipped }, index) => {
    const { x, y, way, isWalking } = crawlAt(time, ROUND, points);
    const turned = isWalking ? way === 'left' : isFlipped;
    const feelers = Math.floor(time * 2 + index * 0.7) % 2;
    cellar.small(layer, x, y, { isFlipped: turned, step: stepOf(time + index * 0.05, isWalking), feelers });
  };
  const drawCrawler = (cellar, layer, time, { points, way }) => {
    const place = crawlAt(time, ROUND, points);
    cellar.tiny(layer, place.x, place.y, place.isWalking ? place.way : way, stepOf(time, place.isWalking));
  };
  // The one on the bread bites three times in every second, and then it looks up.
  const drawEater = (cellar, layer, time) => {
    const isEating = wave(time, ROUND / 2) > -0.4;
    const bite = isEating && Math.floor(time * 6) % 2 ? 1 : 0;
    const step = isEating ? 0 : Math.floor(time * 2) % 2;
    cellar.small(layer, 43, 34 + bite, { feelers: bite, step });
  };
  const drawCrumbs = (layer, time, isRaining = true) => {
    [[40, 50, 2, 2], [48, 51, 1, 1], [56, 50, 1, 2]].forEach(([x, y, wide, tone]) => layer.rect(x, y - 1, wide, 1, CRUMB[tone]));
    if (!isRaining) return;
    for (let i = 0; i < 4; i += 1) {
      const share = againShare(time, ROUND / 2, 0.15 + i * 0.5, 0.5);
      if (share >= 1) continue;
      const x = 51 + (i % 2 ? 4 : -3) * share + i;
      const y = 33 + share * share * 16;
      layer.dot(x, y, CRUMB[2 - (i % 2)]);
    }
  };

  const drawQuietCellar = (cellar, layer, time) => {
    cellar.room(layer);
    cellar.lamp(layer, LAMP.x, LAMP.top, 0);
    cellar.things(layer);
    cellar.bread(layer);
    drawEater(cellar, layer, time);
    ON_FLOOR.forEach((walker, index) => drawWalker(cellar, layer, time, walker, index));
    ON_WALL.forEach((crawler) => drawCrawler(cellar, layer, time, crawler));
    drawCrumbs(layer, time);
    cellar.night(layer);
    drawEyes(layer, time);
  };

  // ---- 1: they walk about as if the cellar were theirs
  const usual = {
    intro: 0,
    loop: ROUND,
    make() {
      const cellar = makeCellar();
      return (layer, time) => drawQuietCellar(cellar, layer, time);
    },
  };

  MOVING_PICTURES['roaches-bad'] = usual;
}
