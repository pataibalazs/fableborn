// The evening on which the secret group has done damage, see late/secret-crown.js. It is one picture for all of them, so it shows no
// damage and no face, only people in cloaks with pointed hoods before a fire. Their sign is in the soot above the fire, and it can
// hardly be made out. The picture is drawn for 96 x 52 squares.
{
  const SECT_WIDE = 96;
  const SECT_TALL = 52;

  // ==== the sign: a crown that is upside down
  const SECT_SIGN = [
    '..bbbbbbbbbbbbbbb..',
    '..bbbbbbbbbbbbbbb..',
    '...................',
    '..rrrrrrrrrrrrrrr..',
    '..rrrrrrrrrrrrrrr..',
    '.rrrrr.rrrrr.rrrrr.',
    '.rrrr...rrr...rrrr.',
    '.rrr....rrr....rrr.',
    '.rr......r......rr.',
    '.r.......r.......r.',
    'bbb.....bbb.....bbb',
    'bbb.....bbb.....bbb',
  ];

  function sectFaintSign(layer, x, y, color) { // one colour, a little lighter or darker than the ground
    layer.map(SECT_SIGN, { b: color, r: color }, x, y, false);
  }

  // ==== light and rooms
  // The dark over everything. lights: [x, y, radius]; around them it stays bright and becomes a little golden.
  function sectDark(layer, lights, { color = '14, 10, 44', most = 0.5, glow = '255, 176, 70', warmth = 0.14 } = {}) {
    const steps = 6;
    for (let y = 0; y < SECT_TALL; y += 1) {
      for (let x = 0; x < SECT_WIDE; x += 1) {
        const shares = lights.map(([lightX, lightY, radius]) => 1 - Math.hypot(x - lightX, y - lightY) / radius);
        const brightest = Math.max(0, ...shares);
        const share = clamp(brightest * 1.5, 0, 1);
        const step = clamp(Math.round(share * steps + ditherAt(x, y) * 0.6), 0, steps);
        const light = step / steps;
        if (light < 1) layer.dot(x, y, `rgba(${color}, ${most * (1 - light)})`);
        if (light > 0) layer.dot(x, y, `rgba(${glow}, ${warmth * light})`);
      }
    }
  }

  // A calm wall: only here and there a stone can be seen.
  function sectWall(layer, [joint, usual, light], floorTop) {
    layer.rect(0, 0, SECT_WIDE, floorTop, usual);
    for (let i = 0; i < 16; i += 1) {
      const x = Math.floor(noiseAt(i, 31) * 90);
      const y = 1 + Math.floor((noiseAt(i, 33) * (floorTop - 6)) / 6) * 6;
      layer.rect(x, y, 10, 5, light);
      layer.rect(x, y + 5, 11, 1, joint);
      layer.rect(x + 10, y, 1, 5, joint);
    }
    layer.rect(0, floorTop - 1, SECT_WIDE, 1, joint);
  }

  function sectFloor(layer, top, [edge, usual, line]) {
    layer.rect(0, top, SECT_WIDE, SECT_TALL - top, usual);
    layer.rect(0, top, SECT_WIDE, 1, edge);
    [[8, 3, 20], [44, 3, 16], [74, 4, 18], [24, 7, 22], [62, 7, 14]].forEach(([x, down, wide]) => layer.rect(x, top + down, wide, 1, line));
  }

  // ==== the people: [dark, usual, light] of their cloaks
  const SECT_HOLE = '#120b1e'; // where a face would be
  const SECT_CLOAKS = {
    coal: ['#1e2230', '#2c3242', '#8a7468'],
    slate: ['#26324c', '#364664', '#8a7c78'],
    moss: ['#2c3a3a', '#3e5050', '#93866a'],
    brown: ['#402c38', '#5a3e48', '#b07c62'],
  };
  const SECT_HOOD = [1, 1, 2, 3, 4, 5, 5, 6, 6, 7, 7, 7, 7, 6]; // half of its width, from the point down

  // Somebody who stands or sits. x is his middle, y the point of the hood. lightSide: -1 | 0 | 1, where the light comes from.
  // turn: how far the hood is turned, "back" shows him from behind.
  function sectHooded(layer, x, y, bottom, cloak, { lightSide = 0, turn = 0 } = {}) {
    const [dark, usual, light] = SECT_CLOAKS[cloak];
    const shoulders = y + SECT_HOOD.length - 2;
    layer.outlined((part) => {
      for (let row = shoulders; row < bottom; row += 1) {
        const half = Math.min(10, 7 + Math.floor((row - shoulders) / 2));
        part.rect(x - half, row, half * 2, 1, usual);
        if (lightSide < 0) part.rect(x - half, row, 2, 1, light);
        if (lightSide > 0) part.rect(x + half - 2, row, 2, 1, light);
      }
      [-4, 3].forEach((right) => part.rect(x + right, shoulders + 5, 1, Math.max(0, bottom - shoulders - 5), dark)); // folds
    });
    layer.outlined((part) => {
      SECT_HOOD.forEach((half, down) => {
        part.rect(x - half, y + down, half * 2, 1, usual);
        if (down < 3) return;
        if (lightSide < 0) part.rect(x - half, y + down, 2, 1, light);
        if (lightSide > 0) part.rect(x + half - 2, y + down, 2, 1, light);
      });
      if (turn === 'back') {
        part.rect(x, y + 4, 1, 9, dark);
        return;
      }
      const middle = x + turn;
      [2, 3, 4, 4, 4, 4, 3].forEach((half, down) => part.rect(middle - half, y + 6 + down, half * 2, 1, SECT_HOLE));
    });
  }

  const SECT_FLAME_HEIGHTS = [2, 4, 5, 7, 9, 10, 8, 7, 9, 12, 15, 17, 18, 16, 13, 11, 9, 10, 12, 13, 10, 7, 6, 4, 3, 2];
  function sectFlames(layer, x, floor) {
    const { orange, gold, red } = PALETTE;
    const left = x - SECT_FLAME_HEIGHTS.length / 2;
    const tongues = [[0, red[3]], [4, orange[3]], [9, gold[4]]]; // how much lower than the outer flame
    tongues.forEach(([lower, color]) => {
      SECT_FLAME_HEIGHTS.forEach((height, right) => {
        const tall = Math.max(0, height - lower);
        layer.rect(left + right, floor - tall, 1, tall, color);
      });
    });
    layer.outlined((part) => { // the logs
      part.rect(x - 12, floor - 3, 24, 3, PALETTE.wood[1]);
      part.rect(x - 12, floor - 3, 24, 1, PALETTE.wood[2]);
    });
  }

  // They stand before the fire, and what they have planned is in the soot above it.
  LATE_PICTURES['crown-meeting'] = (layer) => {
    const { stone } = PALETTE;
    sectWall(layer, ['#4c3c54', '#66526a', '#6e5a72'], 41);
    sectFloor(layer, 41, ['#8a6a68', '#5a4454', '#4e3a4a']);
    fillCorners(layer, [[36, 0], [60, 0], [68, 18], [28, 18]], '#45364e'); // soot
    sectDark(layer, [[48, 28, 58]], { most: 0.62, warmth: 0.2 });
    layer.outlined((part) => {
      part.rect(27, 20, 42, 22, stone[2]);
      part.rect(24, 17, 48, 3, stone[3]);
      part.rect(24, 17, 48, 1, stone[4]);
    });
    layer.rect(32, 22, 32, 20, '#2a1220');
    sectFlames(layer, 48, 41);
    drawGlow(layer, 48, 32, 14, '255, 170, 80', 0.12);
    fillCorners(layer, [[34, 42], [62, 42], [78, 52], [18, 52]], 'rgba(255, 160, 80, .2)');
    const places = [[9, 14, 44, 'coal'], [22, 20, 47, 'moss'], [35, 27, SECT_TALL + 1, 'brown']];
    const others = [[87, 14, 44, 'slate'], [74, 20, 47, 'brown'], [61, 27, SECT_TALL + 1, 'coal']];
    places.forEach(([x, y, bottom, cloak]) => sectHooded(layer, x, y, bottom, cloak, { lightSide: 1, turn: 'back' }));
    others.forEach(([x, y, bottom, cloak]) => sectHooded(layer, x, y, bottom, cloak, { lightSide: -1, turn: 'back' }));
    sectDark(layer, [[48, 36, 27]], { color: '4, 4, 14', most: 0.84, warmth: 0 }); // only the fire gives light
    sectFaintSign(layer, 39, 3, 'rgba(255, 150, 90, .11)'); // it would be lost under the dark
  };
}
