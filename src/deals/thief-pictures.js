// The evening of the thief, see late/thief.js: he walks out of the treasury into the moonlight. It is drawn for 96 x 52 squares.
{
  // The thief at the treasury: thiefStopped() has ten pictures of the night in which the strong door keeps him out, thiefStole() ten of
  // the night in which there is no door and he takes the gold. Every picture is draw(layer) for 96 x 52 squares. The thief is always
  // LATE_LOOKS.thief himself. All helpers start with "rob", and the file needs nothing but the files of the game.
  const ROB_WIDE = 96;

  const ROB_TALL = 52;

  // Bands of colour from the top, [first row, colour]. A row of single dots joins two of them.
  function robSky(layer, bands) {
    bands.forEach(([top, color], index) => {
      layer.rect(0, top, ROB_WIDE, ROB_TALL - top, color);
      if (index === 0) return;
      for (let x = 0; x < ROB_WIDE; x += 2) layer.dot(x, top - 1, color);
    });
  }

  // A round arch. colorAt(y) is the colour of a row.
  function robArch(layer, { x, top, wide, bottom, rise = wide / 2 }, colorAt) {
    for (let y = top; y < bottom; y += 1) {
      const missing = Math.max(0, (rise - (y - top) - 0.5) / rise);
      const half = Math.round((wide / 2) * Math.sqrt(1 - missing * missing));
      layer.rect(x + wide / 2 - half, y, half * 2, 1, colorAt(y));
    }
  }

  // What is seen through an arch, cut at its edge.
  function robThroughArch(layer, arch, draw) {
    const inside = new PixelLayer(ROB_WIDE, ROB_TALL);
    robArch(inside, arch, () => '#ffffff');
    const scene = new PixelLayer(ROB_WIDE, ROB_TALL);
    draw(scene);
    inside.context.globalCompositeOperation = 'source-in';
    inside.stamp(scene);
    layer.stamp(inside);
  }

  function robFrame(layer, { x, top, wide, bottom, rise }) { // stones round an opening
    const outer = { x: x - 3, top: top - 3, wide: wide + 6, bottom, rise: rise + 1 };
    layer.outlined((part) => robArch(part, outer, () => PALETTE.stone[3]));
    layer.rect(x - 3, bottom - 5, 2, 1, PALETTE.stone[2]);
    layer.rect(x + wide + 1, bottom - 5, 2, 1, PALETTE.stone[2]);
    robArch(layer, { x: x - 1, top: top - 1, wide: wide + 2, bottom, rise }, () => OUTLINE);
  }

  function robChest(layer, x, floor, { wide = 20, isFull = true } = {}) {
    const { wood, gold, stone } = PALETTE;
    const top = floor - 9;
    layer.outlined((part) => { // the lid stands open behind
      part.rect(x + 1, top - 7, wide - 2, 7, wood[1]);
      part.rect(x + 2, top - 8, wide - 4, 1, wood[3]);
      part.rect(x + 3, top - 6, wide - 6, 6, OUTLINE);
    });
    if (isFull) drawLuckHeap(layer, x + wide / 2, top + 2, [wide / 2 - 5, wide / 2 - 4, wide / 2 - 3]);
    layer.outlined((part) => {
      part.rect(x, top, wide, 9, wood[2]);
      part.rect(x, top, wide, 2, wood[4]);
      [x + 2, x + wide - 4].forEach((left) => part.rect(left, top, 2, 9, stone[2]));
      part.rect(x + wide / 2 - 2, top + 2, 4, 3, gold[3]);
      part.rect(x + wide / 2 - 1, top + 3, 2, 1, OUTLINE);
    });
  }

  // The thief with his own face and clothes. Without the key: everything that is golden in his look is left out.
  const robThiefWith = (name, { holds = null, back = null } = {}) => {
    const own = LATE_LOOKS.thief;
    const front = (brush, ...more) => {
      const withoutGold = (x, y, wide, tall, color) => {
        const isGold = PALETTE.gold.includes(color);
        if (!isGold) brush(x, y, wide, tall, color);
      };
      own.front(withoutGold, ...more);
      holds?.(brush);
    };
    return { ...own, id: `rob-thief-${name}`, front, ...(back ? { back } : {}) };
  };

  const robSackOnBack = (brush) => {
    const { plaster } = PALETTE;
    const halves = [3, 5, 6, 7, 7, 8, 8, 8, 8, 7, 7, 6];
    halves.forEach((half, row) => {
      brush(-4 - half, 6 + row, half * 2, 1, plaster[2]);
      brush(-4 - half, 6 + row, half, 1, plaster[3]);
    });
  };

  const robRope = (brush) => { // the sack hangs on it, and he holds its end
    const { dirt } = PALETTE;
    [[1, 9], [3, 10], [5, 11], [7, 11], [9, 12], [11, 12]].forEach(([x, y]) => brush(x, y, 2, 1, dirt[4]));
  };

  const robLoadedThief = () => robThiefWith('loaded', { holds: robRope, back: robSackOnBack });

  function robPut(layer, look, x, floor, { isFlipped = false, isSmiling = false, isTired = false, legs = 'stand' } = {}) {
    const pose = { ...STANDING, legs, smiling: isSmiling, eyesClosed: isTired };
    const parts = personSprite(look, pose, isFlipped, 1);
    const pieces = [parts.legs, parts.body, parts.head];
    pieces.forEach((part) => layer.stamp(part, x - SPRITE.footX, floor - SPRITE.footY));
    forgetDrawings(look);
  }

  // Nobody has closed anything, so he simply goes out into the moonlight.
  LATE_PICTURES['thief-bad'] = (layer) => {
    const { stone } = PALETTE;
    layer.rect(0, 0, ROB_WIDE, ROB_TALL, '#241d3e');
    layer.rect(0, 40, ROB_WIDE, 12, '#30284e');
    const arch = { x: 26, top: 2, wide: 44, bottom: 41, rise: 13 };
    robFrame(layer, arch);
    robThroughArch(layer, arch, (scene) => {
      robSky(scene, [[0, '#28387c'], [14, '#3c56a0'], [26, '#6484c0']]);
      fillDisc(scene, 48, 19, 15, '#fff0c4');
      fillDisc(scene, 41, 12, 2, '#ecd8a4');
      scene.rect(0, 35, ROB_WIDE, 17, '#4a6a9c');
      scene.rect(0, 35, ROB_WIDE, 1, '#a8c0dc');
    });
    fillCorners(layer, [[27, 41], [69, 41], [84, 52], [12, 52]], '#7c8cb4');
    fillCorners(layer, [[40, 41], [56, 41], [62, 52], [33, 52]], '#30284e'); // his shadow comes to us
    [6, 82].forEach((x) => robChest(layer, x - 2, 49, { wide: 14, isFull: false }));
    robPut(layer, robLoadedThief(), 51, 42, { legs: 'stride' });
    layer.rect(24, 41, 48, 1, stone[4]);
  };
}
