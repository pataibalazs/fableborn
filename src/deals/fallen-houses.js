// The floating machine has flown away, see "accident-doctor-downside": without it everything that was up in the air has fallen down.
{
  const P = PALETTE;
  const SHADE_ON_GRASS = 'rgba(20, 10, 40, .4)';

  // A brush that leans: first the rows go aside, then the columns go down. "turn" is how steep it is, and no square gets lost.
  const leaningBrush = (part, x, y, turn) => (right, down, wide, tall, color) => {
    for (let row = down; row < down + tall; row += 1) {
      for (let column = right; column < right + wide; column += 1) {
        const aside = column - Math.round(row * turn);
        const lower = row + Math.round(aside * turn);
        part.rect(x + aside, y + lower, 1, 1, color);
      }
    }
  };
  // The same brush for a house that has turned over: what was up is down, and what was left is right.
  const upsideDown = (brush, houseWide) => (right, down, wide, tall, color) => brush(houseWide - right - wide, -down - tall, wide, tall, color);

  // A house of the good picture, a little nearer. 0, 0 is the lower left corner of its wall.
  const WALL_TALL = 9;
  const ROOF_STEEP = 1.45; // how much narrower every row of the roof is, on both sides
  const drawFallenHouse = (brush, light, { wide = 16, windowAt = 2, isTurnedOver = false } = {}) => {
    const { plaster, roof, wood, black } = P;
    const roofRows = Math.round((wide / 2 + 2) / ROOF_STEEP);
    brush(0, -WALL_TALL, wide, WALL_TALL, plaster[2]);
    brush(isTurnedOver ? 0 : wide - 3, -WALL_TALL, 3, WALL_TALL, plaster[1]); // the shade is always on the right
    for (let row = 0; row < roofRows; row += 1) {
      const inset = Math.round(row * ROOF_STEEP);
      brush(inset - 2, -WALL_TALL - 1 - row, wide + 4 - inset * 2, 1, row % 3 === 1 ? roof[1] : roof[2]);
    }
    brush(windowAt, -7, 4, 4, light);
    brush(wide - 7, -7, 4, 7, wood[2]);
    brush(wide - 5, -4, 1, 1, black[2]);
  };
  const drawCrack = (brush) => [[7, -9, 2], [6, -7, 2], [7, -5, 2], [6, -3, 2]].forEach(([right, down, tall]) => brush(right, down, 1, tall, P.brown[0]));

  // The houses were tied to this peg. What is left of the rope lies on the grass.
  const PEG = [26, 44];
  const drawPeg = (layer) => layer.outlined((part) => part.rect(...PEG, 2, 5, P.wood[3]));
  const drawRopeOnGrass = (layer, x, y) => [[0, 0, 2], [2, 1, 2], [4, 0, 2], [6, 1, 1], [6, -1, 1]].forEach(([right, down, wide]) => layer.rect(x + right, y + down, wide, 1, P.gold[wide === 1 ? 3 : 2]));

  const drawFallenMeadow = (layer) => {
    drawEveningOutside(layer);
    fillCorners(layer, [[0, 40], [24, 36], [60, 38], [96, 35], [96, 52], [0, 52]], P.grass[1]);
    [[0, 40, 24, 36], [24, 36, 60, 38], [60, 38, 96, 35]].forEach((edge) => layer.line(...edge, P.grass[2]));
  };
  const drawMachinesMoon = (layer, x, y) => {
    drawGlow(layer, x, y, 17, '255, 243, 207', 0.05);
    fillDisc(layer, x, y, 11, P.plaster[4]);
    [[-6, -4, 2], [6, -6, 1], [5, 6, 2], [-5, 6, 1]].forEach(([right, down, radius]) => fillDisc(layer, x + right, y + down, radius, P.plaster[3]));
  };
  // The machine of the good picture, x is its middle and y its lower edge.
  const drawLostMachine = (layer, x, y) => layer.outlined((part) => {
    const { stone, black } = P;
    part.rect(x - 4, y - 8, 8, 8, stone[2]);
    part.rect(x - 4, y - 8, 8, 1, stone[4]);
    part.rect(x + 2, y - 8, 2, 8, stone[3]);
    part.rect(x - 1, y - 11, 2, 3, black[3]);
    part.rect(x - 3, y - 5, 4, 3, P.gold[3]); // the same light as on the doctor's belt
    part.rect(x - 2, y - 4, 2, 1, P.teal[4]);
  });
  // A piece of rope that hangs in waves, with a frayed end.
  const drawTornRope = (layer, x, y, steps) => {
    steps.forEach((aside, step) => layer.rect(x + aside, y + step, 1, 1, P.gold[step % 3 === 2 ? 3 : 2]));
    const last = x + steps[steps.length - 1];
    layer.dot(last - 1, y + steps.length, P.gold[3]);
    layer.dot(last + 1, y + steps.length, P.gold[3]);
  };

  // Doctor Downside stands the right way up for once. He is a little taller than others.
  const standingDoctor = {
    ...LOOK_TOOLS.figure((brush, pose) => {
      const { black, brown, white, red, gold, teal } = P;
      brush(2, 20, 4, 7, black[3]);
      brush(7, 20, 4, 7, black[2]);
      brush(2, 27, 5, 2, brown[2]);
      brush(7, 27, 5, 2, brown[1]);
      LOOK_TOOLS.chest(brush, white, SKIN_TONES.tan, { left: 'none', right: 'none' });
      brush(1, 10, 10, 12, white[3]);
      brush(1, 10, 2, 12, white[4]);
      brush(8, 11, 3, 11, white[2]);
      brush(5, 10, 3, 7, red[3]);
      brush(5, 17, 1, 5, white[1]);
      brush(2, 16, 8, 3, black[2]);
      brush(4, 16, 4, 3, gold[3]);
      brush(5, 17, 2, 1, teal[1]); // the belt is out
      const skin = SKIN_TONES.tan;
      LOOK_TOOLS.headOf(brush, pose, { skin });
      if (!pose.eyesClosed) [5, 8].forEach((eye) => { // he looks up
        brush(eye, 5, 1, 1, skin[3]);
        brush(eye, 3, 1, 1, OUTLINE);
      });
      LOOK_TOOLS.shortHair(brush, black);
    }, 5),
    id: 'standing-doctor-downside',
  };
  const drawLimb = (part, [fromX, fromY], [toX, toY], sleeve, skin) => { // two squares thick, with a hand
    const steps = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY));
    for (let step = 0; step < steps; step += 1) part.rect(between(fromX, toX, step / steps), between(fromY, toY, step / steps), 2, 2, sleeve);
    part.rect(toX, toY, 2, 2, skin);
  };
  const drawDazedStars = (layer, x, y) => [[-8, 1], [-1, -2], [6, 1]].forEach(([right, down]) => {
    layer.rect(x + right - 1, y + down, 3, 1, P.gold[4]);
    layer.rect(x + right, y + down - 1, 1, 3, P.gold[4]);
  });

  const drawDanglingLegs = (part, x, y) => [x - 3, x + 1].forEach((left) => {
    part.rect(left, y, 2, 3, P.skin[3]);
    part.rect(left, y + 3, 2, 2, P.brown[1]);
  });

  // The first house sits crooked beside its place, and its wall has a crack.
  const drawCrookedHouse = (layer) => {
    layer.rect(1, 48, 18, 2, SHADE_ON_GRASS);
    layer.outlined((part) => {
      const brush = leaningBrush(part, 3, 44, 0.22);
      drawFallenHouse(brush, P.gold[3]);
      drawCrack(brush);
    });
  };
  // The second one stands on its pointed roof, and the earth that was under it is on top.
  const TURNED_HOUSE = { x: 36, y: 34, wide: 20, windowAt: 8 };
  const drawHouseOnItsRoof = (layer) => {
    const { x, y, wide, windowAt } = TURNED_HOUSE;
    layer.rect(x + 2, 50, 16, 1, SHADE_ON_GRASS);
    layer.outlined((part) => {
      const straight = leaningBrush(part, x, y, 0);
      const brush = upsideDown(straight, wide);
      drawFallenHouse(brush, P.blue[4], { wide, windowAt, isTurnedOver: true });
      part.rect(x - 1, y - 2, wide + 2, 2, P.brown[2]);
      part.rect(x + 2, y - 3, wide - 4, 1, P.brown[1]);
    });
    [[-4, 2], [-3, 1], [2, 1], [3, 2]].forEach(([right, tall]) => layer.rect(x + wide / 2 + right, 51 - tall, 1, tall, P.grass[3])); // the ridge has gone into the grass
  };

  function drawFallenHouses(layer) {
    const neighbour = { hair: 'gold', top: 'red', skirt: true };
    drawFallenMeadow(layer);
    drawMachinesMoon(layer, 71, 12);
    drawPeg(layer);
    drawRopeOnGrass(layer, PEG[0] + 3, PEG[1] + 3);
    drawCrookedHouse(layer);
    drawHouseOnItsRoof(layer);

    // the neighbour sits at its edge, and is dazed
    putFigure(layer, neighbour, 51, 36, { isTired: true });
    layer.outlined((part) => drawDanglingLegs(part, 51, 33));
    drawDazedStars(layer, 51, 6);

    // the machine flies off, and the doctor has only the other end of its rope
    drawTornRope(layer, 71, 16, [0, 0, 1, 1, 0, 0, -1, -1]);
    drawLostMachine(layer, 71, 15);
    layer.rect(79, 50, 13, 1, SHADE_ON_GRASS);
    putFigure(layer, standingDoctor, 85, 50, { isFlipped: true });
    layer.outlined((part) => drawLimb(part, [88, 32], [89, 39], P.white[2], SKIN_TONES.tan[3]));
    drawTornRope(layer, 74, 30, [0, -1, -1, -1, 0, 0, 1, 1]);
    layer.outlined((part) => drawLimb(part, [80, 33], [74, 29], P.white[2], SKIN_TONES.tan[3]));
  }

  LATE_PICTURES['accident-doctor-downside'] = drawFallenHouses;
}
