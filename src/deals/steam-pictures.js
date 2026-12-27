// The evenings of the sauna and of the bath. The host stands on the left, with any of the looks from cast/steam-looks.js, and
// people of the town enjoy themselves on the right.
const STEAM_GUESTS = {};
{
  const { figure, chest, headOf, shortHair } = LOOK_TOOLS;
  const T = SKIN_TONES;
  const longHair = (brush, ramp) => {
    brush(1, -2, 9, 3, ramp[3]);
    brush(0, 0, 3, 11, ramp[2]);
    brush(9, -1, 2, 3, ramp[2]);
    brush(3, -2, 4, 1, ramp[4]);
  };
  // Somebody in a towel or a bathing suit that reaches up to the shoulders.
  const guest = ({ hair, cloth, hairOf = shortHair, skin = T.light }) => figure((brush, pose, legs) => {
    legs(skin, [skin[1], skin[2]]);
    chest(brush, skin, skin, { right: 'down' });
    brush(2, 12, 8, 9, cloth[3]);
    brush(8, 12, 2, 9, cloth[2]);
    brush(2, 12, 8, 1, cloth[4]);
    headOf(brush, pose, { skin });
    hairOf(brush, hair);
    brush(3, 6, 2, 1, PALETTE.red[3]);
  });
  STEAM_GUESTS.redhead = guest({ hair: PALETTE.red, cloth: PALETTE.white, hairOf: longHair });
  STEAM_GUESTS.dark = guest({ hair: PALETTE.black, cloth: PALETTE.blue, skin: T.brown });
  STEAM_GUESTS.blonde = guest({ hair: PALETTE.gold, cloth: PALETTE.purple, hairOf: longHair });
  STEAM_GUESTS.grey = guest({ hair: PALETTE.grey, cloth: PALETTE.green, skin: T.tan });
  Object.entries(STEAM_GUESTS).forEach(([name, look]) => { look.id = `steam-guest-${name}`; });
}

// The upper part of somebody: down to a row of the grid of the people kit. The rest is behind a bench or below the water.
function putUpperHalf(layer, look, x, bottom, rowOfGrid, options = {}) {
  const lastRow = SPRITE.footY - 24 + rowOfGrid;
  const upper = new PixelLayer(SPRITE.width, lastRow);
  const whole = standingFigure(look, options);
  upper.stamp(whole);
  layer.stamp(upper, x - SPRITE.footX, bottom - lastRow);
}

// Steam is a few round puffs that one can see through.
function drawSteam(layer, places) {
  const { white } = PALETTE;
  const steam = new PixelLayer(layer.width, layer.height);
  places.forEach(([x, y, radius]) => fillDisc(steam, x, y, radius, white[3]));
  layer.context.globalAlpha = 0.34;
  layer.stamp(steam);
  layer.context.globalAlpha = 1;
}

// ---- the sauna
function drawSaunaRoom(layer) {
  const { width, height, ground } = DEAL_PICTURE;
  const { wood, blue } = PALETTE;
  layer.rect(0, 0, width, ground - 5, wood[2]);
  for (let y = 5; y < ground - 5; y += 6) {
    layer.rect(0, y, width, 1, wood[1]);
    layer.rect(0, y + 1, width, 1, '#a55f33');
  }
  layer.rect(0, ground - 5, width, height, wood[1]);
  for (let x = 3; x < width; x += 9) layer.rect(x, ground - 5, 1, height, wood[0]);
  layer.outlined((part) => {
    part.rect(34, 3, 15, 12, wood[4]);
    part.rect(36, 5, 11, 8, blue[0]);
  });
  fillDisc(layer, 43, 9, 2, PALETTE.plaster[4]);
  layer.dot(38, 7, PALETTE.white[4]);
  layer.dot(39, 11, PALETTE.white[1]);
}

function drawSaunaStove(layer) {
  const { black, stone, orange, gold, red } = PALETTE;
  layer.outlined((part) => {
    part.rect(47, 33, 14, 14, black[2]);
    part.rect(47, 33, 1, 14, black[3]);
    part.rect(50, 38, 8, 6, red[2]);
    part.rect(51, 39, 6, 5, orange[3]);
    part.rect(53, 41, 3, 3, gold[4]);
    part.rect(46, 31, 16, 2, black[3]);
    [[47, 28, 3], [51, 27, 2], [55, 28, 3], [58, 28, 2]].forEach(([x, y, shade]) => part.rect(x, y, 4, 3, stone[shade]));
  });
}

function drawBench(layer, x, y, length, bottom) {
  const { wood } = PALETTE;
  layer.outlined((part) => {
    part.rect(x, y, length, 3, wood[4]);
    part.rect(x, y + 2, length, 1, wood[3]);
    for (let leg = x + 2; leg < x + length; leg += 14) part.rect(leg, y + 3, 3, bottom - y - 3, wood[3]);
  });
}

// The legs of somebody who sits on a bench and looks to the left.
function drawLegsFromBench(layer, x, y, skin) {
  layer.outlined((part) => {
    [x - 6, x - 1].forEach((left) => {
      part.rect(left, y, 3, 8, skin[3]);
      part.rect(left + 2, y, 1, 8, skin[2]);
      part.rect(left - 1, y + 7, 4, 2, skin[3]);
    });
  });
}

function drawSaunaNight(layer, { look }) {
  const { light, tan, brown } = SKIN_TONES;
  drawSaunaRoom(layer);
  drawBench(layer, 64, 28, 40, 47);
  putUpperHalf(layer, STEAM_GUESTS.dark, 87, 29, 21, { isFlipped: true, isTired: true });
  drawBench(layer, 64, 38, 40, 47);
  drawLegsFromBench(layer, 88, 30, brown);
  putUpperHalf(layer, STEAM_GUESTS.redhead, 72, 39, 21, { isFlipped: true, isSmiling: true });
  drawLegsFromBench(layer, 73, 40, light);
  drawSaunaStove(layer);
  putFigure(layer, look, 22, 48, { isSmiling: true });
  drawSteam(layer, [[52, 23, 3], [57, 19, 3], [54, 14, 4], [60, 9, 4], [67, 5, 5], [76, 3, 4]]);
}

// ---- the bath
function drawBathHouse(layer) {
  const { plaster, gold, roof } = PALETTE;
  layer.outlined((part) => {
    part.rect(-2, 13, 100, 20, plaster[0]);
    part.rect(-2, 13, 100, 2, plaster[2]);
    part.rect(36, 5, 24, 10, plaster[0]);
    part.rect(35, 4, 26, 2, plaster[2]);
    part.rect(39, 1, 18, 3, roof[2]);
    part.rect(43, -1, 10, 2, roof[3]);
  });
  for (let x = 3; x < 96; x += 13) {
    layer.rect(x + 1, 19, 4, 1, gold[2]);
    layer.rect(x, 20, 6, 9, gold[2]);
    layer.rect(x + 1, 21, 2, 8, gold[3]);
    layer.rect(x + 8, 15, 2, 17, plaster[1]);
  }
}

function drawWarmPool(layer) {
  const { blue, white, plaster } = PALETTE;
  const { width, height } = DEAL_PICTURE;
  layer.rect(0, 32, width, height, plaster[1]);
  layer.rect(0, 32, width, 1, plaster[2]);
  for (let x = 4; x < width; x += 10) layer.rect(x, 33, 1, height, plaster[0]);
  layer.outlined((part) => {
    part.rect(46, 34, 54, 20, white[2]);
    part.rect(49, 36, 50, 18, blue[3]);
  });
  layer.rect(49, 36, 50, 1, blue[2]);
  [[53, 39], [66, 38], [82, 39], [58, 49], [74, 50], [88, 47], [52, 45]].forEach(([x, y]) => layer.rect(x, y, 5, 1, blue[4]));
}

function drawFloatingChess(layer, x, y) {
  const { wood, plaster, white, red, blue } = PALETTE;
  layer.outlined((part) => {
    part.rect(x, y, 13, 3, wood[1]);
    for (let column = 0; column < 13; column += 2) part.rect(x + column, y, 1, 2, plaster[3]);
    part.rect(x + 1, y - 4, 2, 4, white[3]);
    part.rect(x + 4, y - 2, 2, 2, white[3]);
    part.rect(x + 10, y - 4, 2, 4, red[2]);
    part.rect(x + 7, y - 2, 2, 2, red[2]);
  });
  layer.rect(x - 1, y + 4, 15, 1, blue[4]);
}

function drawBather(layer, look, x, water, options) {
  const { blue } = PALETTE;
  putUpperHalf(layer, look, x, water, 14, options);
  layer.rect(x - 8, water, 16, 1, blue[4]);
}

function drawBathNight(layer, { look }) {
  drawEveningOutside(layer);
  drawPictureMoon(layer, 82, 6, 4);
  drawBathHouse(layer);
  drawWarmPool(layer);
  drawBather(layer, STEAM_GUESTS.blonde, 57, 45, { isSmiling: true });
  drawBather(layer, STEAM_GUESTS.grey, 87, 45, { isFlipped: true, isSmiling: true });
  drawFloatingChess(layer, 66, 44);
  putFigure(layer, look, 22, 48, { isSmiling: true });
  drawSteam(layer, [[61, 29, 3], [68, 25, 4], [75, 30, 3], [79, 23, 4], [71, 18, 4], [90, 27, 3], [52, 25, 3]]);
}

Object.assign(DEAL_PICTURES, {
  'sven-sweatson': { draw: drawSaunaNight, words: 'They sat there for three hours. Nobody wanted to be the first to go.' },
  'baron-bubbles': { draw: drawBathNight, words: 'They played chess in the water until their fingers looked like raisins.' },
});
