// Evening picture: the knight has lost against the dragon, and it flies on.
{
  // ==== small tools for everything that moves ====
  const P = PALETTE;
  const { width: WIDE, height: HIGH } = DEAL_PICTURE;
  const FULL_TURN = Math.PI * 2;

  // A wave between -1 and 1. One round takes "seconds".
  const wave = (time, seconds, shift = 0) => Math.sin(FULL_TURN * (time / seconds + shift));
  const shareIn = (time, from, to) => clamp((time - from) / (to - from), 0, 1);

  const drawn = (draw, wide = WIDE, high = HIGH) => {
    const layer = new PixelLayer(wide, high);
    draw(layer);
    return layer;
  };
  const drawnWithLine = (draw, wide = WIDE, high = HIGH) => drawn((layer) => layer.outlined(draw), wide, high);

  const faded = (layer, strength, draw) => {
    layer.context.globalAlpha = clamp(strength, 0, 1);
    draw();
    layer.context.globalAlpha = 1;
  };

  // A small star of light that opens and closes.
  const drawGlint = (layer, x, y, share, color = P.white[4]) => {
    if (share <= 0 || share >= 1) return;
    const size = Math.round(Math.sin(share * Math.PI) * 2);
    layer.dot(x, y, color);
    if (size < 1) return;
    layer.rect(x - 1, y, 3, 1, color);
    layer.rect(x, y - 1, 1, 3, color);
    if (size < 2) return;
    layer.dot(x - 2, y, color);
    layer.dot(x + 2, y, color);
  };

  // Some of the stars of drawEveningOutside go out and come back.
  const drawTwinkle = (layer, time, seconds, count = 26) => {
    for (let i = 0; i < count; i += 1) {
      if (i % 3 === 1) continue;
      const x = Math.floor(noiseAt(i, 3) * WIDE);
      const y = Math.floor(noiseAt(i, 4) * 26);
      const light = wave(time, seconds / (1 + (i % 3)), noiseAt(i, 9));
      const sky = y < 18 ? P.blue[0] : '#24296b';
      if (light > 0.8) layer.dot(x, y, P.white[3]);
      if (light < -0.75) layer.dot(x, y, sky);
    }
  };

  // Puffs that rise, grow and get thin. Each is [x, y, radius, strength].
  const drawPuffs = (layer, puffs, color = P.white[3]) => {
    puffs.forEach(([x, y, radius, strength]) => {
      faded(layer, strength, () => fillDisc(layer, Math.round(x), Math.round(y), Math.round(radius), color));
    });
  };
  const risingPuffs = (time, seconds, { x, y, count = 4, high = 20, sway = 2, grow = 3, strength = 0.42 }) => Array.from({ length: count }, (_, i) => {
    const share = (time / seconds + i / count) % 1;
    const side = Math.sin((share * 1.5 + i * 0.3) * FULL_TURN) * sway * share;
    const fade = Math.min(1, share * 6) * (1 - share);
    return [x + side, y - share * high, 1 + share * grow, fade * strength * 1.6];
  });
  const helmetOf = (look) => drawn((layer) => drawEmptyHelmet(layer, look, 12, 19), 24, 24);

  // ==== the whole dragon, with wings that beat ====
  const DRAGON_BODY = [
    '................................................', '................................................', '................................................',
    '................................................', '................................................', '................................................',
    '................................................', '................................................', '................................................',
    '................................................',
    '..............Hh................................',
    '.............HH.................................',
    '...........HHHh.................................',
    '.......llldHHh..................................',
    '......lggggdd...................................',
    '.....lggggggb...................................',
    '...llgggggggbdll...........................d....',
    '.llggggggegbbbdgglllll....................wYY...',
    'lgggggggggbbbadggggggggglll...............Yyyyy.',
    'ggggggggbbbbadgggggggggggggll............yyyyBB.',
    'aeeeeeebbbaaadgggggggggggggggll.........dyyBB...',
    '..aaaaaaaa..bgggggggggggggggggbll.....bbdBB.....',
    '.............abggbbggggggggbbbbgggllbbbdBd......',
    '..............wabbbaabbbbbbbbbaggggbbbaa........',
    '..............YYYaaYYbbYYyyybabbbbbbba..........',
    '...............yyYYYYYyyyyyyybaaaaaaa...........',
    '................yyyyyyyyyyy.....................',
    '...................yyyyy........................',
  ];
  const SHOULDER_ROW = 21;
  const WING_STARTS = [35, 33, 31, 28, 26, 25, 24, 23, 23, 23, 22, 22, 22, 21, 21, 21, 20, 21, 20, 19, 19, 19]; // the wing in front, row by row
  const WING_ENDS = [48, 48, 48, 48, 48, 48, 48, 48, 48, 48, 48, 48, 48, 48, 48, 48, 39, 39, 39, 38, 38, 29];
  const onlyColumns = (row, from, to) => [...row].map((letter, x) => (x >= from && x < to ? letter : '.')).join('');
  const wingRows = WING_STARTS.map((from, index) => onlyColumns(FLYING_DRAGON.rows[index], from, WING_ENDS[index]));
  const farWingRows = WING_STARTS.slice(0, 17).map((to, index) => {
    const row = onlyColumns(FLYING_DRAGON.rows[index], 16, to);
    return row.replace(/[^roOP]/g, '.');
  });
  // The wing for one moment of its beat: 1 is right up, 0 is flat, below 0 it is under the body.
  const beatenRows = (rows, beat) => {
    const placed = [];
    for (let up = -SHOULDER_ROW; up <= SHOULDER_ROW; up += 1) {
      const row = SHOULDER_ROW - Math.round(up / beat);
      if (rows[row] && up / beat >= 0) placed.push([SHOULDER_ROW - up, rows[row]]);
    }
    return placed;
  };
  const WING_BEATS = [1, 0.72, 0.34, -0.3, -0.62];
  const DRAGON_SPACE = { left: 4, top: 4, wide: 58, high: 48 };
  const flyingDragons = WING_BEATS.map((beat) => {
    const { left, top, wide, high } = DRAGON_SPACE;
    const putRows = (part, placed) => placed.forEach(([y, row]) => part.map([row], KNIGHT_ART_COLORS, left, top + y));
    return drawn((layer) => {
      layer.outlined((part) => {
        const farWing = beatenRows(farWingRows, beat);
        putRows(part, farWing);
      });
      layer.outlined((part) => {
        const nearWing = beatenRows(wingRows, beat);
        part.map(DRAGON_BODY, KNIGHT_ART_COLORS, left, top);
        putRows(part, nearWing);
      });
    }, wide, high);
  });
  // Where the wings are. They go down fast and come up slowly. "share": 0 to 1 is one beat.
  const beatAt = (share) => {
    const own = share % 1;
    const order = [0, 0, 1, 2, 3, 4, 4, 3, 2, 2, 1, 1];
    return order[Math.floor(own * order.length)];
  };
  // x and y are the place of the drawing in knight-pictures.js. The body rises while the wings go down.
  const putFlyingDragon = (layer, x, y, share, isFlipped = false) => {
    const beat = beatAt(share);
    const own = share % 1;
    const rise = Math.round(Math.sin((own - 0.25) * FULL_TURN) * 1.5);
    const picture = flyingDragons[beat];
    const left = x - DRAGON_SPACE.left;
    const top = y - DRAGON_SPACE.top - rise;
    layer.stamp(isFlipped ? mirrored(picture) : picture, left, top);
  };

  // ==== the night ====
  const MOON = { x: 62, y: 16, radius: 14 };
  const makeNight = () => drawn((layer) => {
    drawKnightNight(layer, MOON.x, MOON.y, MOON.radius);
    drawScorch(layer);
  });
  const drawScorch = (layer) => {
    layer.rect(8, 46, 42, 4, P.black[1]);
    layer.rect(5, 47, 48, 2, P.black[1]);
  };
  // Only the stars that are not behind the dragon and the moon.
  const drawStars = (layer, time) => {
    layer.context.save();
    layer.context.beginPath();
    layer.context.rect(0, 0, 38, 30);
    layer.context.clip();
    drawTwinkle(layer, time, 6);
    layer.context.restore();
  };
  // The grass bends in the wind of the wings.
  const TUFTS = [[4, 44], [57, 50], [71, 43], [90, 50], [80, 46], [64, 46]];
  const drawWindyGrass = (layer, time, seconds) => TUFTS.forEach(([x, y], index) => {
    const lean = wave(time, seconds, index * 0.13) > 0.1 ? 1 : 0;
    layer.rect(x, y, 3, 1, P.grass[0]);
    layer.dot(x + lean, y, P.grass[1]);
    layer.dot(x + 2 + lean, y, P.grass[1]);
    layer.dot(x + 1, y + 1, P.grass[1]);
  });

  // ==== what is left ====
  const helmetAt = (layer, helmet, x, floor) => layer.stamp(helmet, x - 12, floor - 19);
  const SKULL = KNIGHT_BONES.slice(0, 8).map((row) => row.slice(0, 10));
  const skeleton = drawn((layer) => layer.outlined((part) => part.map(KNIGHT_BONES, KNIGHT_ART_COLORS, 29, 29)));
  drawnWithLine((part) => part.map(SKULL, KNIGHT_ART_COLORS, 2, 2), 14, 12);
  drawnWithLine((part) => {
    const rows = ['..WWWWWWW.', '.WWeeWeeWS', '.WWeeWeeWS', '.WWWWWWWWS', '.WWWWeWWWS', '..WWWWWWS.', '..WeWeWeS.', '..........'];
    part.map(rows, KNIGHT_ART_COLORS, 2, 2);
  }, 14, 12);
  const SMOKE = { x: 34, y: 27, count: 4, high: 20, sway: 2, grow: 2.4, strength: 0.34 };

  const drawHovering = (layer, time, loop) => {
    const x = 46 + wave(time, loop) * 3;
    const y = 4 + wave(time, loop / 2, 0.2) * 1.2;
    putFlyingDragon(layer, Math.round(x), Math.round(y), time / 1);
  };

  // 1 ==== the picture of today is alive ====
  const alive = {
    intro: 0,
    loop: 6,
    make({ look }) {
      const night = makeNight();
      const helmet = helmetOf(look);
      return (layer, time) => {
        layer.stamp(night);
        drawStars(layer, time);
        drawWindyGrass(layer, time, 2);
        drawHovering(layer, time, 6);
        helmetAt(layer, helmet, 16, 48);
        drawGlint(layer, 12, 38, shareIn(time, 2.1, 2.8));
        layer.stamp(skeleton);
        drawPuffs(layer, risingPuffs(time, 3, SMOKE));
      };
    },
  };

  MOVING_PICTURES['sir-evenfall-bad'] = alive;
}
