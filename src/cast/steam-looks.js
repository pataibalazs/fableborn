// The sauna man and the bath man, five looks of each to choose from. The same grid as in mission-looks.js: x 0-11 is the body,
// y 0 the top of the head, y 24 the floor, everybody looks to the right.
const STEAM_LOOKS = { sauna: [], bath: [] };
{
  const P = PALETTE;
  const T = SKIN_TONES;
  const { dots, paint, headOf, figure, chest, shortHair } = LOOK_TOOLS;
  const STEAMED = ['#7a2430', '#b8433f', '#e2705a', '#f39a7c', '#fdc3a4']; // skin after an hour in the heat
  const CREAM = ['#8d7f86', '#b9aca6', '#dccfbf', '#f3ead9', '#fffaf0']; // felt and terry cloth

  const person = ({ skin = T.light, hair = P.brown, legless = false, cloth = skin, legsOf = skin, shoe = P.wood, arms, clothes, onHead, extra, behind, chin = 6, hairOf = shortHair, face = {} }) => figure((brush, pose, legs) => {
    behind?.(brush, skin);
    if (!legless) legs(legsOf, shoe);
    chest(brush, cloth, skin, arms);
    clothes?.(brush, skin);
    headOf(brush, pose, { skin, chin, ...face });
    hairOf(brush, hair);
    onHead?.(brush, pose, skin);
    extra?.(brush, skin, pose);
  });

  // ---- what more than one of them wears
  const towel = (ramp, stripe) => (brush) => {
    brush(1, 16, 10, 5, ramp[3]);
    brush(8, 16, 3, 5, ramp[2]);
    brush(1, 16, 10, 1, ramp[4]);
    brush(1, 19, 10, 1, stripe);
    brush(7, 17, 1, 2, ramp[1]); // where the two ends meet
    brush(8, 20, 3, 1, ramp[1]);
  };
  const cheeks = (brush) => { brush(3, 6, 2, 1, P.red[3]); brush(9, 6, 1, 1, P.red[3]); };
  const flatHair = (brush, ramp) => {
    brush(2, -1, 8, 2, ramp[3]);
    brush(1, 0, 2, 5, ramp[2]);
    brush(3, -1, 4, 1, ramp[4]);
    brush(9, 0, 1, 2, ramp[2]);
  };
  const noHair = () => {};
  const moustache = (brush, ramp) => { brush(4, 6, 6, 1, ramp[3]); brush(3, 7, 3, 1, ramp[3]); brush(8, 7, 3, 1, ramp[2]); };
  const puff = (brush, x, y, size) => {
    brush(x + 1, y, size - 2, size, P.white[3]);
    brush(x, y + 1, size, size - 2, P.white[3]);
    brush(x + 1, y + size - 1, size - 2, 1, P.white[2]);
  };

  // ---- the sauna man, 1: a felt hat, and the bucket with the ladle in it
  const feltHat = (brush) => {
    brush(4, -6, 4, 2, CREAM[3]);
    brush(3, -4, 6, 2, CREAM[3]);
    brush(2, -2, 8, 2, CREAM[3]);
    brush(7, -6, 1, 2, CREAM[2]); brush(8, -4, 1, 2, CREAM[2]); brush(9, -2, 1, 2, CREAM[2]);
    brush(4, -5, 1, 3, CREAM[4]);
    brush(0, 0, 12, 2, P.red[2]);
    brush(1, 0, 9, 1, P.red[3]);
  };
  const bucket = (brush) => {
    brush(18, 9, 2, 9, P.wood[4]); // the ladle
    brush(19, 9, 1, 9, P.wood[3]);
    brush(12, 14, 9, 1, P.wood[1]);
    brush(12, 15, 9, 8, P.wood[3]);
    brush(13, 15, 1, 8, P.wood[4]);
    brush(16, 15, 1, 8, P.wood[2]);
    brush(19, 15, 2, 8, P.wood[2]);
    brush(12, 17, 9, 1, P.stone[1]);
    brush(12, 21, 9, 1, P.stone[1]);
  };
  STEAM_LOOKS.sauna.push(person({ hair: P.brown, clothes: towel(CREAM, P.red[3]), onHead: feltHat, extra: (brush, skin) => {
    cheeks(brush);
    bucket(brush);
    brush(12, 13, 4, 2, skin[3]); // the hand on the rim
  } }));

  // ---- 2: red from the heat, with a bunch of birch twigs
  const birchTwigs = (brush) => {
    brush(17, 8, 2, 9, P.wood[3]);
    brush(18, 8, 1, 9, P.wood[1]);
    paint(brush, [
      '....L..l...L',
      '.l.lL.lLl.Ll',
      'Ll.Llglll.lL',
      'lLlglLlgLlll',
      '.lLlglLlglL.',
      'l.lLlgllLgl.',
      'Lll.lLglgll.',
      '.lgl.lglLl..',
      '..glglgl.l..',
      '...glglg....',
      '....ggg.....',
    ], { l: P.leaf[3], L: P.leaf[4], g: P.leaf[2] }, 12, -2);
  };
  STEAM_LOOKS.sauna.push(person({ skin: STEAMED, hair: P.gold, clothes: towel(P.blue, P.white[4]), hairOf: flatHair, extra: (brush, skin) => {
    birchTwigs(brush);
    brush(13, 13, 6, 2, skin[3]);
    brush(13, 15, 5, 1, skin[1]);
    dots(brush, [[3, 3], [9, 2]], P.blue[4]); // sweat
  } }));

  // ---- 3: he is the sauna: a barrel with a little window, a fire behind it and a chimney
  const saunaBarrel = (brush) => {
    brush(-3, 3, 3, 9, P.stone[1]); // the chimney
    brush(-3, 3, 1, 9, P.stone[2]);
    brush(-4, 2, 5, 1, P.stone[0]);
    puff(brush, -6, -4, 6);
    puff(brush, -9, -8, 5);
    brush(-2, 11, 16, 10, P.wood[3]);
    brush(-1, 10, 14, 12, P.wood[3]);
    [1, 5, 9].forEach((x) => brush(x, 10, 1, 12, P.wood[2]));
    brush(-1, 11, 1, 10, P.wood[4]);
    brush(11, 11, 3, 10, P.wood[2]);
    brush(-2, 12, 16, 1, P.stone[1]);
    brush(-2, 20, 16, 1, P.stone[1]);
    brush(4, 14, 6, 5, P.wood[0]);
    brush(5, 15, 4, 3, P.orange[3]);
    brush(6, 16, 2, 2, P.gold[4]);
  };
  STEAM_LOOKS.sauna.push(person({ hair: P.black, arms: { left: 'none', right: 'none' }, hairOf: flatHair, clothes: saunaBarrel, extra: (brush) => {
    cheeks(brush);
    moustache(brush, P.black);
  } }));

  // ---- 4: the whole sauna on his back
  const saunaOnBack = (brush) => {
    brush(-9, -6, 2, 5, P.stone[1]);
    puff(brush, -11, -12, 6);
    paint(brush, [
      '....wwwwww....',
      '..wwwWWWWwww..',
      '.wwWWWWWWWWww.',
      '.wWWsssssWWWw.',
      'wwWWsoooosWWww',
      'wWWWsoyyosWWWw',
      'wWWWsoyyosWWWw',
      'wWWWsooooWWWWw',
      'wwWWsssssWWWww',
      '.wWWWWWWWWWWw.',
      '.wwWWWWWWWWww.',
      '..wwwWWWWwww..',
      '....wwwwww....',
    ], { w: P.wood[2], W: P.wood[3], s: P.wood[0], o: P.orange[3], y: P.gold[4] }, -13, -2);
    brush(-7, 11, 9, 2, P.dirt[1]); // the shelf it stands on is tied to his back
    brush(0, 9, 2, 3, P.dirt[1]);
  };
  const straps = (brush) => { brush(3, 10, 1, 7, P.dirt[1]); brush(8, 10, 1, 7, P.dirt[1]); };
  STEAM_LOOKS.sauna.push(person({ hair: P.red, cloth: P.green, legsOf: P.dirt, shoe: P.black, behind: saunaOnBack, clothes: straps, hairOf: flatHair, extra: (brush, skin) => {
    cheeks(brush);
    brush(13, 5, 2, 19, P.wood[3]); // the walking stick
    brush(14, 5, 1, 19, P.wood[1]);
    brush(12, 13, 4, 2, skin[3]);
  } }));

  // ---- 5: a big white moustache, a thermometer as long as he is, and steam behind him
  const steamBehind = (brush) => {
    [[-8, 14, 10], [-6, 7, 9], [-8, 0, 9], [-5, -6, 9], [1, -9, 8], [6, -6, 7]].forEach(([x, y, size]) => puff(brush, x, y, size));
  };
  const thermometer = (brush) => {
    brush(13, -3, 7, 27, P.wood[3]);
    brush(13, -3, 1, 27, P.wood[4]);
    brush(19, -3, 1, 27, P.wood[2]);
    brush(15, -1, 3, 20, P.white[4]);
    brush(16, 3, 1, 16, P.red[2]);
    brush(15, 18, 3, 3, P.red[2]);
    dots(brush, [[15, 18]], P.red[3]);
    [1, 4, 7, 10].forEach((y) => brush(18, y, 1, 1, P.wood[0]));
  };
  STEAM_LOOKS.sauna.push(person({ skin: T.tan, behind: steamBehind, clothes: towel(P.red, P.white[4]), hairOf: noHair, extra: (brush, skin) => {
    brush(3, 0, 6, 1, skin[3]);
    brush(3, 1, 3, 1, skin[4]);
    brush(1, 3, 2, 4, P.white[2]);
    brush(4, 2, 3, 1, P.white[3]); brush(8, 2, 2, 1, P.white[3]);
    moustache(brush, P.white);
    brush(2, 7, 2, 3, P.white[3]); brush(9, 7, 2, 3, P.white[2]);
    thermometer(brush);
    brush(12, 13, 3, 2, skin[3]);
  } }));

  // ---- the bath man, 1: the bathing suit of his grandfather, and a ring with the head of a duck
  const stripedSuit = (brush, skin) => {
    for (let y = 10; y < 19; y += 2) brush(2, y, 8, 1, P.blue[2]);
    brush(5, 10, 2, 1, skin[3]);
    brush(2, 18, 8, 2, P.white[3]);
    brush(3, 20, 3, 1, P.blue[2]); brush(7, 20, 3, 1, P.blue[2]);
  };
  const duckRing = (brush) => {
    brush(-3, 15, 18, 4, P.gold[3]);
    brush(-2, 14, 3, 1, P.gold[3]);
    brush(-2, 19, 16, 1, P.gold[2]);
    brush(-2, 15, 9, 1, P.gold[4]);
    brush(-5, 13, 3, 3, P.gold[3]); // the tail
    brush(14, 8, 3, 9, P.gold[3]);
    brush(13, 6, 6, 5, P.gold[3]);
    brush(14, 5, 4, 1, P.gold[4]);
    brush(16, 7, 1, 2, OUTLINE);
    brush(19, 8, 3, 2, P.orange[2]);
  };
  STEAM_LOOKS.bath.push(person({ hair: P.black, cloth: P.white, clothes: stripedSuit, arms: { right: 'down', sleeve: T.light }, shoe: [T.light[1], T.light[2]], hairOf: flatHair, extra: (brush) => {
    duckRing(brush);
    moustache(brush, P.black);
    dots(brush, [[2, 6], [11, 6]], P.black[3]); // the ends of it turn up
  } }));

  // ---- 2: he never gets out of his bathtub
  const bathtub = (brush, skin) => {
    brush(-7, 22, 3, 2, P.gold[2]); brush(15, 22, 3, 2, P.gold[2]);
    brush(-8, 23, 3, 1, P.gold[3]); brush(16, 23, 3, 1, P.gold[3]);
    brush(-7, 15, 25, 5, P.white[3]);
    brush(-6, 20, 23, 1, P.white[2]);
    brush(-5, 21, 21, 1, P.white[2]);
    brush(-4, 22, 19, 1, P.white[1]);
    brush(14, 15, 4, 5, P.white[2]);
    brush(-8, 13, 27, 2, P.white[4]);
    brush(-8, 14, 27, 1, P.white[2]);
    [[-6, 10, 4], [-3, 9, 5], [9, 10, 4], [13, 10, 4]].forEach(([x, y, size]) => puff(brush, x, y, size)); // foam
    brush(-8, 4, 2, 9, P.gold[2]); // the tap
    brush(-8, 4, 5, 2, P.gold[3]);
    brush(-4, 5, 1, 3, P.gold[3]);
    brush(-9, 7, 1, 2, P.red[2]);
    brush(1, 13, 3, 2, skin[3]);
  };
  const longBrush = (brush, skin) => {
    brush(12, 3, 2, 10, P.wood[3]);
    brush(11, -1, 4, 5, P.wood[3]);
    brush(15, -1, 2, 5, P.white[2]);
    brush(10, 10, 4, 2, skin[3]);
  };
  STEAM_LOOKS.bath.push(person({ hair: P.brown, legless: true, arms: { left: 'none', right: 'none' }, hairOf: flatHair, extra: (brush, skin) => {
    longBrush(brush, skin);
    bathtub(brush, skin);
    brush(1, -2, 10, 2, P.white[3]); // foam on the hair
    brush(3, -4, 6, 2, P.white[3]);
    brush(4, -5, 3, 1, P.white[4]);
    brush(8, -1, 3, 1, P.white[2]);
  } }));

  // ---- 3: a robe, a shower cap and his duck
  const robe = (brush, skin) => {
    brush(1, 17, 10, 5, P.blue[4]);
    brush(8, 11, 3, 11, P.blue[3]);
    brush(1, 21, 10, 1, P.white[4]);
    paint(brush, ['wssw', 'wssw', '.ww.', '.ww.'], { w: P.white[4], s: skin[3] }, 4, 10);
    brush(6, 14, 1, 7, P.blue[2]);
    brush(1, 16, 10, 1, P.blue[2]);
    brush(4, 16, 2, 4, P.blue[2]); // the belt hangs down
  };
  const showerCap = (brush) => {
    brush(3, -3, 6, 1, P.pink[4]);
    brush(1, -2, 10, 1, P.pink[3]);
    brush(0, -1, 12, 3, P.pink[3]);
    brush(10, -1, 2, 3, P.pink[2]);
    dots(brush, [[3, -1], [6, -2], [5, 1], [8, 0], [1, 1]], P.white[4]);
    brush(1, 2, 10, 1, P.pink[4]);
  };
  const DUCK_ROWS = ['..yyy...', '..yyKoo.', '..yyyo..', 'y.yyy...', 'yyyyyyy.', 'yYYyyyy.', '.ggggg..'];
  const SQUEEZED_DUCK_ROWS = ['.........', '..yyyyoo.', '..yyyK...', '..yyyyoo.', 'yyyyyyyyy', 'yYYYyyyyy', '.ggggggg.']; // flat and wide, with an open beak
  const rubberDuck = (brush, x, y, isSqueezed) => {
    const rows = isSqueezed ? SQUEEZED_DUCK_ROWS : DUCK_ROWS;
    paint(brush, rows, { y: P.gold[3], Y: P.gold[4], g: P.gold[2], K: OUTLINE, o: P.orange[2] }, x, y);
  };
  STEAM_LOOKS.bath.push(person({ cloth: P.blue.map((color, index) => P.blue[Math.min(4, index + 1)]), clothes: robe, shoe: P.pink, hairOf: noHair, onHead: showerCap, extra: (brush, skin, pose) => {
    cheeks(brush);
    rubberDuck(brush, 12, 6, pose.isDuckSqueezed);
    brush(13, 13, 5, 2, skin[3]); // the open hand below the duck
  } }));

  // ---- 4: ready for the deep end
  const goggles = (brush, pose) => {
    brush(1, 3, 2, 2, P.black[1]); // the strap
    brush(3, 2, 5, 5, P.gold[3]);
    brush(7, 2, 4, 5, P.gold[2]);
    brush(4, 3, 3, 3, P.white[4]);
    brush(8, 3, 2, 3, P.white[4]);
    if (pose.eyesClosed) { brush(5, 5, 1, 1, P.blue[2]); brush(8, 5, 1, 1, P.blue[2]); }
    else { brush(5, 4, 1, 2, OUTLINE); brush(8, 4, 1, 2, OUTLINE); }
  };
  const snorkel = (brush) => {
    brush(-1, -6, 2, 14, P.orange[3]);
    brush(-1, -6, 1, 14, P.orange[2]);
    brush(-1, -6, 2, 2, P.red[2]);
    brush(0, 7, 5, 1, P.orange[3]);
  };
  const shorts = (brush) => {
    brush(2, 16, 8, 4, P.red[3]);
    brush(8, 16, 2, 4, P.red[2]);
    brush(3, 20, 3, 1, P.red[3]); brush(7, 20, 3, 1, P.red[2]);
    dots(brush, [[3, 17], [6, 18], [8, 17], [4, 19]], P.gold[4]);
  };
  const flippers = (brush) => {
    brush(1, 21, 5, 1, P.green[3]); brush(0, 22, 6, 2, P.green[3]);
    brush(8, 21, 4, 1, P.green[3]); brush(8, 22, 8, 2, P.green[3]);
    brush(3, 23, 3, 1, P.green[2]); brush(8, 23, 8, 1, P.green[2]);
  };
  STEAM_LOOKS.bath.push(person({ skin: T.tan, hair: P.black, clothes: shorts, arms: { right: 'down' }, hairOf: flatHair, onHead: goggles, extra: (brush) => {
    snorkel(brush);
    flippers(brush);
  } }));

  // ---- 5: a game of chess that began on Monday, in warm water
  const pool = (brush) => {
    brush(-6, 14, 32, 4, P.blue[3]);
    brush(-6, 14, 32, 1, P.blue[4]);
    [[-4, 16], [2, 17], [11, 17], [22, 16]].forEach(([x, y]) => brush(x, y, 3, 1, P.blue[4]));
    brush(-8, 17, 36, 2, P.plaster[3]);
    brush(-8, 17, 36, 1, P.plaster[4]);
    brush(-7, 19, 34, 5, P.plaster[2]);
    brush(23, 19, 4, 5, P.plaster[1]);
    for (let x = -5; x < 22; x += 6) brush(x, 20, 3, 3, P.blue[2]);
  };
  const chessBoard = (brush) => {
    brush(12, 13, 14, 3, P.wood[1]);
    for (let x = 12; x < 26; x += 2) brush(x, 13, 1, 2, P.plaster[3]);
    const pieces = [[13, 5, P.white[3]], [17, 2, P.white[3]], [21, 2, P.red[2]], [24, 5, P.red[2]]];
    pieces.forEach(([x, height, color]) => brush(x, 13 - height, 2, height, color));
  };
  STEAM_LOOKS.bath.push(person({ hair: P.grey, arms: { left: 'none', right: 'none' }, hairOf: noHair, extra: (brush, skin) => {
    brush(3, 0, 6, 1, skin[3]);
    brush(1, 2, 2, 5, P.grey[3]);
    brush(4, 3, 3, 1, P.grey[3]); brush(8, 3, 2, 1, P.grey[3]);
    moustache(brush, P.grey);
    pool(brush);
    chessBoard(brush);
  } }));

  Object.entries(STEAM_LOOKS).forEach(([kind, looks]) => {
    looks.forEach((look, index) => { look.id = `steam-${kind}-${index + 1}`; });
  });

  // Which of them come to the king.
  const CHOSEN = { sauna: 0, bath: 2 };
  TODAYS_LOOKS['sven-sweatson'] = STEAM_LOOKS.sauna[CHOSEN.sauna];
  TODAYS_LOOKS['baron-bubbles'] = STEAM_LOOKS.bath[CHOSEN.bath];
}
