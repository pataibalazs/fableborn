// The evenings of the guests in cast/late-guest-looks.js.
{
  const P = PALETTE;
  const { width, ground } = DEAL_PICTURE;
  const { ant, loaf } = LATE_TOOLS;
  const GLAD = { isSmiling: true };
  const GLAD_TO_THE_LEFT = { isFlipped: true, isSmiling: true };
  const SAD_TO_THE_LEFT = { isFlipped: true, isTired: true };
  const SAD = { isTired: true };

  // ---- people and places
  const withFreeHands = (name) => ({ ...LATE_LOOKS[name], raised: undefined, front: undefined, id: `late-${name}-free` });
  const townsman = (index, more = {}) => {
    const usual = TOWNSPEOPLE[index % TOWNSPEOPLE.length];
    return { ...usual, ...more, id: `late-guest-townsman-${index}-${Object.values(more).join('-')}` };
  };
  const drawNight = (layer, moon = 82) => {
    drawEveningOutside(layer);
    drawPictureMoon(layer, moon, 10, 5);
  };
  const drawHouse = (layer, x, { roof = P.roof, wide = 20, tall = 14 } = {}) => layer.outlined((part) => {
    const top = ground - tall;
    part.rect(x, top, wide, tall, P.plaster[3]);
    part.rect(x + wide - 3, top, 3, tall, P.plaster[2]);
    [x, x + wide - 2].forEach((left) => part.rect(left, top, 2, tall, P.wood[2]));
    for (let row = 0; row < 8; row += 1) part.rect(x - 2 + row, top - 1 - row, wide + 4 - row * 2, 1, row % 3 ? roof[3] : roof[2]);
    part.rect(x + 4, ground - 8, 4, 8, P.wood[1]);
    part.rect(x + wide - 7, top + 4, 4, 4, P.blue[2]);
  });
  // The brush of a person, for somebody or something that stands at x.
  const drawAt = (layer, x, draw, floor = ground) => layer.outlined((part) => {
    draw((right, down, wide, tall, color) => part.rect(x + right, floor - 24 + down, wide, tall, color));
  });
  const dropCoins = (layer, places) => layer.outlined((part) => places.forEach(([x, y]) => drawPictureCoin(part, x, y)));

  // ---- the plant in the cellar
  const drawCellar = (layer) => drawEveningRoom(layer, P.stone);
  const drawGlow = (layer, x, y, radius) => [radius, radius - 5].forEach((size) => fillDisc(layer, x, y, size, 'rgba(200, 255, 170, 0.12)'));
  const drawStem = (part, color) => {
    [[45, 38, 9], [43, 30, 8], [46, 22, 8], [44, 15, 7]].forEach(([x, y, tall]) => part.rect(x, y, 4, tall, color));
    [[34, 34], [51, 28], [35, 22]].forEach(([x, y]) => {
      part.rect(x, y, 10, 3, P.leaf[3]);
      part.rect(x + 2, y - 1, 6, 1, P.leaf[4]);
    });
  };
  LATE_PICTURES['cellar-good'] = (layer) => {
    drawCellar(layer);
    drawGlow(layer, 46, 18, 22);
    layer.outlined((part) => drawStem(part, P.leaf[4]));
    layer.outlined((part) => { // the open bud
      [[36, 8], [52, 8], [40, 3], [48, 3]].forEach(([x, y]) => part.rect(x, y, 7, 7, P.pink[4]));
      fillDisc(part, 47, 11, 5, P.gold[3]);
      part.rect(44, 8, 3, 2, P.gold[4]);
      part.rect(47, 4, 1, 3, P.wood[2]);
    });
    putFigure(layer, withFreeHands('cellar'), 74, ground, GLAD_TO_THE_LEFT);
  };
  LATE_PICTURES['cellar-bad'] = (layer) => {
    drawCellar(layer);
    drawGlow(layer, 34, 22, 20);
    layer.outlined((part) => { // it has a mouth now
      part.rect(28, 28, 6, 19, P.leaf[3]);
      part.rect(18, 8, 28, 9, P.leaf[4]);
      part.rect(20, 5, 22, 3, P.leaf[4]);
      part.rect(20, 17, 24, 6, P.red[1]);
      part.rect(18, 23, 28, 5, P.leaf[3]);
      [21, 27, 33, 39].forEach((x) => part.rect(x, 17, 2, 2, P.white[4]));
      [24, 30, 36].forEach((x) => part.rect(x, 21, 2, 2, P.white[4]));
      [26, 36].forEach((x) => part.rect(x, 9, 3, 3, OUTLINE));
    });
    [[46, 20], [54, 34]].forEach(([x, y]) => layer.outlined((part) => loaf((right, down, wide, tall, color) => part.rect(x + right, y + down, wide, tall, color), 0, 0)));
    putFigure(layer, withFreeHands('cellar'), 78, ground, SAD_TO_THE_LEFT);
  };
  LATE_PICTURES['cellar-withered'] = (layer) => {
    drawCellar(layer);
    layer.outlined((part) => {
      part.rect(34, 32, 3, 15, P.dirt[2]);
      part.rect(36, 30, 12, 3, P.dirt[2]);
      part.rect(46, 32, 3, 9, P.dirt[2]);
      part.rect(43, 40, 8, 5, P.dirt[3]);
      part.rect(24, 42, 11, 3, P.dirt[3]);
    });
    putFigure(layer, townsman(0), 74, ground, SAD_TO_THE_LEFT);
  };

  // ---- the ants
  const antWithLoaf = (brush) => {
    ant(brush, 0);
    loaf(brush, -1, 15);
  };
  LATE_PICTURES['ants-war'] = (layer) => {
    drawNight(layer);
    drawHouse(layer, 4, { wide: 24, tall: 18 });
    [36, 52, 68, 84].forEach((x) => drawAt(layer, x, antWithLoaf));
  };
  const putRobbers = (layer, places, options) => places.forEach((x) => putFigure(layer, LATE_LOOKS.thief, x, ground, options));
  LATE_PICTURES['ants-good'] = (layer) => {
    drawNight(layer, 14);
    dropCoins(layer, [[6, 42], [14, 43], [23, 42]]);
    [34, 44].forEach((x) => drawAt(layer, x, (brush) => ant(brush, 0)));
    putRobbers(layer, [62, 82], SAD);
  };
  LATE_PICTURES['ants-bad'] = (layer) => {
    drawNight(layer);
    drawHouse(layer, 4, { wide: 24, tall: 18 });
    putRobbers(layer, [48, 74], GLAD);
    dropCoins(layer, [[32, 42], [58, 43]]);
  };
}
