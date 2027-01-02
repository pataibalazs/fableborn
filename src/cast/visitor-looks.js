// The looks of the eight guests who came after the night of December 26, 2026, and the new one of the inventor. Whole figures, drawn on the grid of the people
// kit: x 0-11 is the body, y 0 the top of the head, y 24 the floor, everybody looks to the right.

// Whoever has four legs, or two that differ, needs two steps until the same foot comes down again: pose.isOtherStep is true in every
// second one, see movesOtherFoot() in small-moves/step-tools.js. In squares from the place where a foot stands: the one that carries
// him goes back, the other one comes forward through the air.
const LONG_STEPS = {
  stride: { carrying: 2, coming: -2, lift: 0 }, push: { carrying: 1, coming: -1, lift: 1 },
  pass: { carrying: 0, coming: 0, lift: 1 }, reach: { carrying: -1, coming: 1, lift: 1 },
};

{
  const P = PALETTE;
  const T = SKIN_TONES;
  const { dots, paint, headOf, figure, chest, shortHair, fullBeard } = LOOK_TOOLS;
  const blob = (brush, middleX, middleY, wide, high, ramp) => {
    for (let y = -high; y <= high; y += 1) {
      const half = Math.round(wide * Math.sqrt(1 - (y / (high + 0.5)) ** 2));
      for (let x = -half; x <= half; x += 1) {
        const light = (x / wide) * 0.6 + (y / high) * 0.8;
        const isEdgeLight = light < -0.72;
        const tone = light > 0.62 ? 2 : isEdgeLight ? 4 : 3;
        brush(middleX + x, middleY + y, 1, 1, ramp[tone]);
      }
    }
  };
  const person = ({ skin = T.light, hair = P.black, hairOf = shortHair, cloth, legsOf = cloth, clothes, onHead, extra, beard, hasBareFeet = false }) => figure((brush, pose, legs) => {
    const isStepBare = hasBareFeet && pose.legs !== 'stand'; // then he draws his steps himself
    if (!isStepBare) legs(legsOf);
    chest(brush, cloth, skin);
    clothes?.(brush, skin);
    headOf(brush, pose, { skin });
    hairOf?.(brush, hair, skin);
    if (beard) fullBeard(brush, pose, hair, beard);
    onHead?.(brush, pose, skin);
    extra?.(brush, skin, pose);
  });
  const fist = (brush, skin, x, y) => { brush(x, y, 3, 3, skin[3]); brush(x, y + 2, 3, 1, skin[2]); };
  const bald = (brush, ramp, skin) => { brush(2, -1, 8, 2, skin[3]); brush(3, -1, 3, 1, skin[4]); };
  const angryBrows = (brush, ramp) => { brush(4, 2, 3, 1, ramp[1]); brush(6, 3, 1, 1, ramp[1]); brush(8, 3, 1, 1, ramp[1]); brush(8, 2, 3, 1, ramp[1]); };

  // ---- Mawrice: a piece of the mountain got up
  const ROCK_LEGS = [-3, 7];
  const ROCK_STEPS = { // heavy: he lifts a leg, holds it and stamps
    stride: { carrying: 1, coming: 0, lift: 0 }, push: { carrying: 0, coming: 0, lift: 1 },
    pass: { carrying: 0, coming: 0, lift: 2 }, reach: { carrying: 0, coming: 1, lift: 2 },
  };
  TODAYS_LOOKS.mawrice = figure((brush, pose) => {
    const ramp = P.stone;
    const step = ROCK_STEPS[pose.legs];
    const comingLeg = pose.isOtherStep ? 1 : 0;
    ROCK_LEGS.forEach((place, index) => {
      const isComing = index === comingLeg;
      const forward = isComing ? step?.coming : step?.carrying;
      const lift = isComing ? step?.lift : 0;
      const x = place + (forward ?? 0);
      const y = 17 - (lift ?? 0);
      brush(x, y, 7, 7, ramp[2]);
      brush(x, y, 5, 5, ramp[3]);
    });
    brush(-5, 2, 20, 16, ramp[3]); brush(-3, 0, 16, 2, ramp[4]); brush(10, 2, 5, 16, ramp[2]);
    const isLegHigh = step?.lift === 2; // then the arm of the other side hangs lower
    const leftDrop = isLegHigh && comingLeg === 1 ? 1 : 0;
    const rightDrop = isLegHigh && comingLeg === 0 ? 1 : 0;
    brush(-10, 1, 6, 8 + leftDrop, ramp[3]); brush(-11, 9 + leftDrop, 6, 10, ramp[2]);
    brush(15, 1, 5, 8 + rightDrop, ramp[2]); brush(15, 9 + rightDrop, 6, 10, ramp[1]);
    brush(-1, -11, 13, 11, ramp[3]); brush(0, -12, 10, 1, ramp[4]); brush(9, -11, 3, 11, ramp[2]);
    if (!pose.eyesClosed) { brush(2, -7, 3, 2, P.orange[4]); brush(7, -7, 3, 2, P.orange[4]); }
    brush(1, -8, 9, 1, ramp[1]);
    brush(2, -3, 8, pose.mouthOpen ? 3 : 2, P.orange[2]);
    [3, 6, 8].forEach((x) => brush(x, -3, 1, 1, ramp[4]));
    const moss = [[-1, -13, 5], [6, -12, 4], [-9, 0, 4], [-3, 2, 6], [15, 1, 4]];
    moss.forEach(([x, y, wide]) => brush(x, y, wide, 2, P.grass[2]));
    const cracks = [[0, 6, 1, 6], [1, 11, 4, 1], [7, 5, 4, 1], [10, 6, 1, 4]];
    cracks.forEach(([x, y, wide, high]) => brush(x, y, wide, high, ramp[1]));
  });

  // ---- Ragnar Lothbrok, with a sword and a round shield
  const horns = (brush, ramp) => { brush(-3, -4, 4, 3, ramp[2]); brush(-4, -8, 3, 5, ramp[3]); brush(-3, -10, 1, 2, ramp[4]); brush(11, -4, 4, 3, ramp[1]); brush(13, -8, 3, 5, ramp[2]); brush(14, -10, 1, 2, ramp[3]); };
  const helmet = (brush, ramp) => { brush(0, -3, 12, 5, ramp[3]); brush(2, -5, 8, 2, ramp[3]); brush(1, -4, 4, 4, ramp[4]); brush(9, -3, 3, 5, ramp[2]); brush(0, 1, 12, 1, P.gold[2]); };
  const furCape = (brush, ramp) => { for (let x = -2; x < 14; x += 2) brush(x, 9, 2, x % 4 ? 4 : 3, ramp[x % 4 ? 3 : 4]); };
  const roundShield = (brush, x, y, first, second) => { blob(brush, x, y, 6, 6, first); brush(x - 1, y - 6, 2, 13, second[3]); brush(x - 6, y - 1, 13, 2, second[3]); brush(x - 1, y - 1, 2, 2, P.stone[4]); };
  const sword = (brush) => { brush(-4, -2, 2, 17, P.stone[4]); brush(-6, 14, 6, 1, P.gold[3]); brush(-4, 15, 2, 4, P.wood[2]); };
  TODAYS_LOOKS['ragnar-lothbrok'] = person({
    hair: P.gold, cloth: P.brown, legsOf: P.dirt,
    clothes: (brush) => { brush(1, 17, 10, 2, P.wood[1]); brush(5, 17, 2, 2, P.gold[3]); },
    onHead: (brush) => { angryBrows(brush, P.gold); horns(brush, P.plaster); helmet(brush, P.stone); },
    extra: (brush, skin, pose) => {
      furCape(brush, P.dirt);
      fullBeard(brush, pose, P.gold, 8);
      roundShield(brush, 16, 15, P.red, P.gold);
      sword(brush);
      fist(brush, skin, -4, 15);
    },
  });

  // ---- Attila the Hungry on his horse
  // Two legs that cross go together: pair 0 and pair 1.
  const HORSE_LEGS = [{ x: -9, dark: 2, pair: 0 }, { x: -4, dark: 1, pair: 1 }, { x: 8, dark: 2, pair: 1 }, { x: 13, dark: 1, pair: 0 }];
  const PAWING_LEG = HORSE_LEGS[3]; // the front leg on our side
  const PAWS = { up: { forward: 2, lift: 2 }, front: { forward: 2, lift: 0 }, back: { forward: -1, lift: 0 } }; // see small-moves/attila-the-hungry.js
  const HOOF_AT_REST = { forward: 0, lift: 0 };
  const hoofOf = (leg, pose) => {
    const paw = leg === PAWING_LEG ? PAWS[pose.paw] : undefined;
    const step = LONG_STEPS[pose.legs];
    if (paw || !step) return paw ?? HOOF_AT_REST;
    const comingPair = pose.isOtherStep ? 1 : 0;
    const isComing = leg.pair === comingPair;
    return isComing ? { forward: step.coming, lift: step.lift } : { forward: step.carrying, lift: 0 };
  };
  const horse = (brush, pose) => {
    const [ramp, mane, blanket] = [P.brown, P.black, P.red];
    const tailSwing = pose.legs === 'stride' ? -1 : 0;
    brush(-14 + tailSwing, 12, 3, 8, mane[2]); brush(-14, 9, 3, 3, mane[2]); brush(-13, 8, 3, 3, mane[3]); // the tail
    HORSE_LEGS.forEach((leg) => {
      const { x, dark } = leg;
      const { forward, lift } = hoofOf(leg, pose);
      const knee = x + Math.trunc(forward / 2); // the upper half of a leg goes half as far
      brush(knee, 15, 3, 5, ramp[3 - dark]);
      brush(x + forward, 19 - lift, 3, 4, ramp[3 - dark]);
      brush(x + forward, 22 - lift, 4, 2, P.black[1]);
    });
    brush(-10, 8, 26, 9, ramp[3]); brush(-9, 7, 24, 1, ramp[4]); brush(-10, 15, 26, 2, ramp[2]);
    brush(13, 0, 5, 12, ramp[3]); brush(12, 0, 2, 10, mane[2]); [0, 3, 6].forEach((y) => brush(11, y, 2, 2, mane[3])); // neck and mane
    brush(14, -4, 7, 7, ramp[3]); brush(19, -1, 6, 5, ramp[3]); brush(23, 0, 3, 4, ramp[2]); brush(14, -4, 7, 1, ramp[4]); dots(brush, [[24, 1]], OUTLINE);
    brush(14, -7, 2, 3, ramp[3]); brush(18, -7, 2, 3, ramp[2]); brush(15, -5, 3, 3, mane[2]); brush(18, -2, 1, 2, OUTLINE);
    brush(20, 0, 1, 4, P.wood[1]); brush(15, 2, 5, 1, P.wood[1]); // the bridle
    brush(-3, 7, 12, 8, blanket[2]); brush(-3, 7, 12, 1, blanket[4]); brush(-3, 14, 12, 1, P.gold[3]);
  };
  const BOW_CURVE = [[0, 0], [1, 1], [2, 2], [3, 3], [3, 4], [3, 5], [2, 6], [2, 7], [3, 8], [3, 9], [3, 10], [2, 11], [1, 12], [0, 13]];
  const riderBow = (brush, x, y) => { BOW_CURVE.forEach(([dx, dy]) => brush(x + dx, y + dy, 2, 1, P.wood[dy % 4 ? 3 : 4])); brush(x, y + 1, 1, 12, P.white[2]); };
  const quiver = (brush) => { brush(-4, -6, 4, 9, P.wood[2]); brush(-4, -6, 4, 1, P.gold[3]); [-4, -2, 0].forEach((x) => { brush(x, -10, 1, 4, P.wood[4]); brush(x, -11, 1, 2, P.red[3]); }); };
  const furHat = (brush, cloth, fur) => { brush(0, -2, 12, 4, fur[3]); [0, 3, 6, 9].forEach((x) => brush(x, -2, 2, 3, fur[4])); brush(2, -7, 8, 5, cloth[3]); brush(2, -7, 3, 5, cloth[4]); brush(5, -9, 2, 2, cloth[2]); };
  const SADDLE_HEIGHT = 15; // so much higher somebody sits on a horse
  const archer = (brush, pose) => {
    const [skin, hair, cloth] = [T.tan, P.black, P.dirt];
    const up = (x, y, width, height, color) => brush(x - 2, y - SADDLE_HEIGHT, width, height, color);
    quiver((x, y, width, height, color) => up(x + 1, y + 13, width, height, color));
    horse(brush, pose);
    brush(1, 4, 5, 9, cloth[2]); brush(1, 12, 6, 3, P.black[2]); // the leg on our side
    chest(up, cloth, skin);
    for (let x = 1; x < 11; x += 2) up(x, 9, 2, 2, P.dirt[x % 4 === 1 ? 4 : 3]);
    up(2, 17, 8, 2, P.wood[1]); up(5, 17, 2, 2, P.gold[3]);
    headOf(up, pose, { skin });
    shortHair(up, hair);
    angryBrows(up, hair);
    up(4, 7, 7, 1, hair[1]); up(4, 8, 1, 3, hair[1]); up(10, 8, 1, 3, hair[1]); // the moustache
    furHat(up, P.red, P.dirt);
    up(12, 13, 2, 2, skin[3]);
    riderBow(up, 13, 6);
  };
  TODAYS_LOOKS['attila-the-hungry'] = figure(archer);

  // ---- Monky with his long stick
  const orangeRobe = (brush, skin) => {
    brush(7, 10, 4, 4, skin[2]); // one shoulder is bare
    for (let step = 0; step < 8; step += 1) brush(2 + step, 10 + step, 3, 1, P.orange[1]);
    brush(2, 18, 8, 1, P.wood[2]); brush(1, 19, 10, 3, P.orange[3]);
  };
  const BEADS = [[3, 10], [4, 12], [6, 13], [8, 12], [9, 10]];
  const MONKY_STANDS = { left: { x: 2, y: 22 }, right: { x: 7, y: 22 }, stick: 0 };
  // Where his bare feet are. He carries the stick one square above the floor: in a stride the body sinks by one, then it comes down.
  const MONKY_STEPS = {
    stride: { left: { x: 0, y: 22 }, right: { x: 9, y: 22 }, stick: -1 },
    push: { left: { x: 2, y: 21 }, right: { x: 7, y: 22 }, stick: -1 },
    pass: { left: { x: 4, y: 22 }, right: { x: 6, y: 21 }, stick: -1 },
    reach: { left: { x: 2, y: 22 }, right: { x: 8, y: 21 }, stick: -1 },
  };
  TODAYS_LOOKS.monky = person({
    skin: T.tan, hairOf: bald, hasBareFeet: true, cloth: P.orange, clothes: orangeRobe,
    onHead: (brush, pose, skin) => dots(brush, [[5, 0], [7, 0], [6, 1]], skin[1]),
    extra: (brush, skin, pose) => {
      const { left, right, stick } = MONKY_STEPS[pose.legs] ?? MONKY_STANDS;
      brush(left.x, left.y, 4, 2, skin[3]); brush(right.x, right.y, 4, 2, skin[2]); // bare feet
      BEADS.forEach(([x, y]) => brush(x, y, 1, 1, P.wood[1]));
      brush(15, -6 + stick, 1, 30, P.wood[3]); brush(15, -6 + stick, 1, 2, P.gold[3]); // the stick
      fist(brush, skin, 14, 12);
    },
  });

  // ---- Al Liance as he sits at supper: a feather from every country. For the throne room see envoy-looks.js
  const FEATHERS = [[2, -7, P.red], [4, -6, P.gold], [6, -7, P.blue], [8, -6, P.pink]];
  const sash = (brush, ramp) => { for (let step = 0; step < 7; step += 1) brush(2 + step, 10 + step, 3, 1, ramp[3]); brush(8, 16, 2, 2, P.gold[3]); };
  const diplomat = (extra) => person({
    skin: T.tan, cloth: P.green, legsOf: P.brown,
    clothes: (brush) => sash(brush, P.gold),
    onHead: (brush) => { FEATHERS.forEach(([x, y, ramp]) => brush(x, y, 2, 6, ramp[3])); brush(1, -2, 10, 2, P.green[3]); },
    extra,
  });
  PICTURE_LOOKS['al-liance'] = diplomat((brush, skin) => fist(brush, skin, 14, 12)); // nobody brings a flag there
  PICTURE_LOOKS['al-liance'].id = 'picture-al-liance';

  // ---- Sir Rave of the Crab: nothing but a crab
  const eye = (brush, pose, x, y, wide, lid) => {
    if (pose.eyesClosed) { brush(x, y + Math.floor(wide / 2), wide, 1, lid); return; }
    brush(x, y, wide, wide, P.white[4]);
    const pupil = pose.gaze === 'back' ? x : x + wide - 2;
    brush(pupil, y + 1, 2, wide - 2, OUTLINE);
    brush(x, y - 1, wide, 1, lid);
  };
  // pose.claws: how far one of them is closed, for example { side: 'left', state: 'shut' }, see small-moves/sir-rave-of-the-crab.js
  const CLAWS = {
    open: ['..RR....rr.', '.LRR....rrr', 'LRRR....rrr', 'LRRRR..rrrd', 'LRRRRRRrrrd', '.RRRRRRrrd.', '..RRRRrrd..', '...rrrdd...'],
    wide: ['.RR......rr', 'LRR.....rrr', 'LRR.....rrr', 'LRRR...rrrd', 'LRRRRRRrrrd', '.RRRRRRrrd.', '..RRRRrrd..', '...rrrdd...'],
    half: ['..RR...rr..', '.LRR...rrr.', '.LRRR..rrr.', 'LRRRR..rrrd', 'LRRRRRRrrrd', '.RRRRRRrrd.', '..RRRRrrd..', '...rrrdd...'],
    shut: ['...RR.rr...', '..LRRkrrr..', '.LRRRkrrrr.', '.LRRRkrrrr.', 'LRRRRkrrrrd', 'LRRRRRrrrrd', '.RRRRRRrrd.', '...rrrrdd..'],
  };
  const claw = (brush, x, y, ramp, isRight, state = 'open') => { // a pair of pincers, the thicker one is outside
    const leftRows = CLAWS[state];
    const rows = isRight ? leftRows.map((row) => [...row].reverse().join('')) : leftRows;
    paint(brush, rows, { L: ramp[4], R: ramp[3], r: ramp[isRight ? 2 : 3], d: ramp[2], k: OUTLINE }, x - 5, y - 5);
  };
  // Three on each side, every one with a knee and a pointed foot. In a step three of the six are in the air, drawn in to the body:
  // the outer and the inner one of one side with the middle one of the other.
  const CRAB_LEGS = [[7, 17, 9], [11, 15, 14], [12, 12, 19]];
  const RISING_CRAB_LEGS = { stride: 0, pass: 1 };
  const crabLegs = (brush, ramp, pose) => [-1, 1].forEach((side) => {
    const at = (from, wide) => (side < 0 ? 5 - from - wide + 1 : 5 + from);
    const rising = RISING_CRAB_LEGS[pose.legs];
    CRAB_LEGS.forEach(([hip, y, outerKnee], index) => {
      const group = (index + (side < 0 ? 0 : 1)) % 2;
      const isRising = group === rising;
      const knee = isRising ? outerKnee - 1 : outerKnee;
      const foot = isRising ? 19 : 21;
      const long = knee - hip + 2;
      brush(at(hip, long), y, long, 2, ramp[side < 0 ? 3 : 2]);
      brush(at(knee, 2), y + 1, 2, foot - y, ramp[2]);
      brush(at(knee + 1, 1), foot, 1, 3, ramp[1]);
    });
  });
  TODAYS_LOOKS['sir-rave-of-the-crab'] = figure((brush, pose) => {
    const ramp = P.red;
    crabLegs(brush, ramp, pose);
    [[-12, 0], [22, 0]].forEach(([x, y], index) => {
      const isRight = index === 1;
      brush(isRight ? 15 : -8, 9, 5, 3, ramp[2]);
      brush(isRight ? 18 : -11, 5, 4, 6, ramp[2]);
      brush(x - 1, y + 3, 4, 4, ramp[isRight ? 2 : 3]);
      const side = isRight ? 'right' : 'left';
      const state = pose.claws?.side === side ? pose.claws.state : 'open';
      claw(brush, x, y, ramp, isRight, state);
    });
    blob(brush, 5, 12, 13, 7, ramp);
    brush(-2, 17, 15, 1, P.plaster[2]); brush(0, 18, 11, 1, P.plaster[1]); // the pale belly
    [[-5, 9], [-2, 7], [13, 9], [10, 7]].forEach(([x, y]) => brush(x, y, 2, 1, ramp[4]));
    [0, 9].forEach((x) => { brush(x, 3, 2, 5, ramp[2]); eye(brush, pose, x - 1, 0, 4, ramp[1]); });
    brush(3, 14, 6, 1, ramp[0]); dots(brush, [[2, 13], [9, 13]], ramp[0]);
    if (pose.mouthOpen) brush(4, 15, 4, 1, '#4a1020');
  });

  // ---- Kingsley Knockoff: the king himself, but on his feet. Down to the chest he has the rows of the king, and everything has
  // his colours. The king sits, so the rest is new: arms that hang down, a robe that falls straight, and two boots on the floor.
  const ROWS_LIKE_THE_KING = 19;
  const SMILE_IN_THE_BEARD = { 10: '...HHHHHrHHrHh....' }; // the two corners above the mouth
  const MOUTH_IN_THE_BEARD = { 11: '....HHHHHooHHh....', 12: '....hHHHHooHHh....' };
  const BOOT_STEPS = { // he walks like everybody else, see TROUSER_ROWS
    stride: ['...KKKK....KKKK...', '...KKKK....KKKK...', '...KKKKK...KKKKK..'],
    push: ['....KKKK.KKKK.....', '....KKKK.KKKK.....', '.........KKKKK....'],
    pass: ['.....KKKxKKKK.....', '.....KKKxKKKKK....', '.....KKKKK........'],
    reach: ['.....KKKK.KKKK....', '.....KKKK.KKKKK...', '.....KKKKK........'],
  };
  const STANDING_ROWS = [
    '.QPpPPPCCCCCPpPp..', '.QPpbbbbbggbbpPp..', '.WWpPPPCCCCCPpWWw.', '.SSpPPPCCCCCPpSS..', '.SSPQPPCCCCCPPpS..', '...PQPPCCCCCPPp...',
    '...PQPPCCCCCPPp...', '...PQPPCCCCCPPp...', '...PQPPpCCCCPPp...', '..PPQPPpCCCCPPPp..', '..PPQPPpCCCCPPPp..', '..WWWWWWWWWWWWWw..',
    '..WkWWWkWWWkWWWw..', '....KKKK..KKKK....', '....KKKK..KKKK....', '....KKKKK.KKKKK...',
  ];
  TODAYS_LOOKS['kingsley-knockoff'] = figure((brush, pose) => {
    const rows = [...KING_ROWS.slice(0, ROWS_LIKE_THE_KING), ...STANDING_ROWS];
    if (pose.smiling) Object.assign(rows, SMILE_IN_THE_BEARD);
    if (pose.mouthOpen) Object.assign(rows, MOUTH_IN_THE_BEARD);
    const boots = BOOT_STEPS[pose.legs];
    if (boots) rows.splice(-boots.length, boots.length, ...boots);
    const shownRows = pose.eyesClosed ? rows.map((row) => row.replaceAll('E', 'S')) : rows;
    paint(brush, shownRows, { ...kingColors(), o: '#7a1f2e', x: OUTLINE }, -3, 0);
  }, ROWS_LIKE_THE_KING + STANDING_ROWS.length - 24);

  // ---- Doctor Downside is the only one who may float, because that is his invention. He is drawn standing and then turned
  // over. Nothing pulls at his hair, so it sits as on everybody else. A stone keeps him down.
  const TOP_OF_HIS_HEAD = 15;
  TODAYS_LOOKS['doctor-downside'] = figure((brush, pose) => {
    const skin = T.tan;
    const turned = (x, y, width, height, color) => brush(x, TOP_OF_HIS_HEAD - y - height + 1, width, height, color);
    const { onlyPart } = pose; // 'stone' or 'man', when he floats: see small-moves/doctor-downside.js
    if (onlyPart !== 'man') {
      brush(-9, 16, 8, 8, P.stone[2]); brush(-9, 16, 8, 1, P.stone[4]); brush(-9, 16, 2, 8, P.stone[3]); brush(-6, 14, 2, 2, P.black[3]);
    }
    if (onlyPart === 'stone') return;
    if (onlyPart === 'man') brush(-5, 14, 1, 6, P.gold[2]); // the rope goes on behind the stone
    turned(2, 20, 4, 7, P.black[3]); turned(7, 20, 4, 7, P.black[2]); turned(2, 27, 5, 2, P.brown[2]); turned(7, 27, 5, 2, P.brown[1]);
    chest(turned, P.white, skin);
    turned(1, 10, 10, 12, P.white[3]); turned(1, 10, 2, 12, P.white[4]); turned(8, 11, 3, 11, P.white[2]); turned(5, 10, 3, 7, P.red[3]);
    turned(5, 17, 1, 5, P.white[1]); turned(8, 13, 5, 2, P.white[3]); turned(8, 15, 5, 1, P.white[1]); // the white coat
    turned(2, 16, 8, 3, P.black[2]); turned(4, 16, 4, 3, P.gold[3]); turned(5, 17, 2, 1, P.teal[4]); // the belt that does it
    headOf(turned, pose, { skin });
    shortHair(turned, P.black);
    turned(13, 13, 2, 2, skin[3]);
    [[-5, 12], [-4, 10], [-3, 8], [-2, 6], [-1, 4], [0, 2]].forEach(([x, y]) => brush(x, y, 1, 2, P.gold[2])); // the rope
  });

  // ---- Rick the inventor: a head taller than the others, with coffee, and a moustache that hangs as low as his mood
  const HEAD_TALLER = 8;
  const longLegs = (brush) => {
    brush(3, 13, 2, 9, P.dirt[3]); brush(7, 13, 2, 9, P.dirt[2]);
    brush(3, 22, 4, 2, P.brown[2]); brush(7, 22, 4, 2, P.brown[1]);
  };
  const whiteCoat = (up) => {
    up(1, 10, 10, 17, P.white[3]); up(1, 10, 2, 17, P.white[4]); up(8, 11, 3, 16, P.white[2]);
    up(5, 10, 3, 9, P.red[3]); up(5, 10, 1, 9, P.red[4]); up(5, 19, 1, 8, P.white[1]);
    up(3, 20, 2, 1, P.white[1]); up(8, 20, 2, 1, P.white[1]); // pockets
    up(8, 13, 5, 2, P.white[3]); up(8, 15, 5, 1, P.white[1]); // the arm
  };
  const mug = (up) => {
    up(14, 8, 5, 6, P.gold[3]); up(14, 8, 1, 6, P.gold[4]); up(14, 8, 5, 1, P.brown[1]);
    up(19, 9, 2, 1, P.gold[2]); up(20, 10, 1, 2, P.gold[2]); up(19, 12, 2, 1, P.gold[2]);
  };
  TODAYS_LOOKS['professor-oops'] = figure((brush, pose) => {
    const skin = T.light;
    const up = (x, y, width, height, color) => brush(x, y - HEAD_TALLER, width, height, color);
    longLegs(brush);
    chest(up, P.white, skin);
    whiteCoat(up);
    headOf(up, pose, { skin });
    bald(up, P.grey, skin);
    up(0, 2, 3, 4, P.grey[3]); up(0, 2, 1, 4, P.grey[4]);
    if (!pose.eyesClosed) { up(4, 3, 3, 1, skin[1]); up(8, 3, 2, 1, skin[1]); dots(up, [[5, 6], [8, 6]], skin[2]); } // tired
    up(4, 7, 7, 1, P.grey[3]); up(3, 8, 2, 3, P.grey[3]); up(10, 8, 1, 3, P.grey[2]);
    mug(up);
    up(13, 13, 2, 2, skin[3]);
  });

  const NEW_ONES = ['professor-oops', 'mawrice', 'ragnar-lothbrok', 'attila-the-hungry', 'monky', 'sir-rave-of-the-crab', 'kingsley-knockoff', 'doctor-downside'];
  NEW_ONES.forEach((id) => { TODAYS_LOOKS[id].id = `today-${id}`; });
}
