// Two guests whose looks the owner has picked: the architect, a young woman with a braid and a big triangle of wood, and the envoy of
// the Great Kingdom, a rider with a lance. On his flag is the coat of arms of his kingdom, a golden ram on dark red. It is invented.
// A look is a list of layers from back to front, and every layer gets its own dark outline. The grid is the one of late-looks.js.
{
  const P = PALETTE;
  const T = SKIN_TONES;
  const { paint } = LOOK_TOOLS;
  const USUAL_BUST = { width: 48, height: 39, headRow: SPRITE.footY - 37 };

  const lookOf = (name, bust, layers) => ({
    id: name,
    bust,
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

  // ---- the head: a calm face with a small straight mouth. After a yes the mouth is like everybody's.
  const mouth = (brush, pose, color) => {
    if (pose.mouthOpen) {
      brush(6, 7, 2, 2, '#7a1f2e');
      return;
    }
    brush(6, pose.smiling ? 8 : 7, 2, 1, color);
    if (pose.smiling) [5, 8].forEach((x) => brush(x, 7, 1, 1, color));
  };
  const face = (brush, pose, skin, brow, isCold = false) => { // a cold one has long, straight brows
    brush(1, 0, 10, 8, skin[3]);
    brush(1, 1, 1, 7, skin[2]);
    brush(2, 8, 8, 1, skin[2]);
    [5, 8].forEach((x) => {
      if (pose.eyesClosed) brush(x, 5, 1, 1, skin[1]);
      else brush(x, 4, 1, 2, OUTLINE);
    });
    const wide = isCold ? 3 : 2;
    [4, 8].forEach((x) => brush(x, isCold ? 3 : 2, wide, 1, brow));
  };

  // ==== the architect
  const HAIR = ['#3a1f14', '#5a3220', '#7c4a2c', '#9c6840', '#b98a5c'];
  const WOOD = P.wood[3];
  const MARK = P.brown[1];
  const legs = (brush, pose, cloth) => { // they walk like everybody else's
    const rows = TROUSER_ROWS[pose.legs];
    const colors = { P: cloth[2], p: cloth[1], K: P.brown[2], k: P.brown[1] };
    paint(brush, rows, colors, 0, 24 - rows.length);
  };
  const longCoat = (brush, pose) => { // wider at its hem, with a belt
    legs(brush, pose, P.brown);
    brush(2, 9, 8, 1, P.green[2]);
    brush(1, 10, 10, 12, P.green[2]);
    brush(9, 10, 2, 12, P.green[1]);
    brush(0, 17, 2, 5, P.green[2]);
    brush(10, 17, 2, 5, P.green[1]);
  };
  const apron = (brush) => {
    brush(3, 11, 6, 4, P.white[3]);
    brush(2, 15, 8, 6, P.white[3]);
    brush(9, 15, 1, 6, P.white[2]);
    brush(1, 15, 10, 1, P.white[1]);
  };
  const hangingArm = (brush) => {
    brush(-1, 10, 3, 6, P.green[2]);
    brush(-1, 16, 3, 2, T.light[3]);
  };
  const armAtTriangle = (brush) => {
    brush(9, 11, 3, 3, P.green[2]);
    brush(10, 11, 3, 3, P.green[2]);
    brush(11, 12, 3, 3, P.green[2]);
    brush(12, 12, 3, 3, T.light[3]);
  };
  const headWithBraid = (brush, pose) => {
    brush(-1, 4, 3, 12, HAIR[2]);
    [7, 10, 13].forEach((y) => brush(-1, y, 3, 1, HAIR[1]));
    face(brush, pose, T.light, HAIR[1]);
    brush(1, -1, 10, 2, HAIR[2]);
    brush(2, -2, 8, 1, HAIR[2]);
    brush(1, 1, 2, 6, HAIR[2]);
    brush(3, 1, 3, 1, HAIR[2]);
    mouth(brush, pose, T.light[0]);
  };
  // With a right angle at its lower left corner, and a small hole.
  const setSquare = (x, top, tall, wide) => (brush) => {
    for (let row = 0; row < tall; row += 1) {
      const reach = Math.max(2, Math.round(((row + 1) * wide) / tall));
      brush(x, top + row, reach, 1, WOOD);
    }
    const holeTop = top + Math.round(tall * 0.55);
    for (let row = 0; row < 5; row += 1) brush(x + 4, holeTop + row, row + 1, 1, P.brown[0]);
    for (let mark = x + 2; mark < x + wide - 2; mark += 3) brush(mark, top + tall - 2, 1, 2, MARK);
  };
  LATE_LOOKS.architect = lookOf('late-architect', USUAL_BUST, [longCoat, apron, hangingArm, headWithBraid, setSquare(13, -4, 20, 15), armAtTriangle]);

  // ==== the envoy of the Great Kingdom
  const WINE = ['#2a0a14', '#4a1020', '#701a2c', '#963040', '#b85a60'];
  const IRON = ['#14161f', '#232734', '#363c4c', '#525a6e', '#8a94a8'];
  const STEEL = ['#1c2130', '#343c50', '#525c74', '#7a869e', '#b4bece'];
  const GLOVE = [IRON[0], IRON[1], IRON[1], IRON[2], IRON[3]];
  const HEAD_UP = -8; // he is a third taller than everybody else
  const TALL_BUST = { width: 48, height: 50, headRow: 1 };
  const SMALL_RAM = ['.hhh.hhh.', 'hh.hgh.hh', 'h..ggg..h', 'h.hkgkh.h', 'hhhggghhh', '...ggg...', '...ggg...'];
  const RAM_COLORS = { h: P.gold[4], g: P.gold[3], k: WINE[0] };

  const higher = (draw) => (brush, pose) => {
    const highBrush = (x, y, wide, tall, color) => brush(x, y + HEAD_UP, wide, tall, color);
    draw(highBrush, pose);
  };
  const strongLegs = (cloth) => (brush, pose) => { // the usual steps, with thicker legs that stand further apart
    const rows = TROUSER_ROWS[pose.legs];
    const colors = { P: cloth[2], p: cloth[1], K: IRON[1], k: IRON[0] };
    const top = 24 - rows.length;
    const leftLeg = rows.map((row) => row.slice(0, 6));
    const rightLeg = rows.map((row) => row.slice(6));
    [-2, -1].forEach((x) => paint(brush, leftLeg, colors, x, top));
    [7, 8].forEach((x) => paint(brush, rightLeg, colors, x, top));
  };
  const armour = (ramp) => (brush, pose) => {
    strongLegs(ramp)(brush, pose);
    brush(1, 0, 10, 1, ramp[2]);
    brush(-1, 1, 14, 13, ramp[2]);
    brush(10, 1, 3, 13, ramp[1]);
    brush(-1, 13, 14, 2, P.gold[2]);
    brush(-2, 15, 16, 4, ramp[2]);
    brush(11, 15, 3, 4, ramp[1]);
  };
  const shoulderPlates = (ramp) => (brush) => {
    [-4, 10].forEach((x) => {
      brush(x + 1, 0, 4, 1, ramp[3]);
      brush(x, 1, 6, 3, ramp[3]);
      brush(x, 4, 6, 1, ramp[2]);
    });
  };
  const strongArm = ([fromX, fromY], [handX, handY], sleeve, hand = GLOVE) => (brush) => {
    const wayX = handX - fromX;
    const wayY = handY - fromY;
    const steps = Math.max(Math.abs(wayX), Math.abs(wayY), 1);
    for (let step = 0; step <= steps; step += 1) {
      const x = fromX + Math.round((wayX * step) / steps);
      const y = fromY + Math.round((wayY * step) / steps);
      brush(x, y, 4, 4, sleeve[2]);
    }
    brush(handX, handY, 4, 4, hand[3]);
  };
  const restingArm = strongArm([-4, 3], [-4, 12], STEEL);
  const armAtLance = strongArm([12, 3], [16, 6], STEEL);

  const coldHead = (brush, pose) => {
    const hair = P.orange;
    face(brush, pose, T.light, hair[1], true);
    brush(1, 1, 2, 5, hair[2]);
    brush(1, -1, 10, 2, hair[2]);
    brush(2, 6, 1, 3, hair[2]); // a short beard
    brush(3, 8, 7, 2, hair[2]);
    brush(10, 6, 1, 2, hair[2]);
    brush(4, 10, 5, 1, hair[2]);
    mouth(brush, pose, T.light[0]);
  };
  const helmet = (brush) => {
    brush(2, -4, 8, 1, STEEL[3]);
    brush(1, -3, 10, 4, STEEL[3]);
    brush(0, 0, 3, 9, STEEL[3]);
    brush(9, -3, 2, 4, STEEL[2]);
    brush(1, 1, 10, 1, P.gold[3]);
  };
  const lance = (brush) => {
    brush(17, -25, 2, 49, P.wood[3]);
    brush(18, -25, 1, 49, P.wood[2]);
  };
  const lancePoint = (brush) => {
    brush(17, -25, 2, 4, STEEL[4]);
  };
  const pennon = (brush) => { // its two ends blow to the back
    const widths = [22, 22, 22, 21, 19, 18, 19, 21, 22, 22, 22];
    widths.forEach((wide, row) => brush(17 - wide, -24 + row, wide, 1, WINE[2]));
    brush(-5, -24, 22, 1, P.gold[2]);
    brush(-5, -14, 22, 1, P.gold[2]);
    paint(brush, SMALL_RAM, RAM_COLORS, 6, -22);
  };

  LATE_LOOKS.envoy = lookOf('late-envoy', TALL_BUST, [
    pennon,
    armour(STEEL),
    shoulderPlates(STEEL),
    restingArm,
    higher(coldHead),
    higher(helmet),
    lance,
    lancePoint,
    armAtLance,
  ]);
}
