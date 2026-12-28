// The last evening of the bet with King Hops: our village shines when we win, his one when he does. They are drawn for 96 x 52
// squares.
{
  const BET = PALETTE;
  const BET_WIDE = 96;
  const BET_TALL = 52;
  const BET_LEFT = { isFlipped: true };

  // The grid of a person: x 0-11 is the body, y 0 the top of the head, y 24 the floor, everybody looks to the right.
  const betSadFace = (mouthColor, browColor) => (brush) => {
    brush(4, 4, 2, 1, browColor);
    brush(8, 4, 2, 1, browColor);
    brush(5, 8, 2, 1, mouthColor);
    brush(4, 9, 1, 1, mouthColor);
    brush(7, 9, 1, 1, mouthColor);
  };

  const betGladFace = (mouthColor, cornerColor) => (brush) => {
    brush(5, 8, 2, 1, mouthColor);
    brush(4, 7, 1, 1, cornerColor);
    brush(7, 7, 1, 1, cornerColor);
  };

  const betFurCollar = (brush) => {
    brush(0, 10, 12, 2, BET.white[4]);
    [[1, 11], [4, 10], [8, 11], [11, 10]].forEach(([x, y]) => brush(x, y, 1, 1, OUTLINE));
  };

  const betGoldChain = (brush) => {
    brush(3, 12, 6, 1, BET.gold[2]);
    brush(5, 13, 2, 2, BET.gold[4]);
  };

  const BET_KINGS = {
    red: { base: { hair: 'brown', beard: 'brown', top: 'red', legs: 'white', hat: 'lateGoldCrown' }, dress: betGoldChain, sad: [BET.red[0], BET.brown[2]], glad: [BET.red[0], BET.red[0]] },
    blue: { base: { hair: 'black', beard: 'black', top: 'blue', legs: 'black', hat: 'lateSilverCrown' }, dress: betFurCollar, sad: [BET.skin[2], BET.black[2]], glad: [BET.skin[1], BET.skin[0]] },
  };

  // ---- arms. Each one ends with a hand, and the thing in it is drawn below the hand.
  const betHand = (brush, x, y) => brush(x, y, 2, 2, BET.skin[3]);

  const betArms = {
    out: (brush, cloth) => { // to the front
      brush(10, 11, 3, 3, cloth[2]);
      brush(10, 11, 3, 1, cloth[3]);
      brush(12, 12, 2, 2, cloth[2]);
      betHand(brush, 14, 12);
    },
    up: (brush, cloth) => { // the front arm in the air
      brush(10, 10, 3, 3, cloth[2]);
      brush(12, 6, 2, 5, cloth[2]);
      betHand(brush, 12, 4);
    },
    backUp: (brush, cloth) => { // the other arm in the air; the cloak hides where it was
      brush(0, 13, 2, 5, cloth[2]);
      brush(-1, 10, 3, 3, cloth[3]);
      brush(-2, 6, 2, 5, cloth[3]);
      betHand(brush, -2, 4);
    },
    chest: (brush, cloth) => { // holds something that lies on the shoulder
      brush(8, 13, 4, 3, cloth[1]);
      brush(6, 11, 4, 2, cloth[2]);
      betHand(brush, 4, 10);
    },
  };

  const betEmptyBag = (brush, x, y) => { // it hangs upside down, there is nothing in it
    const { plaster } = BET;
    brush(x - 1, y + 1, 4, 5, plaster[1]);
    brush(x - 1, y + 1, 1, 5, plaster[2]);
    brush(x - 2, y + 6, 6, 2, plaster[2]);
    brush(x - 1, y + 7, 4, 1, BET.dirt[1]);
  };

  const betBeer = (brush, x, y) => { // the hand is at the lower left side of the mug
    const { gold, white } = BET;
    const left = x + 1;
    const top = y - 6;
    brush(left + 6, top + 3, 2, 1, gold[1]);
    brush(left + 7, top + 3, 1, 4, gold[1]);
    brush(left + 6, top + 6, 2, 1, gold[1]);
    brush(left, top + 2, 6, 7, gold[3]);
    brush(left, top + 2, 1, 7, gold[4]);
    brush(left + 5, top + 2, 1, 7, gold[2]);
    brush(left - 1, top, 8, 3, white[4]);
    brush(left + 1, top - 1, 4, 1, white[4]);
    brush(left + 3, top + 3, 1, 2, white[4]);
  };

  const betCloak = (ramp, drawMore) => (brush) => {
    brush(-3, 10, 5, 13, ramp[2]);
    brush(-3, 10, 2, 13, ramp[3]);
    brush(-1, 13, 1, 9, ramp[1]);
    brush(10, 11, 3, 12, ramp[1]);
    brush(-4, 22, 6, 2, BET.white[4]);
    brush(10, 22, 4, 2, BET.white[2]);
    drawMore?.(brush);
  };

  const BET_HANDS = { out: [14, 12], up: [12, 4] };
  let betKingCount = 0;

  // who: red (ours) | blue (King Hops). arm: out | up | chest | none, holds: one of the things above.
  const betKingLook = (who, { isSad = false, arm = 'none', holds = null, isCheering = false, onBack = null } = {}) => {
    const { base, dress, sad, glad } = BET_KINGS[who];
    const cloth = BET[base.top];
    const front = (brush) => {
      dress(brush);
      if (isCheering) betArms.backUp(brush, cloth);
      const place = BET_HANDS[arm];
      if (holds && place) holds(brush, ...place);
      betArms[arm]?.(brush, cloth);
    };
    const face = isSad ? betSadFace(...sad) : betGladFace(...glad);
    const raised = arm === 'none' ? null : 'right';
    betKingCount += 1;
    return { ...base, id: `bet-king-${betKingCount}`, raised, front, face, back: betCloak(cloth, onBack) };
  };

  // Whoever is sad lets the head hang a little.
  const betStamp = (layer, look, x, floor, { isFlipped = false, isSad = false, legs = 'stand' } = {}) => {
    const pose = { ...STANDING, legs, eyesClosed: isSad };
    const parts = personSprite(look, pose, isFlipped, 1);
    const left = x - SPRITE.footX;
    const top = floor - SPRITE.footY;
    layer.stamp(parts.legs, left, top);
    layer.stamp(parts.body, left, top);
    layer.stamp(parts.head, left, top + (isSad ? 1 : 0));
    forgetDrawings(look);
  };

  const betPutKing = (layer, who, x, floor, options = {}) => betStamp(layer, betKingLook(who, options), x, floor, options);

  const betHat = (color) => (brush) => {
    brush(1, -1, 10, 3, BET[color][2]);
    brush(2, -2, 7, 1, BET[color][3]);
    brush(0, 2, 12, 1, BET[color][1]);
  };

  const betScarf = (color) => (brush) => {
    brush(1, 0, 10, 3, BET[color][3]);
    brush(2, -1, 8, 1, BET[color][4]);
    brush(0, 3, 2, 6, BET[color][2]);
  };

  const BET_FOLK = [
    { hair: 'brown', top: 'green', legs: 'brown', hat: 'green' },
    { hair: 'gold', top: 'orange', legs: 'brown', scarf: 'white' },
    { hair: 'black', top: 'purple', legs: 'black', skin: 'tan' },
    { hair: 'orange', top: 'teal', legs: 'brown', hat: 'brown' },
    { hair: 'black', top: 'gold', legs: 'brown', skin: 'brown', scarf: 'purple' },
    { hair: 'grey', top: 'brown', legs: 'black' },
  ];

  const betCheering = (index) => {
    const person = BET_FOLK[index % BET_FOLK.length];
    let onHead = null;
    if (person.hat) onHead = betHat(person.hat);
    if (person.scarf) onHead = betScarf(person.scarf);
    return withArmsUp({ ...person, id: `bet-cheering-${index}`, onHead });
  };

  const betPutCheering = (layer, index, x, floor, { isFlipped = false, legs = 'stand' } = {}) => {
    const pose = { ...STANDING, smiling: true, legs };
    const look = betCheering(index);
    const { legs: feet, body, head } = personSprite(look, pose, isFlipped, 1);
    [feet, body, head].forEach((part) => layer.stamp(part, x - SPRITE.footX, floor - SPRITE.footY));
    forgetDrawings(look);
  };

  // Somebody far away, nine squares tall.
  const betPutTiny = (layer, x, floor, { top = 'red', hair = 'brown', isUp = false, crown = null } = {}) => {
    layer.outlined((part) => {
      part.rect(x - 1, floor - 5, 3, 3, BET[top][3]);
      part.rect(x + 1, floor - 5, 1, 3, BET[top][2]);
      part.rect(x - 1, floor - 2, 1, 2, BET.brown[1]);
      part.rect(x + 1, floor - 2, 1, 2, BET.brown[1]);
      part.rect(x - 1, floor - 8, 3, 3, BET.skin[3]);
      part.rect(x - 1, floor - 9, 3, 1, BET[hair][2]);
      [x - 1, x + 1].forEach((eye) => part.rect(eye, floor - 7, 1, 1, OUTLINE));
      if (crown) part.rect(x - 1, floor - 11, 3, 2, crown);
      const armTop = isUp ? floor - 8 : floor - 5;
      part.rect(x - 3, armTop, 1, 3, BET[top][3]);
      part.rect(x + 3, armTop, 1, 3, BET[top][2]);
      [x - 2, x + 2].forEach((shoulder) => part.rect(shoulder, floor - 5, 1, 1, BET[top][2]));
    });
  };

  const betHeap = (layer, middle, floor, rows = 6, step = 2) => {
    const halves = [];
    for (let row = 0; row < rows; row += 1) halves.push(3 + row * step);
    drawLuckHeap(layer, middle, floor, halves);
  };

  // A barrel that stands, 13 wide and 14 tall.
  const betBarrel = (layer, x, floor) => layer.outlined((part) => {
    const { wood, stone } = BET;
    part.rect(x, floor - 14, 13, 14, wood[3]);
    part.rect(x - 1, floor - 11, 15, 8, wood[3]);
    part.rect(x + 1, floor - 14, 2, 14, wood[4]);
    part.rect(x + 10, floor - 14, 3, 14, wood[2]);
    [x + 4, x + 8].forEach((left) => part.rect(left, floor - 14, 1, 14, wood[2]));
    [floor - 12, floor - 4].forEach((y) => part.rect(x - 1, y, 15, 2, stone[2]));
  });

  const betFirework = (layer, x, y, ramp, size = 7) => {
    const rays = 8;
    drawGlow(layer, x, y, size + 3, '255, 220, 150', 0.06);
    for (let i = 0; i < rays; i += 1) {
      const angle = (i / rays) * Math.PI * 2;
      const right = Math.cos(angle);
      const down = Math.sin(angle);
      layer.line(x + right * 3, y + down * 3, x + right * (size - 2), y + down * (size - 2), ramp[3]);
      layer.dot(x + right * size, y + down * size, ramp[4]);
    }
    layer.dot(x, y, BET.white[4]);
  };

  const betHills = (layer, base, height, color, light, stretch = 14, shift = 0) => {
    for (let x = 0; x < BET_WIDE; x += 1) {
      const wave = Math.sin((x + shift) / stretch) + Math.sin((x + shift) / (stretch * 0.43)) * 0.3;
      const top = base - Math.round((wave + 1) * height * 0.5);
      layer.rect(x, top, 1, BET_TALL - top, color);
      layer.rect(x, top, 1, 1, light);
    }
  };

  // A house with beams, a chimney, two windows and a door. "floor" is where it stands.
  const betHouse = (layer, x, floor, { wide = 20, tall = 14, roof = BET.roof, isLit = false, isNight = false } = {}) => {
    const { plaster, wood, blue, gold, stone } = BET;
    const wall = isNight ? '#5a4d72' : plaster[3];
    const shade = isNight ? '#483d62' : plaster[2];
    const beam = isNight ? '#2c2148' : wood[2];
    const roofLight = isNight ? roof[1] : roof[3];
    const roofDark = isNight ? roof[0] : roof[2];
    const darkWindow = isNight ? '#1f1a3c' : blue[2];
    const window = isLit ? gold[4] : darkWindow;
    const top = floor - tall;
    const roofRows = Math.floor(wide / 2) - 1;
    layer.outlined((part) => {
      part.rect(x + wide - 6, top - roofRows, 3, roofRows, isNight ? '#3d3454' : stone[2]);
      part.rect(x, top, wide, tall, wall);
      part.rect(x + wide - 3, top, 3, tall, shade);
      [x, x + wide - 2].forEach((left) => part.rect(left, top, 2, tall, beam));
      part.rect(x, top + 7, wide, 1, beam);
      for (let row = 0; row < roofRows; row += 1) {
        const color = row % 3 === 0 ? roofDark : roofLight;
        part.rect(x - 2 + row, top - 1 - row, wide + 4 - row * 2, 1, color);
      }
      [x + 4, x + wide - 8].forEach((left) => {
        part.rect(left - 1, top + 1, 6, 5, beam);
        part.rect(left, top + 2, 4, 3, window);
        part.rect(left + 2, top + 2, 1, 3, beam);
      });
      if (tall > 12) part.rect(x + wide / 2 - 2, floor - tall + 8, 5, tall - 8, isLit ? gold[2] : beam);
    });
  };

  const betNightSky = (layer, colors = [BET.blue[0], '#232363', '#2c2f74', '#37408a']) => {
    drawBandedSky(layer, colors);
    for (let i = 0; i < 24; i += 1) {
      const x = Math.floor(noiseAt(i, 31) * BET_WIDE);
      const y = Math.floor(noiseAt(i, 47) * 22);
      layer.dot(x, y, i % 4 === 0 ? BET.white[4] : BET.white[0]);
    }
  };

  LATE_PICTURES['neighbour-good'] = (layer) => {
    const { gold } = BET;
    betNightSky(layer);
    betFirework(layer, 12, 8, BET.red, 7);
    betFirework(layer, 34, 6, BET.gold, 6);
    fillLuckEllipse(layer, 22, 47, 38, 24, '#2f7a4a');
    fillLuckEllipse(layer, 22, 48, 38, 24, '#25603f');
    fillLuckEllipse(layer, 80, 47, 32, 24, '#2b3566');
    fillLuckEllipse(layer, 80, 48, 32, 24, '#222b57');
    drawGlow(layer, 22, 20, 24);
    [[2, 19], [17, 15], [32, 18]].forEach(([x, y]) => drawSmallHouse(layer, x, y, gold[4]));
    [[64, 19], [79, 16]].forEach(([x, y]) => betHouse(layer, x, y + 9, { wide: 12, tall: 9, isNight: true }));
    layer.rect(0, 44, BET_WIDE, 8, '#1c4a3c');
    layer.rect(0, 44, BET_WIDE, 1, '#2f7a4a');
    [[6, 'orange'], [41, 'green']].forEach(([x, top], i) => betPutTiny(layer, x, 40 - i, { top, isUp: true }));
    betPutKing(layer, 'red', 24, 50, { arm: 'out' });
    betHeap(layer, 45, 51, 5, 2);
    betPutKing(layer, 'blue', 78, 50, { ...BET_LEFT, isSad: true, arm: 'out', holds: betEmptyBag });
  };

  LATE_PICTURES['neighbour-bad'] = (layer) => {
    betNightSky(layer);
    betFirework(layer, 28, 9, BET.red, 7);
    betFirework(layer, 47, 6, BET.gold, 6);
    betFirework(layer, 87, 8, BET.green, 7);
    betHills(layer, 38, 9, '#232a5c', '#33407c', 15, 60);
    drawGlow(layer, 70, 30, 26);
    [[21, 29], [29, 34], [51, 25], [77, 24]].forEach(([x, y]) => drawSmallHouse(layer, x, y, BET.gold[4]));
    layer.rect(0, 43, BET_WIDE, 9, '#1d4a44');
    layer.rect(0, 43, BET_WIDE, 1, '#2f7a5a');
    betBarrel(layer, 60, 49);
    betPutKing(layer, 'blue', 66, 35, { isCheering: true, arm: 'up', holds: betBeer });
    betPutCheering(layer, 0, 45, 49, { legs: 'stride' });
    betPutCheering(layer, 4, 88, 49, { ...BET_LEFT, legs: 'stride' });
    betHeap(layer, 66, 51, 4, 2);
    betPutKing(layer, 'red', 12, 50, { isSad: true, arm: 'out', holds: betEmptyBag });
  };
}
