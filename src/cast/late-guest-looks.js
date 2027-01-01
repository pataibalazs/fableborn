// Who else comes with a story of src/late/: Pongo with his plant, Hugo the king of the ants, and Blind Odile. The same grid as in late-looks.js: x 0-11 is the body, y 0 the top of the head, y 24 the floor.
{
  const P = PALETTE;
  const T = SKIN_TONES;
  const { dots, paint } = LOOK_TOOLS;

  // ---- what more than one of them has
  const armOut = (brush, ramp, skin = T.light) => {
    brush(10, 11, 3, 3, ramp[2]);
    brush(10, 11, 3, 1, ramp[3]);
    brush(12, 12, 2, 2, ramp[2]);
    brush(14, 12, 2, 2, skin[3]);
  };

  Object.assign(HATS, {
    guestVeil: (brush) => {
      brush(1, -3, 10, 3, P.purple[2]);
      brush(-1, -1, 13, 4, P.purple[2]);
      brush(-1, -1, 4, 4, P.purple[3]);
      brush(-3, 2, 5, 17, P.purple[2]);
      brush(-3, 2, 2, 17, P.purple[3]);
      brush(2, 4, 10, 3, P.white[4]);
      brush(2, 6, 10, 1, P.white[2]);
    },
  });

  // ---- Pongo, with something in his barrel
  const barrel = (brush, x, y) => {
    brush(x + 1, y, 11, 10, P.wood[2]);
    brush(x, y + 2, 13, 6, P.wood[2]);
    brush(x + 1, y, 4, 10, P.wood[3]);
    [y + 1, y + 7].forEach((row) => brush(x, row, 13, 1, P.stone[2]));
  };
  const glowingVine = (brush) => {
    brush(20, 5, 3, 8, P.leaf[4]);
    brush(18, 0, 3, 6, P.leaf[4]);
    brush(20, -4, 3, 5, P.leaf[4]);
    brush(22, -7, 5, 3, P.leaf[4]);
    brush(26, -5, 2, 4, P.leaf[4]);
    brush(24, -2, 3, 2, P.leaf[3]);
    brush(22, 5, 1, 8, P.leaf[3]);
    brush(23, 7, 4, 3, P.leaf[3]);
    brush(14, 2, 4, 2, P.leaf[3]);
  };
  LATE_LOOKS.cellar = {
    hair: 'brown', style: 'bald', beard: 'brown', top: 'red', legs: 'black', raised: 'right', apron: true, apronColor: 'dirt',
    front: (brush) => {
      armOut(brush, P.red);
      barrel(brush, 15, 13);
      glowingVine(brush);
    },
  };

  // ---- Hugo the Enormous, carried on a leaf by his people
  const ant = (brush, x, y = 19) => {
    const ramp = P.brown;
    brush(x, y + 1, 3, 2, ramp[3]);
    brush(x, y + 1, 2, 1, ramp[4]);
    brush(x + 3, y + 2, 1, 1, ramp[2]);
    brush(x + 4, y, 3, 3, ramp[3]);
    brush(x + 5, y + 1, 1, 1, OUTLINE);
    brush(x + 6, y - 1, 1, 1, ramp[1]);
    [x, x + 3, x + 5].forEach((leg) => brush(leg, y + 3, 1, 2, ramp[1]));
  };
  const antKing = (brush, x, y) => {
    brush(x, y + 4, 4, 5, P.brown[2]);
    brush(x - 2, y + 4, 3, 6, P.red[2]);
    brush(x - 2, y + 4, 1, 6, P.red[3]);
    brush(x, y, 6, 4, P.brown[3]);
    brush(x, y, 4, 1, P.brown[4]);
    [x + 2, x + 5].forEach((eye) => brush(eye, y + 1, 1, 2, OUTLINE));
    brush(x, y - 2, 6, 2, P.gold[3]);
    [x, x + 2, x + 5].forEach((spike) => brush(spike, y - 4, 1, 2, P.gold[3]));
    brush(x + 2, y - 1, 1, 1, P.red[3]);
    brush(x + 4, y + 5, 2, 1, P.brown[2]);
    brush(x + 6, y + 2, 1, 6, P.gold[4]);
  };
  const leafLitter = (brush) => {
    brush(-3, 16, 22, 2, P.leaf[3]);
    brush(-1, 15, 17, 1, P.leaf[4]);
    brush(19, 15, 3, 2, P.leaf[2]);
    brush(-1, 18, 18, 1, P.leaf[2]);
  };
  const antFlag = (brush, x) => {
    brush(x, 4, 1, 16, P.wood[3]);
    brush(x - 7, 4, 7, 5, P.red[2]);
    brush(x - 7, 4, 7, 1, P.red[3]);
    brush(x - 5, 6, 3, 1, P.gold[3]);
    dots(brush, [[x - 5, 5], [x - 3, 5]], P.gold[3]);
  };
  const drawAntKing = (layer) => {
    const drawOutlined = (draw) => layer.outlined((part) => {
      const brush = gridBrush(part, SPRITE.footX - 6, SPRITE.footY - 24, false);
      draw(brush);
    });
    drawOutlined((brush) => antKing(brush, 6, 6));
    drawOutlined((brush) => {
      leafLitter(brush);
      [0, 11, -13].forEach((x) => ant(brush, x));
      antFlag(brush, -9);
    });
  };
  LATE_LOOKS['ant-king'] = { isWithoutOutline: true, animal: drawAntKing };

  // ---- Blind Odile, with a bowl that smokes
  LATE_LOOKS.seer = {
    build: 'old', hair: 'white', style: 'long', top: 'purple', legs: 'purple', skirt: true, hat: 'guestVeil', raised: 'right',
    front: (brush) => {
      armOut(brush, P.purple);
      brush(13, 14, 9, 2, P.gold[3]);
      brush(14, 16, 7, 2, P.gold[2]);
      brush(16, 18, 3, 1, P.gold[1]);
      [[17, 10], [16, 7], [17, 4], [18, 1]].forEach(([x, y]) => brush(x, y, 2, 4, P.teal[4]));
      brush(20, 0, 2, 2, P.teal[4]);
    },
  };

  // ---- what the pictures of the evening need as well
  const loaf = (brush, x, y) => {
    brush(x, y, 6, 3, P.orange[3]);
    brush(x + 1, y - 1, 4, 1, P.orange[4]);
    brush(x, y + 2, 6, 1, P.orange[2]);
  };
  const GUEST_LOOKS = ['cellar', 'ant-king', 'seer'];
  GUEST_LOOKS.forEach((name) => { LATE_LOOKS[name].id = `late-${name}`; });
  Object.assign(LATE_TOOLS, { ant, loaf });
}
