// The evenings of the man on the road, see late/blocker.js. They are drawn for 96 x 52 squares.
{
  const { white } = PALETTE;
  const TO_THE_LEFT = { isFlipped: true };
  const BONE_COLORS = { W: '#f7efdc', S: '#b8a99f', e: OUTLINE };
  const NIGHT_STONE = ['#1a1838', '#2b2950', '#3c3a68', '#4c4a7c'];

  function putBones(layer, rows, left, floor, { isFlipped = false } = {}) {
    const wide = Math.max(...rows.map((row) => row.length));
    const evenRows = rows.map((row) => row.padEnd(wide, '.'));
    const top = floor - rows.length;
    layer.outlined((part) => part.map(evenRows, BONE_COLORS, left, top, isFlipped));
  }

  const ROAD_BONES_LYING = [
    '............................WW..',
    '..WWWWWWW...WWWWWWWW.......WWW..',
    '.WWWWWWWWS.W.W.W.W.WW..WW..WW...',
    '.WeeWWeeWS.W.W.W.W.W..WWWW.WW...',
    '.WeeWWeeWS.W.W.W.W.W.WW..WWWW...',
    '.WWWWeWWWS.W.W.W.W.W.W....WW....',
    '..WWWWWWSWWWWWWWWWWWWW.....WWWW.',
    '..WeWeWeS..S.S.S.S..SS......SSS.',
  ];

  const ROAD_SKULL = [
    '.WWWWWW..',
    'WWWWWWWS.',
    'WeeWWeeS.',
    'WeeWWeeS.',
    'WWWeWWWS.',
    '.WeWeWS..',
  ];

  // [the first row, colour] of every band. A row of single dots joins two bands.
  function roadSky(layer, bands) {
    const { width, height } = DEAL_PICTURE;
    bands.forEach(([top, color], index) => {
      layer.rect(0, top, width, height - top, color);
      if (index === 0) return;
      for (let x = 0; x < width; x += 2) layer.dot(x, top - 1, color);
      for (let x = 1; x < width; x += 4) layer.dot(x, top - 2, color);
    });
  }

  function roadStars(layer, count = 24, lowest = 24) {
    for (let i = 0; i < count; i += 1) {
      const x = Math.floor(noiseAt(i, 13) * DEAL_PICTURE.width);
      const y = Math.floor(noiseAt(i, 17) * lowest);
      layer.dot(x, y, i % 4 === 0 ? white[4] : white[0]);
    }
  }

  // A chain of hills: [middle, top, half width], with a light edge.
  function roadHills(layer, color, edge, hills, floor = 44) {
    const heights = Array.from({ length: DEAL_PICTURE.width }, () => floor);
    hills.forEach(([middle, top, halfWide]) => {
      heights.forEach((known, x) => {
        const share = (x - middle) / halfWide;
        if (Math.abs(share) >= 1) return;
        const rise = (floor - top) * Math.cos((share * Math.PI) / 2);
        heights[x] = Math.min(known, Math.round(floor - rise));
      });
    });
    heights.forEach((y, x) => {
      layer.rect(x, y, 1, floor - y, color);
      if (y < floor) layer.dot(x, y, edge);
    });
  }

  const roadNightLand = () => ({ field: '#1c3f52', edge: '#2d5f62', dark: '#142f45', way: '#5b4a62', stone: '#40344f', light: '#77657a' });

  // The field, and the road that runs across it in front.
  function roadLand(layer, { field, edge, dark, way, stone, light }, { top = 38, hasWay = true } = {}) {
    const { width, height } = DEAL_PICTURE;
    layer.rect(0, top, width, height - top, field);
    layer.rect(0, top, width, 1, edge);
    if (hasWay) {
      for (let x = 0; x < width; x += 1) {
        const upper = 43 + Math.round(noiseAt(Math.floor(x / 5), 21));
        const lower = 50 - Math.round(noiseAt(Math.floor(x / 6), 23));
        layer.rect(x, upper, 1, lower - upper, way);
        layer.dot(x, upper, light);
        layer.dot(x, lower, dark);
      }
      [[5, 46], [21, 48], [39, 45], [58, 48], [76, 46], [89, 48]].forEach(([x, y]) => layer.rect(x, y, 3, 1, stone));
    }
    [[3, 41], [17, 40], [33, 41], [52, 40], [69, 41], [87, 40], [12, 51], [64, 51]].forEach(([x, y]) => {
      layer.dot(x, y, dark);
      layer.dot(x + 1, y - 1, dark);
      layer.dot(x + 2, y, dark);
    });
  }

  // A tree without leaves.
  function roadDeadTree(layer, x, floor, color, { isFlipped = false } = {}) {
    const side = isFlipped ? -1 : 1;
    const branch = (part, fromX, fromUp, toX, toUp) => part.line(x + fromX * side, floor - fromUp, x + toX * side, floor - toUp, color);
    layer.outlined((part) => {
      part.rect(x - 2, floor - 16, 4, 16, color);
      part.rect(x - 3, floor - 2, 6, 2, color);
      branch(part, 0, 16, 2, 27);
      branch(part, 1, 16, 3, 27);
      branch(part, 1, 14, 10, 23);
      branch(part, 1, 13, 10, 22);
      branch(part, 7, 20, 13, 20);
      branch(part, 0, 17, -8, 25);
      branch(part, 0, 16, -8, 24);
      branch(part, -5, 21, -10, 20);
      branch(part, 2, 23, 6, 30);
    });
  }

  function roadShadow(layer, x, y, wide, color = 'rgba(29, 18, 48, .28)') {
    layer.rect(x + 2, y, wide - 4, 1, color);
    layer.rect(x, y + 1, wide, 1, color);
  }

  function drawGrave(layer, x, floor, tall, ramp) {
    layer.outlined((part) => {
      part.rect(x + 1, floor - tall, 6, 1, ramp[3]);
      part.rect(x, floor - tall + 1, 8, tall - 1, ramp[2]);
      part.rect(x, floor - tall + 1, 1, tall - 1, ramp[3]);
      part.rect(x + 7, floor - tall + 1, 1, tall - 1, ramp[1]);
    });
    layer.rect(x + 3, floor - tall + 3, 2, 5, ramp[1]);
    layer.rect(x + 2, floor - tall + 4, 4, 1, ramp[1]);
  }

  function drawBat(layer, x, y, color) {
    [[-4, -1], [-3, -2], [-2, -1], [-1, 0], [0, -1], [0, 0], [0, 1], [1, 0], [2, -1], [3, -2], [4, -1]].forEach(([right, down]) => layer.dot(x + right, y + down, color));
  }

  // The man on the road has won: he stands among the graves at full moon, and there are bones in front of him.
  LATE_PICTURES['blocker-lost'] = (layer) => {
    const ramp = NIGHT_STONE;
    roadSky(layer, [[0, '#15163f'], [13, '#20235c'], [25, '#2f3a7c']]);
    roadStars(layer);
    drawGlow(layer, 30, 21, 26, '255, 240, 200', 0.06);
    drawPictureMoon(layer, 30, 21, 17);
    roadHills(layer, '#20245a', '#4a5494', [[70, 29, 30], [2, 32, 24]]);
    roadLand(layer, roadNightLand());
    roadDeadTree(layer, 87, 42, '#2a2448', TO_THE_LEFT);
    drawGrave(layer, 55, 42, 12, ramp);
    drawGrave(layer, 68, 41, 10, ramp);
    drawGrave(layer, 4, 42, 11, ramp);
    drawBat(layer, 58, 10, '#6a6aa8');
    drawBat(layer, 70, 17, '#6a6aa8');
    roadShadow(layer, 52, 48, 38);
    putBones(layer, ROAD_BONES_LYING, 57, 50, TO_THE_LEFT);
    putBones(layer, ROAD_SKULL, 46, 51);
    putBones(layer, ROAD_SKULL, 2, 50);
    putFigure(layer, LATE_LOOKS.blocker, 30, 47);
  };
}
