// The friends of Al Liance have had a quarrel at dinner, see "accident-al-liance": the soup is everywhere, and the kings go home.
{
  const P = PALETTE;
  const { width } = DEAL_PICTURE;
  const DOOR = { left: 2, right: 82, top: 11, wide: 12, tall: 31 };
  const SOUP = P.orange;

  // An open door with the night behind it: this is the way home.
  const drawOpenDoor = (layer, x, { hasMoon = false } = {}) => {
    const { top, wide, tall } = DOOR;
    const isLeft = x < width / 2;
    layer.outlined((part) => part.rect(x - 2, top - 2, wide + 4, tall + 2, P.wood[3]));
    layer.rect(x, top, wide, tall, P.blue[0]);
    layer.rect(x, top + 14, wide, tall - 14, '#24296b');
    layer.rect(x, top + 24, wide, tall - 24, P.grass[0]);
    layer.rect(x, top + 24, wide, 1, P.grass[1]);
    layer.rect(x + 3, top + 27, 6, tall - 27, P.brown[2]); // the path
    [[2, 9], [9, 12], [5, 16]].forEach(([right, down]) => layer.dot(x + right, top + down, P.white[4]));
    if (hasMoon) fillDisc(layer, x + 7, top + 5, 2, P.plaster[4]);
    layer.outlined((part) => { // the door itself stands open
      const leaf = isLeft ? x + wide + 1 : x - 4;
      part.rect(leaf, top - 1, 3, tall + 3, P.wood[2]);
      part.rect(isLeft ? leaf + 2 : leaf, top + 15, 1, 2, P.gold[3]);
    });
  };
  const drawQuarrelRoom = (layer) => {
    drawEveningRoom(layer, P.red);
    drawOpenDoor(layer, DOOR.left);
    drawOpenDoor(layer, DOOR.right, { hasMoon: true });
  };

  // The table with the bowl that has been turned over. The soup runs over the edge.
  const TABLE = { x: 32, y: 36, wide: 32 };
  // A bowl that lies on its side: on the left its small foot, on the right its open mouth. x is its left edge and y the table.
  const drawBowlOnItsSide = (part, x, y) => {
    part.rect(x, y - 8, 1, 5, P.white[1]); // the foot
    part.rect(x + 1, y - 8, 1, 5, P.white[2]);
    [[2, 7], [3, 9], [4, 9], [5, 11]].forEach(([right, tall]) => part.rect(x + right, y - 6 - (tall - 1) / 2, 1, tall, P.white[3]));
    part.rect(x + 7, y - 12, 3, 13, P.white[4]); // the rim
    part.rect(x + 6, y - 11, 5, 11, P.white[4]);
    part.rect(x + 8, y - 11, 1, 11, P.black[2]); // it is hollow
    part.rect(x + 7, y - 10, 3, 9, P.black[2]);
    part.rect(x + 7, y - 4, 3, 3, SOUP[2]);
    part.rect(x + 8, y - 3, 4, 2, SOUP[3]);
    part.rect(x + 8, y - 1, 7, 1, SOUP[3]);
  };
  const drawQuarrelTable = (layer) => {
    const { x, y, wide } = TABLE;
    layer.outlined((part) => {
      part.rect(x, y, wide, 3, P.wood[4]);
      part.rect(x + 3, y + 3, wide - 6, 9, P.wood[2]);
    });
    layer.outlined((part) => drawBowlOnItsSide(part, x, y));
    layer.rect(x + 6, y, 20, 2, SOUP[3]);
    layer.rect(x + 9, y, 9, 1, SOUP[4]);
    [[7, 5], [12, 9], [18, 4], [23, 7]].forEach(([right, long]) => layer.rect(x + right, y + 1, 2, long, SOUP[3]));
    layer.rect(x + 8, 48, 12, 2, SOUP[3]);
    layer.rect(x + 10, 48, 4, 1, SOUP[4]);
  };

  // Somebody without arms: those are drawn apart.
  const putArmless = (layer, look, x, floor, { isFlipped = false, ...pose } = {}) => {
    const { legs, body, head } = personSprite(look, { ...STANDING, armsHidden: true, handsHidden: true, ...pose }, isFlipped, 1);
    [legs, body, head].forEach((part) => layer.stamp(part, x - SPRITE.footX, floor - SPRITE.footY));
  };
  const drawSleeve = (part, [fromX, fromY], [toX, toY], ramp) => { // two squares thick, with a hand
    const steps = Math.max(1, Math.abs(toX - fromX), Math.abs(toY - fromY));
    for (let step = 0; step < steps; step += 1) part.rect(between(fromX, toX, step / steps), between(fromY, toY, step / steps), 2, 2, ramp[2]);
    part.rect(toX, toY, 2, 2, P.skin[3]);
  };
  // Places on a king: forward from his middle, up from his feet. He looks to the right, or to the left if he is flipped.
  const kingBrush = (part, x, floor, isFlipped) => (forward, up, wide, tall, color) => part.rect(isFlipped ? x - forward - wide : x + forward, floor - up, wide, tall, color);
  const drawAngryBrows = (layer, x, floor, isFlipped) => {
    const brush = kingBrush(layer, x, floor, isFlipped);
    [[-2, 21], [-1, 20], [2, 20], [3, 21]].forEach(([forward, up]) => brush(forward, up, 1, 1, P.brown[1]));
  };
  const drawCrownAt = (layer, x, floor, isFlipped, higher = 0) => layer.outlined((part) => {
    const brush = kingBrush(part, x, floor - higher, isFlipped);
    brush(-4, 26, 8, 3, P.gold[3]);
    [-4, -1, 3].forEach((spike) => brush(spike, 28, 1, 2, P.gold[3]));
    brush(-4, 24, 8, 1, P.gold[1]);
  });
  const drawSuitcase = (part, x, y) => { // x and y are the hand that holds it
    part.rect(x - 1, y + 1, 4, 1, P.black[3]);
    part.rect(x - 4, y + 3, 10, 6, P.brown[3]);
    part.rect(x - 4, y + 3, 10, 1, P.brown[4]);
    [-2, 3].forEach((right) => part.rect(x + right, y + 3, 1, 6, P.gold[3]));
  };
  // The soup has hit the one king in the chest and on the crown.
  const drawSoupOnRobe = (layer, x, floor, isFlipped) => {
    const brush = kingBrush(layer, x, floor, isFlipped);
    brush(-2, 14, 5, 1, SOUP[3]);
    brush(-4, 13, 8, 3, SOUP[3]);
    brush(-3, 10, 6, 2, SOUP[3]);
    brush(-2, 8, 1, 3, SOUP[3]);
    brush(1, 8, 1, 4, SOUP[3]);
    brush(-2, 13, 3, 1, SOUP[4]);
    [[-5, 9], [3, 9]].forEach(([forward, up]) => brush(forward, up, 1, 1, SOUP[3]));
  };
  const drawSoupOnCrown = (layer, x, floor, isFlipped) => {
    const brush = kingBrush(layer, x, floor, isFlipped);
    brush(-4, 26, 3, 2, SOUP[3]);
    brush(-4, 24, 1, 4, SOUP[3]);
  };
  // The bowl has landed upside down on the crown of the other one, a little aslant, and the soup runs down.
  const drawBowlTurnedOver = (part, x, y, slope = 0) => { // x is its middle and y its rim
    for (let right = -5; right <= 5; right += 1) {
      const rim = y + Math.round(right * slope);
      const aside = Math.abs(right);
      const side = right < 2 ? P.white[3] : P.white[2];
      if (aside < 3) part.rect(x + right, rim - 6, 1, 2, P.white[1]); // its foot is up
      if (aside < 4) part.rect(x + right, rim - 4, 1, 1, side);
      if (aside < 5) part.rect(x + right, rim - 3, 1, 2, side);
      part.rect(x + right, rim - 1, 1, 1, P.white[4]);
      if (aside < 5) part.rect(x + right, rim, 1, 1, SOUP[3]);
    }
  };
  const drawBowlOnKing = (layer, x, floor, isFlipped, higher = 0) => {
    const middle = isFlipped ? x - 1 : x;
    const brush = kingBrush(layer, x, floor, isFlipped);
    brush(-4, 27, 2, 4, SOUP[3]);
    brush(-5, 23, 2, 6, SOUP[3]);
    brush(2, 27, 2, 3, SOUP[3]);
    layer.outlined((part) => drawBowlTurnedOver(part, middle, floor - 27 - higher, isFlipped ? 0.28 : -0.28));
    brush(-4, 27, 1, 3, SOUP[3]);
    brush(-5, 20, 1, 3, SOUP[3]);
  };

  // Al Liance has no friends any more, and one of his feathers hangs down.
  const leftAloneLook = {
    ...LOOK_TOOLS.figure((brush, pose, legs) => {
      const skin = SKIN_TONES.tan;
      legs(P.brown);
      LOOK_TOOLS.chest(brush, P.green, skin, { left: 'none', right: 'none' });
      for (let step = 0; step < 7; step += 1) brush(2 + step, 10 + step, 3, 1, P.gold[3]);
      brush(8, 16, 2, 2, P.gold[3]);
      LOOK_TOOLS.headOf(brush, pose, { skin });
      LOOK_TOOLS.shortHair(brush, P.brown);
      brush(1, -2, 10, 2, P.green[3]);
    }),
    id: 'al-liance-left-alone',
  };
  const drawSadFeathers = (layer, x, floor) => layer.outlined((part) => {
    [[-4, 31, P.red], [-2, 30, P.gold], [0, 31, P.blue]].forEach(([right, up, ramp]) => part.rect(x + right, floor - up, 2, 6, ramp[3]));
    part.rect(x + 4, floor - 27, 3, 2, P.pink[3]);
    part.rect(x + 6, floor - 26, 2, 5, P.pink[3]);
  });

  function drawQuarrelDinner(layer) {
    const [oneKing, , otherKing] = FOREIGN_KINGS;
    const kingLook = ({ top, beard }) => ({ hair: 'white', top, beard });
    const friend = { x: 48, floor: 43 };
    drawQuarrelRoom(layer);

    // he does not know what to do
    drawSadFeathers(layer, friend.x, friend.floor);
    putArmless(layer, leftAloneLook, friend.x, friend.floor, { eyesClosed: true });
    layer.outlined((part) => {
      drawSleeve(part, [friend.x - 6, friend.floor - 13], [friend.x - 10, friend.floor - 11], P.green);
      drawSleeve(part, [friend.x + 4, friend.floor - 13], [friend.x + 8, friend.floor - 11], P.green);
    });
    drawQuarrelTable(layer);

    // one king goes home to the left, and the other one to the right
    const left = { x: 21, floor: 48, isFlipped: true };
    const right = { x: 74, floor: 48, isFlipped: false };
    putArmless(layer, kingLook(oneKing), left.x, left.floor, left);
    drawCrownAt(layer, left.x, left.floor, left.isFlipped, -1);
    drawSoupOnRobe(layer, left.x, left.floor, left.isFlipped);
    drawSoupOnCrown(layer, left.x, left.floor, left.isFlipped);
    drawAngryBrows(layer, left.x, left.floor, left.isFlipped);
    putArmless(layer, kingLook(otherKing), right.x, right.floor, right);
    drawCrownAt(layer, right.x, right.floor, right.isFlipped, -1);
    drawBowlOnKing(layer, right.x, right.floor, right.isFlipped);
    drawAngryBrows(layer, right.x, right.floor, right.isFlipped);
    layer.outlined((part) => {
      drawSuitcase(part, left.x - 10, left.floor - 9);
      drawSuitcase(part, right.x + 9, right.floor - 9);
      drawSleeve(part, [left.x - 6, left.floor - 13], [left.x - 10, left.floor - 9], P[oneKing.top]);
      drawSleeve(part, [left.x + 4, left.floor - 13], [left.x + 5, left.floor - 8], P[oneKing.top]);
      drawSleeve(part, [right.x + 4, right.floor - 13], [right.x + 8, right.floor - 9], P[otherKing.top]);
      drawSleeve(part, [right.x - 6, right.floor - 13], [right.x - 7, right.floor - 8], P[otherKing.top]);
    });
  }

  LATE_PICTURES['accident-al-liance'] = drawQuarrelDinner;
}
