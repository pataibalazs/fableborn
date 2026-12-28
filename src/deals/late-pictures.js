// The evenings of a rich king: how the traps and the quests of src/late/ go on and end. LATE_PICTURES[name] = draw(layer), and
// latePicture(name) is the canvas for a card. The people have the looks of cast/late-looks.js.
const LATE_PICTURES = {};
{
  const P = PALETTE;
  const { width, height, ground } = DEAL_PICTURE;
  const { ellipse, cloak, roachAt, uglyKing, fineKing, die } = LATE_TOOLS;
  const GLAD = { isSmiling: true };
  const TO_THE_LEFT = { isFlipped: true };
  const GLAD_TO_THE_LEFT = { isFlipped: true, isSmiling: true };
  const SAD_TO_THE_LEFT = { isFlipped: true, isTired: true };
  const KING = { id: 'late-king', hair: 'brown', top: 'red', legs: 'white', hat: 'lateGoldCrown', back: cloak(P.red) };
  const CLOUDY = { sky: P.stone[2], low: P.stone[3] };
  const SNOWY = { sky: P.stone[3], low: P.white[1], land: ['#8fb0d8', '#b9d3ec', '#e4f0fb', '#ffffff'] };

  // ---- people
  const townsman = (index, more = {}) => {
    const usual = TOWNSPEOPLE[index % TOWNSPEOPLE.length];
    const id = `late-townsman-${index}-${Object.values(more).join('-')}`;
    return { ...usual, ...more, id };
  };
  const putTownspeople = (layer, places, options = GLAD, more = {}) => {
    places.forEach((x, index) => putFigure(layer, townsman(index, more), x, ground, options));
  };

  // ---- places
  const drawDay = (layer, { sky = P.blue[3], low = P.blue[4], land = P.grass } = {}) => {
    layer.rect(0, 0, width, 22, sky);
    layer.rect(0, 22, width, 25, low);
    layer.rect(0, ground - 6, width, 11, land[2]);
    layer.rect(0, ground - 6, width, 1, land[3]);
  };
  const drawRoad = (layer) => {
    layer.rect(0, ground - 3, width, 6, P.dirt[4]);
    layer.rect(0, ground - 3, width, 1, P.dirt[3]);
    [[8, 0], [30, 2], [51, 0], [77, 1]].forEach(([x, y]) => layer.rect(x, ground + y, 3, 1, P.dirt[3]));
  };
  const drawSnow = (layer) => {
    const flakes = 60;
    for (let i = 0; i < flakes; i += 1) {
      const x = Math.floor(noiseAt(i, 7) * width);
      const y = Math.floor(noiseAt(i, 9) * ground);
      layer.dot(x, y, P.white[4]);
    }
  };

  // ---- houses
  const CLEAN = { wall: P.plaster[3], shade: P.plaster[2], beam: P.wood[2], door: P.wood[1], window: P.blue[2] };
  const BURNT = { wall: P.black[2], shade: P.black[1], beam: P.black[0], door: P.black[0], window: P.black[0] };
  const drawHouse = (layer, x, { roof = P.roof, wide = 20, tall = 14, isBurnt = false, isLit = false, hasSnow = false } = {}) => {
    const { wall, shade, beam, door, window } = isBurnt ? BURNT : CLEAN;
    const top = ground - tall;
    const roofRows = isBurnt ? 4 : 9; // the rest of it is gone
    const roofColor = (row) => {
      if (isBurnt) return P.black[1];
      if (hasSnow && row > 1) return P.white[4];
      return row % 3 === 0 ? roof[2] : roof[3];
    };
    layer.outlined((part) => {
      part.rect(x, top, wide, tall, wall);
      part.rect(x + wide - 3, top, 3, tall, shade);
      [x, x + wide / 2, x + wide - 2].forEach((left) => part.rect(left, top, 2, tall, beam));
      for (let row = 0; row < roofRows; row += 1) part.rect(x - 2 + row, top - 1 - row, wide + 4 - row * 2, 1, roofColor(row));
      part.rect(x + 4, ground - 8, 4, 8, door);
      part.rect(x + wide - 7, top + 4, 4, 4, isLit ? P.gold[4] : window);
    });
  };
  const drawFlames = (layer, x, bottom, size) => {
    const drawFlame = (color, tall) => {
      for (let row = 0; row < tall; row += 1) {
        const flicker = Math.sin(row * 1.7 + x) * 0.8;
        const half = Math.round((tall - row) * 0.35 + flicker);
        if (half >= 0) layer.rect(x - half, bottom - row, half * 2 + 1, 1, color);
      }
    };
    drawFlame(P.red[3], size);
    drawFlame(P.orange[3], size * 0.65);
    drawFlame(P.gold[4], size * 0.35);
  };

  // ---- things
  const drawCoins = (layer, x, count) => layer.outlined((part) => {
    for (let row = 0; row < count; row += 1) {
      const inRow = count - row;
      for (let i = 0; i < inRow; i += 1) drawPictureCoin(part, x + i * 5 + row * 2.5, ground - 4 - row * 4);
    }
  });
  const dropCoins = (layer, places) => layer.outlined((part) => places.forEach(([x, y]) => drawPictureCoin(part, x, y)));
  const drawLogs = (layer, x) => layer.outlined((part) => {
    [[0, 43], [6, 43], [12, 43], [3, 39], [9, 39], [6, 35]].forEach(([right, y]) => {
      part.rect(x + right, y, 5, 4, P.wood[3]);
      part.rect(x + right + 1, y + 1, 3, 2, P.wood[4]);
    });
  });
  const gridAt = (part, x, y) => (right, down, wide, tall, color) => part.rect(x + right, y + down, wide, tall, color);
  const putRoach = (layer, x, y) => layer.outlined((part) => roachAt(gridAt(part, x, y), 0, 0));

  // ==== Macs: he pays, until he does not
  LATE_PICTURES['macs-good'] = (layer) => {
    drawEveningRoom(layer);
    drawCoins(layer, 8, 4);
    putFigure(layer, KING, 46, ground, GLAD);
    putFigure(layer, LATE_LOOKS.macs, 78, ground, GLAD_TO_THE_LEFT);
  };
  LATE_PICTURES['macs-bad'] = (layer) => {
    drawEveningOutside(layer);
    drawPictureMoon(layer, 84, 10, 5);
    drawHouse(layer, 10, { wide: 38, tall: 24 });
    layer.outlined((part) => { // the window is wide open, and he left through it
      part.rect(34, 27, 12, 12, OUTLINE);
      part.rect(31, 26, 3, 14, P.wood[3]);
      part.rect(46, 26, 3, 14, P.wood[3]);
      part.rect(33, 39, 14, 2, P.wood[4]);
    });
    layer.outlined((part) => { // sheets, knotted together
      part.rect(38, 39, 3, 5, P.white[3]);
      part.rect(39, 43, 3, 4, P.white[2]);
      part.rect(37, 42, 5, 2, P.white[4]);
    });
    dropCoins(layer, [[52, 43], [64, 44], [78, 42]]);
    layer.outlined((part) => { // the very good drawing
      part.rect(84, 41, 10, 7, P.plaster[4]);
      part.line(86, 46, 91, 42, P.green[2]);
    });
  };

  // ==== the thief and the treasury
  const drawTreasury = (layer, isLocked) => layer.outlined((part) => {
    part.rect(8, 12, 30, ground - 12, P.stone[2]);
    part.rect(12, 16, 22, ground - 16, isLocked ? P.wood[2] : OUTLINE);
    if (!isLocked) return;
    [17, 23, 29].forEach((x) => part.rect(x, 16, 1, ground - 16, P.wood[1]));
    [20, 30, 40].forEach((y) => {
      part.rect(12, y, 22, 3, P.stone[4]);
      [14, 31].forEach((x) => part.rect(x, y + 1, 1, 1, P.stone[0]));
    });
    part.rect(26, 32, 6, 7, P.gold[3]);
    part.rect(28, 34, 2, 3, OUTLINE);
  });
  LATE_PICTURES['thief-good'] = (layer) => {
    drawEveningRoom(layer, P.stone);
    drawTreasury(layer, true);
    putFigure(layer, LATE_LOOKS.thief, 66, ground, SAD_TO_THE_LEFT);
  };
  LATE_PICTURES['thief-bad'] = (layer) => {
    drawEveningRoom(layer, P.stone);
    drawTreasury(layer, false);
    putFigure(layer, LATE_LOOKS.thief, 68, ground, GLAD);
    dropCoins(layer, [[16, 42], [25, 42], [42, 43], [51, 42]]);
  };

  // ==== the bridge
  const BRIDGE_FLOOR = 31;
  const drawRiver = (layer) => {
    layer.rect(18, ground - 8, 60, 13, P.blue[2]);
    for (let i = 0; i < 6; i += 1) layer.rect(21 + i * 9, ground - 6 + (i % 3) * 3, 5, 1, P.blue[4]);
  };
  const drawPiers = (part, places) => places.forEach((x) => {
    part.rect(x, BRIDGE_FLOOR, 4, 18, P.stone[3]);
    part.rect(x + 3, BRIDGE_FLOOR, 1, 18, P.stone[2]);
  });
  const drawBridgeDeck = (part, x, wide) => {
    part.rect(x, BRIDGE_FLOOR, wide, 4, P.wood[3]);
    part.rect(x, BRIDGE_FLOOR, wide, 1, P.wood[4]);
    for (let post = x + 1; post < x + wide; post += 8) part.rect(post, BRIDGE_FLOOR - 7, 2, 7, P.wood[2]);
    part.rect(x, BRIDGE_FLOOR - 7, wide, 2, P.wood[3]);
  };
  LATE_PICTURES['bridge-good'] = (layer) => {
    drawDay(layer);
    drawRiver(layer);
    layer.outlined((part) => {
      drawPiers(part, [24, 44, 64]);
      drawBridgeDeck(part, 10, 76);
    });
    [34, 52, 70].forEach((x, index) => putFigure(layer, townsman(index), x, BRIDGE_FLOOR, GLAD));
  };
  LATE_PICTURES['bridge-bad'] = (layer) => {
    drawDay(layer, CLOUDY);
    drawRiver(layer);
    layer.outlined((part) => {
      drawPiers(part, [24, 64]);
      drawBridgeDeck(part, 10, 18);
      drawBridgeDeck(part, 66, 20);
    });
    layer.outlined((part) => [[33, 42, 12, 3], [50, 45, 10, 3], [41, 38, 3, 9]].forEach(([x, y, wide, tall]) => part.rect(x, y, wide, tall, P.wood[3])));
    putFigure(layer, LATE_LOOKS.bridge, 82, BRIDGE_FLOOR, SAD_TO_THE_LEFT);
  };

  // ==== the king of the next kingdom: his parties, and who was happier in the end
  const drawGarland = (layer) => {
    const colors = [P.red[3], P.gold[3], P.green[3], P.blue[3], P.purple[3]];
    layer.line(0, 4, 48, 9, P.wood[1]);
    layer.line(48, 9, 96, 4, P.wood[1]);
    for (let i = 0; i < 12; i += 1) {
      const x = 3 + i * 8;
      const y = 10 - Math.round(Math.abs(x - 46) / 9);
      const color = colors[i % colors.length];
      layer.rect(x, y, 5, 1, color);
      layer.rect(x + 1, y + 1, 3, 2, color);
      layer.rect(x + 2, y + 3, 1, 1, color);
    }
  };
  const drawBarrel = (layer, x) => layer.outlined((part) => {
    part.rect(x, 33, 13, 14, P.wood[3]);
    part.rect(x - 1, 36, 15, 8, P.wood[3]);
    [x + 3, x + 8].forEach((left) => part.rect(left, 33, 1, 14, P.wood[2]));
    [35, 43].forEach((y) => part.rect(x - 1, y, 15, 2, P.stone[2]));
    part.rect(x + 5, 39, 3, 2, P.gold[3]);
  });
  LATE_PICTURES['neighbour-party'] = (layer) => {
    drawEveningRoom(layer);
    drawGarland(layer);
    drawBarrel(layer, 4);
    putFigure(layer, LATE_LOOKS.neighbour, 34, ground, GLAD);
    [60, 73, 86].forEach((x, index) => putFigure(layer, withArmsUp({ ...townsman(index), legs: 'brown', id: `late-dancer-${index}` }), x));
  };
  LATE_PICTURES['neighbour-good'] = (layer) => {
    drawEveningRoom(layer);
    putFigure(layer, KING, 22, ground, GLAD);
    drawCoins(layer, 36, 4);
    putFigure(layer, LATE_LOOKS.neighbour, 76, ground, SAD_TO_THE_LEFT);
  };
  LATE_PICTURES['neighbour-bad'] = (layer) => {
    drawEveningRoom(layer);
    drawGarland(layer);
    putFigure(layer, KING, 16, ground, { isTired: true });
    putFigure(layer, LATE_LOOKS.neighbour, 44, ground, GLAD);
    drawCoins(layer, 66, 4);
  };

  // ==== the fire
  LATE_PICTURES['fire-good'] = (layer) => {
    drawDay(layer);
    drawHouse(layer, 6);
    drawHouse(layer, 34, { roof: P.blue });
    putFigure(layer, LATE_LOOKS.fire, 76, ground, GLAD);
  };
  LATE_PICTURES['fire-bad'] = (layer) => {
    drawEveningOutside(layer);
    drawHouse(layer, 6, { isBurnt: true });
    drawHouse(layer, 34, { isBurnt: true });
    drawFlames(layer, 16, 32, 15);
    drawFlames(layer, 44, 33, 19);
    drawFlames(layer, 50, 33, 12);
    putFigure(layer, LATE_LOOKS.fire, 76, ground, SAD_TO_THE_LEFT);
  };

  // ==== the treasure of the two brothers
  const drawHole = (layer) => {
    layer.rect(34, ground - 2, 22, 3, P.dirt[0]);
    layer.outlined((part) => {
      part.rect(23, ground - 4, 9, 4, P.dirt[2]);
      part.rect(25, ground - 6, 5, 2, P.dirt[3]);
    });
  };
  LATE_PICTURES['treasure-good'] = (layer) => {
    drawDay(layer);
    drawHole(layer);
    layer.outlined((part) => {
      part.rect(36, 34, 18, 11, P.wood[3]);
      part.rect(36, 27, 18, 5, P.wood[2]);
      part.rect(38, 32, 14, 3, P.gold[3]);
      [40, 45, 49].forEach((x) => part.rect(x, 31, 2, 1, P.gold[4]));
      part.rect(44, 36, 3, 4, P.gold[3]);
    });
    putFigure(layer, KING, 76, ground, GLAD_TO_THE_LEFT);
  };
  LATE_PICTURES['treasure-bad'] = (layer) => {
    drawDay(layer, CLOUDY);
    drawHole(layer);
    layer.outlined((part) => { // an old boot
      part.rect(41, 35, 5, 7, P.dirt[1]);
      part.rect(41, 41, 9, 3, P.dirt[2]);
      part.rect(40, 34, 7, 1, P.dirt[3]);
    });
    putFigure(layer, KING, 76, ground, SAD_TO_THE_LEFT);
  };

  // ==== the merchant who borrows
  LATE_PICTURES['loan-good'] = (layer) => {
    drawDay(layer);
    drawRoad(layer);
    putFigure(layer, LATE_LOOKS.loan, 22, ground, GLAD);
    drawCoins(layer, 38, 4);
    putFigure(layer, KING, 78, ground, GLAD_TO_THE_LEFT);
  };
  LATE_PICTURES['loan-bad'] = (layer) => {
    drawEveningOutside(layer);
    drawPictureMoon(layer, 82, 11, 5);
    drawRoad(layer);
    putFigure(layer, KING, 20, ground, { isTired: true });
    layer.outlined((part) => { // the road he left by
      part.rect(60, 22, 2, 25, P.wood[2]);
      part.rect(54, 23, 18, 7, P.wood[3]);
      part.rect(72, 25, 2, 3, P.wood[3]);
    });
  };

  // ==== the hard winter
  LATE_PICTURES['winter-good'] = (layer) => {
    drawDay(layer, SNOWY);
    drawHouse(layer, 6, { hasSnow: true, isLit: true, wide: 24 });
    drawLogs(layer, 40);
    putTownspeople(layer, [70, 85]);
    drawSnow(layer);
  };
  LATE_PICTURES['winter-bad'] = (layer) => {
    drawDay(layer, SNOWY);
    drawHouse(layer, 6, { hasSnow: true, wide: 24 });
    putTownspeople(layer, [44, 62, 80], { isTired: true }, { item: 'sack' });
    drawSnow(layer);
  };

  // ==== the workers who want more gold
  const drawWorkshop = (layer, isOpen) => layer.outlined((part) => {
    part.rect(8, 12, 34, ground - 12, P.wood[2]);
    part.rect(6, 9, 38, 4, P.roof[2]);
    part.rect(12, 20, 26, ground - 20, isOpen ? P.gold[3] : P.wood[1]);
    if (isOpen) {
      part.rect(12, 38, 26, 9, P.wood[3]);
      [16, 24].forEach((x) => drawPictureCoin(part, x, 33));
    } else [24, 34].forEach((y) => part.rect(14, y, 22, 4, P.wood[4]));
  });
  LATE_PICTURES['strike-good'] = (layer) => {
    drawDay(layer);
    drawWorkshop(layer, true);
    putTownspeople(layer, [58, 72, 86]);
  };
  LATE_PICTURES['strike-bad'] = (layer) => {
    drawDay(layer, CLOUDY);
    drawWorkshop(layer, false);
    putFigure(layer, CROSS_PEOPLE.strong, 58, ground, TO_THE_LEFT);
    putFigure(layer, CROSS_PEOPLE.woman, 74, ground, TO_THE_LEFT);
  };

  // ==== the cockroaches in the storeroom
  const drawStoreroom = (layer) => {
    drawEveningRoom(layer);
    layer.outlined((part) => {
      [16, 30].forEach((y) => {
        part.rect(4, y, 50, 2, P.wood[3]);
        part.rect(4, y, 50, 1, P.wood[4]);
      });
      [6, 50].forEach((x) => part.rect(x, 16, 2, ground - 16, P.wood[2]));
    });
  };
  const drawLoaf = (part, x, y) => {
    part.rect(x + 1, y, 8, 1, P.orange[4]);
    part.rect(x, y + 1, 10, 4, P.orange[3]);
    part.rect(x, y + 4, 10, 1, P.orange[2]);
    [x + 3, x + 6].forEach((left) => part.rect(left, y + 1, 1, 2, P.orange[2]));
  };
  const drawLoaves = (layer, places) => layer.outlined((part) => places.forEach(([x, y]) => drawLoaf(part, x, y)));
  LATE_PICTURES['roaches-good'] = (layer) => {
    drawStoreroom(layer);
    drawLoaves(layer, [[10, 11], [23, 11], [36, 11], [10, 25], [23, 25], [36, 25], [14, 42], [30, 42]]);
    putFigure(layer, LATE_LOOKS.exterminator, 72, ground, GLAD_TO_THE_LEFT);
  };
  LATE_PICTURES['roaches-bad'] = (layer) => {
    drawStoreroom(layer);
    drawLoaves(layer, [[36, 11], [10, 25]]);
    [[8, 7], [22, 7], [22, 21], [36, 21], [4, 38], [21, 40], [40, 37], [58, 40], [76, 38], [62, 26], [80, 12], [64, 6]].forEach(([x, y]) => putRoach(layer, x, y));
  };

  // ==== the man on the road
  LATE_PICTURES['blocker-bad'] = (layer) => {
    drawDay(layer, CLOUDY);
    drawRoad(layer);
    putFigure(layer, LATE_LOOKS.blocker, 24);
    putFigure(layer, townsman(0, { item: 'sack' }), 66, ground, SAD_TO_THE_LEFT);
    putFigure(layer, townsman(1), 84, ground, SAD_TO_THE_LEFT);
  };
  LATE_PICTURES['blocker-lost'] = (layer) => { // the knight has lost, only his helmet is still there
    drawDay(layer, CLOUDY);
    drawRoad(layer);
    putFigure(layer, LATE_LOOKS.blocker, 30, ground, GLAD);
    layer.outlined((part) => {
      ellipse(gridAt(part, 0, 0), 74, 41, 6, 5, P.white);
      part.rect(76, 40, 6, 2, OUTLINE);
      part.rect(67, 45, 14, 2, P.stone[3]);
      part.rect(66, 34, 5, 4, P.red[3]);
    });
    layer.outlined((part) => part.line(54, 46, 64, 42, P.stone[4]));
  };
  LATE_PICTURES['blocker-good'] = (layer) => {
    drawDay(layer);
    drawRoad(layer);
    layer.outlined((part) => { // his barrier, in pieces
      part.rect(4, 44, 13, 3, P.white[3]);
      [5, 11].forEach((x) => part.rect(x, 44, 3, 3, P.red[2]));
      part.line(20, 46, 28, 38, P.white[3]);
      part.line(21, 46, 29, 38, P.red[2]);
    });
    putFigure(layer, TODAYS_LOOKS['sir-oddbright'], 42, ground, GLAD);
    putFigure(layer, townsman(0, { item: 'sack' }), 66, ground, GLAD_TO_THE_LEFT);
    putFigure(layer, townsman(1), 84, ground, GLAD_TO_THE_LEFT);
  };

  // ==== two dice
  const drawGreatDie = (layer, x, y, value) => layer.outlined((part) => {
    const size = 3;
    const brush = (right, down, wide, tall, color) => part.rect(x + right * size, y + down * size, wide * size, tall * size, color);
    die(brush, 0, 0, value);
  });
  LATE_PICTURES['dice-good'] = (layer) => {
    drawEveningRoom(layer);
    drawGreatDie(layer, 6, 14, 5);
    drawGreatDie(layer, 25, 30, 6);
    drawCoins(layer, 46, 4);
    putFigure(layer, KING, 82, ground, GLAD_TO_THE_LEFT);
  };
  LATE_PICTURES['dice-bad'] = (layer) => {
    drawEveningRoom(layer);
    drawGreatDie(layer, 6, 14, 1);
    drawGreatDie(layer, 25, 30, 2);
    putFigure(layer, KING, 76, ground, SAD_TO_THE_LEFT);
  };

  // ==== who makes gold
  LATE_PICTURES['alchemist-good'] = (layer) => {
    drawEveningRoom(layer);
    drawCoins(layer, 6, 4);
    drawLogs(layer, 30);
    putFigure(layer, KING, 60, ground, GLAD);
    putFigure(layer, LATE_LOOKS.alchemist, 82, ground, TO_THE_LEFT);
  };
  LATE_PICTURES['alchemist-bad'] = (layer) => {
    drawEveningRoom(layer, P.stone);
    [[18, 21, 5], [27, 14, 6], [20, 6, 5]].forEach(([x, y, size]) => fillDisc(layer, x, y, size, P.grey[1]));
    layer.outlined((part) => {
      fillDisc(part, 24, 38, 9, P.black[2]);
      part.rect(14, 28, 21, 3, P.black[3]);
      part.rect(17, 26, 15, 3, P.grey[2]);
    });
    putFigure(layer, KING, 74, ground, SAD_TO_THE_LEFT);
  };

  // ==== the two statues
  const drawStone = (part, x, wide) => {
    part.rect(x, 39, wide, 8, P.stone[2]);
    part.rect(x, 39, wide, 1, P.stone[4]);
  };
  const doubled = (part, x, y) => (right, down, wide, tall, color) => part.rect(x + right * 2, y + down * 2, wide * 2, tall * 2, color);
  LATE_PICTURES['statue-ugly-good'] = (layer) => {
    drawDay(layer);
    layer.outlined((part) => {
      drawStone(part, 10, 30);
      uglyKing(doubled(part, 12, 13), 0, 0);
    });
    dropCoins(layer, [[43, 43], [49, 42]]); // the strangers laugh, and pay for it
    putTownspeople(layer, [62, 75, 88], GLAD_TO_THE_LEFT);
  };
  LATE_PICTURES['statue-fine-good'] = (layer) => {
    drawDay(layer);
    layer.outlined((part) => {
      drawStone(part, 11, 26);
      fineKing(doubled(part, 15, 7), 0, 0);
    });
    putTownspeople(layer, [54, 70, 86], GLAD_TO_THE_LEFT);
  };
  const drawFallenStatue = (stone) => (layer) => {
    drawDay(layer, CLOUDY);
    layer.outlined((part) => {
      drawStone(part, 8, 26);
      [12, 23].forEach((x) => { // two boots still stand there
        part.rect(x, 32, 5, 7, stone[3]);
        part.rect(x, 36, 8, 3, stone[2]);
      });
    });
    layer.outlined((part) => { // and the crown lies in the grass
      part.rect(38, 43, 14, 4, P.gold[3]);
      part.rect(48, 43, 4, 4, P.gold[2]);
      [38, 44, 50].forEach((x) => part.rect(x, 38, 2, 5, P.gold[3]));
    });
    putFigure(layer, townsman(0, { item: 'spear' }), 66, ground, TO_THE_LEFT);
    putFigure(layer, townsman(1, { item: 'spear' }), 84, ground, TO_THE_LEFT);
  };
  LATE_PICTURES['statue-ugly-bad'] = drawFallenStatue(P.gold);
  LATE_PICTURES['statue-fine-bad'] = drawFallenStatue(P.white);
}

function latePicture(name) {
  const layer = new PixelLayer(DEAL_PICTURE.width, DEAL_PICTURE.height);
  LATE_PICTURES[name](layer);
  layer.canvas.className = 'deal-picture';
  layer.canvas.style.setProperty('--wide', DEAL_PICTURE.width);
  layer.canvas.setAttribute('aria-hidden', 'true');
  return layer.canvas;
}
