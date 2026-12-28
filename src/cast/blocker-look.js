// The man on the road: bald, with a red beard, crossed arms and a club on his back. Nobody lets him into the castle, so he is only
// seen on the pictures of the evening. A look is a list of layers from back to front, and every layer gets its own dark outline, so
// an arm stays apart from the chest behind it. The grid is the one of late-looks.js.
{
  const P = PALETTE;
  const T = SKIN_TONES;
  const { dots } = LOOK_TOOLS;

  const shifted = (brush, right, down) => (x, y, wide, tall, color) => brush(x + right, y + down, wide, tall, color);
  const lookOf = (id, layers) => ({
    id,
    bust: { width: 48, height: 50, headRow: 1 },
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

  // ---- simple shapes, lit from the left
  const slab = (brush, x, y, wide, tall, ramp, light = 2, dark = 2) => {
    brush(x, y, wide, tall, ramp[2]);
    brush(x, y, light, tall, ramp[3]);
    brush(x + wide - dark, y, dark, tall, ramp[1]);
  };
  const roundedSlab = (brush, x, y, wide, tall, ramp, light = 3, dark = 3) => {
    brush(x + 2, y, wide - 4, 1, ramp[3]);
    slab(brush, x, y + 1, wide, tall - 1, ramp, light, dark);
  };
  const beam = (brush, [startX, startY], [endX, endY], thick, color) => {
    const steps = Math.max(Math.abs(endX - startX), Math.abs(endY - startY));
    for (let step = 0; step <= steps; step += 1) {
      const share = step / steps;
      const x = Math.round(startX + (endX - startX) * share);
      const y = Math.round(startY + (endY - startY) * share);
      brush(x, y, thick, thick, color);
    }
  };
  const fist = (brush, x, y, skin, wide = 5, tall = 4) => {
    brush(x, y, wide, tall, skin[3]);
    brush(x, y + tall - 1, wide, 1, skin[2]);
    for (let finger = x + 1; finger < x + wide; finger += 2) brush(finger, y + 1, 1, tall - 2, skin[2]);
  };

  // ---- parts of a body
  const legs = (brush, { left = -1, wide = 5, gap = 3, top = 17, cloth = P.black, boots = P.brown }) => {
    const second = left + wide + gap;
    brush(left, top, wide * 2 + gap, 2, cloth[1]);
    [left, second].forEach((x) => {
      slab(brush, x, top, wide, 24 - top, cloth, 1, 2);
      slab(brush, x, 21, wide + 1, 3, boots, 1, 2);
    });
  };
  const head = (brush, pose, skin, brow) => {
    brush(2, -1, 8, 1, skin[4]);
    brush(1, 0, 10, 8, skin[3]);
    brush(1, 0, 1, 8, skin[2]);
    brush(10, 1, 1, 7, skin[2]);
    brush(2, 8, 8, 1, skin[2]);
    if (pose.eyesClosed) [4, 8].forEach((x) => brush(x, 5, 3, 1, OUTLINE)); // only when he is dead
    else [5, 9].forEach((x) => brush(x, 4, 1, 2, OUTLINE));
    brush(3, 2, 3, 1, brow);
    brush(5, 3, 1, 1, brow);
    brush(8, 2, 3, 1, brow);
    brush(8, 3, 1, 1, brow);
  };
  const beard = (brush, pose, ramp, rows) => { // rows: [left, wide] of every row from the cheeks down
    brush(1, 4, 2, 3, ramp[2]);
    rows.forEach(([left, wide], index) => {
      brush(left, 6 + index, wide, 1, ramp[3]);
      brush(left, 6 + index, 1, 1, ramp[2]);
      brush(left + wide - 2, 6 + index, 2, 1, ramp[2]);
    });
    brush(6, 7, 3, pose.mouthOpen ? 2 : 1, ramp[0]);
  };
  const WIDE_BEARD = [[1, 10], [1, 10], [1, 10], [2, 9], [2, 8], [3, 6], [4, 4]];
  const belt = (brush, x, y, wide, buckle = P.gold) => {
    brush(x, y, wide, 2, P.brown[1]);
    brush(x + Math.floor(wide / 2), y, 3, 2, buckle[3]);
  };
  const headAt = (right, down, draw) => (brush, pose) => {
    const headBrush = shifted(brush, right, down);
    draw(headBrush, pose);
  };
  const baldRedbeard = (skin, rows) => (brush, pose) => {
    head(brush, pose, skin, P.orange[1]);
    beard(brush, pose, P.orange, rows);
  };
  const crossedArms = (sleeve, skin) => [
    (brush) => {
      roundedSlab(brush, 12, 5, 5, 8, sleeve, 1, 1);
      slab(brush, 2, 10, 13, 4, sleeve, 0, 0);
      brush(2, 13, 13, 1, sleeve[1]);
      fist(brush, 0, 10, skin, 4, 4);
    },
    (brush) => {
      roundedSlab(brush, -5, 5, 5, 8, sleeve, 2, 1);
      slab(brush, -4, 8, 13, 4, sleeve, 0, 0);
      brush(-4, 11, 13, 1, sleeve[1]);
      fist(brush, 9, 7, skin, 4, 4);
    },
  ];
  const PULLED_UP = -4; // he is taller than the others
  const raisedLayer = (draw) => headAt(0, PULLED_UP, draw);
  const clubOnBack = (brush) => {
    beam(brush, [2, 4], [-7, -11], 6, P.wood[2]);
    beam(brush, [2, 4], [-7, -11], 2, P.wood[3]);
    dots(brush, [[-8, -8], [0, -8], [-6, -4], [-3, -12]], P.stone[4]);
  };
  const upperBody = (brush) => {
    roundedSlab(brush, -3, 4, 18, 14, P.dirt);
    belt(brush, -2, 16, 16);
  };
  const man = [
    (brush) => legs(brush, { top: 13 }),
    raisedLayer(upperBody),
    headAt(0, PULLED_UP - 5, baldRedbeard(T.tan, WIDE_BEARD)),
    ...crossedArms(T.tan, T.tan).map(raisedLayer),
  ];
  const manWithoutClub = lookOf('late-blocker-without-club', man);
  LATE_LOOKS.blocker = lookOf('late-blocker', [raisedLayer(clubOnBack), ...man]);

  // The very same man lies on his back with closed eyes: his drawing is turned by a quarter. "middle" is the middle of his body, and
  // his head is on the right, or with isFlipped on the left.
  LATE_TOOLS.putLyingBlocker = (layer, middle, floor, { isFlipped = false } = {}) => {
    const parts = personSprite(manWithoutClub, { ...STANDING, eyesClosed: true }, false, 1);
    const { context } = layer;
    const heightOfMan = 33;
    const halfOfHim = Math.round(heightOfMan / 2);
    const lowestArm = 12; // from the middle of his feet to the outer side of an arm
    context.save();
    context.translate(middle, floor - lowestArm);
    if (isFlipped) context.scale(-1, 1);
    context.rotate(Math.PI / 2);
    context.imageSmoothingEnabled = false;
    [parts.legs, parts.body, parts.head].forEach(({ canvas }) => {
      context.drawImage(canvas, -SPRITE.footX, halfOfHim - SPRITE.footY);
    });
    context.restore();
  };
}
