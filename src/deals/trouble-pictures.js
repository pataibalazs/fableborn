// How a deal is over, see late/deal-trouble.js: "accident-" and the id of the deal when it was bad luck, "trouble-" when the king has
// given away what the deal needed.
{
  const P = PALETTE;
  const { width, height, ground } = DEAL_PICTURE;
  const { townsman, drawDay, drawFlames, CLOUDY } = LATE_TOOLS;
  const SAD = { isTired: true };
  const SAD_TO_THE_LEFT = { isFlipped: true, isTired: true };
  const GLAD_TO_THE_LEFT = { isFlipped: true, isSmiling: true };

  const drawSmoke = (layer, places) => {
    const smoke = new PixelLayer(width, height);
    places.forEach(([x, y, radius]) => fillDisc(smoke, x, y, radius, P.black[4]));
    layer.context.globalAlpha = 0.55;
    layer.stamp(smoke);
    layer.context.globalAlpha = 1;
  };
  const drawBolt = (layer, x, y) => {
    [[0, 0, 5, 4], [-2, 4, 5, 4], [-4, 8, 8, 3], [-1, 11, 4, 4], [-3, 15, 4, 4], [-4, 19, 2, 4]].forEach(([right, down, wide, tall]) => layer.rect(x + right, y + down, wide, tall, P.gold[4]));
  };
  // The door of a deal that is over: two boards are nailed across it.
  const drawBoards = (part, x, y, wide) => {
    [[0, 0], [2, 8]].forEach(([right, down]) => {
      part.rect(x + right - 2, y + down, wide, 3, P.wood[4]);
      part.rect(x + right - 2, y + down + 2, wide, 1, P.wood[3]);
      part.rect(x + right, y + down + 1, 1, 1, P.black[2]);
      part.rect(x + right + wide - 5, y + down + 1, 1, 1, P.black[2]);
    });
  };

  // ==== the sauna
  const drawHut = (layer, { isBurning = false } = {}) => layer.outlined((part) => {
    const wall = isBurning ? P.black : P.wood;
    const roofRows = isBurning ? 5 : 11;
    part.rect(10, 23, 36, 24, wall[2]);
    [27, 32, 37, 42].forEach((y) => part.rect(10, y, 36, 1, wall[1]));
    for (let row = 0; row < roofRows; row += 1) part.rect(6 + row * 1.5, 22 - row, 44 - row * 3, 1, isBurning ? P.black[1] : P.roof[row % 3 === 0 ? 1 : 2]);
    part.rect(16, 30, 9, 17, P.black[0]);
    part.rect(32, 29, 8, 7, P.black[0]);
  });
  LATE_PICTURES['accident-sven-sweatson'] = (layer, { look }) => {
    drawEveningOutside(layer);
    drawSmoke(layer, [[22, 9, 5], [30, 5, 6], [40, 6, 5], [48, 2, 5]]);
    drawHut(layer, { isBurning: true });
    [[15, 25, 13], [26, 23, 18], [38, 24, 15], [36, 36, 7], [20, 46, 11]].forEach(([x, bottom, size]) => drawFlames(layer, x, bottom, size));
    putFigure(layer, look, 64, ground, SAD_TO_THE_LEFT);
    putFigure(layer, STEAM_GUESTS.dark, 83, ground, SAD_TO_THE_LEFT);
  };
  const drawStump = (layer, x, y) => layer.outlined((part) => {
    part.rect(x, y, 8, 5, P.plaster[3]);
    part.rect(x + 1, y + 2, 2, 1, P.black[2]);
    part.rect(x + 5, y + 3, 2, 1, P.black[2]);
    part.rect(x, y, 8, 2, P.wood[4]);
    part.rect(x + 3, y, 2, 1, P.wood[2]);
  });
  LATE_PICTURES['trouble-sven-sweatson'] = (layer, { look }) => {
    drawDay(layer, CLOUDY);
    drawHut(layer);
    layer.outlined((part) => drawBoards(part, 16, 33, 12));
    putFigure(layer, look, 54, ground, SAD);
    [[80, 34], [86, 41], [76, 42]].forEach(([x, y]) => drawStump(layer, x, y));
  };

  // ==== the bath
  const drawEmptyPool = (layer) => {
    drawEveningOutside(layer);
    drawPictureMoon(layer, 82, 6, 4);
    drawBathHouse(layer);
    drawWarmPool(layer);
    layer.rect(49, 36, 47, 16, P.white[1]);
    layer.rect(49, 36, 47, 2, P.white[0]);
    for (let x = 55; x < width; x += 8) layer.rect(x, 38, 1, 14, P.white[0]);
    layer.rect(56, 47, 26, 2, P.blue[3]); // the last of the water
  };
  LATE_PICTURES['accident-baron-bubbles'] = (layer, { look }) => {
    drawEveningOutside(layer);
    drawBathHouse(layer);
    layer.rect(0, 33, width, 20, P.plaster[1]);
    layer.outlined((part) => { // the kettle has a hole, and everything runs out of it
      fillDisc(part, 64, 27, 13, P.orange[1]);
      part.rect(53, 18, 6, 14, P.orange[2]);
      part.rect(55, 11, 18, 3, P.orange[2]);
      part.rect(61, 7, 6, 4, P.orange[1]);
    });
    layer.shape([[58, 23], [63, 26], [67, 22], [66, 29], [70, 32], [63, 33], [59, 36], [59, 30], [55, 28]], [P.black[0], P.black[0], P.black[0], P.black[0], P.black[0]]);
    layer.rect(60, 30, 5, 14, P.blue[4]);
    layer.rect(62, 30, 2, 14, P.white[4]);
    layer.rect(38, 43, 58, 6, P.blue[3]);
    [[42, 45], [55, 44], [70, 46], [84, 44]].forEach(([x, y]) => layer.rect(x, y, 6, 1, P.blue[4]));
    putFigure(layer, look, 22, 48, SAD);
    drawSteam(layer, [[70, 10, 4], [78, 7, 5], [86, 12, 4], [80, 17, 3]]);
  };
  LATE_PICTURES['trouble-baron-bubbles'] = (layer, { look }) => {
    drawEmptyPool(layer);
    putFigure(layer, look, 22, 48, SAD);
    layer.outlined((part) => { // the duck sits on the dry floor
      part.rect(66, 42, 8, 5, P.gold[3]);
      part.rect(71, 38, 5, 5, P.gold[3]);
      part.rect(76, 40, 2, 2, P.orange[3]);
      part.rect(73, 39, 1, 1, OUTLINE);
    });
  };

  // ==== the data center
  const drawBrokenBoxes = (layer) => {
    layer.rect(0, 0, width, 42, P.blue[0]);
    layer.rect(0, 42, width, height, P.stone[1]);
    layer.rect(0, 42, width, 1, P.stone[2]);
    [4, 22, 40].forEach((x, index) => {
      const top = 13 + index * 4;
      layer.outlined((part) => {
        part.rect(x, top, 14, 46 - top, P.black[2]);
        part.rect(x, top, 2, 46 - top, P.black[3]);
        for (let y = top + 3; y < 42; y += 6) {
          part.rect(x + 3, y, 9, 3, P.black[1]);
          part.rect(x + 4, y + 1, 1, 1, P.red[3]);
        }
      });
      layer.rect(x + 4, top + 2, 6, 3, P.red[3]);
      layer.rect(x + 9, top + 5, 2, 9, P.orange[3]);
    });
  };
  LATE_PICTURES['accident-telon-pusk'] = (layer, { look }) => {
    drawBrokenBoxes(layer);
    [[11, 13, 10], [29, 17, 12], [47, 21, 9]].forEach(([x, bottom, size]) => drawFlames(layer, x, bottom, size));
    drawSmoke(layer, [[18, 5, 5], [36, 3, 6], [52, 6, 5]]);
    putFigure(layer, look, 76, ground, SAD_TO_THE_LEFT);
  };
  LATE_PICTURES['trouble-telon-pusk'] = (layer) => {
    drawDay(layer);
    layer.rect(0, ground - 5, 44, 11, P.blue[2]);
    [[3, 44], [17, 47], [31, 45]].forEach(([x, y]) => layer.rect(x, y, 6, 1, P.blue[4]));
    layer.outlined((part) => {
      part.rect(40, 17, 26, 30, P.plaster[3]);
      part.rect(62, 17, 4, 30, P.plaster[2]);
      for (let row = 0; row < 10; row += 1) part.rect(37 + row * 1.5, 16 - row, 32 - row * 3, 1, P.roof[row % 3 === 0 ? 2 : 3]);
      part.rect(53, 34, 8, 13, P.wood[1]);
      part.rect(47, 22, 6, 6, P.gold[4]);
    });
    layer.outlined((part) => { // the big wheel
      fillDisc(part, 27, 32, 14, P.wood[2]);
      part.rect(26, 17, 3, 31, P.wood[4]);
      part.rect(12, 31, 31, 3, P.wood[4]);
      fillDisc(part, 27, 32, 3, P.stone[3]);
    });
    [[19, 24], [35, 24], [19, 40], [35, 40]].forEach(([x, y]) => fillDisc(layer, x, y, 3, P.blue[3]));
    putFigure(layer, LATE_LOOKS.miller, 82, ground, GLAD_TO_THE_LEFT);
  };

  // ==== the secret market
  const drawStall = (layer, x) => layer.outlined((part) => {
    part.rect(x, 34, 24, 3, P.wood[3]);
    part.rect(x + 2, 37, 20, 10, P.wood[1]);
    [x, x + 22].forEach((left) => part.rect(left, 20, 2, 14, P.wood[2]));
    for (let i = 0; i < 6; i += 1) part.rect(x - 2 + i * 5, 16, 5, 6, i % 2 === 0 ? P.purple[2] : P.purple[1]);
  });
  const drawLantern = (layer, x, y) => {
    const shine = new PixelLayer(width, height);
    fillDisc(shine, x + 2, y + 3, 9, P.gold[2]);
    layer.context.globalAlpha = 0.4;
    layer.stamp(shine);
    layer.context.globalAlpha = 1;
    layer.outlined((part) => {
      part.rect(x, y, 5, 7, P.gold[4]);
      part.rect(x - 1, y - 1, 7, 1, P.black[2]);
      part.rect(x - 1, y + 7, 7, 1, P.black[2]);
    });
  };
  LATE_PICTURES['accident-shady-sid'] = (layer) => {
    drawEveningOutside(layer);
    drawStall(layer, 8);
    drawLantern(layer, 68, 16);
    layer.outlined((part) => [[34, 43], [40, 44], [29, 44]].forEach(([x, y]) => drawPictureCoin(part, x, y - 1)));
    const guard = { hair: 'brown', top: 'red', legs: 'stone', hat: 'helmet', item: 'spear' };
    putFigure(layer, { ...guard, id: 'trouble-guard-1' }, 60, ground, { isFlipped: true });
    putFigure(layer, { ...guard, hair: 'black', id: 'trouble-guard-2' }, 82, ground, { isFlipped: true });
  };
  LATE_PICTURES['trouble-shady-sid'] = (layer) => {
    drawEveningOutside(layer);
    [6, 38, 70].forEach((x) => {
      layer.outlined((part) => part.rect(x + 1, 14, 3, 33, P.wood[2]));
      drawLantern(layer, x, 8);
    });
    [24, 56].forEach((x, index) => putFigure(layer, townsman(index), x, ground, { isSmiling: true }));
    putFigure(layer, LATE_LOOKS.lamps, 82, ground, GLAD_TO_THE_LEFT);
  };

  // ==== the climbing bar
  LATE_PICTURES['accident-adam-wondra'] = (layer) => {
    drawDay(layer, { sky: P.stone[1], low: P.stone[2] });
    drawBolt(layer, 27, 0);
    layer.outlined((part) => { // what is left of the wall
      for (let row = 0; row < 30; row += 1) {
        const wide = 34 - Math.floor(row * 0.8) - (row % 5 === 0 ? 3 : 0);
        part.rect(6, 46 - row, wide, 1, row % 7 === 0 ? P.stone[2] : P.stone[3]);
      }
    });
    [[10, 40, P.red[3]], [20, 36, P.green[3]], [12, 28, P.gold[3]], [26, 42, P.blue[3]], [9, 21, P.purple[4]]].forEach(([x, y, color]) => layer.rect(x, y, 3, 2, color));
    layer.outlined((part) => [[44, 40, 9, 7], [54, 43, 6, 4], [38, 43, 6, 4]].forEach(([x, y, wide, tall]) => {
      part.rect(x, y, wide, tall, P.stone[3]);
      part.rect(x, y, wide, 1, P.stone[4]);
    }));
    putFigure(layer, PICTURE_LOOKS['adam-wondra'], 76, ground, SAD_TO_THE_LEFT);
  };
  LATE_PICTURES['trouble-adam-wondra'] = (layer) => {
    drawDay(layer);
    layer.outlined((part) => { // blocks, all of the same size
      [[8, 39], [20, 39], [32, 39], [14, 31], [26, 31], [20, 23]].forEach(([x, y]) => {
        part.rect(x, y, 11, 8, P.stone[3]);
        part.rect(x, y, 11, 1, P.stone[4]);
        part.rect(x + 9, y + 1, 2, 7, P.stone[2]);
      });
    });
    [[11, 42, P.red[3]], [29, 34, P.green[3]], [23, 26, P.gold[3]]].forEach(([x, y, color]) => layer.rect(x, y, 3, 2, color));
    putFigure(layer, LATE_LOOKS.mason, 58, ground, GLAD_TO_THE_LEFT);
    putFigure(layer, PICTURE_LOOKS['adam-wondra'], 84, ground, SAD_TO_THE_LEFT);
  };

  // ==== the museum
  const drawEmptyCases = (layer) => {
    drawEveningRoom(layer);
    [6, 26].forEach((x) => layer.outlined((part) => {
      part.rect(x, 24, 16, 12, P.blue[4]);
      part.rect(x + 1, 25, 5, 10, P.white[4]);
      part.rect(x - 1, 36, 18, 3, P.wood[3]);
      part.rect(x + 1, 39, 14, 8, P.wood[2]);
    }));
  };
  const drawWindow = (layer, x) => {
    layer.outlined((part) => {
      part.rect(x, 4, 18, 16, P.wood[4]);
      part.rect(x + 2, 6, 14, 12, P.blue[0]);
      part.rect(x - 5, 5, 4, 15, P.wood[3]);
    });
    layer.dot(x + 5, 9, P.white[4]);
    layer.dot(x + 12, 13, P.white[4]);
  };
  const drawFlyingBeetle = (layer, x, y) => {
    layer.rect(x, y, 4, 3, P.red[3]);
    layer.rect(x + 4, y + 1, 1, 1, OUTLINE);
    layer.rect(x + 1, y + 1, 1, 1, OUTLINE);
    layer.rect(x, y - 2, 2, 2, P.white[4]);
    layer.rect(x + 3, y - 2, 2, 2, P.white[4]);
  };
  LATE_PICTURES['accident-barnaby-bugg'] = (layer, { look }) => {
    drawEmptyCases(layer);
    drawWindow(layer, 50);
    [[34, 17], [43, 13], [55, 10], [60, 14], [26, 11]].forEach(([x, y]) => drawFlyingBeetle(layer, x, y));
    putFigure(layer, look, 78, ground, SAD_TO_THE_LEFT);
  };
  const drawBird = (layer, x, y, ramp) => layer.outlined((part) => {
    part.rect(x, y + 2, 8, 5, ramp[3]);
    part.rect(x + 6, y, 5, 4, ramp[3]);
    part.rect(x + 11, y + 1, 2, 2, P.orange[3]);
    part.rect(x - 3, y + 2, 3, 2, ramp[2]);
    part.rect(x + 8, y + 1, 1, 1, OUTLINE);
    part.rect(x + 1, y + 3, 4, 2, ramp[2]);
    [x + 2, x + 5].forEach((leg) => part.rect(leg, y + 7, 1, 2, P.orange[2]));
  });
  LATE_PICTURES['trouble-barnaby-bugg'] = (layer, { look }) => {
    drawEmptyCases(layer);
    drawBird(layer, 9, 15, P.blue);
    drawBird(layer, 29, 15, P.red);
    drawBird(layer, 46, 38, P.gold);
    putFigure(layer, look, 80, ground, SAD_TO_THE_LEFT);
  };

  // ==== the network
  LATE_PICTURES['accident-zark-muckerberg'] = (layer) => {
    const houses = [[2, 33], [82, 33]];
    drawEveningOutside(layer);
    houses.forEach(([x, y]) => drawSmallHouse(layer, x, y, P.gold[4]));
    layer.line(8, 28, 26, 45, P.blue[4]); // the strings hang down
    layer.line(88, 28, 72, 45, P.blue[4]);
    drawBolt(layer, 50, 0);
    [24, 37, 61, 74].forEach((x, index) => putFigure(layer, townsman(index), x, ground, { isFlipped: index % 2 === 1, isSmiling: true }));
  };

  // ==== the friends
  LATE_PICTURES['accident-al-liance'] = (layer) => {
    drawEveningRoom(layer, P.red);
    putFigure(layer, PICTURE_LOOKS['al-liance'], 47, 43, SAD);
    layer.outlined((part) => {
      part.rect(24, 36, 46, 3, P.wood[4]);
      part.rect(28, 39, 38, 9, P.wood[2]);
    });
    layer.outlined((part) => [[29, 32], [55, 32]].forEach(([x, y]) => {
      part.rect(x, y, 9, 2, P.white[4]);
      part.rect(x + 1, y + 2, 7, 2, P.white[2]);
    }));
    layer.outlined((part) => { // one of the plates did not stay on the table
      part.rect(42, 45, 4, 3, P.white[4]);
      part.rect(49, 46, 4, 2, P.white[4]);
    });
    const [oneKing, , otherKing] = FOREIGN_KINGS;
    const kingOf = ({ top, beard }) => ({ hair: 'white', top, beard, hat: 'pictureCrown', id: `trouble-king-${top}` });
    putFigure(layer, kingOf(oneKing), 12, ground, { isFlipped: true });
    putFigure(layer, kingOf(otherKing), 84, ground);
  };

  // ==== the floating machine
  LATE_PICTURES['accident-doctor-downside'] = (layer) => {
    drawDay(layer);
    layer.outlined((part) => { // mountains
      for (let row = 0; row < 22; row += 1) {
        part.rect(24 - row, 20 + row, 1 + row * 2, 1, row < 5 ? P.white[4] : P.stone[2]);
        part.rect(56 - row * 1.2, 24 + row, 1 + row * 2.4, 1, row < 4 ? P.white[4] : P.stone[3]);
      }
    });
    layer.rect(0, 42, width, height, P.grass[2]);
    layer.outlined((part) => {
      part.rect(34, 6, 18, 10, P.purple[2]);
      part.rect(34, 6, 18, 2, P.purple[4]);
      part.rect(38, 10, 3, 3, P.gold[3]);
      part.rect(45, 10, 3, 3, P.gold[3]);
      part.rect(41, 2, 4, 4, P.stone[3]);
    });
    [[25, 14], [18, 18], [12, 21]].forEach(([x, y]) => layer.rect(x, y, 5, 1, P.white[4]));
    [72, 86].forEach((x, index) => putFigure(layer, townsman(index + 1), x, ground, { isFlipped: true }));
  };
}
