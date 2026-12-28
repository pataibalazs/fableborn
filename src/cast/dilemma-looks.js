// The miner of the gold mine and the captain who watches over the walls. The same grid as in late-looks.js: x 0-11 is the body, y 0
// the top of the head, y 24 the floor, everybody looks to the right.
{
  const P = PALETTE;
  const SKIN = SKIN_TONES.light;

  // ---- hats
  const helmet = (brush, { middle, light, dark }) => {
    brush(1, -2, 10, 4, middle);
    brush(2, -2, 5, 2, light);
    brush(0, 2, 12, 1, dark);
  };
  const steelCap = (brush) => {
    brush(1, -1, 10, 4, P.stone[3]);
    brush(2, -1, 4, 2, P.stone[4]);
    brush(0, 2, 12, 1, P.stone[1]);
  };
  Object.assign(HATS, {
    minerLamp: (brush) => {
      helmet(brush, { middle: P.stone[2], light: P.stone[3], dark: P.stone[1] });
      brush(8, -2, 3, 3, P.gold[3]); // the lamp
      brush(9, -1, 1, 1, P.gold[4]);
    },
    steelCap,
    captainPlume: (brush) => {
      steelCap(brush);
      brush(4, -4, 4, 3, P.blue[3]);
      brush(4, -4, 2, 3, P.blue[4]);
    },
  });

  // ---- what they wear and hold
  const soot = (brush) => FACES.soot(brush);
  const pick = (brush) => {
    brush(15, 5, 1, 18, P.wood[3]);
    brush(11, 4, 9, 2, P.stone[3]);
    brush(10, 5, 2, 2, P.stone[2]);
    brush(19, 5, 2, 2, P.stone[2]);
    brush(12, 4, 6, 1, P.stone[4]);
  };
  const armWithPick = (brush) => {
    pick(brush);
    brush(10, 11, 3, 3, P.dirt[2]);
    brush(10, 11, 3, 1, P.dirt[3]);
    brush(12, 12, 2, 2, P.dirt[2]);
    brush(14, 12, 2, 2, SKIN[3]);
  };
  const braces = (brush) => {
    brush(3, 10, 1, 8, P.wood[1]);
    brush(8, 10, 1, 8, P.wood[1]);
  };
  const armour = (brush) => {
    brush(2, 10, 8, 7, P.stone[3]);
    brush(2, 10, 3, 7, P.stone[4]);
    brush(8, 10, 2, 7, P.stone[2]);
    brush(5, 11, 2, 5, P.blue[2]);
    brush(2, 17, 8, 1, P.wood[1]);
  };

  TODAYS_LOOKS['cole-digwell'] = {
    id: 'cole-digwell', hair: 'black', beard: 'black', top: 'dirt', legs: 'black', hat: 'minerLamp', raised: 'right', face: soot,
    front: (brush) => {
      armWithPick(brush);
      braces(brush);
    },
  };
  LATE_LOOKS.captain = { id: 'late-captain', hair: 'brown', beard: 'brown', top: 'blue', legs: 'black', hat: 'captainPlume', item: 'spear', front: armour };
}
