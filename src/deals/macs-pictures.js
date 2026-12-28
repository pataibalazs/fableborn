// The evenings of Max Iznop, see late/macs.js: he pays, but his shadow is a fox, and he rides away with the gold. They are drawn
// for 96 x 52 squares.
{
  const IZNOP_WIDE = 96;
  const IZNOP_TALL = 52;
  const IZNOP_GLAD = { isSmiling: true };

  // Bands of colour from the top, [first row, colour]. A row of single dots joins two of them.
  function iznopSky(layer, bands) {
    bands.forEach(([top, color], index) => {
      layer.rect(0, top, IZNOP_WIDE, IZNOP_TALL - top, color);
      if (index === 0) return;
      for (let x = 0; x < IZNOP_WIDE; x += 2) layer.dot(x, top - 1, color);
    });
  }

  // The dark over everything. lights: [x, y, radius]; around them it stays bright and becomes a little golden.
  function iznopDark(layer, lights, { color = '14, 9, 40', most = 0.5, glow = '255, 176, 70', warmth = 0.14 } = {}) {
    const steps = 6;
    for (let y = 0; y < IZNOP_TALL; y += 1) {
      for (let x = 0; x < IZNOP_WIDE; x += 1) {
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

  function iznopHills(layer, color, edge, hills, floor) { // [middle, top, half width]
    hills.forEach(([middle, top, halfWide]) => {
      const from = Math.max(0, middle - halfWide);
      const to = Math.min(IZNOP_WIDE - 1, middle + halfWide);
      for (let x = from; x <= to; x += 1) {
        const share = (x - middle) / halfWide;
        const rise = (floor - top) * Math.cos((share * Math.PI) / 2);
        const y = Math.round(floor - rise);
        layer.rect(x, y, 1, floor - y, color);
        layer.dot(x, y, edge);
      }
    });
  }

  function iznopShadow(layer, x, floor, half, color = 'rgba(20, 10, 40, .3)') {
    layer.rect(x - half, floor, half * 2, 1, color);
    layer.rect(x - half + 2, floor + 1, half * 2 - 4, 1, color);
  }

  function iznopStoneWall(layer, ramp, floorTop) {
    drawFlatWall(layer, { x: 0, y: 0, wide: IZNOP_WIDE, high: floorTop, ramp, long: 13, course: 6 });
    layer.rect(0, floorTop - 1, IZNOP_WIDE, 1, ramp[0]);
  }

  function iznopTiles(layer, [joint, dark, light], floorTop) {
    layer.rect(0, floorTop, IZNOP_WIDE, IZNOP_TALL - floorTop, dark);
    let y = floorTop;
    for (let row = 0; y < IZNOP_TALL; row += 1) {
      const tall = 3 + row;
      const shift = (row % 2) * 8;
      for (let x = shift - 16; x < IZNOP_WIDE; x += 16) {
        const tone = noiseAt(x, row) > 0.5 ? light : dark;
        layer.rect(x, y, 15, tall - 1, tone);
        layer.rect(x + 15, y, 1, tall, joint);
      }
      layer.rect(0, y + tall - 1, IZNOP_WIDE, 1, joint);
      y += tall;
    }
  }

  // A coin that lies on the ground, seen from the side. y is the row it lies on.
  function iznopLyingCoin(layer, x, y, wide = 5) {
    const { gold } = PALETTE;
    layer.outlined((part) => {
      part.rect(x + 1, y - 1, wide - 2, 1, gold[4]);
      part.rect(x, y, wide, 1, gold[3]);
      part.rect(x + 1, y + 1, wide - 2, 1, gold[1]);
    });
  }

  function iznopPurse(layer, x, floor, { cloth = PALETTE.brown, size = 9 } = {}) {
    const half = Math.floor(size / 2);
    const { gold } = PALETTE;
    layer.outlined((part) => {
      for (let row = 0; row < size - 2; row += 1) {
        const share = row / (size - 3);
        const reach = Math.round(half * Math.sqrt(1 - (0.72 - share) ** 2 * 1.4));
        const y = floor - size + 2 + row;
        part.rect(x - reach, y, reach * 2 + 1, 1, cloth[3]);
        part.rect(x + reach - 1, y, 2, 1, cloth[2]);
      }
      part.rect(x - half + 1, floor - half, 1, 2, cloth[4]);
      part.rect(x - 1, floor - size + 1, 3, 1, gold[3]); // the string
      part.rect(x - 2, floor - size - 1, 5, 2, cloth[3]);
      part.dot(x, floor - size - 1, cloth[1]);
    });
  }

  // An open chest in front of us, full to the brim or empty.
  function iznopChest(layer, x, floor, { wide = 24, isFull = true } = {}) {
    const { wood, gold, stone } = PALETTE;
    const top = floor - 11;
    layer.outlined((part) => { // the lid stands open behind
      part.rect(x + 1, top - 9, wide - 2, 9, wood[1]);
      part.rect(x + 2, top - 10, wide - 4, 1, wood[3]);
      part.rect(x + 3, top - 8, wide - 6, 8, wood[0]);
      [x + 4, x + wide - 6].forEach((left) => part.rect(left, top - 10, 2, 10, stone[2]));
    });
    if (isFull) {
      const halves = [wide / 2 - 9, wide / 2 - 6, wide / 2 - 3].map((half) => Math.max(2, half));
      drawLuckHeap(layer, x + wide / 2, top + 1, halves);
    }
    layer.outlined((part) => {
      part.rect(x, top, wide, 11, wood[2]);
      part.rect(x, top, wide, 2, wood[4]);
      part.rect(x, top + 6, wide, 1, wood[1]);
      [x + 3, x + wide - 6].forEach((left) => {
        part.rect(left, top, 3, 11, stone[2]);
        part.rect(left, top, 1, 11, stone[4]);
      });
      part.rect(x + wide / 2 - 2, top + 2, 4, 4, gold[3]);
      part.rect(x + wide / 2 - 1, top + 3, 2, 2, OUTLINE);
    });
  }

  const iznopKing = () => ({
    id: 'iznop-king', hair: 'brown', beard: 'brown', top: 'red', legs: 'white', hat: 'lateGoldCrown', back: LATE_TOOLS.cloak(PALETTE.red),
    front: (brush) => {
      brush(3, 12, 6, 1, PALETTE.gold[2]);
      brush(5, 13, 2, 2, PALETTE.gold[4]);
    },
  });

  // He is always drawn with his own look. It is a list of layers from back to front: the cape, the clothes, the head, one arm, the
  // contract and the other arm. In some pictures the cape flies in the wind, or he holds something else than the contract.
  const IZNOP_LAYERS = { cape: 0, contract: 4 };

  function iznopWith(look, name, { cape = null, holds = null } = {}) {
    if (!look.animal) return look; // somebody else without layers stays as he is
    const replaced = { [IZNOP_LAYERS.cape]: cape, [IZNOP_LAYERS.contract]: holds };
    const animal = (sprite, pose) => {
      let index = 0;
      const outlined = (draw) => {
        const other = replaced[index];
        index += 1;
        if (!other) {
          sprite.outlined(draw);
          return;
        }
        sprite.outlined((layer) => {
          const brush = gridBrush(layer, SPRITE.footX - 6, SPRITE.footY - 24, false);
          other(brush);
        });
      };
      look.animal({ outlined }, pose);
    };
    return { ...look, id: `iznop-${name}`, animal };
  }

  const iznopNothing = () => {};

  const iznopFlyingCape = (brush) => {
    const { plaster, white } = PALETTE;
    for (let i = 0; i < 16; i += 1) {
      const x = 2 - i;
      const top = 9 + Math.round(Math.sin(i / 2.6) * 1.3 - i * 0.12);
      const tall = 5 + Math.round(i * 0.4);
      brush(x, top, 1, tall, plaster[3]);
      brush(x, top, 1, 2, white[4]);
      brush(x, top + tall - 2, 1, 2, plaster[2]);
      if (i > 4) brush(x, top + Math.round(tall * 0.55), 1, 1, plaster[1]);
    }
  };

  // legs: 'stand' or 'stride'
  function iznopPut(layer, look, x, floor, { isFlipped = false, legs = 'stand', isTired = false } = {}) {
    const pose = { ...STANDING, legs, eyesClosed: isTired };
    const parts = personSprite(look, pose, isFlipped, 1);
    const pieces = [parts.legs, parts.body, parts.head];
    pieces.forEach((part) => layer.stamp(part, x - SPRITE.footX, floor - SPRITE.footY));
    forgetDrawings(look);
  }

  // He sits on a brown horse that runs to the right. x is the middle of the horse.
  function iznopRider(layer, look, x, floor) {
    const { brown, black, red, gold, wood, dirt } = PALETTE;
    const back = floor - 18;
    const leg = (part, points, color) => points.slice(1).forEach(([toX, toY], index) => {
      const [fromX, fromY] = points[index];
      [0, 1, 2].forEach((right) => part.line(x + fromX + right, back + fromY, x + toX + right, back + toY, color));
    });
    iznopShadow(layer, x, floor, 24);
    layer.outlined((part) => { // the legs on the other side
      leg(part, [[-11, 7], [-15, 12], [-21, 16]], brown[1]);
      leg(part, [[9, 7], [16, 9], [18, 14]], brown[1]);
    });
    layer.outlined((part) => {
      part.line(x - 14, back + 2, x - 24, back - 1, black[2]); // the tail
      part.line(x - 14, back + 3, x - 25, back + 1, black[2]);
      part.line(x - 14, back + 4, x - 24, back + 3, black[3]);
      leg(part, [[-10, 7], [-13, 12], [-16, 17]], brown[2]);
      leg(part, [[10, 7], [18, 10], [22, 17]], brown[2]);
      part.rect(x - 13, back + 1, 28, 8, brown[3]);
      part.rect(x - 12, back, 26, 1, brown[4]);
      part.rect(x - 12, back + 8, 25, 2, brown[2]);
      [[13, -3, 7], [15, -6, 7], [17, -9, 7]].forEach(([right, down, wide]) => part.rect(x + right, back + down, wide, 7, brown[3])); // neck
      part.rect(x + 19, back - 12, 7, 6, brown[3]);
      part.rect(x + 25, back - 10, 6, 5, brown[3]);
      part.rect(x + 29, back - 9, 2, 4, brown[2]);
      part.rect(x + 19, back - 12, 7, 1, brown[4]);
      part.rect(x + 20, back - 15, 2, 3, brown[3]);
      [[12, -4], [14, -7], [16, -10], [17, -13]].forEach(([right, down]) => part.rect(x + right, back + down, 3, 4, black[2]));
      part.rect(x - 16, back + 16, 4, 2, black[1]);
      part.rect(x + 22, back + 16, 4, 2, black[1]);
    });
    layer.dot(x + 24, back - 10, OUTLINE);
    layer.dot(x + 30, back - 8, OUTLINE);
    layer.outlined((part) => {
      part.rect(x - 6, back, 13, 8, red[2]);
      part.rect(x - 6, back, 13, 1, red[4]);
      part.rect(x - 6, back + 7, 13, 1, gold[3]);
    });
    const rider = iznopWith(look, 'rider', { cape: iznopFlyingCape, holds: iznopNothing });
    const figure = blankSprite();
    iznopPut(figure, rider, SPRITE.footX, SPRITE.footY);
    const hips = SPRITE.footY - 5;
    const upper = new PixelLayer(SPRITE.width, hips);
    upper.stamp(figure);
    layer.stamp(upper, x + 1 - SPRITE.footX, back + 1 - hips);
    layer.outlined((part) => { // his leg on our side
      part.rect(x + 1, back, 5, 8, dirt[2]);
      part.rect(x + 1, back, 2, 8, dirt[3]);
      part.rect(x + 1, back + 8, 7, 3, brown[1]);
    });
    layer.line(x + 11, back - 11, x + 26, back - 6, wood[1]); // the reins
    iznopPurse(layer, x - 9, back + 10, { size: 13, cloth: PALETTE.plaster });
  }

  // The gold shines over the whole room. But what a shadow does he have?
  LATE_PICTURES['macs-good'] = (layer) => {
    iznopStoneWall(layer, ['#8a4c30', '#b8713a', '#c98244', '#d89350'], 42);
    iznopTiles(layer, ['#4a2830', '#7a4838', '#8c5640'], 42);
    iznopDark(layer, [[50, 32, 74]], { most: 0.74, warmth: 0.16 });
    const shadow = '#4a2434';
    const fox = [
      '..........................kk........kk....', '..........................kkk......kkk....', '.........................kkkkk....kkkkk...', '.........................kkkkkk..kkkkkk...',
      '........................kkkkkkkkkkkkkkk...', '.......................kkkkkkkkkkkkkkkkk..', '.....................kkkkkkkkkkkkkkkkkkk..', '...................kkkkk..kkkkkkkkkkkkkk..',
      '................kkkkkkkkkkkkkkkkkkkkkkkk..', '.............kkkkkkkkkkkkkkkkkkkkkkkkkkk..', '...........kkkkkkkkkkkkkkkkkkkkkkkkkkkkk..', '..........kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk..',
      '...........kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.', '....................kkkkkkkkkkkkkkkkkkkkk.', '......................kkkkkkkkkkkkkkkkkkkk',
    ];
    layer.map(fox, { k: shadow }, 53, 1);
    layer.rect(74, 16, 22, 26, shadow);
    layer.rect(72, 24, 24, 18, shadow);
    drawGlow(layer, 44, 34, 24, '255, 226, 120', 0.08);
    iznopShadow(layer, 44, 49, 14);
    iznopChest(layer, 31, 50, { wide: 26 });
    drawGlow(layer, 44, 36, 10, '255, 240, 160', 0.12);
    putFigure(layer, iznopKing(), 16, 50, IZNOP_GLAD);
    iznopPut(layer, LATE_LOOKS.macs, 81, 50, { isFlipped: true });
  };

  // On a fast horse into the red sun.
  LATE_PICTURES['macs-bad'] = (layer) => {
    iznopSky(layer, [[0, '#4c2a6c'], [8, '#8a3a72'], [16, '#cc5460'], [24, '#f28a50'], [32, '#ffc060']]);
    drawGlow(layer, 66, 25, 26, '255, 230, 140', 0.08);
    fillDisc(layer, 66, 25, 15, '#ffeaa0');
    iznopHills(layer, '#8a3c5c', '#c0605c', [[14, 29, 34], [88, 32, 26]], 46);
    layer.rect(0, 44, IZNOP_WIDE, 8, '#4a2a48');
    layer.rect(0, 44, IZNOP_WIDE, 1, '#a0584c');
    layer.outlined((part) => { // the castle stays behind
      part.rect(3, 24, 6, 20, '#5c2c54');
      part.rect(9, 28, 9, 16, '#5c2c54');
      part.rect(18, 22, 5, 22, '#5c2c54');
      [3, 6, 8, 18, 20, 22].forEach((x) => part.rect(x, x > 16 ? 21 : 23, 1, 1, '#5c2c54'));
    }, '#42204a');
    [[5, 28], [20, 26], [13, 31]].forEach(([x, y]) => layer.rect(x, y, 1, 2, '#ffd45c'));
    iznopRider(layer, LATE_LOOKS.macs, 54, 49);
    [[10, 48], [21, 49], [2, 50]].forEach(([x, y]) => iznopLyingCoin(layer, x, y));
    [[27, 47, 4], [31, 49, 3], [24, 45, 2]].forEach(([x, y, wide]) => layer.rect(x, y, wide, 1, '#c88a70')); // dust
  };
}
