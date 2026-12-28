// The evening of Al Kemist, see late/alchemist.js: the smoke has painted the wall, only not where the king stood. It is drawn for
// 96 x 52 squares.
{
  // The evening on which the kettle of the alchemist has made only smoke: onlySmoke() has ten pictures of it. The gold and the wood of
  // the king are gone, and so is Al Kemist: only his coat, his steps or a dark figure far away tell of him. Every picture is
  // draw(layer) for 96 x 52 squares. All helpers start with "fume", and the file needs nothing but the files of the game.
  const FUME_WIDE = 96;

  const FUME_TALL = 52;
  const FUME_IRON = ['#15121f', '#2a2638', '#433d55', '#6d6684'];

  const fumeKing = () => ({
    id: 'fume-king', hair: 'brown', beard: 'brown', top: 'red', legs: 'white', hat: 'lateGoldCrown', back: LATE_TOOLS.cloak(PALETTE.red),
    front: (brush) => {
      brush(3, 12, 6, 1, PALETTE.gold[2]);
      brush(5, 13, 2, 2, PALETTE.gold[4]);
    },
  });

  function fumePut(layer, look, x, floor, { isFlipped = false, isSmiling = false, isTired = false, legs = 'stand' } = {}) {
    const pose = { ...STANDING, legs, smiling: isSmiling, eyesClosed: isTired };
    const parts = personSprite(look, pose, isFlipped, 1);
    const pieces = [parts.legs, parts.body, parts.head];
    pieces.forEach((part) => layer.stamp(part, x - SPRITE.footX, floor - SPRITE.footY));
    forgetDrawings(look);
  }

  function fumeFloor(layer, top, [edge, usual, line]) {
    layer.rect(0, top, FUME_WIDE, FUME_TALL - top, usual);
    layer.rect(0, top, FUME_WIDE, 1, edge);
    [[6, 3, 14], [40, 4, 18], [72, 3, 12], [22, 7, 16], [60, 7, 20]].forEach(([x, down, wide]) => layer.rect(x, top + down, wide, 1, line));
  }

  function fumeThread(layer, x, bottom, tall, color = '200, 196, 214') {
    for (let up = 0; up < tall; up += 1) {
      const aside = Math.round(Math.sin(up / 3.4) * (1 + up / 12));
      const strength = 0.75 - (up / tall) * 0.6;
      layer.rect(x + aside, bottom - up, up > tall / 2 ? 3 : 2, 1, `rgba(${color}, ${strength})`);
    }
  }

  // The kettle on its three legs. x is its middle; the rim is 17 above the floor.
  function fumeKettle(layer, x, floor, { hasEmbers = true } = {}) {
    const [deep, usual, light, shine] = FUME_IRON;
    if (hasEmbers) drawGlow(layer, x, floor - 1, 15, '255, 130, 50', 0.14);
    layer.outlined((part) => {
      [x - 9, x + 7].forEach((left) => part.rect(left, floor - 5, 2, 5, usual));
      const halves = [10, 11, 12, 12, 12, 12, 11, 10, 9, 7];
      halves.forEach((half, row) => {
        part.rect(x - half, floor - 14 + row, half * 2, 1, usual);
        part.rect(x - half + 1, floor - 14 + row, 3, 1, light);
        part.rect(x + half - 4, floor - 14 + row, 4, 1, deep);
      });
      part.rect(x - 12, floor - 17, 24, 3, light);
      part.rect(x - 12, floor - 17, 24, 1, shine);
      part.rect(x - 10, floor - 16, 20, 1, deep);
    });
    layer.rect(x - 9, floor - 11, 1, 4, shine);
    if (!hasEmbers) return;
    layer.outlined((part) => part.rect(x - 6, floor - 2, 12, 2, '#5a2a30'));
    [[-5, 2], [-1, 1], [3, 2]].forEach(([right, up]) => layer.rect(x + right, floor - up, 3, 1, '#ff8a3c'));
    [[-4, 1], [1, 2]].forEach(([right, up]) => layer.rect(x + right, floor - up, 1, 1, '#ffd870'));
  }

  // There was a bang, and he stood in front of the wall.
  LATE_PICTURES['alchemist-bad'] = (layer) => {
    layer.rect(0, 0, FUME_WIDE, 43, '#e8d0a4');
    [[4, 8], [20, 30], [6, 22], [88, 6], [30, 5]].forEach(([x, y]) => layer.rect(x, y, 5, 1, '#d8bc8c'));
    fumeFloor(layer, 43, ['#8a5c48', '#b98660', '#a87654']);
    const soot = new PixelLayer(FUME_WIDE, 43);
    const spots = [[58, 24, 21], [42, 14, 9], [40, 32, 9], [74, 12, 11], [76, 32, 10], [58, 5, 11], [84, 22, 6]];
    spots.forEach(([x, y, radius]) => fillDisc(soot, x, y, radius + 3, '#b09a8c'));
    spots.forEach(([x, y, radius]) => fillDisc(soot, x, y, radius + 1, '#7c6c74'));
    spots.forEach(([x, y, radius]) => fillDisc(soot, x, y, radius - 1, '#4a4054'));
    layer.stamp(soot);
    [[30, 8], [33, 40], [90, 30], [88, 12]].forEach(([x, y]) => layer.rect(x, y, 2, 2, '#7c6c74'));
    const shape = new PixelLayer(FUME_WIDE, 43);
    fumePut(shape, fumeKing(), 58, 45);
    shape.context.globalCompositeOperation = 'source-in';
    shape.rect(0, 0, FUME_WIDE, 43, '#f4e0b8');
    layer.stamp(shape);
    fumeKettle(layer, 80, 50, { hasEmbers: false });
    fumeThread(layer, 79, 32, 26, '214, 208, 222');
    const king = new PixelLayer(FUME_WIDE, FUME_TALL);
    fumePut(king, fumeKing(), 22, 49, {});
    king.context.globalCompositeOperation = 'source-atop';
    king.rect(0, 37, FUME_WIDE, 15, 'rgba(52, 44, 62, .6)'); // the soot is on his clothes and on his crown
    king.rect(0, 0, FUME_WIDE, 26, 'rgba(52, 44, 62, .45)');
    [[18, 32, 2], [23, 28, 2], [25, 33, 2], [19, 27, 3]].forEach(([x, y, wide]) => king.rect(x, y, wide, 1, 'rgba(52, 44, 62, .6)'));
    layer.stamp(king);
  };
}
