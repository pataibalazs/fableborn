// Five looks of Madame Dusa, to choose from. MEDUSA_LOOK is the number of the one who comes to the king; the evening pictures
// of deals/medusa-pictures.js take any of them. Drawn on the grid of the people kit: x 0-11 is the body, y 0 the top of the head,
// y 24 the floor, everybody looks to the right. Every snake has an outline of its own, so that they stay apart.
const MEDUSA = 'madame-dusa';
const MEDUSA_LOOK = 1;
const MEDUSA_LOOKS = [];
{
  const P = PALETTE;
  const T = SKIN_TONES;
  const { dots, paint, headOf } = LOOK_TOOLS;

  // part: draws something with an outline of its own; bare: without one
  const medusa = (draw) => ({
    isWithoutOutline: true,
    animal: (layer, pose) => {
      const left = SPRITE.footX - 6;
      const top = SPRITE.footY - 24;
      const bare = gridBrush(layer, left, top, false);
      const part = (paintPart) => layer.outlined((inner) => {
        const brush = gridBrush(inner, left, top, false);
        paintPart(brush);
      });
      draw(part, bare, pose);
    },
  });

  // All squares on the way from point to point.
  const wayAlong = (points) => {
    const squares = [];
    points.slice(1).forEach(([toX, toY], index) => {
      const [fromX, fromY] = points[index];
      const steps = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY));
      for (let step = 0; step < steps; step += 1) {
        const x = Math.round(fromX + ((toX - fromX) * step) / steps);
        const y = Math.round(fromY + ((toY - fromY) * step) / steps);
        squares.push([x, y]);
      }
    });
    return [...squares, points.at(-1)];
  };

  // A snake from its root on the head to its own head. looks: 1 to the right, -1 to the left; bands: every so many squares a dark ring
  const snake = (part, bare, points, { ramp, ring = ramp[1], bands = 0, looks = 1, isAsleep = false, hasTongue = false }) => {
    const squares = wayAlong(points);
    const [endX, endY] = points.at(-1);
    const from = looks > 0 ? endX - 1 : endX - 2;
    part((brush) => {
      squares.forEach(([x, y], index) => {
        const isRing = bands > 0 && index % bands === bands - 1;
        brush(x, y, 2, 2, isRing ? ring : ramp[2]);
        if (!isRing) brush(x, y, 1, 1, ramp[3]);
      });
      brush(from, endY - 1, 5, 3, ramp[3]);
      brush(from + (looks > 0 ? 0 : 1), endY - 2, 4, 1, ramp[3]);
      brush(from, endY + 1, 5, 1, ramp[2]);
      brush(from + 1, endY - 2, 2, 1, ramp[4]);
    });
    const eye = looks > 0 ? from + 3 : from + 1;
    bare(eye, endY - 1 + (isAsleep ? 1 : 0), 1, 1, OUTLINE);
    if (isAsleep) bare(eye - looks, endY, 1, 1, OUTLINE);
    if (!hasTongue) return;
    const tongue = looks > 0 ? from + 5 : from - 2;
    bare(tongue, endY, 2, 1, P.red[3]);
  };

  // Shoulders, a slim waist and a dress down to the floor. The right arm reaches out, the left one hangs down.
  const dress = (part, { cloth, skin, sleeve = skin, belt = P.gold[3], wide = 3, reach = 13 }) => part((brush) => {
    brush(5, 9, 2, 2, skin[2]);
    brush(3, 10, 6, 2, skin[3]);
    brush(3, 11, 6, 5, cloth[3]);
    brush(7, 11, 2, 5, cloth[2]);
    brush(1, 11, 2, 5, sleeve[3]);
    brush(1, 16, 2, 2, skin[3]);
    for (let y = 16; y < 24; y += 1) {
      const spread = Math.round(((y - 15) / 8) * wide);
      const from = 3 - spread;
      const width = 6 + spread * 2;
      brush(from, y, width, 1, cloth[3]);
      brush(from + 1, y, 1, 1, cloth[4]);
      brush(from + width - 3, y, 3, 1, cloth[2]);
    }
    [18, 20, 22].forEach((y) => brush(5, y, 1, 2, cloth[2]));
    brush(3, 15, 6, 1, belt);
    brush(8, 12, reach - 8, 2, sleeve[3]);
    brush(8, 14, reach - 8, 1, sleeve[1]);
  });
  const handAt = (part, skin, x, y) => part((brush) => { brush(x, y, 2, 2, skin[3]); brush(x, y + 2, 2, 1, skin[2]); });
  const face = (part, pose, skin, lips = P.red[2]) => part((brush) => {
    headOf(brush, pose, { skin, lips, lashes: true, chin: 4 });
    dots(brush, [[4, 6], [9, 6]], P.pink[2]);
  });
  // The top of the head, where the snakes grow.
  const scalp = (part, ramp) => part((brush) => {
    brush(2, -2, 8, 3, ramp[2]);
    brush(1, -1, 2, 6, ramp[2]);
    brush(3, -2, 4, 1, ramp[3]);
    brush(9, -1, 2, 4, ramp[1]);
  });

  // ---- 1: green snakes stand up like the rays of the sun; sun glasses, a white dress and a small golden man as a sample
  const GOLDEN_MAN = ['..hgd..', '..hgd..', '...g...', '.hgggd.', 'hgggggd', 'g.ggd.d', 'g.ggd.d', '..g.d..', '..g.d..', '..g.d..', '.wwwww.'];
  const goldenMan = (part, x, y) => part((brush) => paint(brush, GOLDEN_MAN, { h: P.gold[4], g: P.gold[3], d: P.gold[2], w: P.wood[2] }, x, y));
  const sunGlasses = (bare) => {
    bare(2, 4, 8, 1, OUTLINE);
    bare(4, 4, 3, 2, OUTLINE);
    bare(8, 4, 3, 2, OUTLINE);
    dots(bare, [[4, 4], [8, 4]], P.blue[4]);
  };
  const withSunGlasses = medusa((part, bare, pose) => {
    const skin = T.light;
    const ramp = P.green;
    const rays = [
      { points: [[1, 3], [-3, 4], [-6, 2], [-9, 4]], looks: -1 },
      { points: [[1, 0], [-3, -1], [-6, -5], [-9, -4]], looks: -1, hasTongue: true },
      { points: [[3, -2], [0, -7], [0, -10], [-3, -13]], looks: -1 },
      { points: [[8, -2], [11, -6], [10, -10], [13, -13]], looks: 1, hasTongue: true },
      { points: [[9, 0], [14, -1], [15, -5], [18, -5]], looks: 1 },
      { points: [[5, -2], [6, -8], [4, -12], [5, -17]], looks: 1 },
    ];
    rays.forEach(({ points, ...how }) => snake(part, bare, points, { ramp, bands: 5, ...how }));
    dress(part, { cloth: P.white, skin, reach: 15 });
    face(part, pose, skin);
    scalp(part, ramp);
    sunGlasses(bare);
    goldenMan(part, 13, 1);
    handAt(part, skin, 15, 12);
  });

  // ---- 2: a head scarf, and the snakes look out from under it; a basket on the arm
  const scarf = (part, bare, cloth) => {
    part((brush) => {
      brush(1, -3, 10, 4, cloth[3]);
      brush(3, -4, 6, 1, cloth[3]);
      brush(0, -1, 3, 9, cloth[3]);
      brush(0, 5, 2, 4, cloth[2]);
      brush(2, 8, 3, 2, cloth[2]);
      brush(4, 9, 5, 2, cloth[3]); // the knot under the chin
      brush(4, 11, 2, 2, cloth[2]);
      brush(7, 11, 2, 2, cloth[2]);
      brush(10, -1, 1, 5, cloth[2]);
      brush(3, -4, 3, 1, cloth[4]);
    });
    dots(bare, [[3, -2], [7, -3], [9, -1], [5, 0], [1, 2], [1, 5]], P.white[4]);
  };
  const basket = (part, bare, x, y) => {
    part((brush) => {
      brush(x + 1, y - 4, 1, 4, P.wood[3]);
      brush(x + 6, y - 4, 1, 4, P.wood[2]);
      brush(x + 2, y - 5, 4, 1, P.wood[3]);
    });
    part((brush) => {
      brush(x, y, 8, 5, P.wood[3]);
      brush(x - 1, y, 10, 2, P.wood[4]);
      brush(x + 6, y + 2, 2, 3, P.wood[2]);
    });
    [1, 4].forEach((step) => bare(x + step, y + 3, 2, 1, P.wood[1]));
  };
  const withScarf = medusa((part, bare, pose) => {
    const skin = T.tan;
    const ramp = P.leaf;
    snake(part, bare, [[2, 2], [-3, 2], [-6, 0]], { ramp, looks: -1, hasTongue: true });
    snake(part, bare, [[2, 7], [-3, 8], [-5, 10], [-7, 8]], { ramp, looks: -1 });
    snake(part, bare, [[6, -2], [4, -7], [6, -10], [9, -10]], { ramp, looks: 1, hasTongue: true });
    dress(part, { cloth: P.blue, skin, sleeve: P.blue, belt: P.white[2], wide: 3, reach: 15 });
    part((brush) => { brush(3, 16, 5, 7, P.white[3]); brush(3, 16, 1, 7, P.white[4]); brush(3, 22, 5, 1, P.white[1]); });
    face(part, pose, skin);
    scarf(part, bare, P.red);
    snake(part, bare, [[8, 0], [12, 1], [13, 2]], { ramp, looks: 1 });
    basket(part, bare, 12, 18);
    handAt(part, skin, 15, 12);
  });

  // ---- 3: at the hairdresser: every snake is rolled up on a pink curler; a striped gown, and the comb in her hand
  const curler = (part, bare, x, y, looks, ramp) => {
    const head = looks > 0 ? x + 6 : x - 4;
    const front = looks > 0 ? head + 4 : head - 1;
    part((brush) => {
      brush(x, y, 6, 4, P.blue[3]);
      brush(x, y, 6, 1, P.blue[4]);
      brush(x, y + 3, 6, 1, P.blue[2]);
      [1, 4].forEach((step) => { brush(x + step, y, 1, 4, ramp[3]); brush(x + step, y + 3, 1, 1, ramp[2]); });
    });
    part((brush) => {
      brush(head, y, 4, 3, ramp[3]);
      brush(front, y + 1, 1, 2, ramp[3]);
      brush(head, y, 3, 1, ramp[4]);
      brush(head, y + 3, 4, 1, ramp[2]);
    });
    bare(looks > 0 ? head + 2 : head + 1, y + 1, 1, 1, OUTLINE);
    bare(looks > 0 ? front + 1 : front - 1, y + 2, 1, 1, P.red[3]);
  };
  const atTheHairdresser = medusa((part, bare, pose) => {
    const skin = T.green;
    const ramp = P.gold;
    curler(part, bare, -4, 3, -1, ramp);
    curler(part, bare, 9, 3, 1, ramp);
    part((brush) => { brush(4, 20, 2, 4, P.black[2]); brush(8, 20, 2, 4, P.black[1]); brush(4, 22, 3, 2, P.red[2]); brush(8, 22, 3, 2, P.red[2]); });
    part((brush) => { // the gown of the hairdresser hides everything else
      for (let y = 10; y < 21; y += 1) {
        const spread = Math.min(4, Math.round((y - 9) / 2));
        const isPink = y % 4 < 2;
        brush(3 - spread, y, 6 + spread * 2, 1, isPink ? P.pink[3] : P.white[4]);
        brush(6 + spread, y, 3, 1, isPink ? P.pink[2] : P.white[2]);
      }
      brush(3, 9, 6, 1, P.pink[2]);
    });
    part((brush) => { brush(1, -2, 10, 6, ramp[2]); });
    face(part, pose, skin, P.red[3]);
    part((brush) => { brush(2, -1, 8, 2, ramp[2]); });
    curler(part, bare, -2, -3, -1, ramp);
    curler(part, bare, 7, -3, 1, ramp);
    curler(part, bare, 3, -8, 1, ramp);
    part((brush) => { // the comb
      brush(15, 9, 2, 9, P.white[2]);
      [9, 11, 13].forEach((y) => brush(17, y, 2, 1, P.white[4]));
    });
    part((brush) => { brush(9, 15, 5, 2, P.pink[3]); brush(9, 16, 5, 1, P.pink[2]); });
    handAt(part, skin, 14, 15);
  });

  // ---- 4: one very large snake lies on her head like a turban and sleeps; a purple evening dress and a cup of tea
  const thickSnake = (part, bare, points, ramp) => { // light above, dark below, and dark patches on the back
    const squares = wayAlong(points);
    part((brush) => {
      squares.forEach(([x, y]) => brush(x, y, 2, 5, ramp[2]));
      squares.forEach(([x, y]) => brush(x, y, 2, 4, ramp[3]));
      squares.forEach(([x, y]) => brush(x, y, 1, 1, ramp[4]));
    });
    squares.forEach(([x, y], index) => { if (index % 5 < 3 && index > 1 && index < squares.length - 2) bare(x, y + 1, 1, index % 5 === 1 ? 3 : 2, ramp[1]); });
  };
  const python = (part, bare) => {
    const ramp = P.gold;
    part((brush) => { brush(-4, -3, 3, 8, ramp[3]); brush(-4, 4, 2, 4, ramp[2]); brush(-5, 7, 2, 2, ramp[2]); brush(-4, -3, 1, 7, ramp[4]); }); // the tail
    [0, 3].forEach((y) => bare(-3, y, 2, 1, ramp[1]));
    thickSnake(part, bare, [[2, -12], [6, -13], [10, -11]], ramp);
    thickSnake(part, bare, [[-2, -7], [5, -9], [12, -7]], ramp);
    thickSnake(part, bare, [[-4, -3], [5, -5], [13, -3]], ramp);
    part((brush) => { // the head lies on the lowest coil and sleeps
      brush(9, -9, 11, 5, ramp[3]);
      brush(10, -10, 7, 1, ramp[4]);
      brush(20, -8, 1, 3, ramp[3]);
      brush(10, -5, 10, 1, ramp[2]);
    });
    bare(15, -7, 3, 1, OUTLINE);
    bare(21, -6, 2, 1, P.red[3]);
    bare(10, -8, 2, 2, ramp[1]);
  };
  const cupOfTea = (part, bare, x, y) => {
    part((brush) => { brush(x, y, 5, 4, P.white[4]); brush(x + 4, y, 1, 4, P.white[2]); brush(x + 5, y + 1, 1, 2, P.white[2]); brush(x - 1, y + 4, 7, 1, P.white[3]); });
    bare(x, y, 4, 1, P.orange[2]);
  };
  const withPython = medusa((part, bare, pose) => {
    const skin = T.dark;
    dress(part, { cloth: P.purple, skin, sleeve: P.purple, wide: 4 });
    part((brush) => { dots(brush, [[4, 11], [5, 12], [6, 12], [7, 11]], P.gold[4]); });
    face(part, pose, skin, P.red[3]);
    python(part, bare);
    cupOfTea(part, bare, 14, 9);
    handAt(part, skin, 13, 12);
  });

  // ---- 5: long blue snakes hang down like hair, and lift their heads at the end; the apron and the hammer of a sculptor
  const withHammer = medusa((part, bare, pose) => {
    const skin = T.tan;
    const ramp = P.blue;
    const rings = { ramp, ring: P.gold[3], bands: 4 };
    snake(part, bare, [[1, 0], [-3, 2], [-4, 6], [-7, 8]], { ...rings, looks: -1, hasTongue: true });
    snake(part, bare, [[2, -1], [-1, 4], [-1, 11], [-4, 15], [-7, 15]], { ...rings, looks: -1 });
    snake(part, bare, [[9, 0], [13, 1], [14, 3], [17, 2]], { ...rings, looks: 1, hasTongue: true });
    dress(part, { cloth: P.white, skin, sleeve: P.white, belt: P.white[2], wide: 2, reach: 14 });
    part((brush) => { // the leather apron
      brush(4, 11, 4, 5, P.dirt[3]);
      brush(3, 15, 6, 7, P.dirt[3]);
      brush(7, 11, 2, 11, P.dirt[2]);
      brush(4, 18, 3, 2, P.dirt[1]);
    });
    face(part, pose, skin);
    snake(part, bare, [[9, -1], [10, 4], [10, 7], [13, 8]], { ...rings, looks: 1 });
    part((brush) => { brush(1, -2, 10, 3, ramp[2]); brush(2, -3, 8, 1, ramp[3]); brush(1, 0, 2, 4, ramp[2]); brush(9, 0, 2, 2, ramp[2]); });
    [[3, -3], [2, -1], [1, 1], [8, -3], [9, -1]].forEach(([x, y]) => bare(x, y, 1, 2, P.gold[3]));
    bare(6, -3, 1, 3, ramp[1]); // the parting
    part((brush) => { brush(15, 11, 2, 11, P.wood[3]); brush(16, 11, 1, 11, P.wood[2]); });
    part((brush) => { brush(13, 19, 7, 4, P.stone[3]); brush(13, 19, 7, 1, P.stone[4]); brush(18, 20, 2, 3, P.stone[2]); });
    handAt(part, skin, 15, 12);
  });

  MEDUSA_LOOKS.push(
    { number: 1, name: 'Sun glasses', look: withSunGlasses },
    { number: 2, name: 'Head scarf', look: withScarf },
    { number: 3, name: 'At the hairdresser', look: atTheHairdresser },
    { number: 4, name: 'One large snake', look: withPython },
    { number: 5, name: 'The sculptor', look: withHammer },
  );
  MEDUSA_LOOKS.forEach(({ number, look }) => { look.id = `today-${MEDUSA}-${number}`; });
  TODAYS_LOOKS[MEDUSA] = MEDUSA_LOOKS.find(({ number }) => number === MEDUSA_LOOK).look;
}
