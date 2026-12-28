// The two ends of the winter, see late/winter.js: supper behind a lit window, or a baker without bread. They are drawn for
// 96 x 52 squares.
{
  // wall: [line, shade, face, light], roof: [dark, usual, light], snow: [shade, usual, light]
  const FROST_TIMES = {
    day: {
      wall: ['#4a3348', '#cdae90', '#f0dcb8', '#fcf0d4'], beam: '#8a5638', base: ['#7d7690', '#a49db0'],
      roof: ['#8a3f48', '#b85a50', '#d67c62'], snow: ['#b9d0ee', '#e8f1fc', '#ffffff'], window: '#6f8fb4', door: ['#6a3a2c', '#8f5436'],
    },
    evening: {
      wall: ['#2c2148', '#7f6c94', '#a68fae', '#c4adc0'], beam: '#54375a', base: ['#4e4a74', '#6c6890'],
      roof: ['#46294f', '#663a5c', '#83506c'], snow: ['#7690cc', '#aec4ee', '#dbe7fb'], window: '#3a4478', door: ['#40274a', '#5e3a54'],
    },
    night: {
      wall: ['#15132f', '#37355f', '#4d4a78', '#605d8c'], beam: '#272345', base: ['#2c2b52', '#3e3d68'],
      roof: ['#231c40', '#342a52', '#463966'], snow: ['#4a62a2', '#7b94cc', '#a9bee8'], window: '#1d1f46', door: ['#1f1a3a', '#322a4e'],
    },
    grey: {
      wall: ['#38344a', '#89848f', '#aca7ae', '#c2bec4'], beam: '#5c5060', base: ['#625f72', '#807d8e'],
      roof: ['#4c4456', '#665c6e', '#7e7484'], snow: ['#a7b3ca', '#cdd6e4', '#e8edf5'], window: '#454a62', door: ['#403846', '#5c505c'],
    },
  };

  // Light that falls from a window on the snow.
  function frostLightOnSnow(layer, x, y, wide, tall) {
    const softer = ['#e6d0a4', '#d6c4a8', '#c0b8b4', '#a8b0c4'];
    for (let row = 0; row < tall; row += 1) {
      const color = softer[Math.min(3, Math.floor((row * 4) / tall))]; // the light fades away from the wall
      layer.rect(x - row, y + row, wide + row * 2, 1, color);
    }
  }

  function frostIcicles(layer, places, color = '#e8f6ff', shade = '#9cc8ec') { // [x, y, long]
    places.forEach(([x, y, long]) => {
      layer.rect(x, y, 1, long, shade);
      layer.rect(x, y, 1, Math.max(1, long - 1), color);
    });
  }

  const FROST_PEOPLE = {
    father: { id: 'frost-father', skin: 'tan', hair: 'brown', beard: 'brown', top: 'blue', legs: 'dirt', hat: 'lateFur' },
    mother: { id: 'frost-mother', hair: 'brown', top: 'purple', skirt: true, hat: 'scarf', scarf: 'red' },
    sackMother: { id: 'frost-sack-mother', hair: 'brown', top: 'purple', skirt: true, hat: 'scarf', scarf: 'blue', item: 'sack' },
    boy: { id: 'frost-boy', build: 'child', hair: 'gold', top: 'red', legs: 'brown', hat: 'villageFelt' },
    girl: { id: 'frost-girl', build: 'child', hair: 'brown', top: 'teal', skirt: true, hat: 'villageKerchief' },
    smith: { id: 'frost-smith', skin: 'tan', hair: 'black', beard: 'black', top: 'red', legs: 'brown', hat: 'villageFelt' },
    granny: { id: 'frost-granny', build: 'old', hair: 'grey', top: 'green', skirt: true, hat: 'scarf', scarf: 'gold' },
    maid: { id: 'frost-maid', hair: 'gold', top: 'blue', skirt: true, apron: true, hat: 'villageBonnet' },
    baker: { id: 'frost-baker', build: 'round', hair: 'brown', top: 'white', legs: 'brown', apron: true, hat: 'baker', item: 'bread' },
    sadBaker: { id: 'frost-sad-baker', build: 'round', hair: 'brown', top: 'white', legs: 'brown', apron: true, hat: 'baker' },
    carrier: { id: 'frost-carrier', skin: 'brown', hair: 'black', top: 'orange', legs: 'dirt', hat: 'villageFelt', item: 'sack' },
    waterMaid: { id: 'frost-water-maid', hair: 'brown', top: 'red', skirt: true, hat: 'villageKerchief', item: 'villageBucket' },
  };

  function frostLoaf(part, x, y, wide = 8) {
    const { orange } = PALETTE;
    part.rect(x + 1, y, wide - 2, 1, orange[4]);
    part.rect(x, y + 1, wide, 3, orange[3]);
    part.rect(x, y + 3, wide, 1, orange[2]);
    for (let right = 2; right < wide - 1; right += 3) part.rect(x + right, y + 1, 1, 1, orange[2]);
  }

  function frostRoom(layer, { wall, line, floor, floorLine, floorAt = 42 }) {
    const { width, height } = DEAL_PICTURE;
    layer.rect(0, 0, width, floorAt, wall);
    for (let x = 9; x < width; x += 16) layer.rect(x, 0, 2, floorAt, line);
    layer.rect(0, 0, width, 3, line);
    layer.rect(0, floorAt, width, height - floorAt, floor);
    layer.rect(0, floorAt, width, 1, floorLine);
    layer.rect(0, floorAt + 5, width, 1, floorLine);
    [[14, 0], [46, 0], [78, 0], [30, 5], [62, 5], [90, 5]].forEach(([x, down]) => layer.rect(x, floorAt + down, 1, 5, floorLine));
  }

  function frostInsideWindow(layer, x, y, { sky, frost, frame, moon = false }) {
    layer.outlined((part) => part.rect(x, y, 16, 15, frame));
    layer.rect(x + 2, y + 2, 12, 11, sky);
    if (moon) fillDisc(layer, x + 10, y + 5, 2, '#f4eed8');
    layer.rect(x + 7, y + 2, 1, 11, frame);
    layer.rect(x + 2, y + 7, 12, 1, frame);
    [[2, 12, 5], [2, 11, 3], [2, 10, 1], [9, 12, 5], [12, 11, 2], [2, 6, 2], [8, 6, 3], [13, 5, 1]].forEach(([right, down, wide]) => layer.rect(x + right, y + down, wide, 1, frost));
  }

  function frostSupperWindow(layer) {
    const { snow, wall, beam } = FROST_TIMES.night;
    const { wood, plaster, orange, gold, stone, red } = PALETTE;
    layer.rect(0, 0, 96, 52, wall[2]);
    for (let y = 5; y < 52; y += 9) for (let x = (y % 2) * 9; x < 96; x += 21) layer.rect(x, y, 5, 1, wall[1]);
    [[0, 5], [91, 5]].forEach(([x, wide]) => {
      layer.rect(x, 0, wide, 52, beam);
      layer.rect(x, 0, 1, 52, wall[3]);
    });
    layer.outlined((part) => part.rect(11, 6, 74, 36, wood[1]), wall[0]);
    layer.rect(11, 6, 74, 1, wood[2]);
    layer.rect(14, 9, 68, 30, '#b8703c');
    layer.rect(14, 9, 68, 12, '#c98246');
    for (let x = 24; x < 82; x += 12) layer.rect(x, 9, 1, 30, '#a45e36');
    layer.rect(14, 9, 68, 2, '#7e4430');
    drawGlow(layer, 48, 21, 11, '255, 224, 140', 0.12);
    const inside = new PixelLayer(96, 39); // only what is above the sill can be seen
    putFigure(inside, FROST_PEOPLE.father, 22, 45, { isSmiling: true });
    putFigure(inside, FROST_PEOPLE.granny, 35, 45, { isSmiling: true });
    putFigure(inside, FROST_PEOPLE.girl, 48, 39, { isSmiling: true });
    putFigure(inside, FROST_PEOPLE.smith, 61, 45, { isFlipped: true, isSmiling: true });
    putFigure(inside, FROST_PEOPLE.maid, 74, 45, { isFlipped: true, isSmiling: true });
    layer.stamp(inside);
    layer.rect(14, 35, 68, 4, plaster[4]);
    layer.rect(14, 35, 68, 1, '#ffffff');
    layer.rect(14, 38, 68, 1, plaster[2]);
    layer.outlined((part) => {
      frostLoaf(part, 25, 32, 8);
      frostLoaf(part, 64, 32, 8);
      part.rect(43, 31, 10, 4, stone[2]); // the pot
      part.rect(42, 31, 12, 1, stone[3]);
      part.rect(44, 30, 8, 1, orange[3]);
      part.rect(37, 33, 3, 2, red[3]);
      part.rect(57, 33, 3, 2, gold[3]);
    });
    [28, 67].forEach((x) => layer.rect(x, 7, 1, 28, wood[1])); // the bars of the window
    layer.rect(14, 18, 68, 1, wood[1]);
    layer.outlined((part) => {
      part.rect(8, 41, 80, 3, wood[2]);
      part.rect(8, 38, 80, 3, snow[2]);
      part.rect(9, 37, 78, 1, snow[2]);
      part.rect(8, 40, 80, 1, snow[1]);
    }, wall[0]);
    layer.rect(0, 0, 96, 3, snow[1]);
    layer.rect(0, 3, 96, 1, snow[0]);
    [[8, 4], [17, 6], [26, 3], [38, 5], [52, 3], [63, 6], [74, 4], [87, 6]].forEach(([x, long]) => frostIcicles(layer, [[x, 4, long]]));
    layer.rect(0, 47, 96, 5, snow[1]);
    layer.rect(0, 47, 96, 1, snow[2]);
    frostLightOnSnow(layer, 20, 48, 56, 4);
    [[4, 12], [7, 25], [89, 16], [3, 37], [88, 30], [94, 41], [6, 44], [90, 8]].forEach(([x, y]) => layer.dot(x, y, '#ffffff'));
  }

  function frostEmptyBakery(layer) {
    const { wood } = PALETTE;
    const coldWood = ['#2e2638', '#4c3e4c', '#6c5860', '#8a7474', '#a89290'];
    frostRoom(layer, { wall: '#6c6878', line: '#565266', floor: '#5a5262', floorLine: '#443e50' });
    frostInsideWindow(layer, 5, 7, { sky: '#a4b0c8', frost: '#eef3fa', frame: coldWood[1] });
    layer.outlined((part) => part.rect(50, 4, 43, 40, coldWood[1])); // the big shelf
    layer.rect(52, 6, 39, 36, '#352c40');
    [15, 25, 35].forEach((y) => {
      layer.rect(52, y, 39, 2, coldWood[3]);
      layer.rect(52, y, 39, 1, coldWood[4]);
      layer.rect(52, y + 2, 39, 1, '#241c30');
    });
    layer.rect(50, 4, 43, 1, coldWood[3]);
    layer.outlined((part) => { // half a loaf is all
      part.rect(57, 21, 6, 1, '#d89858');
      part.rect(56, 22, 7, 3, '#b87440');
      part.rect(62, 21, 2, 4, '#f0d8a8');
    });
    [[70, 24], [74, 24], [79, 34], [60, 34], [84, 14], [66, 14]].forEach(([x, y]) => layer.dot(x, y, '#d8b07c'));
    layer.line(84, 6, 90, 12, '#6e6880'); // a cobweb
    layer.line(87, 6, 90, 9, '#6e6880');
    layer.line(87, 9, 90, 6, '#6e6880');
    layer.outlined((part) => { // an empty basket
      part.rect(70, 30, 12, 5, wood[2]);
      part.rect(69, 29, 14, 2, wood[3]);
      for (let x = 72; x < 82; x += 3) part.rect(x, 31, 1, 4, wood[1]);
    });
    layer.outlined((part) => { // a mouse with a crumb
      part.rect(67, 46, 5, 3, '#a8a0b0');
      part.rect(66, 47, 7, 2, '#a8a0b0');
      part.rect(64, 47, 2, 2, '#c4bccb');
      part.rect(66, 45, 2, 2, '#d8a4ac');
      part.rect(73, 48, 3, 1, '#c08890');
      part.rect(76, 47, 2, 1, '#c08890');
    });
    layer.dot(65, 47, OUTLINE);
    layer.rect(60, 49, 2, 1, '#d8b07c');
    putFigure(layer, FROST_PEOPLE.sadBaker, 36, 48, { isTired: true });
  }

  LATE_PICTURES['winter-good'] = frostSupperWindow;
  LATE_PICTURES['winter-bad'] = frostEmptyBakery;
}
