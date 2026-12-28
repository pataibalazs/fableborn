// The two evenings of the roaches, see late/roaches.js: the cellar full of them, and the closed door when they are gone.
// They are drawn for 96 x 52 squares.
{
  // The quest of the cockroaches: roachesFound() has ten pictures of the evening on which they come for the bread, roachesGone() ten of
  // the evening on which the last one is gone. Every picture is draw(layer, { look }) for 96 x 52 squares; look is the exterminator.
  const ROACH_WIDE = 96;

  const ROACH_TALL = 52;
  const ROACH_SHELL = { d: '#3d1826', b: '#5e2628', B: '#8f4229', L: '#d98a4a', h: '#56222a', K: '#fff1b8' };
  const ROACH_LEGS = { a: '#94553a', l: '#6e3230' };
  const ROACH_DARK = '#2a1020';
  const ROACH_CRUMB = ['#c99a62', '#e8c48a', '#f8e3b2'];
  const ROACH_SMALL = ['..........aa', '........aa..', '..BBBB.a..aa', '.BLLLBBhaa..', 'bBBBBBBhK...', '.bbbbbbhh...', '.l..l..l....', 'l..l..l.....'];

  const ROACH_ABOVE = [
    '.a.......a.', '..a.....a..', '...a...a...', '....hhh....', '.l.hhhhh.l.', '..lBLdBBl..', '...BLdBB...', '.llBLdBBll.', 'l..BBdBB..l', '...BBdBB...', '..l.BdB.l..', '.l..BdB..l.', 'l....d....l',
  ];

  const ROACH_TINY_ABOVE = ['a.a', '.h.', 'bBb', 'bLb', '.b.'];

  const roachTurnedRight = (rows) => { // a quarter to the right
    const columns = [...rows[0]].map((letter, index) => index);
    const reversed = [...rows].reverse();
    return columns.map((column) => reversed.map((row) => row[column]).join(''));
  };

  const roachRowsTo = (rows, way) => {
    const turns = { up: 0, right: 1, down: 2, left: 3 }[way];
    let turned = rows;
    for (let i = 0; i < turns; i += 1) turned = roachTurnedRight(turned);
    return turned;
  };

  // Only the body has an outline, so the thin legs and feelers stay thin.
  function roachDrawn(layer, rows, left, top, isFlipped = false, legs = ROACH_LEGS) {
    layer.outlined((part) => part.map(rows, ROACH_SHELL, left, top, isFlipped));
    layer.map(rows, legs, left, top, isFlipped);
  }

  // From the side; "floor" is the row below the feet.
  function roachSmall(layer, x, floor, isFlipped = false) {
    roachDrawn(layer, ROACH_SMALL, x, floor - ROACH_SMALL.length, isFlipped);
  }

  // From above, on a wall or on a floor that we look down on; x and y is the middle.
  function roachAbove(layer, x, y, way = 'up', { isTiny = false } = {}) {
    const rows = roachRowsTo(isTiny ? ROACH_TINY_ABOVE : ROACH_ABOVE, way);
    const left = x - Math.floor(rows[0].length / 2);
    const top = y - Math.floor(rows.length / 2);
    if (isTiny) layer.map(rows, { ...ROACH_SHELL, a: ROACH_DARK }, left, top);
    else roachDrawn(layer, rows, left, top, false, { a: ROACH_DARK, l: ROACH_DARK });
  }

  function roachEyes(layer, x, y, color = '#ffd96a') {
    layer.dot(x, y, color);
    layer.dot(x + 2, y, color);
  }

  function roachBite(part, [middleX, middleY, radius], [left, top, right, bottom]) { // what is left has a pale edge
    for (let y = top; y < bottom; y += 1) {
      for (let x = left; x < right; x += 1) {
        const distance = Math.hypot(x - middleX, y - middleY) + noiseAt(x, y, 3) * 0.8;
        if (distance < radius) part.clearDot(x, y);
        else if (distance < radius + 1.8) part.dot(x, y, ROACH_CRUMB[noiseAt(x, y) > 0.4 ? 2 : 1]);
      }
    }
  }

  // kind: long | round | small. bite: [x from the left, y from the top, radius]
  function roachLoaf(layer, x, floor, kind = 'long', bite = null) {
    const { orange, plaster } = PALETTE;
    const { wide, tall } = { long: { wide: 13, tall: 6 }, round: { wide: 9, tall: 7 }, small: { wide: 6, tall: 4 } }[kind];
    const top = floor - tall;
    layer.outlined((part) => {
      part.rect(x + 2, top, wide - 4, 1, orange[4]);
      part.rect(x + 1, top + 1, wide - 2, 1, orange[4]);
      part.rect(x, top + 2, wide, tall - 3, orange[3]);
      part.rect(x + wide - 2, top + 2, 2, tall - 3, orange[2]);
      part.rect(x, floor - 1, wide, 1, orange[2]);
      if (kind === 'long') {
        [3, 6, 9].forEach((right) => {
          part.rect(x + right, top + 1, 1, 2, plaster[4]);
          part.rect(x + right - 1, top + 3, 1, 1, plaster[3]);
          part.rect(x + right + 1, top + 1, 1, 2, orange[2]);
        });
      }
      if (kind === 'round') {
        part.rect(x + 4, top, 1, 4, plaster[4]);
        part.rect(x + 2, top + 2, 5, 1, plaster[4]);
        part.rect(x + 5, top + 3, 1, 1, orange[2]);
      }
      if (kind === 'small') part.rect(x + 2, top + 1, 2, 1, plaster[4]);
      if (bite) roachBite(part, [x + bite[0], top + bite[1], bite[2]], [x, top, x + wide, floor]);
    });
  }

  const ROACH_KINDS = ['long', 'round', 'long', 'small', 'round', 'long', 'small'];
  const ROACH_WIDTHS = { long: 13, round: 9, small: 6 };

  // A shelf without a gap.
  function roachLoafRow(layer, left, right, floor, seed = 0) {
    let x = left;
    for (let i = seed; ; i += 1) {
      const kind = ROACH_KINDS[i % ROACH_KINDS.length];
      if (x + ROACH_WIDTHS[kind] > right) return;
      roachLoaf(layer, x, floor, kind);
      x += ROACH_WIDTHS[kind] + 2;
    }
  }

  function roachCrumbs(layer, places) {
    places.forEach(([x, y], index) => layer.rect(x, y - 1, index % 3 === 0 ? 2 : 1, 1, ROACH_CRUMB[index % 3 === 1 ? 1 : 2]));
  }

  function roachBoard(layer, x, y, wide) {
    const { wood } = PALETTE;
    layer.outlined((part) => {
      part.rect(x, y, wide, 2, wood[3]);
      part.rect(x, y, wide, 1, wood[4]);
    });
    for (let left = x + 9; left < x + wide - 3; left += 17) layer.rect(left, y + 1, 3, 1, wood[2]);
  }

  function roachRack(layer, x, top, wide, floor, boards) {
    const { wood } = PALETTE;
    layer.outlined((part) => [x, x + wide - 3].forEach((left) => {
      part.rect(left, top, 3, floor - top, wood[2]);
      part.rect(left, top, 1, floor - top, wood[3]);
    }));
    boards.forEach((y) => roachBoard(layer, x - 1, y, wide + 2));
  }

  function roachBarrel(layer, x, floor) {
    const { wood, stone } = PALETTE;
    layer.outlined((part) => {
      part.rect(x + 1, floor - 15, 12, 15, wood[2]);
      part.rect(x, floor - 12, 14, 9, wood[2]);
      part.rect(x + 2, floor - 15, 3, 15, wood[3]);
      [x + 5, x + 9].forEach((left) => part.rect(left, floor - 15, 1, 15, wood[1]));
      part.rect(x + 1, floor - 15, 12, 1, wood[4]);
      [floor - 13, floor - 4].forEach((y) => {
        part.rect(x, y, 14, 2, stone[2]);
        part.rect(x + 2, y, 3, 1, stone[4]);
      });
    });
  }

  function roachSack(layer, x, floor, { isTorn = false } = {}) {
    const { plaster, dirt, gold } = PALETTE;
    layer.outlined((part) => {
      part.rect(x + 4, floor - 16, 6, 2, plaster[2]);
      part.rect(x + 5, floor - 14, 4, 1, dirt[2]);
      part.rect(x + 2, floor - 13, 10, 2, plaster[1]);
      part.rect(x + 1, floor - 11, 12, 5, plaster[1]);
      part.rect(x, floor - 6, 14, 6, plaster[1]);
      part.rect(x + 2, floor - 11, 3, 9, plaster[2]);
      part.rect(x + 11, floor - 8, 2, 8, plaster[0]);
      part.rect(x + 6, floor - 12, 1, 4, plaster[0]);
    });
    if (!isTorn) return;
    layer.outlined((part) => part.rect(x + 5, floor - 7, 5, 4, dirt[0]));
    layer.outlined((part) => {
      part.rect(x + 6, floor - 5, 3, 3, gold[3]);
      part.rect(x + 3, floor - 2, 9, 1, gold[3]);
      part.rect(x + 1, floor - 1, 13, 1, gold[2]);
      [4, 8, 11].forEach((right) => part.rect(x + right, floor - 2, 1, 1, gold[4]));
    });
  }

  function roachLamp(layer, x, top) { // hangs from the ceiling
    const { stone, gold } = PALETTE;
    layer.rect(x + 1, 0, 1, top, OUTLINE);
    layer.outlined((part) => {
      part.rect(x, top, 3, 1, stone[3]);
      part.rect(x - 1, top + 1, 5, 1, stone[2]);
      part.rect(x - 1, top + 2, 5, 4, gold[4]);
      part.rect(x + 1, top + 2, 1, 4, '#ffffff');
      part.rect(x - 1, top + 6, 5, 1, stone[2]);
    });
  }

  const ROACH_ROOMS = {
    blue: { wall: ['#2b2a55', '#3f4478', '#4a5188', '#555d95'], floor: ['#232147', '#383968', '#454878'] },
    grey: { wall: ['#4a4362', '#665e80', '#716a8b', '#7d7696'], floor: ['#38314e', '#594f70', '#695f80'] },
    sand: { wall: ['#7c5a58', '#a17c6a', '#ae8a74', '#ba9880'], floor: ['#5c4048', '#86625a', '#997465'] },
    moss: { wall: ['#33413f', '#4a5c52', '#54685a', '#617664'], floor: ['#2a3337', '#424f49', '#505e54'] },
    plum: { wall: ['#3b2340', '#573655', '#623f5e', '#6e4968'], floor: ['#2d1a35', '#4b2e48', '#593954'] },
  };

  function roachStoneRoom(layer, { wall, floor }, floorTop = 43) {
    const [joint, dark, light] = floor;
    drawFlatWall(layer, { x: 0, y: 0, wide: ROACH_WIDE, high: floorTop, ramp: wall, long: 12, course: 6 });
    layer.rect(0, floorTop - 1, ROACH_WIDE, 1, joint);
    layer.rect(0, floorTop, ROACH_WIDE, ROACH_TALL - floorTop, dark);
    let y = floorTop;
    for (let row = 0; y < ROACH_TALL; row += 1) {
      const tall = 3 + row;
      for (let x = -10 + (row % 2) * 9; x < ROACH_WIDE; x += 18) {
        layer.rect(x, y, 17, tall - 1, noiseAt(x, row) > 0.5 ? light : dark);
        layer.rect(x + 17, y, 1, tall, joint);
      }
      layer.rect(0, y + tall - 1, ROACH_WIDE, 1, joint);
      y += tall;
    }
  }

  // The night over everything. lights: [x, y, radius]; around them it stays bright and becomes a little golden.
  function roachNight(layer, lights, { color = '14, 9, 40', most = 0.72, warmth = 0.16, steps = 6 } = {}) {
    for (let y = 0; y < ROACH_TALL; y += 1) {
      for (let x = 0; x < ROACH_WIDE; x += 1) {
        const shares = lights.map(([lightX, lightY, radius]) => 1 - Math.hypot(x - lightX, y - lightY) / radius);
        const share = clamp(Math.max(0, ...shares) * 1.5, 0, 1);
        const step = clamp(Math.round(share * steps + ditherAt(x, y) * 0.6), 0, steps);
        const light = step / steps;
        if (light < 1) layer.dot(x, y, `rgba(${color}, ${most * (1 - light)})`);
        if (light > 0) layer.dot(x, y, `rgba(255, 176, 70, ${warmth * light})`);
      }
    }
  }

  const ROACH_GLAD = { isSmiling: true };

  // The old cellar: they come out of the sacks.
  LATE_PICTURES['roaches-bad'] = (layer) => {
    const { stone } = PALETTE;
    roachStoneRoom(layer, ROACH_ROOMS.grey, 40);
    [[-8, 34], [32, 32], [70, 34]].forEach(([x, wide]) => { // vaults
      for (let column = 0; column < wide; column += 1) {
        const share = (column + 0.5) / wide - 0.5;
        const top = Math.round(6 + 13 * (share * 2) ** 4);
        layer.rect(x + column, top, 1, 40 - top, '#2c2544');
        layer.rect(x + column, top - 2, 1, 2, stone[3]);
        layer.dot(x + column, top, OUTLINE);
      }
    });
    roachLamp(layer, 47, 9);
    [2, 17].forEach((x) => roachBarrel(layer, x, 44));
    roachBarrel(layer, 9, 30);
    roachSack(layer, 80, 44);
    roachSack(layer, 66, 47, { isTorn: true });
    layer.outlined((part) => { // a basket with bread
      const { wood } = PALETTE;
      part.rect(36, 40, 24, 8, wood[3]);
      part.rect(35, 39, 26, 2, wood[4]);
      for (let x = 38; x < 60; x += 4) part.rect(x, 41, 2, 7, wood[2]);
    });
    roachLoaf(layer, 37, 39, 'round', [1, 1, 3]);
    roachLoaf(layer, 47, 39, 'long', [11, 1, 4]);
    roachSmall(layer, 43, 34);
    roachSmall(layer, 24, 51, false);
    roachSmall(layer, 62, 51, true);
    roachSmall(layer, 82, 51, true);
    roachSmall(layer, 5, 51);
    roachSmall(layer, 18, 29);
    roachAbove(layer, 86, 36, 'up', { isTiny: true });
    roachAbove(layer, 74, 38, 'left', { isTiny: true });
    [[30, 18], [66, 12], [68, 24], [29, 30], [65, 33]].forEach(([x, y], i) => roachAbove(layer, x, y, i % 2 ? 'down' : 'up', { isTiny: true }));
    roachCrumbs(layer, [[40, 50], [48, 51], [56, 50]]);
    roachNight(layer, [[48, 14, 48]], { most: 0.6, warmth: 0.14 });
    [[74, 20], [80, 24], [88, 19], [1, 22]].forEach(([x, y]) => roachEyes(layer, x, y));
  };

  // The door is shut, and its bar lies across it.
  LATE_PICTURES['roaches-good'] = (layer) => {
    const { wood, stone, gold } = PALETTE;
    roachStoneRoom(layer, ROACH_ROOMS.grey);
    roachRack(layer, 2, 6, 38, 47, [13, 25, 37]);
    [13, 25, 37].forEach((y, row) => roachLoafRow(layer, 6, 38, y, row * 2));
    layer.outlined((part) => {
      part.rect(61, 9, 32, 35, stone[3]);
      part.rect(64, 6, 26, 3, stone[3]);
      part.rect(68, 4, 18, 2, stone[3]);
      [[61, 15], [61, 27], [90, 15], [90, 27], [61, 38], [90, 38]].forEach(([x, y]) => part.rect(x, y, 3, 1, stone[1]));
    });
    layer.outlined((part) => {
      part.rect(65, 11, 24, 33, wood[2]);
      part.rect(68, 8, 18, 3, wood[2]);
      [70, 76, 82].forEach((x) => part.rect(x, 9, 1, 35, wood[1]));
      [66, 72, 78, 84].forEach((x) => part.rect(x, 12, 1, 31, wood[3]));
      [15, 36].forEach((y) => {
        part.rect(65, y, 24, 2, stone[2]);
        [67, 73, 79, 85].forEach((x) => part.rect(x, y, 1, 1, stone[4]));
      });
    });
    layer.outlined((part) => {
      part.rect(62, 25, 30, 4, wood[3]);
      part.rect(62, 25, 30, 1, wood[4]);
      [66, 85].forEach((x) => part.rect(x, 24, 3, 6, stone[3]));
    });
    layer.outlined((part) => part.rect(68, 32, 2, 3, gold[3]));
    roachLamp(layer, 51, 6);
    roachNight(layer, [[52, 14, 66]], { most: 0.4, warmth: 0.13 });
    putFigure(layer, LATE_LOOKS.exterminator, 50, 49, ROACH_GLAD);
  };
}
