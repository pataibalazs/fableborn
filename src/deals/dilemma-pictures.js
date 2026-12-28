// The evenings of the gold mine and of the captain on the walls: how it went, good or bad. See cast/dilemma-looks.js.
const MINE_PICTURES = {};
{
  const P = PALETTE;
  const { width, height, ground } = DEAL_PICTURE;
  const GLAD = { isSmiling: true };
  const GLAD_TO_THE_LEFT = { isFlipped: true, isSmiling: true };
  const SAD_TO_THE_LEFT = { isFlipped: true, isTired: true };
  const CLEAR = { sky: P.blue[3], low: P.blue[4] };
  const DUSTY = { sky: P.stone[1], low: P.stone[2] };
  const CLOUDY = { sky: P.stone[2], low: P.stone[3] };

  const drawDay = (layer, { sky, low }) => {
    layer.rect(0, 0, width, 22, sky);
    layer.rect(0, 22, width, 25, low);
    layer.rect(0, ground - 6, width, height, P.grass[2]);
    layer.rect(0, ground - 6, width, 1, P.grass[3]);
  };
  const townsman = (index) => {
    const usual = TOWNSPEOPLE[index % TOWNSPEOPLE.length];
    return { ...usual, id: `dilemma-townsman-${index}` };
  };

  // ---- the mine
  const HILL_ROWS = 36;
  const HILL_MIDDLE = 28;
  const drawHill = (layer) => {
    layer.outlined((part) => {
      for (let row = 0; row < HILL_ROWS; row += 1) {
        const half = 10 + Math.round(row * 0.55);
        const color = row % 7 < 2 ? P.stone[3] : P.stone[2];
        part.rect(HILL_MIDDLE - half, ground - HILL_ROWS + row, half * 2, 1, color);
      }
      part.rect(16, 24, 24, 23, OUTLINE); // the way in, between two posts
      part.rect(14, 22, 3, 25, P.wood[3]);
      part.rect(39, 22, 3, 25, P.wood[3]);
      part.rect(12, 20, 32, 3, P.wood[4]);
    });
  };
  const FALLEN_STONES = [[19, 27, 10], [28, 26, 9], [16, 37, 10], [33, 38, 9], [25, 34, 11]];
  const drawFallenStones = (layer) => {
    FALLEN_STONES.forEach(([x, y, size]) => layer.outlined((part) => {
      part.rect(x, y, size, size, P.stone[3]);
      part.rect(x, y, size, 2, P.stone[4]);
      part.rect(x + size - 2, y, 2, size, P.stone[2]);
    }));
  };
  const minerNumber = (index) => ({ ...townsman(index), id: `dilemma-miner-${index}`, skirt: false, hat: 'minerLamp', face: FACES.soot });

  const drawOpenMine = (layer) => {
    drawDay(layer, CLEAR);
    drawHill(layer);
    putFigure(layer, minerNumber(0), 28, ground, GLAD);
    putFigure(layer, minerNumber(2), 60, ground, GLAD);
    putFigure(layer, townsman(1), 78, ground, GLAD_TO_THE_LEFT);
  };
  const drawFallenMine = (layer) => {
    drawDay(layer, DUSTY);
    drawHill(layer);
    drawFallenStones(layer);
    putFigure(layer, townsman(0), 62, ground, SAD_TO_THE_LEFT);
    putFigure(layer, townsman(1), 78, ground, SAD_TO_THE_LEFT);
  };
  const drawMineAtWork = (layer, { look }) => {
    drawEveningOutside(layer);
    drawPictureMoon(layer, 84, 8, 4);
    drawHill(layer);
    putFigure(layer, look, 58, ground, GLAD);
    layer.outlined((part) => {
      part.rect(74, 38, 16, 9, P.wood[3]); // a cart full of gold
      part.rect(74, 38, 16, 1, P.wood[4]);
      part.rect(77, 45, 3, 3, P.black[2]);
      part.rect(85, 45, 3, 3, P.black[2]);
    });
    [[75, 33], [80, 32], [85, 33]].forEach(([x, y]) => drawPictureCoin(layer, x, y));
  };
  DEAL_PICTURES['cole-digwell'] = { draw: drawMineAtWork, words: 'We dug all day, and we found gold. Here is your part.' };

  // ---- the walls
  const WALL_TOP = 30;
  const WALL_WIDE = 60;
  const BRICKS = [[6, 35], [24, 35], [42, 35], [14, 41], [32, 41], [50, 41]];
  const drawWall = (layer) => {
    layer.outlined((part) => {
      part.rect(0, WALL_TOP, WALL_WIDE, ground - WALL_TOP, P.stone[2]);
      for (let index = 0; index < 7; index += 1) part.rect(index * 9, WALL_TOP - 4, 6, 4, P.stone[3]);
      part.rect(0, WALL_TOP, WALL_WIDE, 1, P.stone[3]);
      BRICKS.forEach(([x, y]) => part.rect(x, y, 6, 2, P.stone[1]));
    });
  };
  const guardNumber = (index) => ({ ...townsman(index), id: `dilemma-guard-${index}`, skirt: false, hat: 'steelCap' });
  LATE_PICTURES['captain-good'] = (layer) => {
    drawDay(layer, CLOUDY);
    [10, 28, 46].forEach((x, index) => putFigure(layer, guardNumber(index), x, 37));
    drawWall(layer);
    putFigure(layer, LATE_LOOKS.thief, 78);
  };
  LATE_PICTURES['captain-bad'] = (layer) => {
    drawEveningOutside(layer);
    drawPictureMoon(layer, 50, 9, 4);
    drawWall(layer);
    putFigure(layer, LATE_LOOKS.thief, 78);
    [[62, 43], [68, 42]].forEach(([x, y]) => drawPictureCoin(layer, x, y));
  };

  MINE_PICTURES.good = drawOpenMine;
  MINE_PICTURES.bad = drawFallenMine;
}
