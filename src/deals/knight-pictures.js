// The evening of the two knights: the dragon is beaten, or it flies on. Both knights share the two pictures.
// Drawn like the other cards of the evening: draw(layer, { look }), look = the knight who rode out.

// d, a, b, g, l is the skin from dark to light, y, Y, w the belly, r, o, O, P the wings, h, H, i the horns, T, R the tongue, e the lines.
const KNIGHT_ART_COLORS = {
  d: PALETTE.green[0], a: PALETTE.green[1], b: PALETTE.green[2], g: PALETTE.green[3], l: PALETTE.green[4],
  B: PALETTE.gold[1], y: PALETTE.gold[2], Y: PALETTE.gold[3], w: PALETTE.gold[4],
  r: PALETTE.orange[1], o: PALETTE.orange[2], O: PALETTE.orange[3], P: PALETTE.orange[4],
  h: PALETTE.plaster[1], H: PALETTE.plaster[3], i: PALETTE.plaster[4],
  R: PALETTE.red[2], T: PALETTE.red[3], e: OUTLINE, W: PALETTE.white[4], S: PALETTE.white[1],
};

// flies to the left
const FLYING_DRAGON = {
  left: 39, top: 1,
  rows: [
    '...................................bb...........',
    '.................................bbaadP.........',
    '..........................oo...bbbaddOOOP.......',
    '........................oorrdbbbaadrOrrOOO......',
    '.....................ooorrddbbbaddOOrOOrrOOP....',
    '...................oorrrrdbbbaadOrOOOrOOOrrOOP..',
    '.................oorrrrrdbbbaddOOOrOOrOOOOOrrooo',
    '................orrrrrrdlbbadOrOOOrOOOrOOOooorrr',
    '.................rrrrrrdbbbdOOrOOOrOOOOrOOoor...',
    '.................rrrrrrdbbadOOrOOOrOOOOOrOOo....',
    '..............Hh.rrrrrddbbdOOOrOOOOrOOOOOrOo....',
    '.............HH...rrrrdlbbdOOOOrOOOrOOOOOOroo...',
    '...........HHHh...rrrrdgbbdOOOOrOOOrOOOOOOrOo...',
    '.......llldHHh....rrrddbbbdOOOOrOOOrOOoooOOro...',
    '......lggggdd......rrdlbbadOOOOrOOOOrooorrooro..',
    '.....lggggggb......rrdgbbdOOOOOrOOOOroor...rrr..',
    '...llgggggggbdll...rddgbbdOOOOorOOOOroo....d....',
    '.llggggggegbbbdgglllddbbbdOOOooroOOOroo...wYY...',
    'lgggggggggbbbadgggggdlbbadOOooor.roOorr...Yyyyy.',
    'ggggggggbbbbadgggggddgbbdOOooor....ror...yyyyBB.',
    'aeeeeeebbbaadggggggddgbbdOooor.......r..dyyBB...',
    '..aaaaaaaa..bggggggdlbbbdooordbll.....bbdBB.....',
    '.............abggbbdbbbaddrrdbbgggllbbbdBd......',
    '..............wabbbadaadwbddbbaggggbbbaa........',
    '..............YYYaaYYddYYyyybabbbbbbba..........',
    '...............yyYYYYYyyyyyyybaaaaaaa...........',
    '................yyyyyyyyyyy.....................',
    '...................yyyyy........................',
  ],
};

// so near that only the head and the neck fit into the picture
const GREAT_HEAD = {
  left: 35, top: 0,
  rows: [
    '......................................HHH....................',
    '......................................HHH.........HH.........',
    '.....................................iHHH.........HH.........',
    '....................................iHHHh........HHh.........',
    '...................................iHHHH........iHH..........',
    '.................................iiHHHHh........HHH..........',
    '................................iHHHHHH........iHHH..........',
    '...............................iHHHHHHh......iiHHHh..........',
    '..............................iHHHHHHh......iHHHHh...........',
    '.........................llddiHHHHHHH......iHHHHH.........Y..',
    '........................lgdiiHHHHHHHhd...iiHHHHHh.Y......wYY.',
    '.......................lggdHHHHHHHHhdggbdHHHHHHh.wYY.....YYY.',
    '......................lggdiHHHHHHHhdgggbbdHHHHh..YYY....wYYY.',
    '.....................lgggdHHHHHHHhdgggggbbdHHh..wYYY...wYYYYl',
    '.....................gggggdHHHHHHdggggggbbbdh..wYYYY...YYYYYg',
    '....................lgggggdhHHHhhdggggggbbbddllYYYYYllYYYYYYY',
    '....................gggggggddhhddgggggggbbbbdgYYYYYYYyyyyyyyy',
    '...................lgggggggggddgggggggggbbbbdyyyyyyyygggggggg',
    '...................gggggggggggggggggggggbbbbbdggggggggggggggg',
    '..................lgggggggggggggggggggggbbbbbdggggggggggggggg',
    '..................ggggggggggggggggggggggbbbbbdggggggggggggggg',
    '.................lggggggggggggggggggggggbbbbbdggggggggggggggg',
    '................lggggggggggggggggggggbggbbbbbdggggggggggggbgg',
    '...............lggggggggggggggggggggggbbbbbbbdgggggggggggggbb',
    '............lllgggggggggggggggggggggggggbbbbbdggggggggggggggg',
    '........llllgggggggggggggggggggggggggggbbbbbbdggggggggggggggg',
    '.....lllgggggggggggggggggggggggggggggggbbbbbbdgggggggbggbgggg',
    '...llgggggggggggggggggggggggggggggggggbbbbbbbdggggggggbbggggg',
    '..lglllgggggggggggggggggggggggggggggggbbbbbbadggggggggggggggg',
    '.lgggddggggggggggggggggggggggggggggggbbbbbbbadggggggggggggggg',
    '.gggggddgggggggggggggggggggggggggggggbbbbbbadgggggggggggggggg',
    '.gggggggggggggggggggggggggggggggggggbbbbbbbadgggggggggggggggg',
    'lgggggggggggggggggggggggggggggggggbbbbbbbbadggggggggggggggggg',
    'ggggggggggggggggggggggggggggggggggbbbbbbbbadgggggggggggggbggb',
    'ggggggggggggggggggggggggggggggeggbbbbbbbbadgggggggggggggggbbg',
    'gggggggggggggggggggggggggggggegbbbbbbbbbaadgggggggggggggggggg',
    '.gggggggggggggggggggggggggggebbbbbbbbbbaadggggggggggggggggggg',
    '.geeeeeeeeeeeeeeeeeeeeeeeeeebbbbbbbbbbaadgggggggggggggggggggg',
    '.bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbaaadbgggggggggggggggggggg',
    '..bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbaaaaadYwbggggggggggggggggggg',
    '...bbbbbbbbbbbbbbbbbbbbbbbbbaaaaaaaaddYYYYbbggggggggbggbggggg',
    '....aaaaaaaaaaaaaaaaaaaaaaaaaaaaadddYYYYYYYwbggggggggbbgggggg',
    '.....aaaaaaaaaaaaaaaaaaaaaaa...ddYYYYYYYYYYYYbggggggggggggggg',
    '..............................yyyyyyyyyyyyyyyybgggggggggggggg',
    '.............................wYYYYYYYYYYYYYYYYybggggggggggggg',
    '.............................YYYYYYYYYYYYYYYYYyybgggggggggggg',
    '.............................YYYYYYYYYYYYYYYYYYybgggggggggggg',
    '............................yyyyyyyyyyyyyyyyyyyyybggggggggggg',
    '............................YYYYYYYYYYYYYYYYYYYYybggggggggggg',
    '............................YYYYYYYYYYYYYYYYYYYYyybgggggggggg',
    '...........................wYYYYYYYYYYYYYYYYYYYYyybgggggggggg',
    '...........................YYYYYYYYYYYYYYYYYYYYYYyybggggggggg',
  ],
};

const GREAT_CROSSED_EYE = ['ee...ee', 'eee.eee', '.eeeee.', '..eee..', '.eeeee.', 'eee.eee', 'ee...ee'];

const DRAGON_TONGUE = ['TTTTT', 'TTRTT', 'TTRTT', 'TTRTT', '.TTT.'];

// He sits on the ground, the legs stretched out.
const KNIGHT_BONES = [
  '..WWWWWWW.............',
  '.WWWWWWWWS............',
  '.WWWWWWWWS............',
  '.WeeWWeeWS............',
  '.WeeWWeeWS............',
  '.WWWWeWWWS............',
  '..WWWWWWS.............',
  '..WeWeWeS.............',
  '.....W................',
  '.WWWWWWWWW............',
  'W....W....W...........',
  'W.WWWWWWW.W...........',
  'W....W....W...........',
  'W.WWWWWWW.W........WW.',
  'W....W....W........WW.',
  '.W.WWWWW.W.........WW.',
  '.W...W...W...WW....WW.',
  'WW.WWWWWWWWWWWWWWWWWW.',
  'WW.WWWWSSSSSSWWSSSSSS.',
];

// ==== brushes ====
// Every drawing knows its place in the picture. right and down move it from there.
function putKnightArt(layer, { left, top, rows }, right = 0, down = 0, isFlipped = false) {
  layer.outlined((part) => part.map(rows, KNIGHT_ART_COLORS, left + right, top + down, isFlipped));
}

// Round hills far away: [middle, top, half width]
function drawKnightHills(layer, color, hills, floor) {
  hills.forEach(([middle, top, halfWide]) => {
    for (let x = middle - halfWide; x <= middle + halfWide; x += 1) {
      const share = (x - middle) / halfWide;
      const y = Math.round(floor - (floor - top) * Math.sqrt(1 - share * share));
      layer.rect(x, y, 1, floor - y, color);
    }
  });
}

function drawKnightTufts(layer, color) {
  [[4, 44], [23, 50], [38, 43], [57, 50], [71, 43], [90, 50]].forEach(([x, y]) => {
    layer.dot(x, y, color);
    layer.dot(x + 2, y, color);
    layer.dot(x + 1, y + 1, color);
  });
}

function drawKnightNight(layer, moonX, moonY, radius) {
  const { grass, blue } = PALETTE;
  drawEveningOutside(layer);
  drawGlow(layer, moonX, moonY, radius + 7, '255, 240, 200', 0.07);
  drawPictureMoon(layer, moonX, moonY, radius);
  drawKnightHills(layer, blue[0], [[8, 34, 34], [88, 33, 30]], 42);
  layer.rect(0, 41, DEAL_PICTURE.width, DEAL_PICTURE.height, grass[0]);
  layer.rect(0, 41, DEAL_PICTURE.width, 1, grass[1]);
  drawKnightTufts(layer, grass[1]);
}

// Rock, with the light of the gold on it.
const KNIGHT_CAVE = ['#1f1733', '#2f2447', '#40325c', '#54426f'];

function drawKnightCave(layer, glowX, glowY = 36) {
  const { width, height } = DEAL_PICTURE;
  const { dirt } = PALETTE;
  layer.rect(0, 0, width, height, KNIGHT_CAVE[1]);
  [[10, 14], [34, 6], [58, 13], [84, 8], [22, 28], [48, 26], [74, 27], [94, 25], [2, 33]].forEach(([x, y]) => {
    layer.rect(x - 5, y, 10, 3, KNIGHT_CAVE[2]);
    layer.rect(x - 4, y - 1, 7, 1, KNIGHT_CAVE[3]);
    layer.rect(x - 3, y + 3, 7, 1, KNIGHT_CAVE[0]);
  });
  [[4, 9], [17, 5], [27, 11], [45, 4], [68, 7], [92, 12]].forEach(([x, long]) => drawStalactite(layer, x, long));
  layer.rect(0, 40, width, height, dirt[2]);
  layer.rect(0, 40, width, 1, dirt[3]);
  [[6, 45], [30, 48], [52, 44], [80, 49]].forEach(([x, y]) => layer.rect(x, y, 5, 1, dirt[1]));
  [34, 26, 18].forEach((radius) => drawGlow(layer, glowX, glowY, radius, '255, 190, 90', 0.09));
}

function drawStalactite(layer, x, long) {
  for (let y = 0; y < long; y += 1) {
    const half = Math.round((1 - y / long) * 3);
    layer.rect(x - half, y, half * 2 + 1, 1, KNIGHT_CAVE[0]);
  }
}

// A heap of coins with a round top.
function drawGoldHeap(layer, middle, halfWide, high, floor) {
  const { gold, white } = PALETTE;
  const tallAt = (x) => {
    const share = (x - middle) / halfWide;
    const bump = noiseAt(Math.floor(x / 3), 7) > 0.6 ? 1 : 0;
    return Math.round(high * (1 - share * share)) + bump;
  };
  layer.outlined((part) => {
    for (let x = middle - halfWide; x <= middle + halfWide; x += 1) {
      const tall = tallAt(x);
      if (tall < 1) continue;
      const share = (x - middle) / halfWide;
      const shade = Math.round(tall * (0.25 + 0.2 * (share + 1)));
      part.rect(x, floor - tall, 1, tall, gold[3]);
      part.rect(x, floor - tall, 1, 1, gold[4]);
      part.rect(x, floor - shade, 1, shade, gold[2]);
    }
  });
  for (let y = floor - high + 2; y < floor - 1; y += 3) {
    for (let x = middle - halfWide; x < middle + halfWide; x += 7) {
      const left = x + Math.floor(noiseAt(x, y) * 4);
      const isOnHeap = tallAt(left - 1) > floor - y + 1 && tallAt(left + 3) > floor - y + 1;
      if (!isOnHeap) continue;
      layer.rect(left, y, 3, 1, gold[4]);
      layer.rect(left, y + 1, 3, 1, gold[1]);
    }
  }
  [[-0.5, 0.55], [0.1, 0.8], [0.6, 0.4]].forEach(([right, up]) => layer.dot(middle + halfWide * right, floor - high * up, white[4]));
}

// The helmet of a knight, and nobody in it.
function drawEmptyHelmet(layer, { hat }, x, floor) {
  layer.outlined((part) => {
    const brush = gridBrush(part, x - 6, floor - 10, false);
    HATS[hat](brush);
    brush(4, 4, 8, 2, OUTLINE);
  });
}

function drawSmokePuffs(layer, x, y) {
  drawSteam(layer, [[x, y, 1], [x + 1, y - 4, 2], [x - 1, y - 9, 2], [x + 1, y - 14, 3]]);
}

// Good: the dragon is beaten in its cave, and all the gold is his.
function drawKnightVictory(layer, { look }) {
  drawKnightCave(layer, 30);
  drawGoldHeap(layer, 18, 26, 9, 51);
  putKnightArt(layer, GREAT_HEAD, 0, 7);
  layer.map(GREAT_CROSSED_EYE, KNIGHT_ART_COLORS, 56, 25);
  layer.outlined((part) => part.map(DRAGON_TONGUE, KNIGHT_ART_COLORS, 42, 45));
  putFigure(layer, look, 16, 45);
}

// Bad: the dragon flies on, and only his helmet and his bones are left.
function drawKnightBones(layer, { look }) {
  const { black } = PALETTE;
  drawKnightNight(layer, 62, 16, 14);
  putKnightArt(layer, FLYING_DRAGON, 7, 3);
  layer.rect(8, 46, 42, 4, black[1]);
  layer.rect(5, 47, 48, 2, black[1]);
  drawEmptyHelmet(layer, look, 16, 48);
  layer.outlined((part) => part.map(KNIGHT_BONES, KNIGHT_ART_COLORS, 29, 29));
  drawSmokePuffs(layer, 33, 25);
}
