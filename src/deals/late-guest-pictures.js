// The evenings of the guests in cast/late-guest-looks.js. For those whom Blind Odile has seen there are two pictures: each shows the
// truth that her sentence was about, whatever the king has answered.
{
  const P = PALETTE;
  const { width, ground } = DEAL_PICTURE;
  const { ant, shellChest, whiteHorse, loaf } = LATE_TOOLS;
  const GLAD = { isSmiling: true };
  const TO_THE_LEFT = { isFlipped: true };
  const GLAD_TO_THE_LEFT = { isFlipped: true, isSmiling: true };
  const SAD_TO_THE_LEFT = { isFlipped: true, isTired: true };
  const SAD = { isTired: true };

  // ---- people and places
  const withFreeHands = (name) => ({ ...LATE_LOOKS[name], raised: undefined, front: undefined, id: `late-${name}-free` });
  const townsman = (index, more = {}) => {
    const usual = TOWNSPEOPLE[index % TOWNSPEOPLE.length];
    return { ...usual, ...more, id: `late-guest-townsman-${index}-${Object.values(more).join('-')}` };
  };
  const putTownspeople = (layer, places, options = GLAD) => places.forEach((x, index) => putFigure(layer, townsman(index), x, ground, options));
  const drawDay = (layer, { sky = P.blue[3], low = P.blue[4], land = P.grass } = {}) => {
    layer.rect(0, 0, width, 22, sky);
    layer.rect(0, 22, width, 25, low);
    layer.rect(0, ground - 6, width, 11, land[2]);
    layer.rect(0, ground - 6, width, 1, land[3]);
  };
  const CLOUDY = { sky: P.stone[2], low: P.stone[3] };
  const drawNight = (layer, moon = 82) => {
    drawEveningOutside(layer);
    drawPictureMoon(layer, moon, 10, 5);
  };
  const drawHouse = (layer, x, { roof = P.roof, wide = 20, tall = 14 } = {}) => layer.outlined((part) => {
    const top = ground - tall;
    part.rect(x, top, wide, tall, P.plaster[3]);
    part.rect(x + wide - 3, top, 3, tall, P.plaster[2]);
    [x, x + wide - 2].forEach((left) => part.rect(left, top, 2, tall, P.wood[2]));
    for (let row = 0; row < 8; row += 1) part.rect(x - 2 + row, top - 1 - row, wide + 4 - row * 2, 1, row % 3 ? roof[3] : roof[2]);
    part.rect(x + 4, ground - 8, 4, 8, P.wood[1]);
    part.rect(x + wide - 7, top + 4, 4, 4, P.blue[2]);
  });
  // The brush of a person, for somebody or something that stands at x.
  const drawAt = (layer, x, draw, floor = ground) => layer.outlined((part) => {
    draw((right, down, wide, tall, color) => part.rect(x + right, floor - 24 + down, wide, tall, color));
  });
  const dropCoins = (layer, places) => layer.outlined((part) => places.forEach(([x, y]) => drawPictureCoin(part, x, y)));
  const drawCoins = (layer, x, rows) => layer.outlined((part) => {
    for (let row = 0; row < rows; row += 1) {
      for (let i = 0; i < rows - row; i += 1) drawPictureCoin(part, x + i * 5 + row * 2.5, ground - 4 - row * 4);
    }
  });
  const drawBed = (layer, x, person) => {
    putFigure(layer, person, x + 6, ground - 3, SAD);
    layer.outlined((part) => {
      part.rect(x - 5, 28, 3, 19, P.wood[3]);
      part.rect(x - 2, 37, 25, 7, P.blue[3]);
      part.rect(x - 2, 37, 25, 1, P.blue[4]);
      part.rect(x - 2, 44, 25, 2, P.wood[2]);
      part.rect(x + 23, 35, 3, 12, P.wood[3]);
    });
  };

  // ---- Lord Ferdinand
  const drawEmptyChest = (layer, x) => layer.outlined((part) => {
    part.rect(x, 35, 24, 12, P.wood[3]);
    part.rect(x, 24, 24, 8, P.wood[2]);
    part.rect(x + 2, 32, 20, 3, OUTLINE);
    [x + 3, x + 18].forEach((band) => part.rect(band, 35, 3, 12, P.stone[3]));
    part.rect(x + 10, 36, 4, 4, P.gold[3]);
  });
  LATE_PICTURES['noble-good'] = (layer) => {
    drawEveningRoom(layer);
    drawCoins(layer, 8, 4);
    putFigure(layer, townsman(0), 44, ground, GLAD);
    putFigure(layer, LATE_LOOKS.noble, 78, ground);
  };
  LATE_PICTURES['noble-bad'] = (layer) => {
    drawEveningRoom(layer);
    drawEmptyChest(layer, 8);
    putFigure(layer, LATE_LOOKS.noble, 64, ground, GLAD);
    dropCoins(layer, [[36, 42], [46, 43]]);
    layer.outlined((part) => { // his sack
      part.rect(77, 34, 12, 13, P.dirt[3]);
      part.rect(80, 31, 6, 3, P.dirt[2]);
      part.rect(81, 38, 4, 4, P.gold[3]);
    });
  };

  // ---- the plant in the cellar
  const drawCellar = (layer) => drawEveningRoom(layer, P.stone);
  const drawGlow = (layer, x, y, radius) => [radius, radius - 5].forEach((size) => fillDisc(layer, x, y, size, 'rgba(200, 255, 170, 0.12)'));
  const drawStem = (part, color) => {
    [[45, 38, 9], [43, 30, 8], [46, 22, 8], [44, 15, 7]].forEach(([x, y, tall]) => part.rect(x, y, 4, tall, color));
    [[34, 34], [51, 28], [35, 22]].forEach(([x, y]) => {
      part.rect(x, y, 10, 3, P.leaf[3]);
      part.rect(x + 2, y - 1, 6, 1, P.leaf[4]);
    });
  };
  LATE_PICTURES['cellar-good'] = (layer) => {
    drawCellar(layer);
    drawGlow(layer, 46, 18, 22);
    layer.outlined((part) => drawStem(part, P.leaf[4]));
    layer.outlined((part) => { // the open bud
      [[36, 8], [52, 8], [40, 3], [48, 3]].forEach(([x, y]) => part.rect(x, y, 7, 7, P.pink[4]));
      fillDisc(part, 47, 11, 5, P.gold[3]);
      part.rect(44, 8, 3, 2, P.gold[4]);
      part.rect(47, 4, 1, 3, P.wood[2]);
    });
    putFigure(layer, withFreeHands('cellar'), 74, ground, GLAD_TO_THE_LEFT);
  };
  LATE_PICTURES['cellar-bad'] = (layer) => {
    drawCellar(layer);
    drawGlow(layer, 34, 22, 20);
    layer.outlined((part) => { // it has a mouth now
      part.rect(28, 28, 6, 19, P.leaf[3]);
      part.rect(18, 8, 28, 9, P.leaf[4]);
      part.rect(20, 5, 22, 3, P.leaf[4]);
      part.rect(20, 17, 24, 6, P.red[1]);
      part.rect(18, 23, 28, 5, P.leaf[3]);
      [21, 27, 33, 39].forEach((x) => part.rect(x, 17, 2, 2, P.white[4]));
      [24, 30, 36].forEach((x) => part.rect(x, 21, 2, 2, P.white[4]));
      [26, 36].forEach((x) => part.rect(x, 9, 3, 3, OUTLINE));
    });
    [[46, 20], [54, 34]].forEach(([x, y]) => layer.outlined((part) => loaf((right, down, wide, tall, color) => part.rect(x + right, y + down, wide, tall, color), 0, 0)));
    putFigure(layer, withFreeHands('cellar'), 78, ground, SAD_TO_THE_LEFT);
  };
  LATE_PICTURES['cellar-withered'] = (layer) => {
    drawCellar(layer);
    layer.outlined((part) => {
      part.rect(34, 32, 3, 15, P.dirt[2]);
      part.rect(36, 30, 12, 3, P.dirt[2]);
      part.rect(46, 32, 3, 9, P.dirt[2]);
      part.rect(43, 40, 8, 5, P.dirt[3]);
      part.rect(24, 42, 11, 3, P.dirt[3]);
    });
    putFigure(layer, townsman(0), 74, ground, SAD_TO_THE_LEFT);
  };

  // ---- the ants
  const antWithLoaf = (brush) => {
    ant(brush, 0);
    loaf(brush, -1, 15);
  };
  LATE_PICTURES['ants-war'] = (layer) => {
    drawNight(layer);
    drawHouse(layer, 4, { wide: 24, tall: 18 });
    [36, 52, 68, 84].forEach((x) => drawAt(layer, x, antWithLoaf));
  };
  const putRobbers = (layer, places, options) => places.forEach((x) => putFigure(layer, LATE_LOOKS.thief, x, ground, options));
  LATE_PICTURES['ants-good'] = (layer) => {
    drawNight(layer, 14);
    dropCoins(layer, [[6, 42], [14, 43], [23, 42]]);
    [34, 44].forEach((x) => drawAt(layer, x, (brush) => ant(brush, 0)));
    putRobbers(layer, [62, 82], SAD);
  };
  LATE_PICTURES['ants-bad'] = (layer) => {
    drawNight(layer);
    drawHouse(layer, 4, { wide: 24, tall: 18 });
    putRobbers(layer, [48, 74], GLAD);
    dropCoins(layer, [[32, 42], [58, 43]]);
  };

  // ==== whom Blind Odile has seen
  const drawOpenChest = (layer, drawInside) => {
    drawAt(layer, 36, (brush) => shellChest(brush, 0, 14));
    layer.outlined((part) => {
      part.rect(34, 24, 19, 6, P.wood[2]);
      part.rect(34, 24, 19, 1, P.wood[4]);
      part.rect(36, 30, 15, 5, OUTLINE);
      drawInside(part);
    });
  };
  LATE_PICTURES['seen-chest-1'] = (layer) => {
    drawDay(layer);
    drawOpenChest(layer, (part) => [[37, 32], [40, 30], [43, 32], [46, 30], [48, 32]].forEach(([x, y]) => {
      part.rect(x, y, 3, 3, P.white[4]);
      part.rect(x + 2, y + 1, 1, 2, P.blue[4]);
    }));
    putFigure(layer, withFreeHands('seen-chest'), 20, ground, GLAD);
    putFigure(layer, townsman(0), 76, ground, GLAD_TO_THE_LEFT);
  };
  LATE_PICTURES['seen-chest-2'] = (layer) => {
    drawDay(layer, CLOUDY);
    drawOpenChest(layer, (part) => {
      part.rect(37, 31, 13, 4, P.dirt[4]);
      part.rect(40, 30, 6, 1, P.dirt[4]);
    });
    putFigure(layer, withFreeHands('seen-chest'), 20, ground, SAD);
    putFigure(layer, townsman(0), 76, ground, SAD_TO_THE_LEFT);
  };

  LATE_PICTURES['seen-brother-1'] = (layer) => {
    drawDay(layer);
    drawHouse(layer, 2);
    putFigure(layer, LATE_LOOKS['seen-brother'], 38, ground, GLAD);
    [62, 74, 87].forEach((x, index) => putFigure(layer, townsman(index), x, ground, GLAD_TO_THE_LEFT));
  };
  LATE_PICTURES['seen-brother-2'] = (layer) => {
    drawNight(layer);
    drawHouse(layer, 4, { wide: 26, tall: 20 });
    putFigure(layer, LATE_LOOKS['seen-brother'], 60, ground, GLAD);
    layer.outlined((part) => {
      part.rect(42, 34, 11, 13, P.dirt[3]);
      part.rect(45, 31, 5, 3, P.dirt[2]);
      part.rect(46, 38, 4, 4, P.gold[3]);
    });
    dropCoins(layer, [[76, 43]]);
  };

  // ---- the poisoned spring: what comes out of it shines green
  const POISON = [P.leaf[2], P.leaf[3], P.leaf[4]];
  const drawFountain = (layer, x) => {
    const [deep, bright, shining] = POISON;
    layer.outlined((part) => {
      part.rect(x + 15, 22, 5, 16, P.stone[3]);
      part.rect(x + 18, 22, 2, 16, P.stone[2]);
      part.rect(x + 8, 20, 19, 4, P.stone[3]);
      part.rect(x + 8, 20, 19, 1, bright);
      part.rect(x, 37, 35, 10, P.stone[3]);
      part.rect(x, 37, 35, 2, P.stone[4]);
      part.rect(x + 31, 39, 4, 8, P.stone[2]);
      part.rect(x + 2, 35, 31, 3, bright);
      part.rect(x + 2, 37, 31, 1, deep);
    });
    layer.rect(x + 16, 13, 3, 7, bright);
    layer.rect(x + 17, 12, 1, 8, shining);
    [x + 8, x + 25].forEach((left) => {
      layer.rect(left, 23, 2, 12, bright);
      layer.rect(left, 23, 1, 12, shining);
    });
    [[5, 35], [13, 36], [22, 35], [29, 36]].forEach(([right, y]) => layer.rect(x + right, y, 3, 1, shining));
  };
  const drawBirch = (layer, x) => layer.outlined((part) => {
    part.rect(x, 0, 5, 42, P.white[3]);
    part.rect(x + 4, 0, 1, 42, P.white[1]);
    for (let y = 4; y < 40; y += 9) {
      part.rect(x, y, 2, 1, P.black[1]);
      part.rect(x + 3, y + 5, 2, 1, P.black[1]);
    }
  });
  const drawSpring = (layer) => {
    const [deep, bright, shining] = POISON;
    layer.outlined((part) => {
      part.rect(6, 28, 12, 17, P.stone[2]);
      part.rect(10, 24, 11, 14, P.stone[3]);
      part.rect(10, 24, 11, 2, P.stone[4]);
      part.rect(6, 43, 36, 5, deep);
      part.rect(8, 43, 33, 3, bright);
    });
    layer.rect(16, 30, 3, 14, bright);
    layer.rect(17, 30, 1, 14, shining);
    [[11, 44], [23, 43], [31, 45]].forEach(([x, y]) => layer.rect(x, y, 5, 1, shining));
  };
  // It lies on its side with closed eyes, the head to the water.
  const drawLyingDeer = (layer, x) => {
    const { brown, plaster } = P;
    layer.outlined((part) => { // the antlers
      const branches = [[13, 27, 2, 11], [9, 29, 4, 2], [8, 26, 2, 4], [15, 31, 5, 2], [19, 27, 2, 5]];
      branches.forEach(([right, y, wide, tall]) => part.rect(x + right, y, wide, tall, plaster[1]));
    });
    layer.outlined((part) => { // the body and the folded legs
      part.rect(x + 18, 35, 24, 11, brown[3]);
      part.rect(x + 20, 34, 20, 1, brown[4]);
      part.rect(x + 20, 43, 22, 3, plaster[2]);
      [[23, 37], [29, 36], [35, 38], [31, 40]].forEach(([right, y]) => part.rect(x + right, y, 2, 1, plaster[3]));
      part.rect(x + 41, 36, 3, 4, plaster[3]);
      [18, 34].forEach((right) => part.rect(x + right, 46, 10, 2, brown[2]));
    });
    layer.outlined((part) => { // the neck, the head on the grass, and an ear
      part.rect(x + 13, 37, 8, 7, brown[3]);
      part.rect(x + 6, 38, 11, 9, brown[3]);
      part.rect(x, 41, 7, 6, brown[4]);
      part.rect(x, 41, 2, 3, brown[0]);
      part.rect(x + 15, 35, 5, 3, brown[2]);
      part.rect(x + 7, 42, 4, 1, OUTLINE);
    });
  };
  LATE_PICTURES['seen-well-1'] = (layer) => {
    drawDay(layer, CLOUDY);
    drawFountain(layer, 4);
    putFigure(layer, townsman(0, { skin: 'green' }), 50, ground, SAD_TO_THE_LEFT);
    drawBed(layer, 68, townsman(2, { skin: 'green' }));
  };
  LATE_PICTURES['seen-well-2'] = (layer) => {
    drawDay(layer, { sky: P.leaf[0], low: P.leaf[1], land: P.leaf });
    [27, 50, 88].forEach((x) => drawBirch(layer, x));
    drawSpring(layer);
    drawLyingDeer(layer, 46);
  };

  const drawTownWall = (layer) => layer.outlined((part) => {
    part.rect(0, 12, 30, ground - 12, P.stone[2]);
    [0, 9, 18, 27].forEach((x) => part.rect(x, 7, 5, 5, P.stone[2]));
    part.rect(7, 24, 16, ground - 24, OUTLINE);
    part.rect(10, 21, 10, 3, OUTLINE);
  });
  const camel = (brush) => {
    const coat = P.dirt;
    brush(0, 8, 16, 8, coat[3]);
    brush(4, 4, 7, 4, coat[4]);
    [0, 4, 10, 14].forEach((x, index) => brush(x, 16, 2, 8, coat[index % 2 ? 2 : 3]));
    brush(16, 3, 3, 9, coat[3]);
    brush(16, 1, 7, 4, coat[4]);
    brush(19, 2, 1, 1, OUTLINE);
    brush(4, 8, 8, 5, P.red[2]);
    brush(17, 10, 2, 2, P.gold[3]);
  };
  LATE_PICTURES['seen-gate-1'] = (layer) => {
    drawNight(layer);
    drawTownWall(layer);
    drawAt(layer, 38, camel);
    drawAt(layer, 68, camel);
  };
  LATE_PICTURES['seen-gate-2'] = (layer) => {
    drawNight(layer);
    drawTownWall(layer);
    putRobbers(layer, [44, 62, 80], TO_THE_LEFT);
  };

  LATE_PICTURES['seen-horse-1'] = (layer) => {
    drawDay(layer);
    drawAt(layer, 34, whiteHorse);
    drawCoins(layer, 48, 3);
    putFigure(layer, townsman(0), 78, ground, GLAD_TO_THE_LEFT);
  };
  LATE_PICTURES['seen-horse-2'] = (layer) => {
    drawDay(layer, CLOUDY);
    drawAt(layer, 26, whiteHorse);
    [36, 48, 60, 72, 84].forEach((x, index) => { // lances with small flags
      layer.outlined((part) => {
        part.rect(x, 4 + (index % 2) * 3, 1, 30, P.wood[3]);
        part.rect(x + 1, 5 + (index % 2) * 3, 7, 4, P.purple[3]);
      });
    });
    [42, 62, 82].forEach((x, index) => putFigure(layer, townsman(index + 2), x, ground, TO_THE_LEFT));
  };

  LATE_PICTURES['seen-prisoner-1'] = (layer) => {
    drawDay(layer);
    drawHouse(layer, 2);
    putFigure(layer, withFreeHands('seen-prisoner'), 42, ground, GLAD);
    putFigure(layer, townsman(1), 58, ground, GLAD_TO_THE_LEFT);
    putFigure(layer, { ...townsman(0), build: 'child', id: 'late-guest-child' }, 72, ground, GLAD_TO_THE_LEFT);
    layer.outlined((part) => { // the chain is open
      [[80, 44], [83, 45], [86, 44]].forEach(([x, y]) => part.rect(x, y, 2, 2, P.stone[4]));
      part.rect(88, 41, 6, 6, P.black[1]);
    });
  };
  LATE_PICTURES['seen-prisoner-2'] = (layer) => {
    drawNight(layer);
    drawEmptyChest(layer, 6);
    putFigure(layer, LATE_LOOKS['seen-prisoner'], 58, ground, GLAD);
    dropCoins(layer, [[34, 42], [43, 43]]);
  };

  LATE_PICTURES['seen-cup-1'] = (layer) => {
    drawEveningRoom(layer);
    putFigure(layer, LATE_LOOKS['seen-cup'], 24, ground, GLAD);
    drawCoins(layer, 44, 3);
    putFigure(layer, townsman(0), 78, ground, GLAD_TO_THE_LEFT);
  };
  LATE_PICTURES['seen-cup-2'] = (layer) => {
    drawDay(layer, CLOUDY);
    putFigure(layer, withFreeHands('seen-cup-false'), 74, ground);
    [[22, 0, 30], [26, 2, 34], [20, 3, 24]].forEach(([x, y, wide]) => layer.rect(x, ground - 3 + y, wide, 2, P.black[1])); // the grass is black
    layer.outlined((part) => { // the cup lies there
      part.rect(27, 36, 9, 8, P.gold[3]);
      part.rect(27, 36, 9, 2, P.gold[4]);
      part.rect(36, 36, 2, 8, P.purple[2]);
      part.rect(23, 39, 4, 2, P.gold[2]);
      part.rect(20, 36, 3, 8, P.gold[3]);
    });
    layer.rect(38, 42, 7, 3, P.purple[2]);
  };

  const drawFallenOak = (layer) => layer.outlined((part) => {
    part.rect(10, 34, 44, 12, P.wood[2]);
    part.rect(10, 34, 44, 3, P.wood[3]);
    fillDisc(part, 12, 40, 6, P.wood[4]);
    fillDisc(part, 12, 40, 4, OUTLINE);
    fillDisc(part, 62, 36, 10, P.leaf[2]);
    fillDisc(part, 59, 33, 6, P.leaf[3]);
  });
  LATE_PICTURES['seen-oak-1'] = (layer) => {
    drawDay(layer);
    drawFallenOak(layer);
    putFigure(layer, LATE_LOOKS['seen-oak'], 82, ground, GLAD_TO_THE_LEFT);
  };
  LATE_PICTURES['seen-oak-2'] = (layer) => {
    drawDay(layer);
    layer.outlined((part) => {
      part.rect(42, 24, 10, 23, P.wood[2]);
      part.rect(42, 24, 3, 23, P.wood[3]);
      [[34, 16, 11], [58, 16, 11], [47, 11, 11]].forEach(([x, y, radius]) => fillDisc(part, x, y, radius, P.leaf[2]));
      [[31, 13, 6], [44, 7, 6], [55, 13, 6]].forEach(([x, y, radius]) => fillDisc(part, x, y, radius, P.leaf[3]));
      part.rect(45, 30, 2, 2, P.red[3]); // two hearts in the bark
      part.rect(48, 34, 2, 2, P.red[3]);
    });
    putFigure(layer, townsman(0), 14, ground);
    putFigure(layer, townsman(1), 28, ground);
    putFigure(layer, townsman(2), 68, ground, TO_THE_LEFT);
    putFigure(layer, townsman(3), 83, ground, TO_THE_LEFT);
  };

  const drawWheat = (layer, isStanding) => {
    for (let x = 2; x < 60; x += 4) {
      const tall = isStanding ? 13 + (x % 3) : 4;
      layer.rect(x, ground - tall, 1, tall, P.gold[2]);
      layer.rect(x - 1, ground - tall - 1, 3, isStanding ? 5 : 2, P.gold[3]);
    }
  };
  LATE_PICTURES['seen-field-1'] = (layer) => {
    drawDay(layer, CLOUDY);
    drawWheat(layer, false);
    for (let i = 0; i < 34; i += 1) {
      const x = Math.floor(noiseAt(i, 5) * width);
      const y = Math.floor(noiseAt(i, 8) * ground);
      layer.rect(x, y, 2, 2, P.white[4]);
    }
    putFigure(layer, LATE_LOOKS['seen-field'], 76, ground, SAD_TO_THE_LEFT);
  };
  LATE_PICTURES['seen-field-2'] = (layer) => {
    drawDay(layer);
    fillDisc(layer, 14, 10, 7, P.gold[4]);
    drawWheat(layer, true);
    putFigure(layer, LATE_LOOKS['seen-field'], 76, ground, GLAD_TO_THE_LEFT);
  };

  const drawBreadTable = (layer, spots) => {
    layer.outlined((part) => {
      part.rect(28, 38, 34, 3, P.wood[3]);
      [31, 56].forEach((x) => part.rect(x, 41, 3, 6, P.wood[2]));
    });
    [[30, 34], [39, 34], [48, 34], [35, 30], [44, 30]].forEach(([x, y]) => layer.outlined((part) => {
      loaf((right, down, wide, tall, color) => part.rect(x + right, y + down, wide, tall, color), 0, 1);
      if (spots) [[1, 1], [4, 2]].forEach(([right, down]) => part.rect(x + right, y + down, 2, 1, P.green[2]));
    }));
  };
  LATE_PICTURES['seen-bread-1'] = (layer) => {
    drawEveningRoom(layer);
    drawBreadTable(layer, false);
    putFigure(layer, townsman(0), 14, ground, GLAD);
    putFigure(layer, townsman(1), 78, ground, GLAD_TO_THE_LEFT);
  };
  LATE_PICTURES['seen-bread-2'] = (layer) => {
    drawEveningRoom(layer);
    drawBreadTable(layer, true);
    putFigure(layer, townsman(0, { skin: 'green' }), 14, ground, SAD);
    putFigure(layer, townsman(1, { skin: 'green' }), 78, ground, SAD_TO_THE_LEFT);
  };
}
