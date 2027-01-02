// Whom Al Liance brings: nine people from nine countries, each with a thing from home. He stands behind them, with the flag of
// the whole world. The first time he comes alone. The same grid as in mission-looks.js: x 0-11 is the body, y 0 the top of the head, y 24 the floor.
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

  // ---- Kenji the samurai: a straw hat, dark wide trousers and a sword at his side
  const HAT_ROWS = [[5, 2], [4, 5], [2, 8], [1, 11], [-1, 14], [-3, 18], [-4, 20]]; // from the top: left end and width
  const STRAW = ['#a8783c', '#c99a52', '#e6c27c', '#f7dfa6'];
  const strawHat = (brush) => {
    HAT_ROWS.forEach(([left, wide], row) => {
      const lit = Math.ceil(wide * 0.35);
      const dark = Math.ceil(wide * 0.3);
      brush(left, row - 5, wide, 1, STRAW[2]);
      brush(left, row - 5, lit, 1, STRAW[3]);
      brush(left + wide - dark, row - 5, dark, 1, STRAW[1]);
    });
    brush(-3, 2, 18, 1, STRAW[0]);
  };
  const wideTrousers = (brush, pose) => {
    const isApart = pose.legs === 'stride' || pose.legs === 'reach';
    const [backFoot, frontFoot] = isApart ? [1, 9] : [2, 7];
    [backFoot, frontFoot].forEach((x) => brush(x, 23, 3, 1, STRAW[0]));
    brush(1, 17, 10, 6, P.black[3]);
    brush(isApart ? -1 : 0, 20, isApart ? 14 : 12, 3, P.black[3]);
    [3, 6, 9].forEach((x) => brush(x, 18, 1, 5, P.black[1]));
    brush(1, 17, 1, 5, P.black[4]);
  };
  // The scabbard sticks out behind him, the grip in front.
  const swordAtSide = (brush) => {
    for (let i = 0; i < 13; i += 1) brush(i - 6, 19 - Math.round(i * 0.35), 1, 2, i === 0 ? P.gold[2] : P.black[2]);
    brush(7, 13, 1, 4, P.gold[3]);
    for (let i = 0; i < 5; i += 1) brush(8 + i, 14 - Math.round(i * 0.35), 1, 2, i % 2 === 1 ? P.red[3] : P.white[3]);
  };
  const samurai = (brush, pose) => {
    const skin = T.light;
    wideTrousers(brush, pose);
    chest(brush, P.blue, skin, { right: 'none', long: 8 });
    [[4, 10], [5, 11], [6, 12], [8, 10], [7, 11]].forEach(([x, y]) => brush(x, y, 1, 2, P.white[4]));
    brush(1, 16, 10, 2, P.red[2]);
    headOf(brush, pose, { skin });
    brush(1, 1, 2, 6, P.black[2]);
    brush(2, 7, 2, 2, P.black[2]);
    strawHat(brush);
    swordAtSide(brush);
    brush(8, 12, 3, 3, P.blue[2]);
    brush(8, 15, 3, 1, P.blue[1]);
    brush(10, 14, 2, 2, skin[3]);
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

  // ---- Signor Bellini: a cape, a hat with three corners, and half of a golden face. The other half is in his hand
  const maskMaker = (brush, pose) => {
    const skin = T.light;
    legsOf(brush, pose, P.black, P.gold);
    chest(brush, P.red, skin);
    [12, 14, 16].forEach((y) => dots(brush, [[6, y]], P.gold[3]));
    brush(-1, 10, 4, 12, P.purple[2]); // the cape
    brush(-1, 10, 1, 12, P.purple[3]);
    brush(9, 16, 3, 6, P.purple[1]);
    brush(3, 9, 6, 2, P.white[4]); // the collar
    headOf(brush, pose, { skin });
    shortHair(brush, P.brown);
    brush(3, 3, 9, 3, P.gold[3]); // his half mask
    brush(3, 3, 9, 1, P.gold[4]);
    if (!pose.eyesClosed) { brush(6, 4, 1, 2, OUTLINE); brush(9, 4, 1, 2, OUTLINE); }
    brush(-1, -2, 14, 2, P.black[3]);
    brush(2, -5, 8, 3, P.black[3]);
    brush(-1, -3, 2, 1, P.black[3]);
    brush(11, -3, 2, 1, P.black[3]);
    brush(-1, -2, 14, 1, P.gold[3]);
    brush(8, -8, 2, 5, P.white[4]);
    brush(9, -9, 2, 3, P.white[3]);
    brush(15, 8, 1, 8, P.wood[3]); // a mask on a stick
    brush(13, 2, 6, 6, P.white[4]);
    brush(14, 8, 4, 1, P.white[4]);
    dots(brush, [[14, 4], [17, 4]], OUTLINE);
    brush(15, 6, 3, 1, P.red[3]);
    brush(13, 1, 6, 1, P.teal[3]);
  };

  // ---- Rosa: flowers in her hair, and a guitar
  const singer = (brush, pose) => {
    const skin = T.tan;
    const { black, pink, gold, white, red, orange, leaf, wood, blue } = P;
    shoesUnder(brush, pose, P.brown);
    chest(brush, white, skin);
    brush(2, 10, 8, 2, white[4]);
    dots(brush, [[3, 12], [5, 12], [7, 12], [9, 12]], red[3]);
    [[17, 1, 10, pink[3]], [18, 1, 10, pink[3]], [19, 0, 12, gold[3]], [20, 0, 12, pink[3]], [21, 0, 12, pink[3]], [22, -1, 14, blue[3]]].forEach(([y, x, wide, color]) => brush(x, y, wide, 1, color));
    headOf(brush, pose, { skin, lips: red[2] });
    brush(1, -1, 10, 3, black[2]);
    brush(0, 1, 3, 5, black[2]);
    [[0, 6], [0, 9], [0, 12]].forEach(([x, y]) => { brush(x, y, 2, 3, black[3]); brush(x, y + 2, 2, 1, black[1]); }); // a long plait
    brush(0, 15, 2, 1, red[3]);
    [[0, -3, red], [3, -4, orange], [6, -4, pink], [9, -3, red]].forEach(([x, y, ramp]) => { brush(x, y, 3, 3, ramp[3]); dots(brush, [[x + 1, y + 1]], gold[4]); });
    [[2, -1], [6, -1], [9, 0]].forEach(([x, y]) => brush(x, y, 2, 1, leaf[3]));
    brush(9, 14, 6, 6, wood[3]); // the guitar
    brush(12, 12, 5, 5, wood[3]);
    brush(9, 14, 1, 5, wood[4]);
    brush(12, 15, 2, 2, black[1]);
    [[16, 11], [17, 10], [18, 9], [19, 8]].forEach(([x, y]) => brush(x, y, 2, 2, wood[1]));
    brush(20, 6, 3, 3, wood[2]);
    brush(15, 13, 2, 2, skin[3]);
  };

  // ---- Prince Kofi: a cloth in all colours, and a drum that is still a small one
  const drummer = (brush, pose) => {
    const skin = T.dark;
    legsOf(brush, pose, P.black, P.gold);
    chest(brush, P.gold, skin, { sleeve: skin });
    for (let y = 10; y < 22; y += 1) { // the cloth has its own small pattern
      for (let x = 1; x < 11; x += 1) {
        const field = (Math.floor(x / 2) + Math.floor((y - 10) / 2)) % 4;
        const color = [P.gold[3], P.green[2], P.gold[3], P.red[3]][field];
        const isShoulder = y < 13 && x > 7;
        if (!isShoulder) brush(x, y, 1, 1, color);
      }
    }
    brush(8, 10, 3, 3, skin[2]);
    brush(8, 13, 5, 2, skin[3]);
    headOf(brush, pose, { skin });
    brush(1, -1, 10, 2, P.black[2]);
    brush(1, 1, 2, 3, P.black[2]);
    brush(1, -4, 10, 3, P.gold[3]);
    brush(1, -4, 10, 1, P.gold[4]);
    [2, 5, 8].forEach((x) => brush(x, -3, 2, 1, P.red[3]));
    brush(1, -1, 10, 1, P.gold[2]);
    brush(13, 11, 9, 2, P.plaster[4]); // the drum
    brush(13, 13, 9, 5, P.wood[3]);
    brush(14, 18, 7, 2, P.wood[2]);
    brush(15, 20, 5, 2, P.wood[2]);
    brush(14, 22, 7, 2, P.wood[3]);
    [14, 17, 20].forEach((x) => { brush(x, 13, 1, 4, P.red[3]); dots(brush, [[x + 1, 14], [x + 1, 16]], P.gold[3]); });
    brush(20, 13, 2, 5, P.wood[1]);
    brush(13, 10, 3, 2, skin[3]);
  };

  // ---- Aino and her reindeer
  const reindeer = (brush, pose) => {
    const isApart = pose.legs === 'stride' || pose.legs === 'reach';
    const { brown, plaster, wood, red, gold } = P;
    [[14, 0], [17, 1], [20, 0], [23, 1]].forEach(([x, turn]) => {
      const move = isApart ? (turn ? 1 : -1) : 0;
      brush(x + move, 17, 2, 6, brown[turn ? 2 : 3]);
      brush(x + move, 23, 2, 1, P.black[2]);
    });
    brush(13, 11, 12, 6, brown[3]);
    brush(14, 10, 10, 1, brown[4]);
    brush(13, 16, 12, 1, plaster[3]);
    brush(20, 5, 5, 8, brown[3]);
    brush(20, 8, 5, 4, plaster[4]); // the white collar of winter
    brush(20, 1, 6, 5, brown[3]);
    brush(24, 3, 2, 3, brown[4]);
    brush(26, 3, 1, 2, red[3]);
    brush(18, 2, 2, 2, brown[2]);
    if (!pose.eyesClosed) dots(brush, [[24, 2]], OUTLINE);
    [[20, -5], [24, -5]].forEach(([x, y]) => { brush(x, y, 1, 6, wood[3]); brush(x - 2, y + 1, 2, 1, wood[3]); brush(x - 2, y - 1, 1, 2, wood[3]); brush(x + 1, y + 3, 2, 1, wood[3]); });
    brush(14, 9, 6, 5, red[2]);
    brush(14, 11, 6, 1, gold[3]);
  };
  const northerner = (brush, pose) => {
    const skin = T.light;
    legsOf(brush, pose, P.dirt, P.brown);
    chest(brush, P.blue, skin);
    brush(1, 17, 10, 4, P.blue[3]);
    brush(8, 17, 3, 4, P.blue[2]);
    [[1, 10], [1, 19]].forEach(([x, y]) => { brush(x, y, 10, 1, P.red[3]); brush(x, y + 1, 10, 1, P.gold[3]); });
    brush(2, 16, 8, 1, P.dirt[3]);
    headOf(brush, pose, { skin });
    brush(0, 1, 3, 11, P.gold[3]); // yellow plaits
    brush(10, 2, 2, 9, P.gold[2]);
    [[0, 9], [10, 8]].forEach(([x, y]) => brush(x, y, 2, 1, P.red[3]));
    brush(0, -2, 12, 4, P.red[3]);
    brush(1, -4, 10, 2, P.red[3]);
    brush(4, -7, 4, 3, P.white[4]);
    brush(0, 0, 12, 2, P.white[4]);
    dots(brush, [[2, -2], [5, -2], [8, -2], [10, -2]], P.gold[4]);
    brush(0, 2, 2, 4, P.red[2]); // the flaps over the ears
  };
  const withReindeer = (brush, pose) => {
    inFront(brush, (front) => northerner(front, pose), (behind) => reindeer(behind, pose));
  };

  // ---- Al Liance behind them
  const FEATHERS = [[2, -7, P.red], [4, -6, P.gold], [6, -7, P.blue], [8, -6, P.pink]];
  // The flag waves (pose.wave): the cloth has three pieces, and a piece that waves is one square lower. The one at the pole stands
  // still, the globe stays in one piece, and the free end goes ahead.
  const WAVES = { begins: { globe: 0, end: 1 }, both: { globe: 1, end: 1 }, ends: { globe: 1, end: 0 } };
  const FLAT_FLAG = { globe: 0, end: 0 };
  const flagCloth = (brush, left, wide, lower) => {
    brush(left, -18 + lower, wide, 9, P.blue[3]);
    brush(left, -10 + lower, wide, 1, P.blue[2]);
  };
  const worldFlag = (brush, pose) => {
    const { globe, end } = WAVES[pose.wave] ?? FLAT_FLAG;
    const globeBrush = (x, y, width, height, color) => brush(x, y + globe, width, height, color);
    brush(-3, -18, 1, 42, P.wood[3]);
    flagCloth(brush, -2, 3, 0);
    flagCloth(brush, 1, 7, globe);
    flagCloth(brush, 8, 3, end);
    globeBrush(2, -17, 5, 7, P.white[4]);
    globeBrush(1, -16, 7, 5, P.white[4]);
    dots(globeBrush, [[2, -15], [3, -15], [3, -14], [4, -15], [6, -14], [6, -13], [5, -13], [2, -13], [3, -12], [6, -16]], P.green[2]);
  };
  const diplomat = (brush, pose) => {
    const skin = T.tan;
    worldFlag(brush, pose);
    legsOf(brush, pose, P.brown);
    chest(brush, P.green, skin);
    for (let step = 0; step < 7; step += 1) brush(2 + step, 10 + step, 3, 1, P.gold[3]);
    headOf(brush, pose, { skin });
    shortHair(brush, P.black);
    FEATHERS.forEach(([x, y, ramp]) => brush(x, y, 2, 6, ramp[3]));
    brush(1, -2, 10, 2, P.green[3]);
    brush(-3, 12, 2, 3, skin[3]);
  };

  TODAYS_LOOKS['al-liance'] = figure(diplomat);
  TODAYS_LOOKS['al-liance'].id = 'today-al-liance';

  const WITH_ANIMALS = ['llama-trader', 'northerner']; // they need more room
  const PEOPLE = {
    'desert-queen': desertQueen, 'tea-master': samurai, highlander, 'llama-trader': withLlama, hussar, 'mask-maker': maskMaker, singer, drummer, northerner: withReindeer,
  };
  Object.entries(PEOPLE).forEach(([name, draw]) => {
    const together = `al-liance ${name}`;
    TODAYS_LOOKS[together] = figure((brush, pose) => {
      const drawEnvoy = (front) => draw(movedBrush(front, WITH_ANIMALS.includes(name) ? 2 : PLACE_OF_ENVOY), pose);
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
