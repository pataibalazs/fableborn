// The evening on which a fighter has beaten the man on the road, see late/blocker.js: the town behind its moat, people come again,
// and he lies on his side in front. It is drawn for 96 x 52 squares.
{
  const SPRING_STONES = {
    grey: ['#4b4661', '#8a8299', '#aca4b4', '#c3bcc8', '#e0dce4'],
  };

  const SPRING_ROOFS = {
    red: ['#7d3443', '#a94a4a', '#cc6450', '#e58a62'],
    blue: ['#34456f', '#486394', '#6485b4', '#8fb0d4'],
    brown: ['#5a3340', '#7f4a48', '#a2634f', '#c48560'],
  };

  const SPRING_FIELD = { grass: '#5fae49', light: '#8fd052', dark: '#3f8a47', deep: '#2f7048', way: '#d9a96f', wayLight: '#efca92', wayDark: '#b5814f' };

  function springSky(layer, bands) { // [first row, colour]; a row of single dots joins two bands
    const { width, height } = DEAL_PICTURE;
    bands.forEach(([top, color], index) => {
      layer.rect(0, top, width, height - top, color);
      if (index === 0) return;
      for (let x = 0; x < width; x += 2) layer.dot(x, top - 1, color);
    });
  }

  const drawSpringDay = (layer) => springSky(layer, [[0, '#5aa6e8'], [8, '#7dc0f0'], [17, '#a9dcf5']]);

  function springCloud(layer, x, y, shade = '#d3e8f8') {
    const white = '#ffffff';
    layer.rect(x + 4, y, 7, 1, white);
    layer.rect(x + 2, y + 1, 12, 2, white);
    layer.rect(x, y + 3, 18, 1, white);
    layer.rect(x + 1, y + 4, 16, 1, shade);
  }

  function springHills(layer, color, edge, hills, floor = 32) { // [middle, top, half width]
    hills.forEach(([middle, top, halfWide]) => {
      for (let x = Math.max(0, middle - halfWide); x <= Math.min(95, middle + halfWide); x += 1) {
        const share = (x - middle) / halfWide;
        const rise = (floor - top) * Math.cos((share * Math.PI) / 2);
        const y = Math.round(floor - rise);
        layer.rect(x, y, 1, floor - y, color);
        layer.dot(x, y, edge);
      }
    });
  }

  // The meadow. landAt(x) is its first row, so it can be a hill as well.
  function springMeadow(layer, landAt, { grass, light, dark }) {
    const { width, height } = DEAL_PICTURE;
    for (let x = 0; x < width; x += 1) {
      const top = landAt(x);
      layer.rect(x, top, 1, height - top, grass);
      layer.dot(x, top, light);
    }
    const tufts = [[5, 36], [15, 45], [26, 34], [37, 49], [46, 39], [55, 46], [66, 37], [76, 49], [84, 35], [91, 44], [49, 50], [8, 50]];
    tufts.forEach(([x, y]) => {
      if (y < landAt(x) + 3) return;
      layer.dot(x, y, dark);
      layer.dot(x + 1, y - 1, dark);
      layer.dot(x + 2, y, dark);
    });
  }

  function springFlowers(layer, places) {
    const { white, gold, pink } = PALETTE;
    const colors = [white[4], gold[3], pink[3]];
    places.forEach(([x, y], index) => {
      layer.dot(x, y, colors[index % colors.length]);
      layer.dot(x, y + 1, '#2f7048');
    });
  }

  // Every stop is [x, y, half width], from the gate to the edge of the picture. The answer is a list of points one square apart.
  function springRoad(stops) {
    const points = [];
    const steps = 60;
    const curve = (a, b, c, d, share) => {
      const straight = 2 * b + (c - a) * share;
      const bend = (2 * a - 5 * b + 4 * c - d) * share ** 2 + (3 * b - a - 3 * c + d) * share ** 3;
      return (straight + bend) / 2;
    };
    for (let i = 0; i < stops.length - 1; i += 1) {
      const before = stops[Math.max(0, i - 1)];
      const after = stops[Math.min(stops.length - 1, i + 2)];
      for (let step = 0; step <= steps; step += 1) {
        const [x, y, half] = [0, 1, 2].map((part) => curve(before[part], stops[i][part], stops[i + 1][part], after[part], step / steps));
        const last = points.at(-1);
        const isFar = !last || Math.hypot(x - last.x, y - last.y) >= 1;
        if (isFar) points.push({ x, y, half });
      }
    }
    return points;
  }

  function drawSpringRoad(layer, road, { way, wayLight, wayDark }) {
    const paint = (color, down) => road.forEach(({ x, y, half }) => {
      const tall = Math.max(2, Math.round(half * 0.9));
      layer.rect(x - half, y - tall / 2 + down, half * 2, tall, color);
    });
    paint(wayDark, 1);
    paint(wayLight, -1);
    paint(way, 0);
    road.forEach(({ x, y }, index) => {
      if (index % 9 === 5) layer.rect(x - 1 + (index % 3), y, 2, 1, wayDark);
    });
  }

  const SPRING_CLOTHES = ['#d8453f', '#3f7fd0', '#e8a52c', '#8d4fb0', '#2f9a7c', '#e06a92', '#5a6fb8', '#c9692f'];
  const SPRING_HAIR = ['#612f30', '#e0a030', '#2e2740', '#92502f', '#b9b3bf'];
  const SPRING_SKIN = ['#fbc48c', '#e9ae74', '#b97f4e', '#fbc48c'];

  // 3 wide and 7 tall, or 5 wide and 11 tall for those who are nearer. thing: 'sack' | 'basket' | 'child' | ''
  function springPerson(layer, x, floor, index, { isNear = false, thing = '' } = {}) {
    const cloth = SPRING_CLOTHES[index % SPRING_CLOTHES.length];
    const hair = SPRING_HAIR[(index * 2) % SPRING_HAIR.length];
    const skin = SPRING_SKIN[index % SPRING_SKIN.length];
    const sack = '#e3c48f';
    const dark = '#3a2440';
    layer.rect(x, floor, isNear ? 6 : 4, 1, 'rgba(30, 50, 50, .3)');
    if (!isNear) {
      layer.rect(x, floor - 7, 3, 1, hair);
      layer.rect(x, floor - 6, 3, 2, skin);
      layer.dot(x, floor - 6, hair);
      layer.rect(x, floor - 4, 3, 3, cloth);
      layer.dot(x + 2, floor - 3, 'rgba(30, 16, 50, .3)');
      layer.dot(x, floor - 1, dark);
      layer.dot(x + 2, floor - 1, dark);
      if (thing === 'sack') layer.rect(x + 3, floor - 5, 2, 3, sack);
      if (thing === 'basket') layer.rect(x - 1, floor - 8, 5, 1, '#a8703a');
      return;
    }
    layer.outlined((part) => {
      if (thing === 'sack') {
        part.rect(x + 4, floor - 8, 4, 5, sack);
        part.rect(x + 7, floor - 7, 1, 4, '#b98f5c');
      }
      part.rect(x, floor - 11, 5, 2, hair);
      part.rect(x, floor - 9, 5, 3, skin);
      part.rect(x + 4, floor - 10, 1, 3, hair);
      part.dot(x + 1, floor - 8, OUTLINE);
      part.dot(x + 3, floor - 8, OUTLINE);
      part.rect(x, floor - 6, 5, 4, cloth);
      part.rect(x + 4, floor - 6, 1, 4, 'rgba(30, 16, 50, .35)');
      part.rect(x, floor - 2, 2, 2, dark);
      part.rect(x + 3, floor - 2, 2, 2, dark);
      if (thing === 'basket') {
        part.rect(x - 1, floor - 14, 7, 3, '#a8703a');
        part.rect(x, floor - 14, 5, 1, '#e58a62');
      }
    });
  }

  // A row of people on the road, one after the other from the gate on. Nobody stands before somebody else.
  function springQueue(layer, road, { count = 9, apart = 7, isNear = false } = {}) {
    const things = ['', 'sack', '', 'basket', '', '', 'sack'];
    const [besideEachOther, belowEachOther] = isNear ? [11, 16] : [apart, 9];
    const people = [];
    road.forEach((place, step) => {
      if (step === 0 || people.length >= count) return;
      const beside = [0, 1, -1][people.length % 3];
      const x = Math.round(place.x);
      const y = Math.round(place.y + 1 + beside);
      const isTaken = people.some((other) => Math.abs(other.x - x) < besideEachOther && Math.abs(other.y - y) < belowEachOther);
      if (!isTaken) people.push({ index: people.length, x, y });
    });
    people.sort((one, other) => one.y - other.y);
    people.forEach(({ index, x, y }) => {
      const left = x - (isNear ? 2 : 1);
      springPerson(layer, left, y, index, { thing: things[index % things.length], isNear });
    });
  }

  function springHouse(layer, x, floor, wide, tall, { wall = '#f2dfb8', shade = '#d2b48f', roof = SPRING_ROOFS.red, window = '#7a7f9c' } = {}) {
    const top = floor - tall;
    const roofRows = Math.floor(wide / 2) + 1;
    layer.rect(x, top, wide, tall, wall);
    layer.rect(x + wide - 2, top, 2, tall, shade);
    for (let row = 0; row < roofRows; row += 1) {
      const across = wide + 2 - row * 2;
      layer.rect(x - 1 + row, top - 1 - row, across, 1, row === 0 ? roof[1] : roof[2]);
      layer.dot(x - 1 + row, top - 1 - row, roof[3]);
      if (across > 2) layer.dot(x + wide - row, top - 1 - row, roof[1]);
    }
    for (let left = x + 1; left < x + wide - 3; left += 3) layer.rect(left, top + 1, 1, 2, window);
  }

  function springChurch(layer, x, floor, tall, roof = SPRING_ROOFS.blue) {
    const top = floor - tall;
    layer.rect(x, top, 7, tall, '#efe3cf');
    layer.rect(x + 5, top, 2, tall, '#c9b7ac');
    for (let row = 0; row < 8; row += 1) {
      const half = Math.ceil((8 - row) / 2);
      layer.rect(x + 3 - half, top - 1 - row, half * 2 + 1, 1, roof[2]);
      layer.dot(x + 3 - half, top - 1 - row, roof[3]);
      layer.rect(x + 3 + half - 1, top - 1 - row, 2, 1, roof[1]);
    }
    layer.rect(x + 2, top + 2, 2, 3, '#6a6a90');
    layer.rect(x + 3, top - 11, 1, 3, PALETTE.gold[3]);
  }

  // Rows of stones on a face that is already painted. One row of stones is 4 squares high, the joints move by half a stone.
  function springCourses(layer, { from, to, topAt, floorAt, ramp, courses }) {
    for (let x = from; x < to; x += 1) {
      const top = topAt(x);
      const floor = floorAt(x);
      const rowAt = (y) => Math.floor(((y - top) / (floor - top)) * courses);
      for (let y = top; y < floor - 2; y += 1) {
        const row = rowAt(y);
        const isRowJoint = rowAt(y + 1) !== row;
        const shift = row % 2 === 0 ? 0 : 4;
        const isStoneJoint = (x + shift) % 8 === 0;
        const stone = Math.floor((x + shift) / 8);
        const isLightStone = noiseAt(stone + 3, row + 2) > 0.87;
        if (isRowJoint || isStoneJoint) layer.dot(x, y, ramp[2]);
        else if (isLightStone) layer.dot(x, y, ramp[4]);
      }
    }
  }

  // A piece of the wall. topAt(x) and floorAt(x) are its edges, so it can go up a hill or away from us.
  function springWall(layer, { from = 0, to = 96, topAt, floorAt, ramp, courses = 4 }) {
    const isTooth = (x) => (x + 1) % 6 < 4;
    layer.outlined((part) => {
      for (let x = from; x < to; x += 1) {
        const top = topAt(x) - (isTooth(x) ? 3 : 0);
        part.rect(x, top, 1, floorAt(x) - top, ramp[3]);
      }
    }, ramp[0]);
    springCourses(layer, { from, to, topAt: (x) => topAt(x) + 2, floorAt, ramp, courses });
    for (let x = from; x < to; x += 1) {
      const top = topAt(x);
      const floor = floorAt(x);
      if (isTooth(x)) layer.dot(x, top - 3, ramp[4]);
      if (isTooth(x) && !isTooth(x + 1)) layer.rect(x, top - 2, 1, 2, ramp[1]);
      layer.dot(x, top, ramp[4]); // the walk behind the battlements
      layer.dot(x, top + 1, ramp[1]);
      layer.rect(x, floor - 2, 1, 2, x % 7 === 0 ? ramp[0] : ramp[1]); // large stones carry the wall
      if (x % 7 !== 0) layer.dot(x, floor - 2, ramp[2]);
    }
  }

  // The shadow of a tower on the wall right of it.
  function springTowerShadow(layer, x, top, floor) {
    layer.rect(x, top, 2, floor - top, 'rgba(50, 30, 70, .28)');
    layer.rect(x + 2, top + 2, 1, floor - top - 2, 'rgba(50, 30, 70, .16)');
  }

  function springRoundTower(layer, { x, wide, top, floor, ramp, roof = SPRING_ROOFS.red, roofRows = 9, flag = '' }) {
    const middle = x + (wide - 1) / 2;
    layer.outlined((part) => {
      part.rect(x, top, wide, floor - top, ramp[3]);
      part.rect(x - 1, floor - 2, wide + 2, 2, ramp[1]);
    }, ramp[0]);
    springCourses(layer, { from: x, to: x + wide, topAt: () => top + 1, floorAt: () => floor, ramp, courses: Math.round((floor - top) / 4) });
    layer.rect(x + 1, top, 2, floor - top - 2, ramp[4]);
    layer.rect(x + wide - 3, top, 1, floor - top - 2, ramp[2]);
    layer.rect(x + wide - 2, top, 2, floor - top - 2, ramp[1]);
    layer.rect(x, top, wide, 1, ramp[1]); // the shadow of the roof
    layer.rect(x - 1, floor - 2, wide + 2, 1, ramp[2]);
    layer.outlined((part) => {
      for (let row = 0; row < roofRows; row += 1) {
        const half = ((wide + 3) / 2) * (1 - row / roofRows);
        const left = Math.round(middle - half + 0.5);
        const across = Math.max(1, Math.round(half * 2));
        const y = top - 1 - row;
        part.rect(left, y, across, 1, roof[2]);
        part.rect(left, y, Math.ceil(across * 0.3), 1, roof[3]);
        part.rect(left + Math.floor(across * 0.68), y, Math.ceil(across * 0.32), 1, roof[1]);
      }
    }, roof[0]);
    layer.rect(Math.floor(middle) - 0, top + 4, 2, 4, ramp[0]);
    if (!flag) return;
    const tip = top - roofRows;
    layer.rect(Math.round(middle), tip - 5, 1, 5, ramp[0]);
    layer.rect(Math.round(middle) + 1, tip - 5, 5, 2, flag);
    layer.rect(Math.round(middle) + 1, tip - 3, 3, 1, flag);
  }

  function springArchInset(row, wide) {
    const radius = wide / 2;
    if (row >= radius) return 0;
    const rise = radius - row - 0.5;
    return Math.round(radius - Math.sqrt(radius * radius - rise * rise));
  }

  // The open gate: a ring of light stones, the lane of the town in the light, two wooden wings.
  function springGate(layer, { x, wide, tall, floor, ramp, hasGrate = false, lane = ['#ffe9b4', '#f3cd8e', '#d9a96f'], hasWings = true }) {
    const { wood } = PALETTE;
    const top = floor - tall;
    const left = x - Math.floor(wide / 2);
    const ring = wide + 4;
    for (let row = 0; row < tall + 2; row += 1) {
      const inset = springArchInset(row, ring);
      const color = row % 3 === 2 ? ramp[2] : ramp[4];
      layer.rect(left - 2 + inset, top - 2 + row, ring - inset * 2, 1, color);
    }
    for (let row = 0; row < tall; row += 1) {
      const inset = springArchInset(row, wide);
      const y = top + row;
      const across = wide - inset * 2;
      layer.rect(left + inset, y, across, 1, ramp[0]);
      if (row === 0 || across < 3) continue;
      const isGround = row > tall - 3;
      layer.rect(left + inset + 1, y, across - 2, 1, isGround ? lane[2] : lane[0]);
      if (!isGround && row > 3) layer.rect(left + wide - 1 - Math.floor(wide * 0.28), y, Math.floor(wide * 0.28), 1, lane[1]);
    }
    if (hasWings) {
      const wingTop = top + Math.floor(wide / 2) - 1;
      layer.rect(left - 2, wingTop, 3, floor - wingTop, ramp[0]);
      layer.rect(left - 2, wingTop + 1, 2, floor - wingTop - 1, wood[3]);
      layer.rect(left + wide - 1, wingTop, 3, floor - wingTop, ramp[0]);
      layer.rect(left + wide, wingTop + 1, 2, floor - wingTop - 1, wood[2]);
    }
    if (!hasGrate) return;
    for (let right = 2; right < wide - 1; right += 3) {
      const inset = springArchInset(0, wide);
      const isMiddle = right >= inset - 1 && right <= wide - inset;
      layer.rect(left + right, top + (isMiddle ? 1 : 3), 1, isMiddle ? 6 : 4, ramp[0]);
    }
    layer.rect(left + 1, top + 4, wide - 2, 1, ramp[0]);
  }

  function springTree(layer, x, floor, { size = 8, trunk = 9, ramp = PALETTE.pink } = {}) {
    const { wood } = PALETTE;
    layer.rect(x - 4, floor, 11, 1, 'rgba(30, 60, 50, .35)');
    layer.outlined((part) => {
      part.rect(x - 1, floor - trunk, 3, trunk, wood[2]);
      part.rect(x + 1, floor - trunk, 1, trunk, wood[1]);
      const middle = floor - trunk - size + 3;
      fillDisc(part, x - size + 3, middle + 2, size - 3, ramp[2]);
      fillDisc(part, x + size - 3, middle + 2, size - 3, ramp[1]);
      fillDisc(part, x, middle - 1, size - 1, ramp[2]);
      fillDisc(part, x - 2, middle - 3, size - 4, ramp[3]);
      [[4, 4], [-6, 5], [5, -1], [0, 5]].forEach(([right, down]) => part.rect(x + right, middle + down, 2, 1, ramp[1]));
      [[-4, -5], [-1, -6], [1, -3], [-6, 0]].forEach(([right, down]) => part.rect(x + right, middle + down, 2, 1, ramp[4]));
    });
  }

  // The club of his look, laid on the ground: brown, light on the upper side, with iron spikes.
  function springClub(layer, left, floor, isFlipped = false) {
    const { wood, stone } = PALETTE;
    const long = 22;
    layer.rect(left, floor, long + 1, 1, 'rgba(30, 50, 50, .35)');
    layer.outlined((part) => {
      const brush = (x, up, wide, tall, color) => part.rect(isFlipped ? left + long - x - wide : left + x, floor - up, wide, tall, color);
      brush(0, 5, 8, 3, wood[2]);
      brush(0, 5, 8, 1, wood[3]);
      brush(7, 6, 3, 5, wood[2]);
      brush(9, 7, 12, 7, wood[2]);
      brush(21, 6, 1, 5, wood[2]);
      brush(7, 6, 3, 1, wood[3]);
      brush(9, 7, 12, 2, wood[3]);
      [[11, 8], [16, 8], [20, 8], [22, 4]].forEach(([x, up]) => brush(x, up, 1, 1, stone[4]));
      [[13, 5], [18, 4], [11, 2], [15, 2]].forEach(([x, up]) => brush(x, up, 1, 1, stone[4]));
    });
  }

  // The town with two round towers behind a moat, and the row of people on the bridge.
  const drawBridgeOverMoat = (layer) => {
    const flat = (y) => () => y;
    const { grey } = SPRING_STONES;
    const { blue } = SPRING_ROOFS;
    const houses = [[2, 16, 8, 5], [46, 16, 8, 4], [66, 16, 8, 6], [76, 16, 7, 4]];
    const water = { usual: '#4a94cc', light: '#a4dcf4', dark: '#33699c' };
    drawSpringDay(layer);
    springCloud(layer, 60, 2);
    springHills(layer, '#86c3a6', '#a8d8b4', [[78, 10, 34]]);
    springChurch(layer, 56, 16, 5);
    houses.forEach(([x, floor, wide, tall]) => springHouse(layer, x, floor, wide, tall));
    springMeadow(layer, flat(25), SPRING_FIELD);
    springWall(layer, { topAt: flat(15), floorAt: flat(26), ramp: grey, courses: 3 });
    springRoundTower(layer, { x: 15, wide: 9, top: 10, floor: 27, ramp: grey, roof: blue, roofRows: 7 });
    springRoundTower(layer, { x: 38, wide: 9, top: 10, floor: 27, ramp: grey, roof: blue, roofRows: 7 });
    springTowerShadow(layer, 48, 16, 26);
    springGate(layer, { x: 31, wide: 9, tall: 11, floor: 27, ramp: grey, hasWings: false });
    layer.rect(0, 27, 96, 7, water.usual);
    layer.rect(0, 27, 96, 1, water.dark);
    [[4, 30, 7], [12, 32, 5], [52, 30, 8], [66, 32, 7], [79, 29, 9], [88, 32, 6], [45, 32, 4]].forEach(([x, y, wide]) => layer.rect(x, y, wide, 1, water.light));
    layer.rect(0, 34, 96, 1, '#8a6a4a'); // the bank in front
    layer.rect(0, 35, 96, 1, SPRING_FIELD.light);
    layer.outlined((part) => { // the bridge with a low wall on both sides
      for (let y = 27; y < 37; y += 1) {
        const half = 6 + Math.floor((y - 27) / 4);
        part.rect(31 - half, y, half * 2, 1, SPRING_FIELD.way);
        part.rect(31 - half - 1, y, 2, 1, grey[4]);
        part.rect(31 + half - 1, y, 2, 1, grey[2]);
      }
    }, grey[0]);
    [[47, 31], [57, 30]].forEach(([x, y]) => { // two swans
      layer.rect(x, y, 4, 1, '#ffffff');
      layer.rect(x + 1, y - 1, 3, 1, '#ffffff');
      layer.rect(x, y - 3, 1, 3, '#ffffff');
      layer.dot(x - 1, y - 3, PALETTE.orange[3]);
      layer.rect(x, y + 1, 4, 1, water.dark);
    });
    springFlowers(layer, [[42, 38], [47, 42], [6, 38], [44, 48]]);
    const road = springRoad([[31, 28, 3], [31, 36, 5], [22, 40, 5], [-6, 40, 5]]);
    drawSpringRoad(layer, road.filter(({ y }) => y > 36), SPRING_FIELD);
    springQueue(layer, road, { count: 8 });
    springTree(layer, 79, 37, { size: 8, trunk: 14 });
    springClub(layer, 24, 51, true);
  };

  // ==== the man, dead. x 0 is the hand of the stretched arm, y 18 the lowest row on the ground, and his head is on the left. He has the
  // face, the clothes and the colours of his standing look in cast/blocker-look.js, and every part has its own dark outline.
  const LYING_ROWS = 19;

  // Every part is drawn dot by dot with put(x, y, wide, tall, color).
  const lyingBrush = (part, left, floor) => (x, y, wide, tall, color) => part.rect(left + x, floor - LYING_ROWS + y, wide, tall, color);

  // A limb between points, lit from above: [x, y] is its upper left corner, "tall" how thick it is.
  function lyingLimb(put, points, tall, ramp, wide = 3) {
    const places = points.slice(1).flatMap(([endX, endY], index) => {
      const [startX, startY] = points[index];
      const steps = Math.max(Math.abs(endX - startX), Math.abs(endY - startY));
      return Array.from({ length: steps + 1 }, (_, step) => {
        const share = steps === 0 ? 0 : step / steps;
        return [Math.round(startX + (endX - startX) * share), Math.round(startY + (endY - startY) * share)];
      });
    });
    places.forEach(([x, y]) => put(x, y, wide, tall, ramp[1]));
    places.forEach(([x, y]) => put(x, y, wide, tall - 1, ramp[2]));
    places.forEach(([x, y]) => put(x, y, wide, 1, ramp[3]));
  }

  function lyingFist(put, x, y, skin) {
    put(x, y, 4, 4, skin[3]);
    put(x, y + 3, 4, 1, skin[2]);
    put(x, y + 1, 2, 1, skin[2]);
  }

  // His face from the front, turned by a quarter: the bald top is on the left and the beard on the right. "droop" lets the top of the
  // head sink towards the ground, so he does not look like a statue that fell over.
  function lyingHead(put, x, y, { droop = 3 } = {}) {
    const skin = SKIN_TONES.tan;
    const hair = PALETTE.orange;
    const sink = (column) => Math.max(0, Math.round(droop - (column * droop) / 9));
    const at = (across, down, wide, tall, color) => { // across and down as on the standing face
      for (let step = 0; step < tall; step += 1) {
        const column = down + step;
        put(x + column, y + 10 - across - wide + sink(column), 1, wide, color);
      }
    };
    at(2, -1, 8, 1, skin[4]);
    at(1, 0, 10, 8, skin[3]);
    at(1, 0, 1, 8, skin[2]);
    at(2, 8, 8, 1, skin[2]);
    at(9, 0, 1, 5, skin[4]);
    [3, 7].forEach((across) => at(across, 5, 3, 1, OUTLINE)); // closed eyes
    at(3, 2, 3, 1, hair[1]);
    at(5, 3, 1, 1, hair[1]);
    at(7, 2, 3, 1, hair[1]);
    at(7, 3, 1, 1, hair[1]);
    at(1, 4, 2, 3, hair[2]);
    const beard = [[1, 10], [1, 10], [1, 10], [2, 9], [2, 8], [3, 6], [4, 4]];
    beard.forEach(([left, wide], index) => {
      at(left, 6 + index, wide, 1, hair[3]);
      at(left, 6 + index, 2, 1, hair[2]);
    });
    at(5, 8, 3, 1, hair[0]);
  }

  // Chest and belly. The shoulder is the highest place, and the waist is lower.
  function lyingBody(put, from) {
    const cloth = PALETTE.dirt;
    const tops = [6, 5, 4, 4, 4, 4, 5, 5, 6, 6, 6, 6, 6, 5, 5, 6];
    tops.forEach((top, index) => {
      const x = from + index;
      put(x, top, 1, 18 - top, cloth[2]);
      put(x, top, 1, 2, cloth[3]);
      put(x, 15, 1, 3, cloth[1]);
    });
    [[7, 11], [9, 8], [10, 13]].forEach(([right, y]) => put(from + right, y, 1, 1, cloth[3]));
    put(from + 12, 6, 2, 12, PALETTE.brown[1]);
    put(from + 12, 6, 2, 1, PALETTE.brown[2]);
    put(from + 12, 10, 2, 3, PALETTE.gold[3]);
  }

  function lyingBoot(put, x, y, { isUp = true } = {}) { // the toes point up or down
    const boots = PALETTE.brown;
    const top = isUp ? y - 2 : y;
    put(x, top, 3, 7, boots[2]);
    put(x, top, 3, 1, boots[3]);
    put(x + 2, top, 1, 7, boots[1]);
  }

  // The upper arm lies along his side, and both legs are nearly straight.
  const LYING = {
    legs: [
      (put) => { lyingLimb(put, [[30, 12], [40, 13]], 5, PALETTE.black); lyingBoot(put, 42, 13); },
      (put) => { lyingLimb(put, [[29, 6], [42, 8]], 5, PALETTE.black); lyingBoot(put, 44, 8); },
    ],
    under: (put) => { lyingLimb(put, [[16, 14], [4, 14]], 4, SKIN_TONES.tan); lyingFist(put, 0, 14, SKIN_TONES.tan); },
    head: [5, 3, { droop: 1 }],
    over: (put) => { lyingLimb(put, [[18, 5], [28, 8]], 4, SKIN_TONES.tan, 4); lyingFist(put, 30, 8, SKIN_TONES.tan); },
  };
  const BODY_FROM = 15;

  function putLyingMan(layer, left, floor) {
    const { legs, under, head, over } = LYING;
    const body = (put) => lyingBody(put, BODY_FROM);
    const face = (put) => lyingHead(put, ...head);
    const parts = [...legs, body, under, face, over];
    parts.forEach((draw) => {
      layer.outlined((part) => draw(lyingBrush(part, left, floor)));
    });
  }

  function putDeadMan(layer, left, floor) {
    const shadow = new PixelLayer(DEAL_PICTURE.width, DEAL_PICTURE.height);
    putLyingMan(shadow, left, floor);
    shadow.context.globalCompositeOperation = 'source-in';
    shadow.rect(0, 0, shadow.width, shadow.height, 'rgba(24, 40, 50, .45)');
    layer.stamp(shadow, 1, 1);
    putLyingMan(layer, left, floor);
  }

  LATE_PICTURES['blocker-good'] = (layer) => {
    drawBridgeOverMoat(layer);
    putDeadMan(layer, 45, 50);
  };
}
