// Marian Marble, who makes a statue of the king: with a green cap and a white apron, and beside her a small king of white marble,
// so everybody sees what she makes. A look is a list of layers from back to front, and every layer gets its own dark outline.
// The grid is the one of late-looks.js.
{
  const P = PALETTE;
  const T = SKIN_TONES;
  const { paint } = LOOK_TOOLS;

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

  // ---- clothes
  const legs = (brush, pose, cloth) => { // they walk like everybody else's
    const rows = TROUSER_ROWS[pose.legs];
    const colors = { P: cloth[2], p: cloth[1], K: P.brown[2], k: P.brown[1] };
    paint(brush, rows, colors, 0, 24 - rows.length);
  };
  const coat = (brush, pose) => { // short, with a belt
    legs(brush, pose, P.brown);
    brush(2, 9, 8, 1, P.green[2]);
    brush(1, 10, 10, 9, P.green[2]);
    brush(9, 10, 2, 9, P.green[1]);
    brush(1, 15, 10, 1, P.brown[0]);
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
  const armAtStatue = (brush) => {
    brush(9, 11, 4, 3, P.green[2]);
    brush(11, 12, 4, 3, P.green[2]);
    brush(12, 12, 3, 3, T.light[3]);
  };

  // ---- the head: a calm face with a small straight mouth. After a yes the mouth is like everybody's.
  const mouth = (brush, pose, color) => {
    if (pose.mouthOpen) {
      brush(6, 7, 2, 2, '#7a1f2e');
      return;
    }
    brush(6, pose.smiling ? 8 : 7, 2, 1, color);
    if (pose.smiling) [5, 8].forEach((x) => brush(x, 7, 1, 1, color));
  };
  const face = (brush, pose, skin, brow) => {
    brush(1, 0, 10, 8, skin[3]);
    brush(1, 1, 1, 7, skin[2]);
    brush(2, 8, 8, 1, skin[2]);
    [5, 8].forEach((x) => {
      if (pose.eyesClosed) brush(x, 5, 1, 1, skin[1]);
      else brush(x, 4, 1, 2, OUTLINE);
    });
    [4, 8].forEach((x) => brush(x, 2, 2, 1, brow));
  };
  const head = (brush, pose) => {
    const hair = P.gold;
    brush(-1, 1, 3, 2, hair[2]); // the tail
    brush(-3, 2, 3, 9, hair[2]);
    face(brush, pose, T.light, hair[1]);
    brush(1, -1, 10, 2, hair[2]);
    brush(1, 1, 2, 6, hair[2]);
    brush(3, 1, 3, 1, hair[2]);
    mouth(brush, pose, T.light[0]);
    brush(3, -4, 6, 1, P.green[2]); // the cap
    brush(1, -3, 10, 3, P.green[2]);
    brush(0, 0, 12, 1, P.green[1]);
  };

  // ---- the king of white marble
  const MARBLE = { w: P.white[4], s: P.white[2], d: P.stone[3], g: P.gold[3] };
  const KING = [ // his crown is golden, so everybody knows him
    '..g..g..g..', '..g..g..g..', '..ggggggg..', '..wwwwwws..', '..wdwwdws..', '..wwwwwws..', '..ssssssd..', '...sssss...', '.wwwssswws.', 'wwwwwswwwss', 'wwwwwwwwwss', 'wswwwwwwsss', 'wswwwwwwsss', '..wwwwwws..', '..wwwswws..', '..wwwswws..', '..wwwswws..', '.wwwwswwss.',
  ];
  const statue = (brush) => paint(brush, KING, MARBLE, 14, 1);
  const pedestal = (brush) => {
    brush(13, 19, 13, 2, P.stone[4]);
    brush(14, 21, 11, 3, P.stone[3]);
  };

  LATE_LOOKS['sculptor-fine'] = lookOf('late-sculptor-fine', [coat, apron, hangingArm, head, pedestal, statue, armAtStatue]);
}
