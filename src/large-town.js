// What a large town has behind its houses: a tower, a wall, a cathedral, and at last a balloon in the sky. Pale like everything
// outside, and small, because it can only be seen through the windows. town.js decides when each of them rises.
const LANDMARKS = [
  { kind: 'tower', x: 82, from: 500 }, // people
  { kind: 'wall', x: 104, from: 1000 },
  { kind: 'cathedral', x: 148, from: 2000 },
];
const BALLOON_FROM = 5000;
const LANDMARK_HEIGHTS = { tower: 18, wall: 12, cathedral: 19 };
const BEHIND_HOUSES = { wall: 3, cathedral: 2, tower: 1 }; // the wall is the farthest
const isLandmark = ({ kind }) => kind in LANDMARK_HEIGHTS;

const landmarksFor = (people) => {
  const reached = LANDMARKS.filter(({ from }) => people >= from);
  return reached.map(({ kind, x }) => ({ id: kind, kind, x, lift: 0 }));
};

const FAR_COLORS = {
  s: FAR.wall[3], S: FAR.wall[2], t: FAR.wall[1], k: FAR.wood[0], r: FAR.red[3], R: FAR.red[2], b: FAR.blue[3], B: FAR.blue[2], g: mixColors(PALETTE.gold[3], HAZE, 0.3), n: FAR.wood[1],
};
const TOWER_ROWS = [
  '...RRR...',
  '..rrrRR..',
  '.rrrrrRR.',
  '.rrrrrRR.',
  ...Array(5).fill('..ssssS..'),
  '..skksS..',
  ...Array(8).fill('.sssssSS.'),
];
const CATHEDRAL_ROWS = [
  '..g.......g..',
  '..b.......b..',
  '..b.......b..',
  '.bbB..g..bbB.',
  '.bbB..b..bbB.',
  '.sSS.bbB.sSS.',
  '.skS.bbB.skS.',
  '.sSSbbbBBsSS.',
  '.sSSbbbBBsSS.',
  '.skSsssSSskS.',
  '.sSSssrSSsSS.',
  '.sSSsrgrSsSS.',
  '.skSssrSSskS.',
  '.sSSsssSSsSS.',
  '.sSSsssSSsSS.',
  '.sSSsnnnSsSS.',
  '.sSSsnnnSsSS.',
  '.sSSsnnnSsSS.',
  '.sSSsnnnSsSS.',
];

function drawFarRows(layer, rows, x, ground) {
  const left = x - Math.floor(rows[0].length / 2);
  layer.map(rows, FAR_COLORS, left, ground - rows.length);
}

const WALL_COLORS = { s: mixColors(PALETTE.stone[3], HAZE, 0.2), S: mixColors(PALETTE.stone[2], HAZE, 0.2), t: PALETTE.stone[0] };
const WALL_TOWERS = [1, 72, 105, 126, 139, 160, 170, 188]; // squares from the left, between the houses

// It follows the hill from one edge of the view to the other, with a small tower now and then.
function drawTownWall(layer) {
  const { s, S, t } = WALL_COLORS;
  const height = 7;
  for (let x = 0; x < VIEW.width; x += 1) {
    const ground = farHillTop(x) + 2;
    const isBattlement = x % 4 < 2;
    const top = ground - height - (isBattlement ? 1 : 0);
    layer.rect(x, top, 1, ground - top, s);
    layer.rect(x, ground - 5, 1, 1, S);
  }
  WALL_TOWERS.forEach((x) => {
    const ground = farHillTop(x) + 2;
    layer.rect(x, ground - 11, 6, 11, S);
    layer.rect(x, ground - 11, 1, 11, s);
    [0, 2, 4].forEach((left) => layer.rect(x + left, ground - 12, 1, 1, S));
    layer.rect(x + 2, ground - 9, 2, 2, t);
  });
}

function drawLandmark(layer, { kind, x }, ground) {
  if (kind === 'wall') drawTownWall(layer);
  if (kind === 'tower') drawFarRows(layer, TOWER_ROWS, x, ground);
  if (kind === 'cathedral') drawFarRows(layer, CATHEDRAL_ROWS, x, ground);
}

function lampsOfLandmark({ kind, x }, ground) {
  if (kind === 'tower') return [[x, ground - 9]];
  if (kind === 'cathedral') return [[x - 4, ground - 13], [x + 4, ground - 13], [x, ground - 8]];
  return [];
}

// ---- the balloon: it stands in the sky behind the second window
const BALLOON_ROWS = [
  '...rrRR...',
  '.rgrrgRgR.',
  'rrgrrgRgRR',
  'rrgrrgRgRR',
  'rrgrrgRgRR',
  '.rgrrgRgR.',
  '..grrgRg..',
  '...n..n...',
  '....nn....',
  '....nn....',
];
const BALLOON = { x: 110, y: 24 };

function drawBalloon() {
  const layer = new PixelLayer(BALLOON_ROWS[0].length, BALLOON_ROWS.length);
  layer.map(BALLOON_ROWS, FAR_COLORS, 0, 0);
  tintLayer(layer, TINT.view);
  return layer;
}

class LargeTown {
  constructor() {
    this.balloon = drawBalloon();
  }

  drawBalloon(painter) {
    painter.stamp(this.balloon, BALLOON.x, BALLOON.y);
  }
}
