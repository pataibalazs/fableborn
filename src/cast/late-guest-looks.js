// Who else comes with a story of src/late/: Lord Ferdinand, Pongo with his plant, Hugo the king of the ants, and Blind Odile with the
// ten guests whom only she can see. The same grid as in late-looks.js: x 0-11 is the body, y 0 the top of the head, y 24 the floor.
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
  const longCoat = (brush, ramp) => {
    brush(0, 10, 11, 13, ramp[2]);
    brush(0, 10, 3, 13, ramp[3]);
    brush(6, 11, 1, 12, ramp[1]);
  };
  const barefoot = (brush) => {
    brush(2, 22, 4, 2, T.light[3]);
    brush(7, 22, 4, 2, T.light[2]);
  };

  Object.assign(HATS, {
    guestNoble: (brush) => {
      brush(-2, 0, 16, 2, P.black[1]);
      brush(1, -3, 10, 3, P.black[1]);
      brush(1, -3, 5, 1, P.black[3]);
      brush(1, -1, 10, 1, P.gold[3]);
      brush(-4, -5, 5, 4, P.white[4]);
      brush(-5, -3, 3, 3, P.white[2]);
    },
    guestVeil: (brush) => {
      brush(1, -3, 10, 3, P.purple[2]);
      brush(-1, -1, 13, 4, P.purple[2]);
      brush(-1, -1, 4, 4, P.purple[3]);
      brush(-3, 2, 5, 17, P.purple[2]);
      brush(-3, 2, 2, 17, P.purple[3]);
      brush(2, 4, 10, 3, P.white[4]);
      brush(2, 6, 10, 1, P.white[2]);
    },
    guestHood: (brush) => {
      brush(1, -3, 9, 2, P.stone[1]);
      brush(-1, -1, 13, 3, P.stone[1]);
      brush(-2, 1, 4, 10, P.stone[1]);
      brush(-2, 1, 2, 10, P.stone[2]);
      brush(2, -3, 5, 1, P.stone[2]);
    },
    guestScarf: (brush) => {
      brush(0, -1, 12, 3, P.red[2]);
      brush(1, -2, 9, 1, P.red[3]);
      brush(-1, 1, 3, 7, P.red[2]);
      brush(-3, 6, 3, 4, P.red[2]);
      dots(brush, [[3, 0], [6, -1], [9, 0]], P.white[4]);
    },
    guestSmallCrown: (brush) => {
      brush(2, -1, 8, 1, P.gold[2]);
      [2, 5, 8].forEach((x) => brush(x, -3, 2, 2, P.gold[3]));
      brush(5, -1, 2, 1, P.blue[3]);
    },
    guestCrownOfTwo: (brush) => {
      brush(2, -1, 8, 1, P.gold[2]);
      [2, 8].forEach((x) => brush(x, -3, 2, 2, P.gold[3]));
      brush(5, -1, 2, 1, P.blue[3]);
    },
    guestForester: (brush) => {
      brush(-2, 0, 15, 2, P.green[1]);
      brush(1, -3, 9, 3, P.green[2]);
      brush(1, -3, 5, 1, P.green[3]);
      brush(9, -6, 2, 5, P.red[3]);
    },
    guestBaker: (brush, { capColor = 'white' }) => {
      brush(1, -1, 10, 2, P[capColor][3]);
      brush(0, -5, 12, 4, P.white[4]);
      brush(8, -5, 4, 4, P.white[2]);
    },
  });

  // ---- Lord Ferdinand the Grand, in a fur that is too large for most doors
  LATE_LOOKS.noble = {
    build: 'round', hair: 'black', beard: 'black', top: 'red', legs: 'black', hat: 'guestNoble', raised: 'right',
    back: (brush) => {
      brush(-9, 18, 9, 5, P.red[1]);
      brush(-9, 18, 9, 1, P.red[2]);
      brush(-10, 22, 12, 2, P.white[4]);
      brush(-4, 12, 6, 11, P.red[1]);
    },
    front: (brush) => {
      brush(-3, 10, 7, 14, P.red[1]);
      brush(-3, 10, 2, 14, P.red[2]);
      brush(4, 10, 2, 14, P.white[4]);
      brush(-1, 9, 14, 3, P.white[4]);
      dots(brush, [[1, 10], [4, 11], [8, 10], [11, 11], [5, 15], [4, 19]], OUTLINE);
      brush(7, 13, 4, 1, P.gold[3]);
      brush(8, 14, 2, 2, P.gold[4]);
      brush(11, 12, 3, 3, P.red[2]);
      brush(15, 3, 1, 20, P.gold[2]);
      brush(14, 1, 3, 3, P.gold[3]);
      brush(14, 12, 3, 2, T.light[3]);
    },
  };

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

  // ---- the ten guests whom she sees
  const shellChest = (brush, x, y) => {
    brush(x, y, 15, 10, P.wood[2]);
    brush(x, y - 3, 15, 3, P.wood[3]);
    brush(x, y, 15, 1, P.wood[0]);
    [x + 2, x + 11].forEach((band) => brush(band, y - 3, 2, 13, P.stone[3]));
    brush(x + 6, y - 1, 3, 4, P.gold[3]);
    brush(x + 7, y + 1, 1, 1, OUTLINE);
    dots(brush, [[x + 4, y + 7], [x + 9, y - 2], [x + 13, y + 5]], P.white[4]);
    dots(brush, [[x + 1, y + 8], [x + 14, y - 2]], P.teal[3]);
  };
  LATE_LOOKS['seen-chest'] = {
    hair: 'grey', style: 'bun', top: 'blue', legs: 'blue', skirt: true, raised: 'right',
    back: (brush) => { // the net on her back
      brush(-5, 9, 6, 12, P.teal[1]);
      [10, 13, 16, 19].forEach((y) => brush(-5, y, 6, 1, P.teal[3]));
      [-4, -1].forEach((x) => brush(x, 9, 1, 12, P.teal[3]));
    },
    front: (brush) => {
      armOut(brush, P.blue);
      shellChest(brush, 13, 14);
    },
  };

  LATE_LOOKS['seen-brother'] = {
    hair: 'brown', style: 'long', top: 'dirt', legs: 'dirt', raised: 'right',
    front: (brush) => {
      brush(2, 14, 3, 3, P.green[2]);
      brush(7, 17, 2, 2, P.plaster[2]);
      barefoot(brush);
      armOut(brush, P.dirt);
      paint(brush, ['....ww.', '...wwww', 'w..ww.w', 'wwwww..', 'wwwww..', 'w...w..', 'rrrrrrr'], { w: P.wood[4], r: P.red[2] }, 14, 5); // a toy from the time when they were small
    },
  };

  LATE_LOOKS['seen-well'] = {
    hair: 'orange', style: 'braids', top: 'teal', legs: 'teal', skirt: true, raised: 'right', apron: true,
    front: (brush) => {
      armOut(brush, P.teal);
      brush(14, 9, 1, 5, P.stone[2]);
      brush(23, 9, 1, 5, P.stone[2]);
      brush(15, 8, 8, 1, P.stone[2]);
      brush(14, 13, 10, 9, P.wood[3]);
      brush(20, 13, 4, 9, P.wood[2]);
      [15, 20].forEach((y) => brush(14, y, 10, 1, P.stone[3]));
      brush(15, 12, 8, 1, P.blue[4]);
      dots(brush, [[17, 12], [20, 12]], P.orange[2]);
    },
  };

  LATE_LOOKS['seen-gate'] = {
    hair: 'black', beard: 'black', top: 'stone', legs: 'black', hat: 'guestHood', raised: 'right',
    front: (brush) => {
      longCoat(brush, P.stone);
      armOut(brush, P.stone);
      brush(15, -5, 2, 29, P.wood[2]);
      brush(15, -5, 9, 2, P.wood[2]);
      brush(20, -3, 3, 2, P.stone[1]);
      brush(18, -1, 7, 9, P.black[1]);
      brush(19, 1, 5, 6, P.gold[4]);
      brush(20, 3, 3, 3, P.orange[3]);
      brush(14, 12, 3, 2, T.light[3]);
    },
  };

  const whiteHorse = (brush) => {
    const coat = P.white;
    brush(-14, 9, 13, 7, coat[3]);
    brush(-14, 9, 13, 2, coat[4]);
    [-14, -11, -5, -3].forEach((x, index) => brush(x, 16, 2, 8, coat[index % 2 ? 3 : 1]));
    brush(-15, 9, 1, 9, coat[1]);
    brush(-4, 1, 4, 10, coat[3]);
    brush(-4, 0, 8, 5, coat[4]);
    brush(2, 2, 2, 3, coat[2]);
    brush(-4, -2, 2, 2, coat[3]);
    brush(0, 1, 1, 2, OUTLINE);
    brush(-6, 0, 2, 9, coat[1]);
    brush(-12, 6, 6, 4, P.gold[3]);
    brush(-12, 9, 6, 2, P.gold[2]);
    brush(-13, 5, 2, 3, P.gold[4]);
    brush(-9, 11, 1, 4, P.wood[2]);
  };
  LATE_LOOKS['seen-horse'] = {
    hair: 'gold', style: 'ponytail', top: 'green', legs: 'brown',
    front: (brush) => {
      brush(2, 18, 8, 1, P.gold[2]);
      whiteHorse((x, y, wide, tall, color) => brush(x + 24, y, wide, tall, color));
    },
  };

  const ironBall = (brush) => {
    [[13, 20], [15, 21], [17, 20]].forEach(([x, y]) => brush(x, y, 2, 1, P.stone[4]));
    brush(19, 17, 7, 7, P.black[1]);
    brush(20, 16, 5, 1, P.black[1]);
    brush(20, 18, 2, 2, P.black[3]);
  };
  LATE_LOOKS['seen-prisoner'] = {
    hair: 'black', beard: 'black', top: 'plaster', legs: 'plaster', raised: 'right',
    front: (brush) => {
      [11, 14, 17].forEach((y) => brush(2, y, 8, 1, P.stone[2]));
      armOut(brush, P.plaster);
      brush(13, 11, 1, 4, P.stone[1]);
      [[14, 15], [13, 17], [12, 19]].forEach(([x, y]) => brush(x, y, 2, 1, P.stone[4]));
      brush(8, 20, 5, 2, P.stone[2]);
      ironBall(brush);
    },
  };

  // Two ladies with a golden cup, and only two small things tell them apart: the stone on the cup of the real envoy is red and
  // her crown has three points. The stone of the false one is green, and her crown has two points.
  const ladyWithCup = ({ hat, stone }) => ({
    hair: 'white', style: 'long', top: 'blue', legs: 'blue', skirt: true, hat, raised: 'right',
    front: (brush) => {
      brush(1, 9, 10, 2, P.white[4]);
      brush(5, 11, 1, 12, P.white[4]);
      armOut(brush, P.blue);
      brush(15, 4, 9, 6, P.gold[3]);
      brush(15, 4, 3, 6, P.gold[4]);
      brush(16, 10, 7, 1, P.gold[2]);
      brush(18, 11, 3, 3, P.gold[2]);
      brush(16, 14, 7, 1, P.gold[3]);
      brush(16, 4, 7, 1, P.purple[2]);
      brush(19, 7, 2, 2, stone);
    },
  });
  LATE_LOOKS['seen-cup'] = ladyWithCup({ hat: 'guestSmallCrown', stone: P.red[3] });
  LATE_LOOKS['seen-cup-false'] = ladyWithCup({ hat: 'guestCrownOfTwo', stone: P.green[2] });

  LATE_LOOKS['seen-oak'] = {
    hair: 'brown', beard: 'brown', top: 'green', legs: 'brown', hat: 'guestForester', raised: 'right',
    front: (brush) => {
      brush(2, 17, 8, 1, P.wood[1]);
      armOut(brush, P.green);
      brush(15, 1, 2, 21, P.wood[3]);
      brush(17, 1, 5, 7, P.stone[4]);
      brush(20, 0, 3, 9, P.stone[4]);
      brush(22, 0, 1, 9, P.white[4]);
      brush(14, 12, 3, 2, T.light[3]);
      paint(brush, ['.gg.', 'gggg', '.gg.', '.oo.', '.o..'], { g: P.leaf[2], o: P.dirt[3] }, 5, 11); // oak leaves on his coat
    },
  };

  LATE_LOOKS['seen-field'] = {
    hair: 'gold', style: 'braids', top: 'white', legs: 'red', skirt: true, hat: 'guestScarf', raised: 'right',
    front: (brush) => {
      brush(3, 14, 6, 1, P.red[2]);
      armOut(brush, P.white);
      brush(16, -7, 2, 31, P.wood[3]);
      brush(18, -8, 6, 2, P.stone[4]);
      brush(22, -7, 5, 2, P.stone[4]);
      brush(25, -5, 3, 2, P.stone[3]);
      brush(27, -3, 1, 3, P.stone[3]);
      brush(14, 12, 4, 2, T.light[3]);
      brush(7, 11, 1, 7, P.gold[2]);
      brush(6, 9, 3, 4, P.gold[3]);
    },
  };

  const loaf = (brush, x, y) => {
    brush(x, y, 6, 3, P.orange[3]);
    brush(x + 1, y - 1, 4, 1, P.orange[4]);
    brush(x, y + 2, 6, 1, P.orange[2]);
  };
  const LOAVES = [[13, 8], [20, 8], [17, 5]];
  const breadCart = (brush) => {
    LOAVES.forEach(([x, y]) => loaf(brush, x, y));
    brush(12, 11, 16, 7, P.wood[3]);
    brush(12, 11, 16, 1, P.wood[4]);
    brush(12, 17, 16, 1, P.wood[1]);
    brush(13, 18, 2, 5, P.wood[2]);
    brush(21, 18, 6, 6, P.wood[1]);
    brush(23, 20, 2, 2, P.gold[3]);
  };
  const BAKER = { build: 'round', hair: 'orange', top: 'white', legs: 'stone', hat: 'guestBaker', raised: 'right', apron: true };
  LATE_LOOKS['seen-bread'] = {
    ...BAKER,
    front: (brush) => {
      armOut(brush, P.white);
      breadCart(brush);
    },
  };
  // The false one gives mouldy bread. Only two small things tell: a green spot on one loaf, and the blue band of his hat.
  LATE_LOOKS['seen-bread-false'] = {
    ...BAKER, capColor: 'blue',
    front: (brush) => {
      armOut(brush, P.white);
      breadCart(brush);
      brush(22, 8, 2, 2, P.green[2]);
    },
  };

  const GUEST_LOOKS = ['noble', 'cellar', 'ant-king', 'seer'];
  const isOfThisFile = (name) => GUEST_LOOKS.includes(name) || name.startsWith('seen-');
  Object.entries(LATE_LOOKS).filter(([name]) => isOfThisFile(name)).forEach(([name, look]) => { look.id = `late-${name}`; });
  Object.assign(LATE_TOOLS, { ant, shellChest, whiteHorse, loaf });
}
