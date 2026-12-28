// The herald of the king: a red cap, a tabard in red and blue with the crown on it, and a long trumpet in his hand. The grid is the
// one of late-looks.js. Every layer gets its own dark outline, so the trumpet stays apart from his face.
{
  const P = PALETTE;
  const T = SKIN_TONES;
  const { dots, paint } = LOOK_TOOLS;

  const lookOf = (id, layers) => ({
    id,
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

  const legs = (brush, pose, cloth) => { // they walk like everybody else's
    const rows = TROUSER_ROWS[pose.legs];
    const top = 24 - rows.length;
    paint(brush, rows, { P: cloth[2], p: cloth[1], K: P.brown[2], k: P.brown[1] }, 0, top);
  };
  const torso = (brush, cloth) => {
    brush(2, 9, 8, 1, cloth[3]);
    brush(1, 10, 10, 8, cloth[2]);
    brush(1, 10, 2, 8, cloth[3]);
    brush(9, 10, 2, 8, cloth[1]);
  };
  const hangingArm = (sleeve, skin) => (brush) => {
    slab(brush, -1, 10, 3, 6, sleeve);
    brush(-1, 16, 3, 2, skin[3]);
    brush(-1, 17, 3, 1, skin[2]);
  };
  const reachingArm = (sleeve, skin, handX, handY) => (brush) => {
    const steps = handX - 9;
    for (let step = 0; step < steps; step += 1) {
      const y = Math.round(11 + ((handY - 11) * step) / steps);
      brush(9 + step, y, 1, 3, sleeve[2]);
      brush(9 + step, y, 1, 1, sleeve[3]);
    }
    brush(handX, handY, 3, 3, skin[3]);
    brush(handX, handY + 2, 3, 1, skin[2]);
  };
  const face = (brush, pose, skin, brow) => {
    brush(1, 0, 10, 8, skin[3]);
    brush(1, 1, 1, 7, skin[2]);
    brush(10, 1, 1, 7, skin[2]);
    brush(2, 8, 8, 1, skin[2]);
    if (pose.eyesClosed) dots(brush, [[5, 5], [8, 5]], skin[1]);
    else [5, 8].forEach((x) => brush(x, 4, 1, 2, OUTLINE));
    [4, 8].forEach((x) => brush(x, 2, 2, 1, brow));
    if (pose.mouthOpen) brush(6, 7, 2, 2, '#7a1f2e');
    else brush(6, 7, 2, 1, '#a8483f');
  };
  const shortHair = (brush, hair) => {
    brush(2, -2, 8, 1, hair[3]);
    brush(1, -1, 10, 2, hair[3]);
    brush(1, 1, 2, 5, hair[2]);
    brush(9, -1, 2, 2, hair[2]);
  };
  const crownSign = (brush, x, y) => paint(brush, ['g.g.g', 'ggggg', 'ggggg'], { g: P.gold[3] }, x, y);
  const trumpet = (brush) => {
    brush(12, 6, 13, 2, P.gold[3]);
    brush(12, 7, 13, 1, P.gold[1]);
    brush(24, 5, 2, 4, P.gold[3]);
    brush(26, 4, 2, 6, P.gold[3]);
    brush(26, 9, 2, 1, P.gold[1]);
  };
  const trumpetBanner = (brush) => {
    brush(17, 9, 7, 8, P.red[2]);
    brush(23, 9, 1, 8, P.red[1]);
    brush(17, 17, 2, 2, P.red[2]);
    brush(22, 17, 2, 2, P.red[1]);
    crownSign(brush, 18, 11);
  };
  const halvedTabard = (brush) => {
    brush(2, 9, 4, 11, P.red[2]);
    brush(6, 9, 4, 11, P.blue[2]);
    brush(2, 9, 1, 11, P.red[3]);
    brush(9, 9, 1, 11, P.blue[1]);
    brush(2, 19, 8, 1, P.gold[2]);
    crownSign(brush, 4, 12);
  };
  const flatCap = (cloth) => (brush) => {
    brush(1, -3, 9, 1, cloth[3]);
    brush(0, -2, 12, 3, cloth[2]);
    brush(0, -2, 4, 2, cloth[3]);
    brush(1, 0, 10, 1, P.gold[2]);
  };
  LATE_LOOKS.herald = lookOf('late-herald', [
    (brush, pose) => { legs(brush, pose, P.blue); torso(brush, P.white); halvedTabard(brush); },
    hangingArm(P.white, T.light),
    (brush, pose) => { face(brush, pose, T.light, P.brown[1]); shortHair(brush, P.brown); flatCap(P.red)(brush); },
    trumpetBanner,
    trumpet,
    reachingArm(P.white, T.light, 13, 7),
  ]);
}
