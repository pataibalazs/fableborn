// Things people hold. Every drawer gets the hand position and the side (1 = right, -1 = left).
const ITEMS = {
  hammer(layer, x, y, side) {
    const headLeft = side > 0 ? x - 1 : x - 4;
    layer.line(x + side, y + 3, x + side, y - 7, PALETTE.wood[4]);
    layer.rect(headLeft, y - 10, 6, 4, PALETTE.stone[3]);
    layer.rect(headLeft, y - 10, 6, 1, PALETTE.stone[4]);
  },
  axe(layer, x, y, side) {
    const bladeLeft = side > 0 ? x + 2 : x - 4;
    layer.line(x + side, y + 4, x + side, y - 10, PALETTE.wood[4]);
    layer.rect(bladeLeft, y - 11, 3, 5, PALETTE.stone[4]);
    layer.rect(bladeLeft, y - 7, 3, 1, PALETTE.stone[2]);
  },
  // As long as the man himself, and it stands on the floor.
  longAxe(layer, x, y, side) {
    const handleLeft = side > 0 ? x + 2 : x - 3;
    const headLeft = side > 0 ? x + 4 : x - 6;
    const edgeLeft = side > 0 ? x + 7 : x - 8;
    layer.rect(handleLeft, y - 15, 2, 24, PALETTE.wood[3]);
    layer.rect(handleLeft, y - 15, 1, 24, PALETTE.wood[4]);
    layer.rect(headLeft, y - 14, 3, 5, PALETTE.stone[3]);
    layer.rect(edgeLeft, y - 15, 2, 7, PALETTE.stone[4]);
    layer.rect(side > 0 ? x + 9 : x - 9, y - 16, 1, 9, PALETTE.white[3]);
  },
  flower(layer, x, y, side) {
    const tip = x + side * 2;
    layer.line(x + side, y + 2, tip, y - 6, PALETTE.green[3]);
    layer.blob(tip, y - 7, 3, 3, PALETTE.red, 0.15);
    layer.dot(tip, y - 7, PALETTE.gold[4]);
  },
  sack(layer, x, y, side) {
    layer.blob(x + 2 * side, y + 2, 4, 4, PALETTE.plaster);
    layer.rect(x + 2 * side - 1, y - 3, 3, 2, PALETTE.wood[2]);
  },
  bread(layer, x, y, side) {
    const left = side > 0 ? x - 2 : x - 9;
    layer.rect(left, y - 2, 11, 5, PALETTE.wood[3]);
    layer.rect(left, y - 2, 11, 1, PALETTE.wood[4]);
    layer.blob(x + 2 * side, y - 4, 4, 3, PALETTE.orange, 0.12);
    layer.blob(x + 6 * side, y - 4, 4, 3, PALETTE.orange, 0.12);
  },
  scroll(layer, x, y, side) {
    const left = side > 0 ? x - 1 : x - 5;
    const top = y - 5;
    layer.rect(left, top, 6, 8, PALETTE.plaster[4]);
    layer.rect(left + 1, top + 2, 4, 1, PALETTE.wood[3]);
    layer.rect(left + 1, top + 4, 3, 1, PALETTE.wood[3]);
  },
  lute(layer, x, y, side) {
    layer.line(x + side, y, x + 6 * side, y - 7, PALETTE.wood[1]);
    layer.blob(x + side, y + 1, 4, 3.5, PALETTE.orange, 0.05);
    layer.rect(x + side, y, 2, 2, PALETTE.brown[0]);
  },
  hen(layer, x, y, side) {
    const bodyX = x + 3 * side;
    const floor = y + 3;
    const headLeft = side > 0 ? bodyX + 2 : bodyX - 3;
    const headTop = floor - 9;
    layer.blob(bodyX, floor - 4, 4, 3.2, PALETTE.white, 0.15);
    layer.rect(headLeft, headTop, 3, 4, '#ffffff');
    layer.dot(bodyX + 3 * side, headTop - 1, PALETTE.red[3]);
    layer.dot(bodyX + 5 * side, headTop + 1, PALETTE.gold[2]);
    layer.dot(bodyX + 3 * side, headTop + 1, OUTLINE);
  },
  // A spear that stands on the floor: a leaf of bright steel, a red ribbon below it and a strong shaft.
  spear(layer, x, y) {
    const { wood, stone, white, red, gold } = PALETTE;
    layer.rect(x, y - 16, 2, 25, wood[3]);
    layer.rect(x, y - 16, 1, 25, wood[4]);
    layer.rect(x, y - 27, 2, 1, white[4]);
    layer.rect(x - 1, y - 26, 4, 2, white[4]);
    layer.rect(x - 2, y - 24, 6, 4, white[4]);
    layer.rect(x - 1, y - 20, 4, 2, white[4]);
    layer.rect(x + 1, y - 26, 1, 8, stone[3]);
    layer.rect(x + 2, y - 26, 1, 8, stone[4]);
    layer.rect(x + 3, y - 24, 1, 4, stone[4]);
    layer.rect(x - 1, y - 18, 4, 2, gold[3]);
    layer.rect(x - 2, y - 16, 2, 4, red[3]);
    layer.rect(x + 2, y - 16, 2, 3, red[2]);
  },
};
