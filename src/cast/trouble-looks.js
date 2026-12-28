// Who asks for what a deal cannot do without, see late/deal-trouble.js. The same grid as in late-looks.js: x 0-11 is the body, y 0 the
// top of the head, y 24 the floor, everybody looks to the right.
{
  const P = PALETTE;
  const T = SKIN_TONES;
  const { dots } = LOOK_TOOLS;

  const armOut = (brush, ramp, skin = T.light) => {
    brush(10, 11, 3, 3, ramp[2]);
    brush(10, 11, 3, 1, ramp[3]);
    brush(12, 12, 2, 2, ramp[2]);
    brush(14, 12, 2, 2, skin[3]);
  };

  // ---- the farmer with a sheaf of dry wheat
  const sheaf = (brush) => {
    [14, 16, 18, 20].forEach((x, index) => {
      const top = 1 + (index % 2) * 2;
      brush(x, top, 2, 6, P.gold[3]);
      brush(x, top, 1, 6, P.gold[4]);
      brush(x + 1, top + 2, 1, 1, P.gold[1]);
    });
    brush(15, 8, 6, 5, P.gold[2]);
    brush(16, 8, 1, 5, P.gold[3]);
    brush(14, 12, 8, 2, P.red[2]);
    brush(14, 14, 8, 6, P.gold[2]);
    brush(13, 18, 10, 3, P.gold[2]);
    [14, 17, 20].forEach((x) => brush(x, 14, 1, 7, P.gold[3]));
  };
  LATE_LOOKS.wheat = {
    hair: 'brown', style: 'braids', top: 'blue', legs: 'blue', skirt: true, hat: 'lateFlatStraw', raised: 'right', apron: true,
    front: (brush) => {
      sheaf(brush);
      armOut(brush, P.blue);
    },
  };

  // ---- the builder of ships with a little ship
  const littleShip = (brush) => {
    brush(20, -1, 1, 12, P.wood[2]);
    brush(15, 1, 5, 8, P.white[4]);
    brush(14, 4, 1, 5, P.white[3]);
    brush(21, 3, 4, 6, P.white[3]);
    brush(21, -1, 3, 2, P.red[3]);
    brush(13, 10, 14, 2, P.wood[3]);
    brush(14, 12, 12, 1, P.wood[2]);
    brush(15, 13, 9, 1, P.wood[1]);
  };
  LATE_LOOKS.ship = {
    hair: 'grey', beard: 'grey', skin: 'tan', top: 'white', legs: 'blue', hat: 'captain', raised: 'right',
    front: (brush) => {
      [11, 13, 15].forEach((y) => brush(2, y, 8, 1, P.blue[2]));
      littleShip(brush);
      armOut(brush, P.white, T.tan);
    },
  };

  // ---- the miller, white from his flour, with a sack on his back
  const sackBehind = (brush) => {
    brush(-8, 5, 10, 12, P.plaster[2]);
    brush(-8, 5, 4, 12, P.plaster[3]);
    brush(-7, 4, 8, 1, P.plaster[2]);
    brush(-4, 2, 5, 3, P.plaster[3]);
    brush(-4, 4, 5, 1, P.wood[2]);
    brush(-6, 9, 4, 1, P.gold[2]);
    brush(-5, 8, 2, 3, P.gold[2]);
  };
  const flour = (brush) => dots(brush, [[3, 5], [9, 6], [4, 7]], P.white[4]);
  LATE_LOOKS.miller = {
    build: 'round', hair: 'white', top: 'white', legs: 'stone', hat: 'cap', capColor: 'white', apron: true, apronColor: 'plaster', back: sackBehind, face: flour,
  };

  // ---- the captain of the watch, with a lamp on a long pole
  const lampOnPole = (brush) => {
    brush(15, -3, 2, 27, P.wood[3]);
    brush(16, -3, 1, 27, P.wood[2]);
    brush(15, -5, 8, 2, P.black[2]);
    brush(20, -3, 1, 2, P.black[2]);
    brush(18, -1, 6, 1, P.black[2]);
    brush(18, 0, 6, 6, P.gold[3]);
    brush(19, 1, 3, 4, P.gold[4]);
    [18, 23].forEach((x) => brush(x, 0, 1, 6, P.black[3]));
    brush(18, 6, 6, 1, P.black[2]);
  };
  LATE_LOOKS.lamps = {
    hair: 'red', style: 'ponytail', top: 'blue', legs: 'black', hat: 'helmet', raised: 'right',
    front: (brush) => {
      brush(2, 17, 8, 1, P.gold[2]);
      lampOnPole(brush);
      armOut(brush, P.blue);
    },
  };

  // ---- the mason with a stone in his arms
  const cutStone = (brush) => {
    brush(9, 8, 14, 9, P.stone[2]);
    brush(9, 8, 14, 2, P.stone[4]);
    brush(9, 10, 2, 7, P.stone[3]);
    brush(21, 10, 2, 7, P.stone[1]);
    dots(brush, [[13, 12], [18, 14], [15, 15]], P.stone[1]);
  };
  LATE_LOOKS.mason = {
    build: 'round', hair: 'black', beard: 'black', skin: 'tan', top: 'dirt', legs: 'black', raised: 'right', apron: true, apronColor: 'brown',
    front: (brush) => {
      cutStone(brush);
      brush(8, 14, 5, 3, P.dirt[2]);
      brush(12, 15, 3, 3, T.tan[3]);
    },
  };

  // ---- the old man with his birds
  const cage = (brush) => {
    brush(18, 3, 2, 2, P.gold[2]);
    brush(14, 5, 10, 1, P.gold[2]);
    brush(13, 6, 12, 10, P.blue[0]);
    [13, 16, 19, 22, 24].forEach((x) => brush(x, 6, 1, 10, P.gold[3]));
    brush(13, 15, 12, 2, P.gold[2]);
    brush(17, 10, 2, 3, P.red[3]);
    brush(20, 11, 2, 3, P.blue[4]);
    dots(brush, [[15, 12]], P.gold[4]);
  };
  const birdOnHat = (brush) => {
    brush(3, -8, 5, 3, P.blue[3]);
    brush(6, -9, 3, 3, P.blue[3]);
    brush(9, -8, 1, 1, P.orange[3]);
    brush(1, -8, 2, 1, P.blue[2]);
    dots(brush, [[7, -8]], OUTLINE);
  };
  HATS.troubleBird = (brush) => {
    brush(-1, 0, 14, 1, P.green[1]);
    brush(2, -4, 8, 4, P.green[2]);
    brush(3, -4, 3, 3, P.green[3]);
    birdOnHat(brush);
  };
  LATE_LOOKS.birds = {
    build: 'old', hair: 'white', beard: 'white', top: 'green', legs: 'brown', hat: 'troubleBird', raised: 'right',
    front: (brush) => {
      cage(brush);
      armOut(brush, P.green);
    },
  };

  ['wheat', 'ship', 'miller', 'lamps', 'mason', 'birds'].forEach((name) => { LATE_LOOKS[name].id = `late-${name}`; });
}
