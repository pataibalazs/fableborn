// Guests of the late game: who drives the roaches out, with a white mask and a pot of smoke, the old man who warns the king of the
// winter, with a crow on his staff, Max Iznop, in white from head to foot, with a contract that has a red seal, and the player with the dice. A look is a list of layers from back to front, and every layer gets its own dark outline.
// The grid is the one of late-looks.js.
{
  const P = PALETTE;
  const T = SKIN_TONES;
  const { dots, paint } = LOOK_TOOLS;

  const lookOf = (name, layers) => ({
    id: name,
    bust: { width: 48, height: 39, headRow: SPRITE.footY - 37 },
    isWithoutOutline: true, // each layer has its own
    animal(sprite, pose) {
      const left = SPRITE.footX - 6;
      const top = SPRITE.footY - 24;
      layers.forEach((draw) => {
        sprite.outlined((layer) => {
          const brush = gridBrush(layer, left, top, false);
          draw(brush, pose);
        });
      });
    },
  });

  const slab = (brush, x, y, wide, tall, ramp) => { // lit from the left
    brush(x, y, wide, tall, ramp[2]);
    brush(x, y, 1, tall, ramp[3]);
    brush(x + wide - 1, y, 1, tall, ramp[1]);
  };

  const legs = (brush, pose, cloth, boots = P.brown) => { // they walk like everybody else's
    const rows = TROUSER_ROWS[pose.legs];
    const colors = { P: cloth[2], p: cloth[1], K: boots[2], k: boots[1] };
    paint(brush, rows, colors, 0, 24 - rows.length);
  };

  const coat = (brush, ramp, { x = 1, wide = 10, top = 9, bottom = 21, flare = 1 } = {}) => {
    const right = x + wide;
    brush(x + 1, top, wide - 2, 1, ramp[3]);
    brush(x, top + 1, wide, bottom - top - 1, ramp[2]);
    brush(x, top + 1, 2, bottom - top - 1, ramp[3]);
    brush(right - 2, top + 1, 2, bottom - top - 1, ramp[1]);
    if (!flare) return;
    brush(x - flare, bottom - 5, flare + 1, 5, ramp[3]);
    brush(right - 1, bottom - 5, flare + 1, 5, ramp[1]);
  };

  const belt = (brush, x, y, wide, buckle = P.gold) => {
    brush(x, y, wide, 1, P.brown[0]);
    brush(x + Math.floor(wide / 2), y, 2, 1, buckle[3]);
  };

  const hand = (brush, x, y, skin) => {
    brush(x, y, 3, 3, skin[3]);
    brush(x, y + 2, 3, 1, skin[2]);
  };

  const arm = ([shoulderX, shoulderY], [handX, handY], sleeve, skin) => (brush) => {
    const wayX = handX - shoulderX;
    const wayY = handY - shoulderY;
    const steps = Math.max(Math.abs(wayX), Math.abs(wayY), 1);
    for (let step = 0; step <= steps; step += 1) {
      const x = shoulderX + Math.round((wayX * step) / steps);
      const y = shoulderY + Math.round((wayY * step) / steps);
      brush(x, y, 3, 3, sleeve[2]);
      brush(x, y, 3, 1, sleeve[3]);
      brush(x, y + 2, 3, 1, sleeve[1]);
    }
    hand(brush, handX, handY, skin);
  };

  const hangingArm = (x, y, sleeve, skin) => (brush) => {
    slab(brush, x, y, 3, 6, sleeve);
    brush(x, y + 6, 3, 2, skin[3]);
    brush(x, y + 7, 3, 1, skin[2]);
  };

  const face = (brush, pose, skin, { brow, isBushy = false, hasMouth = true } = {}) => {
    brush(2, -1, 8, 1, skin[4]);
    brush(1, 0, 10, 8, skin[3]);
    brush(1, 1, 1, 7, skin[2]);
    brush(10, 1, 1, 7, skin[2]);
    brush(2, 8, 8, 1, skin[2]);
    [5, 8].forEach((x) => {
      if (pose.eyesClosed) brush(x, 5, 1, 1, skin[1]);
      else brush(x, 4, 1, 2, OUTLINE);
    });
    const browWidth = isBushy ? 3 : 2;
    brush(6 - browWidth, 2, browWidth, 1, brow);
    brush(8, 2, browWidth, 1, brow);
    if (!hasMouth) return;
    if (pose.mouthOpen) brush(6, 7, 2, 2, '#7a1f2e');
    else brush(6, 7, 2, 1, skin[1]);
  };

  const line = (brush, [startX, startY], [endX, endY], thick, color) => {
    const wayX = endX - startX;
    const wayY = endY - startY;
    const steps = Math.max(Math.abs(wayX), Math.abs(wayY));
    for (let step = 0; step <= steps; step += 1) {
      const x = startX + Math.round((wayX * step) / steps);
      const y = startY + Math.round((wayY * step) / steps);
      brush(x, y, thick, thick, color);
    }
  };

  // ---- who drives the roaches out
  const LEATHER = P.dirt;
  const GLOVE = P.brown;
  const RIGHT_SHOULDER = [9, 11];

  const clothMask = (brush, pose) => { // over nose and mouth, with two bands around the head; the fold moves while he talks
    brush(1, 6, 3, 1, P.white[2]);
    brush(1, 8, 3, 1, P.white[2]);
    brush(3, 6, 8, 3, P.white[4]);
    brush(4, 9, 6, 1, P.white[2]);
    brush(6, 5, 2, 1, P.white[4]);
    const fold = pose.mouthOpen ? 8 : 7;
    brush(4, fold, 7, 1, P.white[2]);
  };

  const maskedFace = (skin, brow, isBushy = false) => (brush, pose) => {
    face(brush, pose, skin, { brow, isBushy, hasMouth: false });
    clothMask(brush, pose);
  };

  const wideHat = (ramp, band) => (brush) => {
    brush(3, -6, 6, 1, ramp[3]);
    brush(2, -5, 8, 4, ramp[2]);
    brush(2, -5, 3, 4, ramp[3]);
    brush(9, -5, 1, 4, ramp[1]);
    brush(2, -2, 8, 1, band);
    brush(-3, -1, 18, 1, ramp[3]);
    brush(-3, 0, 18, 1, ramp[1]);
  };

  const smoke = (x, y) => (brush) => { // one plume that begins at the thing which smokes
    const puffs = [[0, -2, 3], [1, -4, 3], [0, -7, 4], [-1, -9, 3], [0, -12, 4]];
    puffs.forEach(([right, up, size]) => {
      brush(x + right, y + up, size, size, P.white[2]);
      brush(x + right, y + up, size - 1, size - 1, P.white[3]);
    });
  };

  const smokePot = (x, y) => (brush) => { // hangs on two chains
    [[0, 0], [1, 2], [2, 0], [1, 1]].forEach(([right, down]) => brush(x + right, y + down, 1, 2, P.stone[3]));
    line(brush, [x, y + 2], [x - 1, y + 5], 1, P.stone[3]);
    line(brush, [x + 2, y + 2], [x + 3, y + 5], 1, P.stone[3]);
    brush(x - 2, y + 6, 7, 5, P.stone[2]);
    brush(x - 2, y + 6, 2, 5, P.stone[3]);
    brush(x + 4, y + 6, 1, 5, P.stone[1]);
    brush(x - 1, y + 11, 5, 1, P.stone[1]);
    dots(brush, [[x, y + 8], [x + 2, y + 8], [x + 1, y + 9]], P.orange[3]);
  };

  const leatherCoat = (ramp, legRamp, shape) => (brush, pose) => {
    legs(brush, pose, legRamp);
    coat(brush, ramp, shape);
    const x = shape?.x ?? 1;
    const wide = shape?.wide ?? 10;
    const top = shape?.top ?? 9;
    brush(6, top + 1, 1, 20 - top, ramp[0]);
    belt(brush, x, 16, wide);
  };
  const maskedHead = (brush, pose) => {
    const drawFace = maskedFace(T.light, P.brown[1]);
    const drawHat = wideHat(P.brown, P.gold[2]);
    drawFace(brush, pose);
    brush(1, 1, 2, 4, P.brown[2]);
    drawHat(brush);
  };
  LATE_LOOKS.exterminator = lookOf('late-exterminator', [
    leatherCoat(LEATHER, P.black),
    hangingArm(-1, 10, LEATHER, GLOVE),
    maskedHead,
    smoke(20, 15),
    smokePot(17, 9),
    arm(RIGHT_SHOULDER, [16, 8], LEATHER, GLOVE),
  ]);

  // ---- who comes down from the mountains before the winter
  const ICE = ['#5d6c98', '#93a6c9', '#c3d3e8', '#e6eff9', '#ffffff'];
  const MOSS = ['#1a2a2a', '#26403a', '#3a5a4a', '#55775c', '#7b9a78'];
  const MITTEN = P.dirt;

  const iceBeard = (brush, pose, rows) => { // rows: [left, wide] from the cheeks down; ice hangs at its end
    brush(1, 4, 2, 4, ICE[2]);
    rows.forEach(([left, wide], index) => {
      brush(left, 6 + index, wide, 1, ICE[3]);
      brush(left + wide - 2, 6 + index, 2, 1, ICE[2]);
      if (index > 2) brush(5, 6 + index, 1, 1, ICE[2]); // a strand
    });
    const [left, wide] = rows[rows.length - 1];
    const end = 6 + rows.length;
    for (let x = left; x < left + wide; x += 2) brush(x, end, 1, x % 4 < 2 ? 2 : 1, P.blue[4]);
    if (pose.mouthOpen) brush(6, 7, 2, 2, '#7a1f2e');
    else brush(6, 7, 2, 1, ICE[0]);
  };

  const LONG = [[1, 10], [2, 9], [2, 9], [2, 9], [3, 7], [3, 7], [3, 7], [4, 5], [4, 5]];

  const oldHead = (beardRows, hat, skin = T.light) => (brush, pose) => {
    face(brush, pose, skin, { brow: ICE[4], isBushy: true, hasMouth: false });
    dots(brush, [[3, 5], [10, 5]], skin[1]);
    iceBeard(brush, pose, beardRows);
    hat?.(brush);
  };

  const feltHat = (ramp) => (brush) => { // snow lies on its brim
    brush(3, -6, 5, 1, ramp[3]);
    brush(2, -5, 8, 4, ramp[2]);
    brush(2, -5, 3, 4, ramp[3]);
    brush(-3, -1, 18, 2, ramp[1]);
    brush(-2, -2, 5, 1, P.white[4]);
    brush(9, -2, 5, 1, P.white[3]);
    brush(3, -7, 5, 1, P.white[4]);
  };

  const cloak = (ramp, shape = {}) => (brush, pose) => {
    legs(brush, pose, P.black, P.brown);
    coat(brush, ramp, { x: 0, wide: 12, top: 8, bottom: 22, flare: 2, ...shape });
    brush(7, 10, 1, 12, ramp[0]);
  };

  const staff = (x, top) => (brush) => {
    slab(brush, x, top, 2, 24 - top, P.wood);
    brush(x - 1, top, 4, 3, P.wood[2]);
    brush(x - 1, top, 2, 1, P.wood[3]);
  };

  const crow = (x, y) => (brush, pose) => {
    paint(brush, ['.....kkk.', '....kkkkk', 'k..kkKkko', 'kkkKKKkk.', '.kkkKkkk.', '...kkkk..', '....l.l..'], { k: P.black[1], K: P.black[3], o: P.gold[2], l: P.gold[1] }, x, y);
    if (!pose.eyesClosed) dots(brush, [[x + 6, y + 1]], P.white[4]);
  };
  LATE_LOOKS.winter = lookOf('late-winter', [
    cloak(MOSS),
    hangingArm(-2, 10, MOSS, MITTEN),
    oldHead(LONG, feltHat(P.black)),
    staff(18, 1),
    crow(14, -6),
    arm([10, 11], [17, 10], MOSS, MITTEN),
  ]);

  // ---- who borrows gold and always pays, until he does not
  const CREAM = [P.dirt[2], P.plaster[1], P.plaster[3], P.plaster[4], P.white[4]];
  const longCape = (brush) => { // down to his heels
    brush(-1, 9, 5, 2, CREAM[3]);
    brush(-3, 11, 5, 11, CREAM[2]);
    brush(-3, 11, 2, 11, CREAM[3]);
    brush(-4, 16, 2, 7, CREAM[3]);
    brush(-2, 16, 4, 7, CREAM[2]);
    brush(0, 13, 1, 10, CREAM[1]); // a fold
    brush(-4, 22, 6, 1, CREAM[1]);
  };
  const whiteDoublet = (brush, pose) => {
    legs(brush, pose, P.dirt);
    coat(brush, CREAM, { bottom: 19, flare: 0 });
    [11, 13].forEach((y) => brush(6, y, 1, 1, P.red[3]));
    belt(brush, 1, 15, 10, P.red);
    brush(1, 18, 10, 1, P.red[2]);
  };
  const FEATHER = ['..ww', '.www', 'wwd.', 'wd..', 'wd..'];
  const whiteHat = (brush) => {
    brush(3, -6, 6, 1, CREAM[3]);
    brush(2, -5, 8, 4, CREAM[2]);
    brush(2, -5, 3, 4, CREAM[3]);
    brush(9, -5, 1, 4, CREAM[1]);
    brush(2, -2, 8, 1, P.red[2]);
    brush(-3, -1, 18, 1, CREAM[3]);
    brush(-3, 0, 18, 1, CREAM[1]);
    paint(brush, FEATHER, { w: P.blue[3], d: P.blue[1] }, 0, -9);
  };
  const macsHead = (brush, pose) => { // friendly, but he does not smile
    face(brush, pose, T.light, { brow: P.gold[1] });
    dots(brush, [[3, 6], [4, 6], [10, 6]], '#f4a08c');
    brush(2, -2, 8, 1, P.gold[3]);
    brush(1, -1, 10, 2, P.gold[3]);
    brush(1, 1, 2, 4, P.gold[2]);
    whiteHat(brush);
  };
  const contract = (brush) => {
    brush(13, 3, 11, 2, P.plaster[3]);
    brush(13, 4, 11, 1, P.plaster[1]);
    brush(14, 5, 9, 14, P.plaster[4]);
    brush(22, 5, 1, 14, P.plaster[2]);
    [7, 9, 11, 13].forEach((y) => brush(15, y, 6, 1, P.stone[2]));
    brush(13, 19, 11, 2, P.plaster[3]);
    brush(13, 20, 11, 1, P.plaster[1]);
    brush(18, 15, 3, 3, P.red[2]);
  };
  LATE_LOOKS.macs = lookOf('late-macs', [
    longCape,
    whiteDoublet,
    macsHead,
    hangingArm(-1, 10, CREAM, T.light),
    contract,
    arm([9, 11], [12, 5], CREAM, T.light),
  ]);

  // ---- who throws two dice with the king: half blue, half red, with golden diamonds, and a die on each end of his cap
  const halves = (brush, x, y, wide, tall) => { // the light comes from the left
    const middle = x + wide / 2;
    brush(x, y, wide / 2, tall, P.blue[2]);
    brush(x, y, 1, tall, P.blue[3]);
    brush(middle - 1, y, 1, tall, P.blue[1]);
    brush(middle, y, wide / 2, tall, P.red[2]);
    brush(middle, y, 1, tall, P.red[3]);
    brush(x + wide - 2, y, 2, tall, P.red[1]);
  };
  const playerLegs = (brush, pose) => legs(brush, pose, P.red);
  const DIAMOND = ['.g.', 'gGg', '.g.'];
  const playerTunic = (brush) => {
    halves(brush, 1, 9, 10, 10);
    brush(0, 17, 1, 2, P.blue[3]);
    brush(11, 17, 1, 2, P.red[1]);
    [[0, 'blue'], [4, 'blue'], [6, 'red'], [10, 'red']].forEach(([x, cloth]) => brush(x, 19, 2, 1, P[cloth][1])); // the points of the hem
    paint(brush, DIAMOND, { g: P.gold[2], G: P.gold[4] }, 2, 12);
    paint(brush, DIAMOND, { g: P.gold[2], G: P.gold[4] }, 7, 12);
    belt(brush, 1, 16, 10);
  };
  const playerCollar = (brush) => { // golden, with points
    brush(2, 9, 8, 2, P.gold[3]);
    [2, 5, 8].forEach((x) => brush(x, 11, 2, 1, P.gold[2]));
  };
  const playerHead = (brush, pose) => {
    face(brush, pose, T.light, { brow: P.brown[1] });
    brush(1, 1, 2, 4, P.brown[2]);
    brush(1, 1, 10, 1, P.brown[2]);
  };
  const playerCap = (brush) => {
    brush(-2, -5, 5, 4, P.blue[2]);
    brush(-2, -5, 5, 1, P.blue[3]);
    brush(-4, -3, 3, 3, P.blue[2]);
    brush(-4, -3, 1, 3, P.blue[3]);
    brush(9, -5, 5, 4, P.red[2]);
    brush(9, -5, 5, 1, P.red[3]);
    brush(9, -2, 4, 1, P.red[1]);
    brush(13, -3, 3, 3, P.red[2]);
    brush(15, -3, 1, 3, P.red[1]);
    brush(1, -2, 5, 3, P.blue[2]);
    brush(1, 0, 5, 1, P.blue[1]);
    brush(6, -2, 5, 3, P.red[2]);
    brush(6, 0, 5, 1, P.red[1]);
    brush(4, -6, 4, 5, P.gold[3]);
    brush(4, -6, 1, 5, P.gold[4]);
    brush(7, -6, 1, 5, P.gold[2]);
  };
  LATE_LOOKS.dice = lookOf('late-dice', [
    playerLegs,
    playerTunic,
    hangingArm(-2, 10, P.blue, T.light),
    hangingArm(11, 10, P.red, T.light),
    playerCollar,
    playerHead,
    playerCap,
    (brush) => LATE_TOOLS.die(brush, -7, 0, 3),
    (brush) => LATE_TOOLS.die(brush, 14, 0, 4),
  ]);
}
