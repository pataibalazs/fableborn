// The evening on which the thief is caught at the strong door, see late/thief.js: he stands at the barred window of the tower.
// It is drawn for 96 x 52 squares.
{
  // The thief is caught: thiefCaught() has ten pictures of the night in which the strong door has held and the guards have put him in
  // irons. Every picture is draw(layer) for 96 x 52 squares. The thief is LATE_LOOKS.thief himself, only his arms are new. All helpers
  // start with "cuff", and the file needs nothing but the files of the game.
  const CUFF_WIDE = 96;

  const CUFF_TALL = 52;

  // Bands of colour from the top, [first row, colour]. A row of single dots joins two of them.
  function cuffSky(layer, bands) {
    bands.forEach(([top, color], index) => {
      layer.rect(0, top, CUFF_WIDE, CUFF_TALL - top, color);
      if (index === 0) return;
      for (let x = 0; x < CUFF_WIDE; x += 2) layer.dot(x, top - 1, color);
    });
  }

  function cuffStars(layer, count, lowest) {
    for (let i = 0; i < count; i += 1) {
      const x = Math.floor(noiseAt(i, 61) * CUFF_WIDE);
      const y = Math.floor(noiseAt(i, 67) * lowest);
      layer.dot(x, y, i % 4 === 0 ? '#ffffff' : '#8f93c8');
    }
  }

  function cuffMoon(layer, x, y, radius) {
    drawGlow(layer, x, y, radius + 6, '220, 225, 255', 0.08);
    fillDisc(layer, x, y, radius, '#fff3cf');
    fillDisc(layer, x - Math.round(radius / 3), y - Math.round(radius / 3), Math.max(1, Math.round(radius / 5)), '#ecdcae');
  }

  // A round arch. colorAt(y) is the colour of a row.
  function cuffArch(layer, { x, top, wide, bottom, rise = wide / 2 }, colorAt) {
    for (let y = top; y < bottom; y += 1) {
      const missing = Math.max(0, (rise - (y - top) - 0.5) / rise);
      const half = Math.round((wide / 2) * Math.sqrt(1 - missing * missing));
      layer.rect(x + wide / 2 - half, y, half * 2, 1, colorAt(y));
    }
  }

  // What is seen through an arch, cut at its edge.
  function cuffThroughArch(layer, arch, draw) {
    const inside = new PixelLayer(CUFF_WIDE, CUFF_TALL);
    cuffArch(inside, arch, () => '#ffffff');
    const scene = new PixelLayer(CUFF_WIDE, CUFF_TALL);
    draw(scene);
    inside.context.globalCompositeOperation = 'source-in';
    inside.stamp(scene);
    layer.stamp(inside);
  }

  function cuffFrame(layer, { x, top, wide, bottom, rise }) { // stones round an opening
    const outer = { x: x - 3, top: top - 3, wide: wide + 6, bottom, rise: rise + 1 };
    layer.outlined((part) => cuffArch(part, outer, () => PALETTE.stone[3]));
    layer.rect(x - 3, bottom - 5, 2, 1, PALETTE.stone[2]);
    layer.rect(x + wide + 1, bottom - 5, 2, 1, PALETTE.stone[2]);
    cuffArch(layer, { x: x - 1, top: top - 1, wide: wide + 2, bottom, rise }, () => OUTLINE);
  }

  // Both hands before his belt, and the chain hangs between the rings. down moves them, because he can sit, too.
  const cuffHandsLow = (down) => (brush) => {
    const { black, skin, stone } = PALETTE;
    brush(0, 11, 2, 5 + down, black[2]);
    brush(0, 11, 1, 5 + down, black[3]);
    brush(10, 11, 2, 5 + down, black[2]);
    brush(1, 13 + down, 10, 6, OUTLINE);
    [[2, 1], [7, 8]].forEach(([wrist, ring]) => {
      brush(ring, 14 + down, 3, 1, stone[4]);
      brush(ring, 15 + down, 3, 1, stone[3]);
      brush(wrist, 16 + down, 3, 2, skin[3]);
    });
    brush(4, 15 + down, 1, 1, stone[4]);
    brush(5, 16 + down, 2, 1, stone[4]);
    brush(7, 15 + down, 1, 1, stone[4]);
  };

  // The thief with his own face, cap and clothes; the key and the arm that held it are left out, and the new arms are drawn.
  const cuffThief = (name, arms) => {
    const own = LATE_LOOKS.thief;
    const front = (brush, ...more) => {
      const { gold } = PALETTE;
      const withoutKey = (x, y, wide, tall, color) => {
        const isKey = gold.includes(color);
        const isArm = x >= 10;
        if (!isKey && !isArm) brush(x, y, wide, tall, color);
      };
      own.front(withoutKey, ...more);
      arms(brush);
    };
    return { ...own, id: `cuff-thief-${name}`, front };
  };

  const cuffThiefLow = () => cuffThief('low', cuffHandsLow(2));

  function cuffPut(layer, look, x, floor, { isFlipped = false, isSmiling = false, isTired = false, legs = 'stand' } = {}) {
    const pose = { ...STANDING, legs, smiling: isSmiling, eyesClosed: isTired };
    const parts = personSprite(look, pose, isFlipped, 1);
    const pieces = [parts.legs, parts.body, parts.head];
    pieces.forEach((part) => layer.stamp(part, x - SPRITE.footX, floor - SPRITE.footY));
    forgetDrawings(look);
  }

  // High in the tower there is one more light tonight.
  LATE_PICTURES['thief-good'] = (layer) => {
    const { stone } = PALETTE;
    cuffSky(layer, [[0, '#161c4a'], [14, '#242e68'], [28, '#3a4684']]);
    cuffStars(layer, 34, 30);
    cuffMoon(layer, 82, 12, 6);
    [[70, 12, 24], [92, 9, 20], [60, 7, 14]].forEach(([middle, tall, half]) => fillLuckEllipse(layer, middle, 52, half, tall, '#1c2654'));
    layer.outlined((part) => {
      part.rect(9, 5, 46, 48, '#5a5686');
      part.rect(9, 5, 5, 48, '#6c6898');
      part.rect(48, 5, 7, 48, '#484474');
      [6, 17, 28, 39, 50].forEach((x) => part.rect(x, 0, 7, 5, '#6c6898'));
    });
    const arch = { x: 20, top: 11, wide: 24, bottom: 39, rise: 9 };
    cuffFrame(layer, arch);
    cuffThroughArch(layer, arch, (scene) => {
      scene.rect(0, 0, CUFF_WIDE, CUFF_TALL, '#b8743c');
      drawGlow(scene, 32, 24, 14, '255, 220, 130', 0.16);
      cuffPut(scene, cuffThiefLow(), 32, 42);
      [22, 41].forEach((x) => scene.rect(x, 8, 1, 34, OUTLINE));
    });
    layer.outlined((part) => {
      part.rect(16, 39, 32, 3, stone[3]);
      part.rect(16, 39, 32, 1, stone[4]);
    });
    drawGlow(layer, 32, 26, 23, '255, 200, 110', 0.05);
  };
}
