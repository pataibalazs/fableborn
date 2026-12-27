// Whom Al Liance brings: five people from five countries, each with a thing from home. He stands behind them, with the flag of
// the whole world. The same grid as in mission-looks.js: x 0-11 is the body, y 0 the top of the head, y 24 the floor.
{
  const P = PALETTE;
  const T = SKIN_TONES;
  const { dots, paint, headOf, figure, chest, shortHair, fullBeard } = LOOK_TOOLS;
  const PLACE_OF_AL = -12;
  const PLACE_OF_ENVOY = 5;

  const movedBrush = (brush, moveX) => (x, y, width, height, color) => brush(x + moveX, y, width, height, color);
  const legsOf = (brush, pose, ramp, shoe = P.black) => {
    const rows = TROUSER_ROWS[pose.legs];
    paint(brush, rows, { P: ramp[3], p: ramp[2], K: shoe[1], k: shoe[0] }, 0, 24 - rows.length);
  };
  // Under a long dress only the tips of the shoes are seen, one after the other.
  const shoesUnder = (brush, pose, shoe) => {
    const isOneAhead = pose.legs === 'stride' || pose.legs === 'reach';
    brush(isOneAhead ? 2 : 3, 23, 3, 1, shoe[1]);
    brush(isOneAhead ? 8 : 7, 23, 3, 1, shoe[0]);
  };
  const squaresOf = (draw) => {
    const squares = [];
    draw((x, y, width, height, color) => {
      for (let row = 0; row < height; row += 1) for (let column = 0; column < width; column += 1) squares.push([x + column, y + row, color]);
    });
    return squares;
  };
  // Two drawings, one before the other, with a dark line where the first covers the second, so that they do not melt together.
  const inFront = (brush, drawFront, drawBehind) => {
    const front = squaresOf(drawFront);
    const behind = squaresOf(drawBehind);
    const edge = new Set(front.flatMap(([x, y]) => [`${x - 1},${y}`, `${x + 1},${y}`, `${x},${y - 1}`, `${x},${y + 1}`]));
    behind.forEach(([x, y, color]) => brush(x, y, 1, 1, edge.has(`${x},${y}`) ? OUTLINE : color));
    front.forEach(([x, y, color]) => brush(x, y, 1, 1, color));
  };

  // ---- Queen Semira: a bowl of spices, and gold where other people have buttons
  const desertQueen = (brush, pose) => {
    const skin = T.brown;
    const hair = P.black;
    shoesUnder(brush, pose, P.gold);
    chest(brush, P.white, skin, { sleeve: skin });
    for (let y = 17; y < 23; y += 1) {
      const wide = Math.floor((y - 16) / 3);
      brush(2 - wide, y, 8 + wide * 2, 1, P.white[3]);
      brush(8, y, 2 + wide, 1, P.white[2]);
    }
    brush(5, 17, 2, 6, P.gold[3]);
    brush(2, 16, 8, 1, P.gold[3]);
    brush(1, 9, 10, 3, P.gold[3]);
    dots(brush, [[2, 10], [4, 11], [6, 11], [8, 11], [9, 10]], P.blue[3]);
    headOf(brush, pose, { skin, lips: P.red[2] });
    brush(1, -2, 10, 3, hair[2]);
    brush(0, 0, 3, 10, hair[2]);
    brush(10, 1, 2, 9, hair[1]);
    brush(2, -2, 5, 1, hair[3]);
    brush(1, 1, 10, 1, P.gold[3]);
    brush(6, -1, 2, 3, P.gold[4]);
    dots(brush, [[7, 0]], P.red[3]);
    brush(13, 11, 6, 1, P.orange[3]);
    brush(14, 10, 4, 1, P.orange[4]);
    brush(12, 12, 8, 1, P.gold[4]);
    brush(13, 13, 6, 2, P.gold[2]);
  };

  // ---- Master Kenji: tea for everybody who is quiet
  const teaMaster = (brush, pose) => {
    const skin = T.light;
    shoesUnder(brush, pose, P.wood);
    chest(brush, P.teal, skin);
    brush(1, 17, 10, 6, P.black[3]);
    brush(0, 19, 12, 4, P.black[3]);
    [3, 6, 9].forEach((x) => brush(x, 17, 1, 6, P.black[1]));
    brush(2, 16, 8, 1, P.plaster[3]);
    [[4, 10], [5, 11], [6, 12], [8, 10], [7, 11]].forEach(([x, y]) => brush(x, y, 1, 2, P.white[4]));
    brush(9, 13, 4, 4, P.teal[2]);
    headOf(brush, pose, { skin });
    shortHair(brush, P.grey);
    brush(4, -5, 4, 3, P.grey[3]);
    brush(5, -3, 2, 1, P.red[3]);
    brush(5, 7, 4, 1, P.grey[4]);
    brush(5, 8, 3, 6, P.grey[4]); // a thin beard
    brush(7, 9, 1, 5, P.grey[3]);
    brush(14, 12, 6, 4, P.leaf[3]);
    brush(14, 12, 6, 1, P.leaf[4]);
    brush(20, 13, 2, 1, P.leaf[3]);
    brush(16, 11, 2, 1, P.wood[3]);
    dots(brush, [[21, 10], [20, 8], [21, 6]], P.white[3]); // it is still hot
  };

  // ---- Angus: a skirt that is none, and a bagpipe
  const highlander = (brush, pose) => {
    const skin = T.light;
    const isApart = pose.legs === 'stride' || pose.legs === 'reach';
    [[isApart ? 1 : 3, 3], [isApart ? 9 : 7, 2]].forEach(([x, tone]) => {
      brush(x, 18, 2, 2, skin[tone]);
      brush(x, 20, 2, 3, P.white[tone]);
      brush(x, 20, 2, 1, P.red[3]);
      brush(x, 23, 3, 1, P.black[1]);
    });
    chest(brush, P.white, skin, { long: 5 });
    brush(1, 14, 10, 4, P.red[2]);
    brush(1, 15, 10, 1, P.green[2]);
    [3, 6, 9].forEach((x) => brush(x, 14, 1, 4, P.green[2]));
    brush(1, 14, 10, 1, P.wood[1]);
    brush(5, 15, 3, 3, P.plaster[3]); // the purse
    for (let step = 0; step < 5; step += 1) brush(2 + step, 10 + step, 2, 1, P.red[2]);
    headOf(brush, pose, { skin, nose: true });
    shortHair(brush, P.orange);
    fullBeard(brush, pose, P.orange, 3);
    brush(0, -3, 12, 3, P.green[1]);
    brush(1, -4, 9, 1, P.green[2]);
    brush(4, -6, 3, 2, P.red[3]);
    brush(12, 9, 8, 6, P.purple[2]);
    brush(13, 8, 6, 1, P.purple[3]);
    [[12, 0, 9], [15, -2, 10], [18, 1, 7]].forEach(([x, y, high]) => { brush(x, y, 1, high, P.wood[3]); brush(x - 1, y, 3, 1, P.white[4]); });
    brush(17, 15, 1, 5, P.wood[3]);
  };

  // ---- Illari and her llama Pablo
  const llama = (brush, pose) => {
    const isApart = pose.legs === 'stride' || pose.legs === 'reach';
    const fur = P.plaster;
    [[14, 0], [17, 1], [20, 0], [23, 1]].forEach(([x, turn]) => {
      const move = isApart ? (turn ? 1 : -1) : 0;
      brush(x + move, 17, 2, 6, fur[turn ? 2 : 3]);
      brush(x + move, 23, 2, 1, P.black[2]);
    });
    brush(13, 11, 12, 7, fur[3]);
    brush(14, 10, 10, 1, fur[4]);
    brush(13, 16, 12, 2, fur[2]);
    brush(21, 2, 4, 10, fur[3]);
    brush(24, 3, 1, 9, fur[2]);
    brush(20, 0, 5, 4, fur[4]);
    brush(24, 1, 3, 3, fur[3]);
    brush(20, -3, 1, 3, fur[3]);
    brush(23, -3, 1, 3, fur[3]);
    if (!pose.eyesClosed) dots(brush, [[23, 1]], OUTLINE);
    dots(brush, [[26, 2]], P.brown[2]);
    brush(14, 9, 6, 5, P.red[3]);
    brush(14, 10, 6, 1, P.gold[3]);
    brush(14, 12, 6, 1, P.blue[3]);
    brush(21, 6, 4, 1, P.pink[3]);
  };
  const llamaTrader = (brush, pose) => {
    const skin = T.tan;
    legsOf(brush, pose, P.blue, P.brown);
    chest(brush, P.red, skin);
    brush(0, 10, 12, 8, P.red[2]);
    [[11, P.gold[3]], [13, P.teal[3]], [15, P.pink[3]], [17, P.gold[3]]].forEach(([y, color]) => brush(0, y, 12, 1, color));
    brush(10, 13, 3, 2, skin[3]);
    headOf(brush, pose, { skin });
    brush(1, -1, 10, 2, P.black[2]);
    [[0, 3], [10, 2]].forEach(([x, tone]) => { brush(x, 1, 2, 9, P.black[tone]); brush(x, 9, 2, 1, P.pink[3]); });
    brush(-1, -2, 14, 1, P.brown[2]);
    brush(2, -5, 8, 3, P.brown[3]);
    brush(2, -3, 8, 1, P.gold[3]);
  };
  const withLlama = (brush, pose) => {
    inFront(brush, (front) => llamaTrader(front, pose), (behind) => llama(behind, pose));
  };

  // ---- Captain Bence: a moustache with a man behind it
  const hussar = (brush, pose) => {
    const skin = T.light;
    brush(-2, 12, 3, 9, P.stone[2]); // the sabre
    brush(-3, 19, 2, 4, P.stone[3]);
    legsOf(brush, pose, P.blue, P.black);
    chest(brush, P.red, skin);
    [11, 13, 15].forEach((y) => brush(3, y, 6, 1, P.gold[3]));
    brush(2, 17, 8, 1, P.gold[2]);
    brush(-1, 9, 4, 8, P.blue[2]); // the second coat only hangs on the shoulder
    brush(-1, 9, 4, 1, P.dirt[3]);
    brush(-1, 16, 4, 1, P.dirt[3]);
    headOf(brush, pose, { skin });
    shortHair(brush, P.brown);
    brush(4, 6, 7, 1, P.brown[1]);
    dots(brush, [[3, 5], [11, 5]], P.brown[1]);
    brush(2, -7, 8, 6, P.black[2]);
    brush(2, -7, 2, 6, P.black[3]);
    brush(2, -7, 8, 1, P.gold[3]);
    brush(2, -2, 9, 1, P.gold[2]);
    brush(5, -11, 2, 4, P.white[4]);
    dots(brush, [[5, -5], [6, -4], [5, -4], [6, -5]], P.gold[3]);
    brush(14, 9, 1, 13, P.green[2]); // paprika on a string
    [10, 12, 14, 16, 18, 20].forEach((y, index) => { brush(index % 2 ? 15 : 12, y, 2, 3, P.red[3]); dots(brush, [[index % 2 ? 16 : 13, y + 2]], P.red[2]); });
  };

  // ---- Al Liance behind them
  const FEATHERS = [[2, -7, P.red], [4, -6, P.gold], [6, -7, P.blue], [8, -6, P.pink]];
  const worldFlag = (brush) => {
    brush(-3, -18, 1, 42, P.wood[3]);
    brush(-2, -18, 13, 9, P.blue[3]);
    brush(-2, -10, 13, 1, P.blue[2]);
    brush(2, -17, 5, 7, P.white[4]);
    brush(1, -16, 7, 5, P.white[4]);
    dots(brush, [[2, -15], [3, -15], [3, -14], [4, -15], [6, -14], [6, -13], [5, -13], [2, -13], [3, -12], [6, -16]], P.green[2]);
  };
  const diplomat = (brush, pose) => {
    const skin = T.tan;
    worldFlag(brush);
    legsOf(brush, pose, P.brown);
    chest(brush, P.green, skin);
    for (let step = 0; step < 7; step += 1) brush(2 + step, 10 + step, 3, 1, P.gold[3]);
    headOf(brush, pose, { skin });
    shortHair(brush, P.black);
    FEATHERS.forEach(([x, y, ramp]) => brush(x, y, 2, 6, ramp[3]));
    brush(1, -2, 10, 2, P.green[3]);
    brush(-3, 12, 2, 3, skin[3]);
  };

  const ENVOYS = { 'desert-queen': desertQueen, 'tea-master': teaMaster, highlander, 'llama-trader': withLlama, hussar };
  Object.entries(ENVOYS).forEach(([name, draw]) => {
    const together = `al-liance ${name}`;
    TODAYS_LOOKS[together] = figure((brush, pose) => {
      const drawEnvoy = (front) => draw(movedBrush(front, name === 'llama-trader' ? 2 : PLACE_OF_ENVOY), pose);
      const drawDiplomat = (behind) => diplomat(movedBrush(behind, PLACE_OF_AL), pose);
      inFront(brush, drawEnvoy, drawDiplomat);
    });
    TODAYS_LOOKS[together].id = `today-${together}`.replace(' ', '-');
    PICTURE_LOOKS[together] = figure((brush, pose) => draw(brush, pose)); // alone, for the picture of the evening
    PICTURE_LOOKS[together].id = `picture-${together}`.replace(' ', '-');
  });
}

// The one who buys from Shady Sid at night. Only his nose knows who he is.
{
  const { figure } = LOOK_TOOLS;
  const { brown } = PALETTE;
  const { light } = SKIN_TONES;
  PICTURE_LOOKS['hooded-buyer'] = figure((brush) => {
    brush(1, 10, 10, 14, brown[2]);
    brush(0, 15, 12, 9, brown[2]);
    brush(1, 11, 2, 12, brown[3]);
    brush(9, 12, 2, 12, brown[1]);
    brush(5, 11, 1, 13, brown[1]);
    brush(9, 14, 5, 2, brown[3]);
    brush(14, 14, 2, 2, light[3]);
    brush(1, -2, 10, 12, brown[2]); // the hood
    brush(0, 1, 12, 9, brown[2]);
    brush(2, -3, 7, 1, brown[2]);
    brush(1, -1, 2, 9, brown[3]);
    brush(4, 1, 7, 8, OUTLINE);
    brush(5, 0, 5, 1, OUTLINE);
    brush(5, 3, 5, 5, light[2]);
    brush(5, 4, 1, 2, OUTLINE);
    brush(8, 4, 1, 2, OUTLINE);
  });
  PICTURE_LOOKS['hooded-buyer'].id = 'picture-hooded-buyer';
}
