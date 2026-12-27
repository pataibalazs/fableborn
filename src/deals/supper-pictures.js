// Al Liance at supper with each of those he brings (quests/envoys.js). Behind the table it looks like their country.
// The picture comes on the evening before the visit, see deals/outcome-pictures.js.
function drawEveningSky(layer, colors) {
  const { width } = DEAL_PICTURE;
  colors.forEach((color, i) => layer.rect(0, i * 8, width, 40, color));
}

function drawDesert(layer) {
  const { purple, orange, gold, plaster, dirt } = PALETTE;
  drawEveningSky(layer, [purple[1], purple[2], orange[1], orange[2], orange[3]]);
  fillDisc(layer, 72, 17, 7, gold[4]);
  layer.shape([[30, 28], [45, 12], [60, 28]], [dirt[2], dirt[2], dirt[3], dirt[3], dirt[4]]);
  layer.shape([[45, 12], [60, 28], [50, 28]], [dirt[1], dirt[1], dirt[2], dirt[2], dirt[2]]);
  for (let x = 0; x < DEAL_PICTURE.width; x += 1) {
    const top = 27 + Math.round(Math.sin(x / 9) * 2);
    layer.rect(x, top, 1, 30, plaster[1]);
    layer.rect(x, top, 1, 1, plaster[3]);
  }
}

function drawTeaRoom(layer) {
  const { plaster, wood, red, gold, leaf } = PALETTE;
  layer.rect(0, 0, DEAL_PICTURE.width, 52, plaster[3]);
  for (let x = 0; x < DEAL_PICTURE.width; x += 16) {
    layer.rect(x, 0, 2, 52, wood[2]);
    [8, 20, 32].forEach((y) => layer.rect(x, y, 16, 1, wood[3]));
  }
  layer.rect(0, 0, DEAL_PICTURE.width, 2, wood[1]);
  [10, 84].forEach((x) => {
    layer.rect(x + 3, 2, 1, 3, wood[0]);
    layer.outlined((part) => { part.rect(x, 5, 7, 8, red[3]); part.rect(x + 1, 6, 2, 6, gold[4]); });
  });
  layer.outlined((part) => { part.rect(81, 35, 8, 5, red[2]); part.rect(84, 28, 2, 7, wood[1]); fillDisc(part, 81, 27, 3, leaf[2]); fillDisc(part, 88, 24, 3, leaf[3]); });
}

function drawMistyHills(layer) {
  const { stone, leaf, grass, white, blue } = PALETTE;
  drawEveningSky(layer, [blue[1], stone[2], stone[3], stone[4], stone[4]]);
  layer.shape([[0, 26], [20, 8], [44, 30], [0, 40]], [leaf[0], leaf[0], leaf[1], leaf[1], leaf[2]]);
  layer.shape([[34, 34], [66, 10], [96, 26], [96, 44], [34, 44]], [leaf[0], leaf[1], leaf[1], leaf[2], leaf[2]]);
  [[6, 24], [13, 20], [27, 22], [58, 24], [66, 20], [74, 22], [84, 27]].forEach(([x, y]) => {
    layer.rect(x, y, 1, 7, leaf[0]);
    layer.rect(x - 1, y + 2, 3, 2, grass[0]);
    layer.rect(x - 2, y + 4, 5, 2, grass[0]);
  });
  [[0, 17, 40], [38, 15, 58], [10, 28, 70]].forEach(([x, y, wide]) => layer.rect(x, y, wide, 1, white[1]));
  layer.rect(0, 31, DEAL_PICTURE.width, 3, stone[4]);
  layer.rect(0, 34, DEAL_PICTURE.width, 18, grass[0]);
}

function drawHighMountains(layer) {
  const { blue, stone, white, leaf } = PALETTE;
  drawEveningSky(layer, [blue[2], blue[2], blue[3], blue[3], blue[4]]);
  [[18, 6, 22], [50, 2, 26], [80, 8, 22]].forEach(([x, top, half]) => {
    layer.shape([[x - half, 36], [x, top], [x + half, 36]], [stone[1], stone[1], stone[2], stone[2], stone[3]]);
    layer.shape([[x, top], [x + half, 36], [x + 4, 36]], [stone[0], stone[0], stone[1], stone[1], stone[1]]);
    for (let row = 0; row < 7; row += 1) layer.rect(x - Math.floor(row * 0.8), top + row, 1 + Math.floor(row * 1.4), 1, white[4]);
  });
  [[0, 27, 30], [24, 30, 40], [58, 27, 38]].forEach(([x, y, wide]) => { layer.rect(x, y, wide, 5, white[3]); layer.rect(x + 3, y - 2, wide - 8, 2, white[4]); });
  layer.rect(0, 34, DEAL_PICTURE.width, 18, leaf[2]);
}

function drawGreatPlain(layer) {
  const { red, orange, gold, grass, wood, brown, dirt } = PALETTE;
  drawEveningSky(layer, [red[1], red[2], orange[2], orange[3], gold[3]]);
  fillDisc(layer, 50, 27, 8, gold[4]);
  layer.rect(0, 29, DEAL_PICTURE.width, 23, grass[1]);
  layer.rect(0, 29, DEAL_PICTURE.width, 1, grass[2]);
  layer.outlined((part) => { // a well with a long pole
    part.rect(12, 11, 2, 21, wood[1]);
    part.line(4, 5, 21, 17, wood[2]);
    part.rect(4, 6, 1, 18, wood[2]);
    part.rect(1, 27, 8, 5, dirt[3]);
  });
  layer.outlined((part) => { // a horse, far away
    part.rect(76, 21, 12, 4, brown[2]);
    part.rect(77, 25, 10, 1, brown[2]);
    part.line(86, 22, 89, 17, brown[2]);
    part.line(87, 22, 90, 17, brown[2]);
    part.line(88, 22, 91, 17, brown[2]);
    part.rect(90, 15, 2, 3, brown[2]);
    part.rect(91, 16, 4, 2, brown[2]);
    part.line(85, 21, 89, 14, brown[0]);
    [76, 78, 85, 87].forEach((x) => part.rect(x, 25, 1, 7, brown[1]));
    part.rect(74, 21, 2, 1, brown[0]);
    part.rect(74, 22, 1, 5, brown[0]);
  });
}

// A town that stands in the water, at night.
function drawWaterTown(layer) {
  const { blue, plaster, red, orange, gold, black, white, pink } = PALETTE;
  const houses = [[0, 8, 17, orange], [17, 4, 15, plaster], [32, 11, 14, pink], [60, 6, 17, red], [77, 10, 19, plaster]];
  drawEveningSky(layer, [blue[0], blue[0], blue[1], blue[1], blue[1]]);
  fillDisc(layer, 52, 8, 4, white[4]);
  houses.forEach(([x, top, wide, ramp]) => {
    layer.rect(x, top, wide, 26 - top, ramp[2]);
    layer.rect(x + wide - 2, top, 2, 26 - top, ramp[1]);
    layer.rect(x, top, wide, 1, ramp[3]);
    for (let y = top + 4; y < 22; y += 7) for (let left = x + 3; left < x + wide - 3; left += 5) layer.rect(left, y, 2, 4, gold[4]);
  });
  layer.rect(0, 26, DEAL_PICTURE.width, 26, blue[2]);
  [[4, 28, 9], [50, 27, 6], [20, 31, 12], [70, 30, 9], [44, 34, 14], [84, 33, 8], [6, 36, 7]].forEach(([x, y, wide]) => layer.rect(x, y, wide, 1, blue[3]));
  layer.outlined((part) => { // a long black boat
    part.rect(78, 30, 13, 3, black[2]);
    part.line(76, 27, 78, 31, black[2]);
    part.line(91, 31, 93, 26, black[2]);
    part.rect(92, 24, 2, 2, gold[3]);
    part.rect(82, 28, 5, 2, red[3]);
  });
}

// Red rocks, cactuses, and paper flags for a feast.
function drawCactusLand(layer) {
  const { orange, gold, red, dirt, leaf, pink, blue, purple, white } = PALETTE;
  const flags = [white[4], gold[3], blue[3], leaf[3], orange[3], purple[3]];
  drawEveningSky(layer, [pink[2], pink[3], orange[3], gold[3], gold[4]]);
  [[2, 14, 20], [56, 11, 24], [84, 17, 16]].forEach(([x, top, wide]) => {
    layer.rect(x, top, wide, 40, red[2]);
    layer.rect(x, top, wide, 1, red[3]);
    layer.rect(x + wide - 4, top, 4, 40, red[1]);
    layer.rect(x, top + 6, wide, 1, red[1]);
  });
  layer.rect(0, 30, DEAL_PICTURE.width, 22, dirt[4]);
  layer.rect(0, 30, DEAL_PICTURE.width, 1, dirt[3]);
  [[10, 15], [88, 14]].forEach(([x, top]) => layer.outlined((part) => {
    part.rect(x, top, 4, 34 - top, leaf[2]);
    part.rect(x, top, 1, 34 - top, leaf[3]);
    part.rect(x - 4, top + 4, 2, 6, leaf[2]);
    part.rect(x - 4, top + 9, 4, 2, leaf[2]);
    part.rect(x + 6, top + 2, 2, 7, leaf[1]);
    part.rect(x + 4, top + 7, 4, 2, leaf[1]);
  }));
  for (let x = 0; x < DEAL_PICTURE.width; x += 1) layer.dot(x, 2 + Math.round(Math.sin((x / DEAL_PICTURE.width) * Math.PI) * 4), dirt[1]);
  for (let i = 0; i < 12; i += 1) {
    const x = 2 + i * 8;
    const y = 3 + Math.round(Math.sin((x / DEAL_PICTURE.width) * Math.PI) * 4);
    layer.rect(x, y, 5, 4, flags[i % flags.length]);
    layer.dot(x + 2, y + 3, dirt[1]);
  }
}

// A wide plain with old trees as thick as houses, and a giraffe who looks at the soup.
function drawBaobabPlain(layer) {
  const { red, orange, gold, wood, leaf, dirt, brown } = PALETTE;
  drawEveningSky(layer, [red[2], orange[2], orange[3], gold[3], gold[4]]);
  fillDisc(layer, 48, 22, 9, gold[4]);
  layer.rect(0, 28, DEAL_PICTURE.width, 24, dirt[3]);
  layer.rect(0, 28, DEAL_PICTURE.width, 1, gold[2]);
  [[5, 34, 10], [80, 36, 11]].forEach(([x, floor, wide]) => layer.outlined((part) => {
    part.rect(x, 14, wide, floor - 14, wood[2]);
    part.rect(x, 14, 2, floor - 14, wood[3]);
    part.rect(x + wide - 3, 14, 3, floor - 14, wood[1]);
    part.line(x + 1, 14, x - 5, 7, wood[2]);
    part.line(x + wide / 2, 14, x + wide / 2, 5, wood[2]);
    part.line(x + wide - 2, 14, x + wide + 4, 7, wood[2]);
    [[x - 8, 4, 8], [x + 1, 2, 9], [x + wide, 4, 8]].forEach(([left, y, broad]) => { part.rect(left, y, broad, 3, leaf[2]); part.rect(left + 1, y - 1, broad - 2, 1, leaf[3]); });
  }));
  layer.outlined((part) => {
    part.rect(43, 20, 9, 5, gold[3]);
    [43, 45, 49, 51].forEach((x) => part.rect(x, 25, 1, 7, gold[2]));
    part.rect(41, 8, 2, 13, gold[3]);
    part.rect(38, 6, 5, 3, gold[3]);
    part.rect(41, 4, 1, 2, brown[1]);
    [[42, 10], [41, 13], [42, 16], [45, 21], [48, 22], [50, 20]].forEach(([x, y]) => part.dot(x, y, brown[2]));
  });
}

// Snow, and a green light in the sky that nobody has lit.
function drawNorthernNight(layer) {
  const { blue, green, white, leaf, wood, gold } = PALETTE;
  drawEveningSky(layer, [blue[0], blue[0], blue[0], blue[1], blue[1]]);
  for (let x = 0; x < DEAL_PICTURE.width; x += 1) {
    const wave = Math.sin(x / 8) * 3 + Math.sin(x / 19) * 3;
    const top = Math.round(7 + wave);
    layer.rect(x, top, 1, 9, x % 3 === 0 ? 'rgba(151, 233, 160, .5)' : 'rgba(151, 233, 160, .3)');
    layer.rect(x, top + 7, 1, 2, green[4]);
  }
  [[6, 3], [22, 17], [40, 2], [57, 19], [73, 3], [90, 15]].forEach(([x, y]) => layer.dot(x, y, white[4]));
  layer.rect(0, 28, DEAL_PICTURE.width, 24, white[3]);
  layer.rect(0, 28, DEAL_PICTURE.width, 1, white[4]);
  [[4, 12], [13, 17], [84, 13], [92, 18]].forEach(([x, top]) => layer.outlined((part) => {
    part.rect(x, 29, 1, 4, wood[1]);
    for (let row = 0; row < 3; row += 1) {
      const y = top + row * 6;
      const half = 2 + row;
      if (y > 27) continue;
      part.rect(x - half + 1, y, half * 2 - 1, 3, leaf[1]);
      part.rect(x - half, y + 3, half * 2 + 1, 2, leaf[1]);
      part.rect(x - half + 1, y, half * 2 - 1, 1, white[4]);
    }
  }));
  layer.outlined((part) => { // the hot hut
    part.rect(41, 20, 16, 12, wood[2]);
    [23, 26, 29].forEach((y) => part.rect(41, y, 16, 1, wood[1]));
    part.rect(39, 17, 20, 3, white[4]);
    part.rect(41, 15, 16, 2, white[4]);
    part.rect(51, 10, 3, 5, wood[1]);
    part.rect(44, 23, 4, 4, gold[4]);
  });
  [[53, 7], [55, 5], [53, 3]].forEach(([x, y]) => layer.rect(x, y, 2, 1, white[3]));
}

const COUNTRIES = {
  'desert-queen': drawDesert, 'tea-master': drawTeaRoom, highlander: drawMistyHills, 'llama-trader': drawHighMountains, hussar: drawGreatPlain,
  'mask-maker': drawWaterTown, singer: drawCactusLand, drummer: drawBaobabPlain, northerner: drawNorthernNight,
};

function drawSoupWith(envoy) {
  return (layer) => {
    const { wood, white, orange } = PALETTE;
    const plates = [14, 38, 62];
    const isWithAnimal = ['llama-trader', 'northerner'].includes(envoy);
    COUNTRIES[envoy](layer);
    putFigure(layer, PICTURE_LOOKS['al-liance'], 30, 46, { isSmiling: true });
    putFigure(layer, PICTURE_LOOKS[`al-liance ${envoy}`], isWithAnimal ? 74 : 66, 46, { isFlipped: true, isSmiling: true });
    layer.outlined((part) => {
      part.rect(4, 40, 88, 3, wood[4]);
      part.rect(8, 43, 80, 9, wood[2]);
    });
    layer.outlined((part) => plates.forEach((x) => {
      part.rect(x, 36, 11, 2, white[4]);
      part.rect(x + 1, 38, 9, 2, white[2]);
    }));
    plates.forEach((x) => layer.rect(x + 1, 36, 9, 1, orange[3]));
  };
}

// look of the envoy -> draw(layer)
function supperPictures() {
  const envoys = Object.keys(COUNTRIES);
  const entries = envoys.map((envoy) => [envoy, drawSoupWith(envoy)]);
  return Object.fromEntries(entries);
}
