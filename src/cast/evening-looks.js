// The looks of the nine guests who came in the evening of December 26, 2026, and of the harvests of Big Gourdon. The same grid as in mission-looks.js: x 0-11 is the
// body, y 0 the top of the head, y 24 the floor, everybody looks to the right.
{
  const P = PALETTE;
  const T = SKIN_TONES;
  const { dots, paint, headOf, figure, chest, shortHair, fullBeard } = LOOK_TOOLS;
  const SLIME = ['#1c2f2b', '#33544a', '#4f7d62', '#79a878', '#abcf94'];

  // ==== monsters ====
  const blob = (brush, middleX, middleY, wide, high, ramp, belly) => {
    for (let y = -high; y <= high; y += 1) {
      const half = Math.round(wide * Math.sqrt(1 - (y / (high + 0.5)) ** 2));
      for (let x = -half; x <= half; x += 1) {
        const light = (x / wide) * 0.6 + (y / high) * 0.8;
        const isEdgeLight = light < -0.72;
        const tone = light > 0.62 ? 2 : isEdgeLight ? 4 : 3;
        const isBelly = belly && x > wide * 0.15 && y > -high * 0.4;
        const color = isBelly ? belly[y % 3 === 0 ? 2 : 3] : ramp[tone];
        brush(middleX + x, middleY + y, 1, 1, color);
      }
    }
  };
  // An angry eye: "wide" squares, the pupil looks to the right, and the brow falls towards the nose.
  const angryEye = (brush, pose, x, y, wide, { white = P.gold[4], brow, isLeft }) => {
    if (pose.eyesClosed) { brush(x, y + 2, wide, 1, brow); return; }
    brush(x, y, wide, wide, white);
    brush(x + wide - 2, y + 1, 2, wide - 2, OUTLINE);
    dots(brush, [[x + wide - 2, y + 1]], P.white[4]);
    for (let step = 0; step < wide; step += 1) {
      const height = isLeft ? Math.floor(step / 2) + 1 : Math.floor((wide - 1 - step) / 2) + 1;
      brush(x + step, y - 1, 1, height, brow);
    }
  };
  // A mouth full of teeth; it opens when he talks.
  const jaws = (brush, pose, x, y, wide, { deep = 4, lip }) => {
    const height = deep + (pose.mouthOpen ? 2 : 0);
    brush(x, y, wide, height, '#4a1020');
    brush(x + 1, y - 1, wide - 2, 1, lip);
    if (height > 4) brush(x + 3, y + height - 2, wide - 6, 1, P.red[2]);
    for (let tooth = 0; tooth < wide - 1; tooth += 3) {
      brush(x + tooth, y, 2, 1, P.white[3]);
      dots(brush, [[x + tooth, y + 1]], P.white[3]);
      brush(x + tooth + 1, y + height - 1, 1, 1, P.white[3]);
    }
  };
  const warts = (brush, places, ramp) => places.forEach(([x, y]) => { brush(x, y, 2, 2, ramp[4]); dots(brush, [[x + 1, y + 1]], ramp[1]); });

  // ---- Grumbold, a troll from the swamp. He stamps: one foot moves, the other one stands on the floor and stays behind, and his
  // whole body comes down. Every foot is [how far to the right, how high]. pose.otherFoot: the right foot moves, not the left one.
  const TROLL_STEPS = {
    push: { moving: [-2, 1], standing: [1, 0], sink: 1 },
    pass: { moving: [0, 2], standing: [0, 0], sink: 0 },
    reach: { moving: [2, 2], standing: [-1, 0], sink: 0 },
    stride: { moving: [2, 0], standing: [-2, 0], sink: 2 },
  };
  const TROLL_STANDS = { moving: [0, 0], standing: [0, 0], sink: 0 };
  const LOWEST_FIST = 1; // his fists reach nearly to the floor, so they cannot sink as far as he does
  const trollFoot = (brush, x, [right, lift], ramp) => {
    const left = x + right;
    const top = 18 - lift;
    if (right !== 0) brush(left - 1, top, 1, 6, OUTLINE); // a dark line, where it comes near the other one
    brush(left, top, 7, 6, ramp[2]);
    brush(left, top, 5, 4, ramp[3]);
    [0, 3, 6].forEach((toe) => brush(left + toe, top + 4, 2, 2, ramp[4]));
  };
  const troll = (ramp, cloth) => (floorBrush, pose) => {
    const { moving, standing, sink } = TROLL_STEPS[pose.legs] ?? TROLL_STANDS;
    const leftFoot = pose.otherFoot ? standing : moving;
    const rightFoot = pose.otherFoot ? moving : standing;
    const brush = (x, y, width, height, color) => floorBrush(x, y + sink, width, height, color);
    trollFoot(floorBrush, -3, leftFoot, ramp);
    trollFoot(floorBrush, 7, rightFoot, ramp);
    blob(brush, 5, 9, 13, 11, ramp);
    brush(-4, 15, 19, 5, cloth[2]); brush(-4, 15, 19, 1, cloth[3]); [[-2, 20], [3, 20], [8, 20], [13, 20]].forEach(([x, y]) => brush(x, y, 2, 1, cloth[1]));
    const fistSink = Math.min(sink, LOWEST_FIST);
    [[-11, 4], [17, 4]].forEach(([x, y], index) => {
      const [footOfOtherSide] = index ? leftFoot : rightFoot;
      const swing = Math.sign(footOfOtherSide); // an arm goes with the foot of the other side
      const fistLeft = x - 1 + swing;
      const fistTop = y + 13 + fistSink;
      brush(x, y, 5, 14, ramp[index ? 2 : 3]);
      brush(x, y, 2, 12, ramp[index ? 3 : 4]);
      const innerEdge = index ? fistLeft - 1 : fistLeft + 7;
      if (swing !== 0) floorBrush(innerEdge, fistTop, 1, 5, OUTLINE);
      floorBrush(fistLeft, fistTop, 7, 5, ramp[index ? 2 : 3]);
      [1, 3, 5].forEach((finger) => floorBrush(fistLeft + finger, fistTop + 5, 1, 1, P.white[2]));
    });
    blob(brush, 6, -6, 9, 8, ramp);
    brush(-6, -8, 4, 3, ramp[3]); brush(-8, -9, 3, 2, ramp[2]); brush(14, -8, 4, 3, ramp[2]); brush(17, -9, 2, 2, ramp[2]); // the ears
    angryEye(brush, pose, 1, -9, 4, { white: P.red[4], brow: ramp[1], isLeft: true });
    angryEye(brush, pose, 9, -9, 4, { white: P.red[4], brow: ramp[1], isLeft: false });
    brush(6, -6, 4, 4, ramp[4]); brush(8, -4, 2, 2, ramp[2]); dots(brush, [[7, -3], [9, -3]], ramp[0]);
    brush(-1, -1, 15, 5, ramp[3]); brush(-1, 3, 15, 1, ramp[1]); brush(0, 0, 13, pose.mouthOpen ? 3 : 1, '#4a1020'); [1, 11].forEach((x) => { brush(x, -3, 2, 4, P.white[3]); }); [4, 7, 9].forEach((x) => brush(x, 0, 1, 1, P.white[3]));
    warts(brush, [[-2, -12], [12, -12], [-3, 6], [10, 8]], ramp);
    [[0, -15], [3, -17], [6, -16], [9, -17], [12, -15]].forEach(([x, y]) => brush(x, y, 2, 3, P.grass[1])); // moss
  };
  TODAYS_LOOKS.grumbold = figure(troll(SLIME, P.dirt));

  // ---- the Horrible Beast: painted on a thick board. What gives it away: it never blinks, its mouth never moves, two children
  // look out at the sides, and four pairs of small feet walk below.
  const oneEye = (ramp) => (brush, pose) => {
    [-6, 0, 6, 12].forEach((x, index) => { brush(x, 19, 4, 5, ramp[index % 2 ? 2 : 3]); brush(x, 23, 5, 1, ramp[1]); });
    blob(brush, 5, 5, 15, 17, ramp);
    [[-12, 6], [-13, 12], [20, 6], [21, 12]].forEach(([x, y], index) => { const isLeft = index < 2; brush(x, y, 5, 2, ramp[isLeft ? 3 : 2]); brush(isLeft ? x - 2 : x + 4, y - 3, 2, 4, ramp[isLeft ? 3 : 2]); [-1, 1].forEach((shift) => brush((isLeft ? x - 2 : x + 4) + shift, y - 5, 1, 2, P.white[3])); });
    brush(0, -9, 12, 1, ramp[1]); brush(0, -8, 12, 9, P.white[3]); brush(-1, -6, 14, 5, P.white[3]); brush(9, -8, 3, 9, P.white[2]);
    if (pose.eyesClosed) { brush(-1, -8, 14, 9, ramp[3]); brush(-1, -3, 14, 1, ramp[1]); } else {
      brush(4, -7, 7, 7, P.red[2]); brush(5, -6, 5, 5, P.red[3]); brush(7, -7, 2, 7, OUTLINE); dots(brush, [[6, -6], [5, -6]], P.white[4]); dots(brush, [[1, -5], [2, -4], [1, -1], [2, -2]], P.red[3]);
      brush(-2, -10, 6, 2, ramp[1]); brush(3, -9, 4, 1, ramp[1]); brush(8, -9, 6, 1, ramp[1]);
    }
    jaws(brush, pose, -3, 5, 19, { deep: 7, lip: ramp[1] });
    brush(11, 12, 3, 5, P.red[3]); brush(11, 17, 2, 1, P.red[2]); // the tongue hangs out
    [[-3, -15], [2, -18], [8, -18], [13, -15]].forEach(([x, y]) => { brush(x, y, 2, 5, P.white[2]); brush(x, y, 1, 4, P.white[4]); });
    warts(brush, [[-7, 0], [16, 1], [-5, 16], [14, 15]], ramp);
  };
  const painted = (draw, pose = STANDING) => { // every square of a drawing: { "x,y": color }
    const squares = new Map();
    const still = { ...pose };
    draw((x, y, width, height, color) => {
      for (let row = 0; row < height; row += 1) for (let column = 0; column < width; column += 1) squares.set(`${x + column},${y + row}`, color);
    }, still);
    return [...squares].map(([key, color]) => [...key.split(',').map(Number), color]);
  };
  const BOARD_ENDS = 17; // the picture ends here, below it are children
  // Where the two small feet of a child are, step by step: [how far to the right, how high].
  const SMALL_STEPS = { pass: [[1, 0], [2, 1]], push: [[0, 0], [4, 1]], stride: [[-1, 0], [5, 0]], reach: [[-1, 1], [3, 0]] };
  const STEP_NAMES = Object.keys(SMALL_STEPS);
  const smallFeetOf = (pose, turn) => {
    const step = STEP_NAMES.indexOf(pose.legs);
    if (step < 0) return [[0, 0], [3, 0]];
    const ownStep = STEP_NAMES[(step + turn) % STEP_NAMES.length]; // no two children walk in step
    return SMALL_STEPS[ownStep];
  };
  const smallLegs = (brush, pose, { x, turn, shorts, shoes, skin }) => {
    brush(x, 15, 5, 4, shorts[2]);
    smallFeetOf(pose, turn).forEach(([moveX, lift], index) => {
      const left = x + moveX;
      brush(left, 17, 2, 2, shorts[index ? 2 : 3]);
      brush(left, 19 - lift, 2, 3, skin[index ? 2 : 3]);
      brush(left, 22 - lift, 3, 2, shoes[index ? 2 : 3]);
    });
  };
  const CHILDREN = [
    { x: -13, turn: 0, shorts: P.blue, shoes: P.red, skin: T.light, shirt: P.gold, hair: P.orange, peeksAt: -15, side: 'left' },
    { x: -4, turn: 2, shorts: P.red, shoes: P.gold, skin: T.tan },
    { x: 7, turn: 1, shorts: P.purple, shoes: P.teal, skin: T.light },
    { x: 17, turn: 3, shorts: P.teal, shoes: P.orange, skin: T.brown, shirt: P.pink, hair: P.black, peeksAt: 19, side: 'right' },
  ];
  // Sometimes one of them ducks: pose.ducking is for example 'left low', see small-moves/horrible-beast.js. There is wood in front of
  // him then, up to this row, and only what is above it can be seen.
  const WOOD_EDGE = 11;
  const DUCK_DEPTHS = { low: 4, gone: 9, eyes: 1 }; // how many squares he is lower
  const duckingHead = (brush, pose, child, depth) => {
    const { peeksAt } = child;
    const behindWood = (x, y, width, height, color) => {
      const top = y + depth;
      const seen = Math.min(height, WOOD_EDGE - top);
      if (seen > 0) brush(x, top, width, seen, color);
    };
    wholeSmallHead(behindWood, pose, child);
    brush(peeksAt - 1, WOOD_EDGE, 9, BOARD_ENDS - WOOD_EDGE, P.wood[3]);
    brush(peeksAt - 1, BOARD_ENDS - 1, 9, 1, P.wood[2]);
  };
  const smallHead = (brush, pose, child) => {
    const [side, step] = pose.ducking?.split(' ') ?? [];
    if (side === child.side) duckingHead(brush, pose, child, DUCK_DEPTHS[step]);
    else wholeSmallHead(brush, pose, child);
  };
  const wholeSmallHead = (brush, pose, { peeksAt, skin, shirt, hair }) => {
    brush(peeksAt - 1, 4, 9, 13, OUTLINE);
    brush(peeksAt, 13, 7, 4, shirt[3]);
    brush(peeksAt + 5, 13, 2, 4, shirt[2]);
    brush(peeksAt, 6, 7, 7, skin[3]);
    brush(peeksAt, 5, 7, 2, hair[3]);
    brush(peeksAt, 5, 1, 5, hair[2]);
    if (!pose.eyesClosed) [2, 5].forEach((right) => brush(peeksAt + right, 8, 1, 2, OUTLINE));
    brush(peeksAt + 3, 11, 2, 1, skin[1]);
  };
  const aboveTheBoard = (squares, up) => squares.map(([x, y, color]) => [x, y - up, color]).filter(([, y]) => y < BOARD_ENDS - 2);
  // Sawn out along the edge of the monster, with a broad rim of wood around it.
  const sawnOut = (draw, { up = 4 } = {}) => {
    const squares = aboveTheBoard(painted(draw), up);
    const xs = squares.filter(([, y]) => y > BOARD_ENDS - 6).map(([x]) => x);
    const left = Math.min(...xs) - 2;
    const wide = Math.max(...xs) + 3 - left;
    return figure((brush, pose) => {
      CHILDREN.forEach((child) => smallLegs(brush, pose, child));
      squares.forEach(([x, y]) => brush(x - 2, y - 2, 5, 5, P.wood[3]));
      squares.forEach(([x, y]) => brush(x - 1, y - 1, 3, 3, P.wood[2]));
      squares.forEach(([x, y, color]) => brush(x, y, 1, 1, color));
      brush(left, BOARD_ENDS - 3, wide, 3, P.wood[3]);
      brush(left, BOARD_ENDS - 1, wide, 1, P.wood[2]);
      CHILDREN.filter(({ peeksAt }) => peeksAt !== undefined).forEach((child) => smallHead(brush, pose, child));
    });
  };
  TODAYS_LOOKS['horrible-beast'] = sawnOut(oneEye(P.green));

  // The real one: green, with one eye and four horns like the painted one, but nobody stands behind it. It leans on its fists, it
  // blinks, and its mouth stays closed over two teeth.
  const HIDE = P.green;
  const HORN = P.plaster;
  const toneOf = (light) => {
    if (light > 0.78) return 4;
    if (light > 0.3) return 3;
    return light > -0.45 ? 2 : 1;
  };
  // A round part of the body. The light comes from above and from the left, and "shadow" makes all of it darker.
  const heavyPart = (brush, { x, y, wide, high, ramp = HIDE, shadow = 0 }) => {
    for (let down = -high; down <= high; down += 1) {
      const share = (down / (high + 0.5)) ** 2;
      const half = Math.round(wide * Math.sqrt(1 - share));
      for (let right = -half; right <= half; right += 1) {
        const light = -(right / wide) * 0.5 - (down / high) * 0.85;
        const tone = Math.max(1, toneOf(light) - shadow);
        brush(x + right, y + down, 1, 1, ramp[tone]);
      }
    }
  };
  // From the root to the tip it gets thinner and bends to one side.
  const bentHorn = (brush, x, y, tall, bend) => {
    for (let step = 0; step < tall; step += 1) {
      const done = step / tall;
      const left = x + Math.round(bend * done * done * tall);
      const wide = Math.max(1, Math.round(4 * (1 - done)));
      const isRoot = step < 2;
      brush(left, y - step, wide, 1, isRoot ? HORN[1] : HORN[3]);
      brush(left + wide - 1, y - step, 1, 1, isRoot ? HORN[0] : HORN[2]);
    }
  };
  const beastClaws = (brush, x, places) => places.forEach((right) => {
    brush(x + right, 22, 2, 2, HORN[3]);
    brush(x + right + 1, 23, 1, 1, HORN[1]);
  });
  const beastArm = (brush, x, shadow, lift) => {
    const inner = shadow ? x : x + 2;
    const liftedBrush = (left, top, width, height, color) => brush(left, top - lift, width, height, color);
    heavyPart(brush, { x: inner, y: -1, wide: shadow ? 7 : 8, high: 9, shadow });
    heavyPart(liftedBrush, { x, y: 10, wide: 5, high: 9, shadow });
    heavyPart(liftedBrush, { x, y: 18, wide: 6, high: 4, shadow });
    beastClaws(liftedBrush, x - 5, [0, 4, 8]);
  };
  const beastEye = (brush, pose, x, y) => {
    brush(x - 1, y - 1, 12, 8, HIDE[0]);
    if (pose.eyesClosed) {
      brush(x, y, 10, 6, HIDE[2]);
      brush(x, y + 4, 10, 1, HIDE[0]);
    } else {
      brush(x, y, 10, 6, P.gold[4]);
      brush(x, y + 5, 10, 1, P.gold[2]);
      brush(x + 4, y, 6, 6, P.red[2]);
      brush(x + 5, y + 1, 4, 4, P.red[3]);
      brush(x + 6, y, 2, 6, OUTLINE);
      brush(x + 5, y + 1, 1, 1, P.white[4]);
    }
    brush(x - 2, y - 3, 12, 1, HIDE[3]); // the brow lies heavy on it
    brush(x - 2, y - 2, 14, 2, HIDE[2]);
    brush(x, y, 12, 1, HIDE[1]);
  };
  const beastMouth = (brush, pose) => {
    brush(5, -2, 11, pose.mouthOpen ? 3 : 1, HIDE[0]);
    [6, 13].forEach((x) => {
      brush(x, -4, 2, 3, P.white[3]);
      brush(x, -5, 1, 1, P.white[3]);
    });
  };
  const beastSkin = (brush) => [[-12, -5], [-9, 0], [-13, 6], [-4, 3], [21, -5], [22, 5]].forEach(([x, y]) => {
    brush(x, y, 2, 1, HIDE[3]);
    brush(x + 1, y + 1, 2, 1, HIDE[1]);
  });
  // It walks on its fists: one of them is lifted together with the foot of the other side. pose.otherFoot: the other two.
  const BEAST_STEPS = { push: { fist: 1, foot: 0, sink: 0 }, pass: { fist: 3, foot: 1, sink: 0 }, reach: { fist: 2, foot: 1, sink: 0 }, stride: { fist: 0, foot: 0, sink: 1 } };
  const BEAST_STANDS = { fist: 0, foot: 0, sink: 0 };
  const realBeast = (floorBrush, pose) => {
    const { fist, foot, sink } = BEAST_STEPS[pose.legs] ?? BEAST_STANDS;
    const brush = (x, y, width, height, color) => floorBrush(x, y + sink, width, height, color);
    const [leftFist, rightFist] = pose.otherFoot ? [0, fist] : [fist, 0];
    const feet = pose.otherFoot ? [[-2, foot], [7, 0]] : [[-2, 0], [7, foot]];
    feet.forEach(([x, lift]) => {
      const liftedBrush = (left, top, width, height, color) => floorBrush(left, top - lift, width, height, color);
      liftedBrush(x, 16, 7, 7, HIDE[1]);
      beastClaws(liftedBrush, x, [0, 3, 6]);
    });
    heavyPart(brush, { x: 5, y: 6, wide: 13, high: 12 });
    heavyPart(brush, { x: 7, y: 9, wide: 7, high: 7, ramp: P.leaf, shadow: 1 });
    beastArm(brush, 21, 1, rightFist + sink);
    beastArm(brush, -11, 0, leftFist + sink);
    [[0, -15, 7, -0.5], [5, -17, 8, -0.2], [11, -17, 8, 0.2], [16, -15, 7, 0.5]].forEach(([x, y, tall, bend]) => bentHorn(brush, x, y, tall, bend));
    heavyPart(brush, { x: 9, y: -8, wide: 10, high: 9 });
    beastEye(brush, pose, 6, -11);
    beastMouth(brush, pose);
    beastSkin(brush);
  };
  TODAYS_LOOKS['horrible-beast real'] = figure(realBeast);

  // ==== people ====
  const person = ({ skin = T.light, hair = P.brown, cloth, legsOf = P.dirt, arms, clothes, onHead, beard, extra, behind, chin = 6, isBald, lashes, mouth }) => figure((brush, pose, legs) => {
    behind?.(brush);
    legs(legsOf);
    chest(brush, cloth, skin, arms);
    clothes?.(brush, skin);
    headOf(brush, pose, { skin, chin, lashes, lips: mouth });
    if (isBald) { brush(2, -1, 8, 2, skin[3]); brush(3, -1, 3, 1, skin[4]); brush(1, 3, 2, 4, hair[2]); }
    else shortHair(brush, hair);
    if (beard) fullBeard(brush, pose, hair, beard);
    onHead?.(brush, pose);
    extra?.(brush, skin);
  });

  // ---- Timber Tom
  const checks = (brush, dark) => { for (let y = 11; y < 18; y += 3) brush(2, y, 8, 1, dark); [3, 6, 9].forEach((x) => brush(x, 10, 1, 8, dark)); };
  // A real axe: a long handle, a heavy head and a bright curved edge.
  const AXE_HEAD = [
    '...............E.',
    '.........sssssEE.',
    '.kk.wwsssssssssEE',
    'kKKkwwSsssssssseE',
    'kKKkwwSSssssssseE',
    'kKKkwwSSSssssssEE',
    '.kk.wwSSSSSssssE.',
    '..........SSSSEE.',
    '...............E.',
  ];
  const largeAxe = (brush, x, y) => {
    const handle = 24 - y - 1;
    brush(x + 4, y - 1, 2, handle, P.wood[3]);
    brush(x + 5, y - 1, 1, handle, P.wood[2]);
    brush(x + 4, 21, 2, 2, P.wood[1]);
    paint(brush, AXE_HEAD, { k: P.stone[1], K: P.stone[2], w: P.wood[2], s: P.stone[3], S: P.stone[2], e: P.stone[4], E: P.white[4] }, x, y);
  };
  TODAYS_LOOKS['timber-tom'] = person({ hair: P.roof, beard: 3, cloth: P.red, legsOf: P.blue, clothes: (brush) => checks(brush, P.red[1]), onHead: (brush) => { brush(1, -3, 10, 4, P.green[2]); brush(1, 0, 10, 1, P.green[3]); brush(2, -3, 5, 1, P.green[3]); }, extra: (brush, skin) => { largeAxe(brush, 9, -8); brush(13, 13, 3, 2, skin[3]); } });

  // ---- Doctor Pricey
  const longCoat = (ramp) => (brush) => { brush(1, 10, 10, 12, ramp[3]); brush(1, 10, 2, 11, ramp[4]); brush(8, 11, 3, 11, ramp[2]); brush(5, 10, 1, 12, ramp[1]); brush(8, 13, 5, 2, ramp[3]); brush(8, 15, 5, 1, ramp[1]); };
  TODAYS_LOOKS['doctor-pricey'] = figure((brush, pose, legs) => { // the one with the beak
      legs(P.black); longCoat(P.black)(brush); brush(0, 10, 2, 11, P.black[3]); brush(1, 0, 10, 9, P.dirt[4]); brush(1, 0, 2, 9, P.dirt[3]); brush(9, 3, 7, 4, P.dirt[4]); brush(15, 5, 4, 3, P.dirt[4]); brush(18, 7, 2, 2, P.dirt[3]); brush(9, 6, 7, 1, P.dirt[2]);
      [4, 8].forEach((x) => { brush(x, 2, 3, 3, P.gold[2]); brush(x + 1, 3, 1, 1, pose.eyesClosed ? P.gold[0] : P.green[4]); }); brush(-2, -1, 16, 2, P.black[1]); brush(1, -5, 10, 4, P.black[2]); brush(1, -2, 10, 1, P.red[2]); brush(13, 13, 2, 2, P.wood[2]);
      brush(15, 8, 1, 16, P.wood[3]); brush(14, 7, 3, 2, P.gold[3]);
    });

  // ---- Glitchy Glenn: a plain villager, whose finished picture is broken
  const CYAN = '#3fe0e8';
  const MAGENTA = '#e83fc0';
  const { width: WIDE } = SPRITE;
  const glitching = (villager, breakPicture) => ({ isWithoutOutline: true, animal: (layer, pose) => {
    const whole = drawCastPerson(villager, pose, false);
    breakPicture(layer, whole);
  } });
  // One part of a picture, put somewhere else.
  const move = (layer, picture, [x, y, width, height], shiftX, shiftY = 0) => layer.context.drawImage(picture.canvas, x, y, width, height, x + shiftX, y + shiftY, width, height);
  const shiftedStrips = (layer, whole) => {
    const strips = [[0, 30, 0], [30, 3, 5], [33, 5, 0], [38, 2, -6], [40, 4, 0], [44, 3, 4], [47, 9, 0]];
    strips.forEach(([y, height, shift]) => move(layer, whole, [0, y, WIDE, height], shift));
    layer.rect(12, 31, 5, 1, CYAN); layer.rect(34, 39, 4, 1, MAGENTA); layer.rect(14, 45, 4, 1, CYAN);
  };
  TODAYS_LOOKS['glitchy-glenn'] = glitching({ hair: 'brown', top: 'green', legs: 'brown' }, shiftedStrips);

  // ---- Just Norman, as plain as anybody can be
  TODAYS_LOOKS['just-norman'] = { hair: 'gold', top: 'red', legs: 'black', front: (brush) => { [12, 15].forEach((y) => brush(2, y, 8, 1, P.red[1])); [4, 7].forEach((x) => brush(x, 11, 1, 6, P.red[1])); } };

  // ---- the Dark One: nothing but black, with a thin edge of light so that he can be told from the shadows
  const DARK = '#07050d';
  const EDGE = '#3d3663';
  const shadow = (shape, light) => ({ isWithoutOutline: true, animal: (layer, pose) => {
    const left = SPRITE.footX - 6; const top = SPRITE.footY - 24;
    const squares = new Set();
    shape((x, y, width, height) => { for (let row = 0; row < height; row += 1) for (let column = 0; column < width; column += 1) squares.add(`${x + column},${y + row}`); }, pose);
    squares.forEach((key) => { const [x, y] = key.split(',').map(Number); const isEdge = !squares.has(`${x - 1},${y}`) || !squares.has(`${x},${y - 1}`); layer.rect(left + x, top + y, 1, 1, isEdge ? EDGE : DARK); });
    light?.(gridBrush(layer, left, top, false), pose);
  } });
  const walk = (brush, pose) => { const step = { stride: 2, push: 1, reach: 1 }[pose.legs] ?? 0; brush(2 - step, 17, 3, 7); brush(7 + step, 17, 3, 7); };
  TODAYS_LOOKS['the-dark-one'] = shadow((brush, pose) => { brush(2, -1, 9, 10); brush(1, 0, 11, 8); brush(4, 8, 5, 3); brush(1, 10, 11, 8); brush(-1, 11, 3, 8); brush(11, 11, 3, 8); walk(brush, pose); });

  // ---- Big Gourdon with something else than a pumpkin
  const CARROT = ['#8a3414', '#c4551c', '#e87a2a', '#f59a45', '#ffc07a'];
  const MELON = ['#16402a', '#23603a', '#3b8a4c', '#5fae5c', '#96d07e'];
  const FLESH = '#e2574c';
  // Several round shapes that have grown into one. Each is [middleX, middleY, halfWidth, halfHeight].
  const lump = (brush, shapes, ramp) => {
    const lefts = shapes.map(([x, , wide]) => x - wide); const rights = shapes.map(([x, , wide]) => x + wide);
    const tops = shapes.map(([, y, , high]) => y - high); const bottoms = shapes.map(([, y, , high]) => y + high);
    const [left, right, top, bottom] = [Math.min(...lefts), Math.max(...rights), Math.min(...tops), Math.max(...bottoms)];
    for (let y = top; y <= bottom; y += 1) for (let x = left; x <= right; x += 1) {
      const isInside = shapes.some(([middleX, middleY, wide, high]) => ((x - middleX) / (wide + 0.4)) ** 2 + ((y - middleY) / (high + 0.4)) ** 2 <= 1);
      if (!isInside) continue;
      const across = (x - left) / (right - left); const down = (y - top) / (bottom - top);
      const shade = across * 0.45 + down * 0.55;
      brush(x, y, 1, 1, ramp[shade > 0.72 ? 2 : shade < 0.28 ? 4 : 3]);
    }
  };
  const overalls = (brush) => { brush(3, 13, 6, 5, P.blue[2]); brush(3, 10, 1, 4, P.blue[2]); brush(8, 10, 1, 4, P.blue[1]); };
  const handAt = (brush, x, y) => brush(x, y, 2, 2, T.light[3]);
  const gourdon = (harvest, { raised = 'right' } = {}) => ({
    hair: 'brown', top: 'red', legs: 'blue', hat: 'straw', raised,
    face: (brush) => { brush(4, 7, 6, 2, P.brown[3]); brush(3, 8, 1, 2, P.brown[2]); brush(10, 8, 1, 2, P.brown[2]); },
    front: (brush, pose) => { overalls(brush); harvest(brush, pose); },
  });
  // The arm on the right side that reaches out.
  const reach = (brush, y) => { brush(9, y, 4, 2, P.red[2]); brush(9, y + 2, 4, 1, P.red[1]); handAt(brush, 13, y); };
  // A carrot that is taller than he is.
  TODAYS_LOOKS['odo-bigpumpkin carrot'] = gourdon((brush) => {
    const top = -6;
    for (let y = top; y < 24; y += 1) {
      const along = (y - top) / 31;
      const roundness = Math.sqrt(1 - along ** 1.6);
      const half = Math.max(1, Math.round(5.4 * roundness));
      const inset = y === top ? 1 : 0;
      const left = 19 - half + inset;
      const wide = (half - inset) * 2;
      const shade = Math.ceil(half / 2);
      brush(left, y, wide, 1, CARROT[3]);
      brush(left, y, 1, 1, CARROT[4]);
      brush(left + wide - shade, y, shade, 1, CARROT[2]);
    }
    [[15, -2, 3], [19, 3, 4], [16, 9, 3], [19, 14, 2]].forEach(([x, y, wide]) => brush(x, y, wide, 1, CARROT[1]));
    const leaves = [[18, -14, 2, 8], [15, -12, 2, 5], [16, -9, 2, 3], [21, -13, 2, 5], [20, -9, 2, 3]];
    leaves.forEach(([x, y, width, height], index) => { const tone = index % 2 ? 2 : 3; brush(x, y, width, height, P.green[tone]); });
    reach(brush, 12);
  });
  // A cabbage: curly leaves around a pale heart, with thick white veins.
  const CABBAGE = ['#1f4a2c', '#3a7a3a', '#5fa548', '#8cc75c', '#c6e68c'];
  TODAYS_LOOKS['odo-bigpumpkin cabbage'] = gourdon((brush) => {
    lump(brush, [[19, 14, 8, 9], [13, 16, 4, 7], [25, 15, 4, 7], [15, 8, 4, 4], [23, 8, 4, 4]], CABBAGE);
    lump(brush, [[19, 12, 5, 6]], CABBAGE.map((_, tone) => CABBAGE[Math.min(4, tone + 1)]));
    const edges = [[13, 8, 1, 5], [12, 13, 1, 4], [13, 17, 1, 3], [14, 20, 2, 1], [25, 8, 1, 5], [26, 13, 1, 4], [25, 17, 1, 3], [23, 20, 2, 1], [16, 19, 7, 1]];
    edges.forEach(([x, y, width, height]) => brush(x, y, width, height, CABBAGE[1]));
    const veins = [[19, 7, 1, 11], [17, 9, 2, 1], [20, 11, 2, 1], [17, 13, 2, 1], [20, 15, 2, 1], [11, 14, 1, 6], [27, 13, 1, 6], [19, 20, 1, 3]];
    veins.forEach(([x, y, width, height]) => brush(x, y, width, height, P.white[3]));
  }, { raised: undefined });
  // The small harvests: a carrot in his hand, and a cabbage or a pumpkin at his feet.
  TODAYS_LOOKS['odo-bigpumpkin small-carrot'] = gourdon((brush) => {
    brush(13, 9, 1, 3, P.green[3]); brush(15, 8, 1, 4, P.green[2]); brush(14, 10, 1, 2, P.green[3]);
    brush(12, 14, 5, 3, CARROT[3]); brush(13, 17, 3, 3, CARROT[3]); brush(14, 20, 1, 2, CARROT[2]);
    brush(12, 14, 1, 3, CARROT[4]); brush(16, 14, 1, 3, CARROT[2]); brush(15, 17, 1, 3, CARROT[2]); brush(13, 16, 2, 1, CARROT[1]);
    reach(brush, 12);
  });
  TODAYS_LOOKS['odo-bigpumpkin small-cabbage'] = gourdon((brush) => {
    lump(brush, [[17, 20, 4, 4]], CABBAGE);
    brush(17, 17, 1, 6, P.white[3]); brush(15, 19, 2, 1, P.white[3]); brush(18, 20, 2, 1, P.white[3]);
  }, { raised: undefined });
  TODAYS_LOOKS['odo-bigpumpkin small-pumpkin'] = gourdon((brush) => {
    brush(14, 18, 7, 6, CARROT[3]); brush(13, 19, 9, 4, CARROT[3]);
    brush(20, 19, 2, 4, CARROT[2]); brush(19, 18, 2, 6, CARROT[2]); brush(16, 18, 1, 6, CARROT[2]);
    brush(17, 16, 1, 2, P.green[2]); brush(18, 16, 2, 1, P.green[3]);
  }, { raised: undefined });
  // A melon with one slice cut out.
  TODAYS_LOOKS['odo-bigpumpkin melon'] = gourdon((brush) => {
    lump(brush, [[19, 14, 9, 9]], MELON);
    const stripes = [[13, 9, 10], [16, 6, 16], [20, 5, 5], [24, 8, 3]];
    stripes.forEach(([x, y, long]) => { for (let step = 0; step < long; step += 1) brush(x + (Math.floor(step / 3) % 2), y + step, 1, 1, MELON[1]); });
    for (let row = 0; row < 10; row += 1) {
      const from = 20 + Math.floor(row / 3);
      const missing = Math.max(0, row - 7);
      brush(from, 9 + row, 28 - from - missing, 1, FLESH);
      brush(from, 9 + row, 1, 1, P.white[3]);
    }
    brush(20, 9, 8, 1, P.white[3]);
    [[23, 11], [26, 12], [24, 14], [26, 16]].forEach(([x, y]) => brush(x, y, 1, 2, OUTLINE));
  }, { raised: undefined });

  const NEW_ONES = ['odo-bigpumpkin carrot', 'odo-bigpumpkin cabbage', 'odo-bigpumpkin small-carrot', 'odo-bigpumpkin small-cabbage', 'odo-bigpumpkin small-pumpkin', 'odo-bigpumpkin melon', 'grumbold', 'horrible-beast', 'horrible-beast real', 'timber-tom', 'doctor-pricey', 'glitchy-glenn', 'just-norman', 'the-dark-one'];
  NEW_ONES.forEach((id) => { TODAYS_LOOKS[id].id = `today-${id.replace(' ', '-')}`; });
}
