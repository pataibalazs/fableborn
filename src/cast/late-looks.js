// Who comes to a rich king, late in the game: people with a trap, with a quest, or with a sign because they want more gold. The
// stories are in src/late/. The same grid as in mission-looks.js: x 0-11 is the body, y 0 the top of the head, y 24 the floor,
// everybody looks to the right. What the right hand holds begins at x 14.
const LATE_LOOKS = {};
const LATE_TOOLS = {}; // what the pictures in deals/late-pictures.js are drawn with, too
{
  const P = PALETTE;
  const T = SKIN_TONES;
  const { dots, paint } = LOOK_TOOLS;

  // ---- arms, clothes and things that more than one of them has
  const armOut = (brush, ramp, skin = T.light) => {
    brush(10, 11, 3, 3, ramp[2]);
    brush(10, 11, 3, 1, ramp[3]);
    brush(12, 12, 2, 2, ramp[2]);
    brush(14, 12, 2, 2, skin[3]);
  };
  const ellipse = (brush, middle, y, wide, tall, ramp) => {
    for (let row = -tall; row <= tall; row += 1) {
      const share = (row * row) / ((tall + 0.5) ** 2);
      const half = Math.round(wide * Math.sqrt(1 - share));
      brush(middle - half, y + row, half * 2 + 1, 1, ramp[3]);
      brush(middle + half - 1, y + row, 2, 1, ramp[2]);
    }
  };
  const coin = (brush, x, y) => {
    brush(x + 1, y, 2, 4, P.gold[3]);
    brush(x, y + 1, 4, 2, P.gold[3]);
    brush(x + 1, y + 1, 1, 1, P.gold[4]);
  };
  const paper = (brush, x, y, wide, tall) => {
    brush(x, y, wide, tall, P.plaster[4]);
    brush(x, y + tall - 1, wide, 1, P.plaster[2]);
  };
  const cloak = (ramp) => (brush) => {
    brush(-3, 10, 5, 13, ramp[2]);
    brush(-3, 10, 2, 13, ramp[3]);
    brush(10, 11, 3, 12, ramp[1]);
    brush(-4, 22, 6, 2, P.white[4]);
    brush(10, 22, 4, 2, P.white[2]);
  };
  const furCollar = (brush) => {
    brush(0, 9, 12, 2, P.white[4]);
    dots(brush, [[1, 10], [5, 9], [8, 10], [11, 9]], OUTLINE);
  };
  const soot = (brush) => FACES.soot(brush);
  const thinMoustache = (brush) => {
    brush(4, 6, 2, 1, P.black[1]);
    brush(8, 6, 2, 1, P.black[1]);
  };
  const crownHat = (ramp, jewels) => (brush) => {
    brush(1, -1, 10, 2, ramp[1]);
    [1, 5, 9].forEach((x) => brush(x, -4, 2, 3, ramp[1]));
    brush(8, -1, 3, 2, ramp[0]);
    dots(brush, [[3, 0], [6, 0]], jewels);
  };
  Object.assign(LATE_TOOLS, { ellipse, coin, cloak });

  Object.assign(HATS, {
    lateGoldCrown: crownHat([P.gold[2], P.gold[3]], P.purple[3]),
    lateSilverCrown: crownHat([P.stone[3], P.stone[4]], P.blue[3]),
    lateFlatStraw: (brush) => {
      brush(-1, 0, 14, 1, P.plaster[2]);
      brush(2, -3, 8, 3, P.plaster[3]);
      brush(2, -1, 8, 1, P.blue[2]);
    },
    lateFur: (brush) => {
      brush(0, -3, 12, 4, P.brown[2]);
      brush(1, -4, 10, 1, P.brown[3]);
      brush(0, 0, 12, 2, P.white[3]);
      brush(0, 1, 3, 6, P.brown[2]);
    },
    lateExplorer: (brush) => {
      brush(-1, 1, 14, 1, P.dirt[2]);
      brush(2, -3, 8, 4, P.dirt[3]);
      brush(2, -1, 8, 1, P.dirt[1]);
    },
    lateBuilder: (brush) => {
      brush(1, -2, 10, 4, P.gold[2]);
      brush(2, -2, 5, 2, P.gold[3]);
      brush(-1, 2, 13, 1, P.gold[1]);
      brush(5, -4, 2, 2, P.red[3]);
    },
    lateKnitted: (brush) => {
      brush(1, -2, 10, 4, P.black[1]);
      brush(3, -3, 6, 1, P.black[1]);
      brush(2, -2, 5, 1, P.black[2]);
      brush(1, 1, 10, 1, P.black[3]);
    },
    lateWideBrim: (brush) => {
      brush(-2, 0, 16, 2, P.dirt[1]);
      brush(2, -4, 8, 4, P.dirt[2]);
      brush(3, -4, 3, 3, P.dirt[3]);
      brush(2, -1, 8, 1, P.gold[2]);
    },
  });

  // ---- a nice young man with a very good drawing
  const whiteSuit = (brush) => {
    brush(4, 10, 4, 6, P.white[4]);
    brush(5, 10, 2, 5, P.blue[2]);
    brush(3, 10, 1, 8, P.white[3]);
    brush(8, 10, 1, 8, P.white[1]);
    brush(3, 16, 6, 1, P.white[1]);
  };
  const risingLine = (brush) => {
    const points = [[15, 11], [16, 10], [17, 11], [18, 9], [19, 9], [20, 8], [21, 7], [22, 6]];
    points.forEach(([x, y]) => brush(x, y, 1, 2, P.green[2]));
    brush(20, 6, 3, 1, P.green[2]);
  };
  LATE_LOOKS.macs = {
    hair: 'gold', top: 'white', legs: 'white', raised: 'right',
    face: (brush) => { brush(4, 3, 2, 1, P.gold[1]); brush(8, 3, 2, 1, P.gold[1]); },
    front: (brush) => {
      whiteSuit(brush);
      armOut(brush, P.white);
      paper(brush, 14, 5, 10, 9);
      risingLine(brush);
    },
  };

  // ---- the thief: a striped shirt, and a key to every door of the castle
  const stripes = (brush) => [11, 13, 15].forEach((y) => brush(2, y, 8, 1, P.white[3]));
  const greatKey = (brush) => {
    paint(brush, ['.ggggg.', 'ggG..gg', 'gG...og', 'gG...og', 'gg..ogg', '.ggggg.', '...Go..', '...Go..', '...Go..', '...Go..', '...Goo.', '...Go..', '...Goo.'], { g: P.gold[3], G: P.gold[4], o: P.gold[2] }, 12, 2);
  };
  LATE_LOOKS.thief = {
    hair: 'black', top: 'black', legs: 'black', hat: 'lateKnitted', raised: 'right',
    face: (brush) => dots(brush, [[4, 8], [6, 8], [8, 8], [9, 7]], T.light[2]),
    front: (brush) => {
      stripes(brush);
      greatKey(brush);
      armOut(brush, P.black);
    },
  };

  // ---- the watchman who hears steps in the night
  LATE_LOOKS.watchman = { hair: 'brown', beard: 'brown', top: 'red', legs: 'stone', hat: 'helmet', item: 'courtLantern' };

  // ---- the builder of the bridge
  const planOfBridge = (brush) => {
    brush(14, 7, 11, 8, P.blue[1]);
    brush(14, 7, 11, 1, P.blue[2]);
    brush(15, 12, 9, 1, P.white[4]);
    [16, 22].forEach((x) => brush(x, 10, 1, 2, P.white[4]));
    brush(17, 9, 5, 1, P.white[4]);
  };
  LATE_LOOKS.bridge = {
    hair: 'brown', beard: 'brown', top: 'orange', legs: 'blue', hat: 'lateBuilder', raised: 'right',
    front: (brush) => {
      armOut(brush, P.orange);
      planOfBridge(brush);
      brush(2, 17, 8, 1, P.wood[1]);
    },
  };

  // ---- the king of the next kingdom, with a mug of beer
  const mugOfBeer = (brush, x, y) => {
    brush(x + 5, y + 3, 3, 1, P.gold[1]);
    brush(x + 7, y + 3, 1, 4, P.gold[1]);
    brush(x + 5, y + 6, 3, 1, P.gold[1]);
    brush(x, y + 2, 6, 7, P.gold[3]);
    brush(x, y + 2, 1, 7, P.gold[4]);
    brush(x + 5, y + 2, 1, 7, P.gold[2]);
    brush(x - 1, y, 8, 3, P.white[4]);
    brush(x + 1, y - 1, 4, 1, P.white[4]);
    brush(x + 3, y + 3, 1, 2, P.white[4]); // some of the foam runs down
  };
  LATE_LOOKS.neighbour = {
    hair: 'black', beard: 'black', top: 'blue', legs: 'black', hat: 'lateSilverCrown', back: cloak(P.blue), raised: 'right',
    front: (brush) => {
      furCollar(brush);
      mugOfBeer(brush, 15, 6);
      armOut(brush, P.blue);
    },
  };

  // ---- the father and the girl whose house burnt down
  const bundle = (brush) => ellipse(brush, 11, 15, 2, 2, P.dirt);
  LATE_LOOKS.fire = {
    members: [
      { x: -7, y: 0, look: { id: 'late-fire-father', hair: 'brown', top: 'blue', legs: 'brown', face: soot } },
      { x: 7, y: 0, look: { id: 'late-fire-girl', build: 'child', hair: 'gold', style: 'braids', top: 'red', legs: 'red', skirt: true, face: soot, front: bundle } },
    ],
  };

  // ---- the two brothers, each with another map
  const mapWith = (drawPlace) => (brush) => {
    brush(13, 6, 9, 10, P.plaster[3]);
    brush(13, 6, 9, 1, P.plaster[4]);
    brush(13, 15, 9, 1, P.plaster[1]);
    dots(brush, [[14, 14], [15, 12], [17, 12]], P.wood[2]);
    drawPlace(brush);
    dots(brush, [[18, 11], [20, 11], [19, 12], [18, 13], [20, 13]], P.red[2]);
  };
  const hill = (brush) => {
    brush(14, 9, 5, 1, P.stone[2]);
    brush(15, 8, 3, 1, P.stone[2]);
    brush(16, 7, 1, 1, P.stone[2]);
  };
  const lake = (brush) => brush(14, 8, 5, 2, P.blue[3]);
  const brother = (color, drawPlace) => {
    const drawMap = mapWith(drawPlace);
    const front = (brush) => {
      armOut(brush, P[color]);
      drawMap(brush);
    };
    return { hair: 'orange', top: color, legs: 'brown', hat: 'lateExplorer', raised: 'right', front };
  };
  LATE_LOOKS['treasure-left'] = brother('green', hill);
  LATE_LOOKS['treasure-right'] = brother('red', lake);

  // ---- who knows what others whisper: a veil over nose and mouth, stars on her robe and a raven on her hand
  const RAVEN = ['..kkk....', '.kkKkoo..', '.kkkk....', 'kkkkkk...', 'kkkkkkk..', '.kkkkkkk.', '...o.kkkk'];
  const veil = (brush) => {
    brush(1, 0, 10, 2, P.purple[1]);
    brush(0, 1, 3, 11, P.purple[1]);
    brush(3, 6, 8, 6, P.purple[2]);
    brush(3, 6, 8, 1, P.gold[3]);
    brush(6, 0, 2, 2, P.gold[4]);
  };
  const starryRobe = (brush) => {
    brush(1, 16, 10, 7, P.purple[1]);
    brush(1, 16, 3, 7, P.purple[2]);
    dots(brush, [[4, 18], [8, 20], [6, 22], [9, 17]], P.gold[4]);
  };
  LATE_LOOKS.gossip = {
    hair: 'black', style: 'long', skin: 'brown', top: 'purple', legs: 'purple', skirt: true, raised: 'right', face: veil,
    front: (brush) => {
      starryRobe(brush);
      armOut(brush, P.purple, T.brown);
      paint(brush, RAVEN, { k: P.black[2], K: P.white[4], o: P.gold[2] }, 12, 5);
    },
  };

  // ---- the merchant who borrows, one hand on his heart
  LATE_LOOKS.loan = {
    hair: 'brown', top: 'brown', legs: 'green', hat: 'lateFlatStraw', raised: 'right',
    face: (brush) => brush(4, 7, 6, 1, P.brown[1]),
    front: (brush) => {
      brush(4, 10, 4, 7, P.plaster[3]);
      brush(8, 12, 3, 3, P.brown[2]);
      brush(5, 13, 4, 2, T.light[3]);
      brush(2, 17, 8, 1, P.gold[2]);
    },
  };

  // ---- the old one who smells the winter
  LATE_LOOKS.winter = {
    build: 'old', hair: 'white', beard: 'white', top: 'dirt', legs: 'brown', hat: 'lateFur', item: 'courtCane',
    front: (brush) => {
      brush(2, 9, 9, 2, P.red[2]);
      brush(3, 11, 2, 5, P.red[3]);
    },
  };

  // ---- cockroaches
  const ROACH = [
    '..........a..a',
    '.........a..a.',
    '..bbbbb..aa...',
    '.bBLLLBbhha...',
    'bBBBBBBBhhK...',
    'bBBBBBBBhhh...',
    '.bbbbbbb.h....',
    '.l..l..l......',
    'l..l..l.......',
  ];
  const roachAt = (brush, x, y) => {
    const colors = { a: P.brown[1], l: P.brown[1], b: P.brown[2], B: P.brown[3], L: P.brown[4], h: P.brown[2], K: P.white[4] };
    paint(brush, ROACH, colors, x, y);
  };
  const eachOutlined = (places, drawOne) => (layer) => places.forEach(([x, y]) => {
    layer.outlined((part) => drawOne(gridBrush(part, SPRITE.footX - 6, SPRITE.footY - 24, false), x, y));
  });
  LATE_TOOLS.roachAt = roachAt;
  const hugeLoaf = (brush) => {
    brush(-10, 11, 28, 2, P.orange[4]);
    brush(-13, 13, 34, 9, P.orange[3]);
    brush(-12, 22, 32, 2, P.orange[1]);
    [-6, 2, 10].forEach((x) => { // cuts in the crust
      brush(x, 12, 3, 5, P.orange[4]);
      brush(x + 3, 12, 1, 5, P.orange[2]);
    });
  };
  const WIDE_BUST = { width: 48, height: 39, headRow: SPRITE.footY - 37 }; // on a paper all of it is seen, not only the middle
  LATE_LOOKS.roaches = { // one loaf full of them
    bust: WIDE_BUST,
    isWithoutOutline: true, // each of them has its own
    animal(layer) {
      eachOutlined([[0, 0]], hugeLoaf)(layer);
      eachOutlined([[-14, 4], [1, 3], [-8, 15], [14, 14]], roachAt)(layer);
    },
  };

  // ---- who drives them out: a pot full of smoke on a chain
  const smokingPot = (brush) => {
    [14, 15, 16].forEach((x, index) => brush(x, 13 + index, 1, 1, P.stone[3]));
    brush(17, 15, 1, 2, P.stone[3]);
    brush(14, 17, 7, 5, P.stone[2]);
    brush(14, 17, 2, 5, P.stone[3]);
    brush(15, 22, 5, 1, P.stone[1]);
    dots(brush, [[16, 19], [18, 19]], P.orange[3]);
    paint(brush, ['..sWWs.', '.sWWWWs', '..sWWs.', '...ss..', 'sWWs...', 'WWWWs..', 'sWWs...', '.ss....', '..sWs..', '..WWs..'], { W: P.white[3], s: P.white[2] }, 17, 6);
  };
  const whiteMask = (brush) => { // over nose and mouth, with two bands around the head
    [7, 9].forEach((y) => brush(1, y, 3, 1, P.white[4]));
    brush(4, 7, 8, 3, P.white[4]);
    brush(6, 6, 2, 1, P.white[4]);
    brush(9, 6, 2, 1, P.white[4]);
    brush(5, 10, 6, 1, P.white[2]);
    brush(5, 8, 7, 1, P.blue[4]); // a fold
  };
  LATE_LOOKS.exterminator = {
    hair: 'brown', top: 'dirt', legs: 'dirt', hat: 'lateWideBrim', raised: 'right', apron: true, apronColor: 'plaster', face: whiteMask,
    front: (brush) => {
      smokingPot(brush);
      armOut(brush, P.dirt);
    },
  };

  // ---- who blocks the road: a giant in fur behind his own barrier, with a club in his fist
  const barrier = (brush) => {
    [18, 26].forEach((x) => {
      brush(x, 13, 3, 11, P.wood[3]);
      brush(x + 2, 13, 1, 11, P.wood[2]);
    });
    brush(14, 15, 15, 4, P.white[3]);
    [17, 23].forEach((x) => brush(x, 15, 3, 4, P.red[2]));
  };
  const club = (brush) => {
    brush(14, 3, 2, 11, P.wood[2]); // the handle
    brush(13, -1, 4, 4, P.wood[2]);
    brush(12, -10, 6, 9, P.wood[2]);
    brush(12, -10, 2, 11, P.wood[3]);
    brush(13, -11, 4, 1, P.wood[3]);
    dots(brush, [[11, -8], [18, -7], [11, -4], [18, -3], [15, -6], [16, -9]], P.stone[4]);
  };
  const fistAroundClub = (brush) => {
    brush(10, 9, 3, 4, P.dirt[2]);
    brush(10, 9, 3, 1, P.dirt[3]);
    brush(12, 9, 5, 3, T.tan[3]);
    brush(13, 10, 4, 1, T.tan[1]); // between two fingers
  };
  const furVest = (brush) => {
    brush(1, 10, 11, 8, P.dirt[2]);
    brush(1, 10, 3, 8, P.dirt[3]);
    [2, 5, 8, 11].forEach((x) => brush(x, 18, 1, 1, P.dirt[2]));
    brush(0, 9, 13, 2, P.plaster[3]);
    dots(brush, [[2, 10], [6, 10], [10, 10]], P.plaster[1]);
  };
  LATE_LOOKS.blocker = {
    bust: WIDE_BUST,
    build: 'round', skin: 'tan', hair: 'orange', style: 'bald', beard: 'orange', top: 'dirt', legs: 'black', raised: 'right',
    face: (brush) => { brush(4, 3, 2, 1, P.orange[1]); brush(8, 3, 2, 1, P.orange[1]); },
    front: (brush) => {
      furVest(brush);
      barrier(brush);
      club(brush);
      fistAroundClub(brush);
    },
  };

  // ---- the player: a jester with two dice on his cap, and a cup to shake them in
  const PIPS = {
    1: [[2, 2]],
    2: [[1, 1], [3, 3]],
    3: [[1, 1], [2, 2], [3, 3]],
    4: [[1, 1], [3, 1], [1, 3], [3, 3]],
    5: [[1, 1], [3, 1], [2, 2], [1, 3], [3, 3]],
    6: [[1, 0], [3, 0], [1, 2], [3, 2], [1, 4], [3, 4]],
  };
  const die = (brush, x, y, value) => {
    const pips = PIPS[value].map(([right, down]) => [x + right, y + down]);
    brush(x, y, 5, 5, P.white[4]);
    brush(x + 4, y + 1, 1, 4, P.white[2]);
    dots(brush, pips, value === 1 ? P.red[2] : OUTLINE);
  };
  LATE_TOOLS.die = die;
  HATS.lateJester = (brush) => {
    brush(1, -2, 10, 3, P.red[2]);
    brush(1, -2, 5, 3, P.blue[2]);
    brush(-2, -5, 5, 4, P.blue[2]);
    brush(-4, -3, 3, 3, P.blue[2]);
    brush(9, -5, 5, 4, P.red[2]);
    brush(13, -3, 3, 3, P.red[2]);
    brush(4, -6, 4, 5, P.gold[3]);
  };
  const leatherCup = (brush) => {
    brush(14, 9, 7, 8, P.dirt[2]);
    brush(14, 9, 7, 1, P.dirt[4]);
    brush(14, 13, 7, 1, P.dirt[1]);
  };
  LATE_LOOKS.dice = {
    hair: 'brown', top: 'blue', legs: 'red', hat: 'lateJester', raised: 'right',
    front: (brush) => {
      brush(6, 10, 4, 8, P.red[2]);
      brush(2, 10, 8, 1, P.gold[3]);
      die(brush, -7, 0, 3);
      die(brush, 14, 0, 4);
      leatherCup(brush);
      brush(10, 11, 4, 2, P.red[2]);
      brush(13, 12, 2, 2, T.light[3]);
    },
  };

  // ---- who makes gold: his robe has patches
  const flask = (brush) => {
    brush(15, 7, 2, 4, P.white[2]);
    brush(13, 11, 6, 5, P.gold[3]);
    brush(13, 11, 6, 1, P.white[4]);
    brush(14, 13, 1, 2, P.gold[4]);
  };
  HATS.lateStars = (brush) => HATS.pointed(brush, { capColor: 'blue', stars: true });
  LATE_LOOKS.alchemist = {
    hair: 'white', beard: 'white', top: 'blue', legs: 'blue', hat: 'lateStars', raised: 'right',
    front: (brush) => {
      brush(1, 17, 10, 6, P.blue[2]);
      brush(3, 13, 2, 2, P.plaster[2]);
      brush(7, 16, 2, 2, P.green[3]);
      armOut(brush, P.blue);
      flask(brush);
    },
  };

  // ---- the two sculptors. The king, says the first one: one eye here, one eye there, and a nose like a potato.
  const UGLY_KING = [
    '.y....y...y..',
    '.yy..yyy.yy..',
    '..yyyyyyyyo..',
    '..YyyyyyyyO..',
    'y.WWyyyyWWOyy',
    'yyWKyyyyKWOyo',
    'yYyyyNNNyyOyo',
    '..YyNNNNNyO..',
    '..YyyNNNyyO..',
    '..YrrrrrryO..',
    '..yyWrWryoO..',
    '...yyyyyoo...',
    '....yyoo.....',
  ];
  const uglyKing = (brush, x, y) => {
    const colors = { y: P.gold[3], Y: P.gold[4], o: P.gold[2], O: P.gold[1], N: P.orange[3], W: P.white[4], K: OUTLINE, r: P.red[1] };
    paint(brush, UGLY_KING, colors, x, y);
  };
  LATE_LOOKS['sculptor-ugly'] = {
    hair: 'brown', top: 'white', legs: 'dirt', hat: 'beret', capColor: 'red', raised: 'right', apron: true, apronColor: 'stone', face: thinMoustache,
    front: (brush) => {
      brush(10, 11, 3, 3, P.white[2]);
      brush(12, 13, 2, 2, T.light[3]);
      brush(14, 18, 12, 6, P.stone[2]);
      brush(14, 18, 12, 1, P.stone[4]);
      brush(23, 19, 3, 5, P.stone[1]);
      uglyKing(brush, 14, 5);
    },
  };

  // The whole king in gold, with his sword held high.
  const FINE_KING = [
    '..y.y.y..',
    '..yyyyy..',
    '..Yyyyo..',
    '..YkykO..',
    '..Yyyyo..',
    '...ooo...',
    '.YYyoyoo.',
    'YYyyyyyoo',
    'YyYyyyo..',
    'YyYooyo..',
    '.yYyyyo..',
    '.YYyoyoo.',
    '..Yy.yo..',
    '..Yy.yo..',
    '.YYy.yoo.',
  ];
  const fineKing = (brush, x, y) => {
    const colors = { y: P.gold[3], Y: P.gold[4], o: P.gold[2], O: P.gold[2], k: P.gold[0] };
    paint(brush, FINE_KING, colors, x, y);
    brush(x + 9, y + 5, 2, 3, P.gold[3]);
    brush(x + 8, y + 3, 4, 1, P.gold[1]);
    brush(x + 9, y - 6, 2, 9, P.white[4]);
    brush(x + 10, y - 6, 1, 9, P.white[1]);
  };
  Object.assign(LATE_TOOLS, { uglyKing, fineKing });
  HATS.latePeaked = (brush) => {
    brush(1, -1, 10, 3, P.green[2]);
    brush(1, -2, 8, 1, P.green[3]);
    brush(9, 1, 5, 1, P.green[1]);
  };
  LATE_LOOKS['sculptor-fine'] = {
    hair: 'gold', style: 'ponytail', top: 'green', legs: 'dirt', hat: 'latePeaked', raised: 'right', apron: true,
    front: (brush) => {
      brush(10, 11, 3, 3, P.green[2]);
      brush(12, 13, 2, 2, T.light[3]);
      brush(14, 18, 13, 6, P.stone[2]);
      brush(14, 18, 13, 1, P.stone[4]);
      brush(24, 19, 3, 5, P.stone[1]);
      fineKing(brush, 15, 3);
    },
  };

  Object.entries(LATE_LOOKS).forEach(([name, look]) => { look.id = `late-${name}`; });
}

// ---- the owners of the deals, who want more gold. On the sign is what the deal is about, and beside it a coin.
const SIGN_ICONS = {
  'telon-pusk': ['sssssss', 'sgsbbbs', 'sssssss', 'srsbbbs', 'sssssss', 'sgsbbbs', 'sssssss'],
  'shady-sid': ['...ppp.', '..pp...', '.ppp...', '.ppp..g', '.ppp...', '..pp..p', '...ppp.'],
  'professor-oops': ['..s.s..', '.sssss.', 'sss.sss', '.s...s.', 'sss.sss', '.sssss.', '..s.s..'],
  'adam-wondra': ['...s...', '..sss..', '..sgss.', '.sssss.', '.ssssr.', 'sbsssss', 'sssssss'],
  'barnaby-bugg': ['.k...k.', '..kkk..', '.rrkrr.', 'krkkrrk', '.rrkkr.', 'krrkrrk', '..rkr..'],
  'zark-muckerberg': ['.bb.bb.', 'bbbbbbb', 'bbbbbbb', 'bbbbbbb', '.bbbbb.', '..bbb..', '...b...'],
  'sven-sweatson': ['...r...', '..rr...', '..rrr..', '.rrorr.', '.roorr.', '.rogor.', '..ggo..'],
  'baron-bubbles': ['...bb..', '..b..b.', 'bb...b.', 'b.bbb..', 'bbb..b.', '..b..b.', '...bb..'],
  'al-liance': ['..bbb..', '.bbeeb.', 'beebbeb', 'beeebbb', 'bbeebeb', '.bbbeb.', '..bbb..'],
  'sculptor-ugly': ['g.g.g.g', 'ggggggg', 'kgggkgg', 'ggrrggg', 'ggrrggg', 'gkkkkgg', '.ggggg.'],
  'sculptor-fine': ['..g.g.s', '..ggg.s', '..ggg.s', '.ggggrr', '..ggg..', '..g.g..', 'sssssss'],
  'cole-digwell': ['...s...', '..sss..', '.sgsss.', '.ssssg.', 'ssskkss', 'sgskkks', 'ssskkks'],
  'doctor-downside': ['...p...', '..ppp..', '.ppppp.', '...p...', '...p...', '.......', 'sssssss'],
};

// Where the sign is, for those who are wider, taller or upside down. "hand" is where the left hand holds the stick.
const USUAL_SIGN = { x: -14, y: -14, stick: -3, end: 23, hand: 14 };
const SIGN_PLACES = {
  'telon-pusk': { y: -17, hand: null }, // it is stuck in his box
  'professor-oops': { x: -15, y: -20 },
  'barnaby-bugg': { x: -17, stick: -8 },
  'al-liance': { x: 12, y: -13, stick: 15, hand: null }, // he holds it in the right hand
  'doctor-downside': { x: 12, y: -13, stick: 14, end: 13, hand: null },
};

function drawPlacard(brush, dealId, { x, y, stick, end }) {
  const { wood, plaster, gold, purple, blue, red, green, orange, stone } = PALETTE;
  const inks = { s: stone[2], g: gold[2], b: blue[2], r: red[2], p: purple[2], k: OUTLINE, o: orange[3], e: green[3] };
  const below = y + 11;
  brush(stick, below, 2, end - below, wood[3]);
  brush(stick + 1, below, 1, end - below, wood[2]);
  brush(x, y, 17, 11, plaster[4]);
  brush(x, y + 10, 17, 1, plaster[2]);
  LOOK_TOOLS.paint(brush, SIGN_ICONS[dealId], inks, x + 2, y + 2);
  LATE_TOOLS.coin(brush, x + 11, y + 3);
}

// The same person with a wooden sign on a stick. "look" is the usual look of the owner of this deal.
function withSign(look, dealId) {
  const place = { ...USUAL_SIGN, ...SIGN_PLACES[dealId] };
  const { stick, hand } = place;
  const animal = (layer, pose) => {
    const person = drawCharacter(look, pose, false, 1);
    const drawOutlined = (draw) => layer.outlined((part) => {
      const brush = gridBrush(part, SPRITE.footX - 6, SPRITE.footY - 24, false);
      draw(brush);
    });
    drawOutlined((brush) => drawPlacard(brush, dealId, place));
    layer.stamp(person);
    if (hand !== null) drawOutlined((brush) => brush(stick, hand, 3, 2, SKIN_TONES.light[3]));
  };
  return { id: `strike-${dealId}`, isWithoutOutline: true, animal };
}
