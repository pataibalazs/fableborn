// The room of the bakery: a wall of bricks with the oven (ovens.js) and the rack (rack.js), and in front of them the baker with his workers
// (crew.js) and a long table. Everything the king buys can be seen here. The paper with the numbers hangs at the right end, see place.js.
// Measured from the top of the whole picture.
const BAKER_TABLE = { x: 14, y: 103, width: 128 };
const OVEN_FLAMES_A_SECOND = 5;
const OVEN_GLOW = { radius: 24, share: 0.07 };

const FOOD_ICON = [
  '...LLLLLL...', '.LLLLLLLLLL.', 'LLwLLwLLwLLL', 'LLLwLLwLLwLL', 'LLLLLLLLLLLL', 'dLLLLLLLLLLd', '.dddddddddd.',
]; // a loaf with three cuts
ICONS.food = {
  size: [14, 14],
  draw(layer) {
    const { orange, plaster } = PALETTE;
    const inks = { L: orange[3], w: plaster[4], d: orange[2] };
    layer.outlined((part) => part.map(FOOD_ICON, inks, 1, 4));
  },
};

function drawFoodRoom(bought) {
  const count = 1 + bought.oven;
  const layer = new PixelLayer(VIEW.width, PLACE_HEIGHT);
  drawFlatWall(layer, { x: 0, y: 0, wide: VIEW.width, high: DEAL_FLOOR, ramp: PALETTE.dirt, long: 11, course: 6 });
  drawDealFloor(layer);
  dimDealRoom(layer);
  layer.outlined((part) => drawRackFrame(part, boardsOf(bought)));
  drawOvens(layer, count);
  layer.context.globalCompositeOperation = 'lighter';
  ovensOf(count).forEach(([column, storey]) => {
    const middle = OVEN_COLUMNS[column];
    const { floor } = OVEN_STOREYS[storey];
    drawGlow(layer, middle, floor - 7, OVEN_GLOW.radius, '255, 160, 70', OVEN_GLOW.share);
  });
  layer.context.globalCompositeOperation = 'source-over';
  return layer;
}

function drawBakerTable() {
  const { wood } = PALETTE;
  const { x, y, width } = BAKER_TABLE;
  const layer = new PixelLayer(VIEW.width, PLACE_HEIGHT);
  layer.outlined((part) => {
    [x + 4, x + width / 2 - 2, x + width - 8].forEach((left) => part.rect(left, y + 3, 4, PLACE_HEIGHT - y - 5, wood[2]));
    part.rect(x, y, width, 3, wood[4]);
    part.rect(x, y + 2, width, 1, wood[2]);
  });
  return layer;
}
