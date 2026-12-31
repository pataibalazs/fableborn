// The small pictures on the buttons with which the king makes his bakery larger: an oven, a baker and boards with bread.
const PART_PICTURE_SIZE = [22, 20];

function drawSmallOven(part) {
  const { usual, dark, light, edge, arch: archLight, archDark } = OVEN_COLORS;
  const { gold, orange } = PALETTE;
  part.rect(1, 3, 20, 16, usual);
  [[2, 6, 4], [16, 5, 4], [1, 12, 3], [18, 13, 3]].forEach(([x, y, width]) => part.rect(x, y, width, 2, light));
  [[17, 9, 4], [1, 9, 3], [18, 16, 3]].forEach(([x, y, width]) => part.rect(x, y, width, 2, dark));
  part.rect(1, 1, 20, 2, edge);
  part.rect(6, 4, 10, 2, archLight);
  part.rect(4, 6, 14, 10, archLight);
  part.rect(3, 16, 16, 2, archLight);
  part.rect(3, 18, 16, 1, archDark);
  part.rect(8, 6, 6, 1, OUTLINE);
  part.rect(6, 7, 10, 9, OUTLINE);
  part.rect(7, 12, 8, 4, orange[2]);
  part.rect(8, 10, 2, 3, orange[2]);
  part.rect(12, 9, 2, 4, orange[2]);
  part.rect(8, 13, 6, 3, gold[3]);
  part.rect(12, 11, 1, 3, gold[3]);
}

function drawSmallRack(part) {
  const { wood } = PALETTE;
  part.rect(1, 1, 20, 18, wood[0]);
  [1, 19].forEach((x) => part.rect(x, 1, 2, 18, wood[2]));
  part.rect(1, 1, 20, 1, wood[4]);
  [9, 17].forEach((y) => {
    part.rect(1, y, 20, 2, wood[4]);
    part.rect(1, y + 1, 20, 1, wood[3]);
    [3, 11].forEach((x) => part.map(BREAD_ROWS, BREAD_INKS, x, y - BREAD_ROWS.length));
  });
}

const PART_PICTURES = {
  oven: drawSmallOven,
  worker: (part) => drawBust(part, CREW_LOOKS[0], 5, 4, false),
  shelf: drawSmallRack,
};

function partPicture(name) {
  const [width, height] = PART_PICTURE_SIZE;
  const layer = new PixelLayer(width, height);
  layer.outlined(PART_PICTURES[name]);
  return pictureOf(layer);
}
