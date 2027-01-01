// The small pictures on the buttons with which the king makes his lumber yard larger: the cart, the axe as it looks now, and a woodcutter.
function drawSmallCart(part) {
  const { wood } = PALETTE;
  [3, 9, 15].forEach((x) => {
    part.rect(x, 3, 5, 5, wood[4]);
    part.rect(x + 1, 4, 3, 3, wood[3]);
    part.dot(x + 2, 5, wood[1]);
  });
  [1, 19].forEach((x) => part.rect(x, 2, 2, 8, wood[2]));
  part.rect(1, 9, 20, 4, wood[3]);
  part.rect(1, 9, 20, 1, wood[4]);
  part.rect(1, 12, 20, 1, wood[1]);
  drawWheel(part, 5, 15, 3);
  drawWheel(part, 16, 15, 3);
}

const AXE_ON_PAPER = { angle: 2.36, left: -14, top: -5 }; // so the whole axe is in the middle of the picture
const YARD_PART_PICTURES = {
  cart: (layer) => layer.outlined(drawSmallCart),
  axe: (layer, level) => layer.stamp(axePicture(level, AXE_ON_PAPER.angle), AXE_ON_PAPER.left, AXE_ON_PAPER.top),
  cutter: (layer) => layer.outlined((part) => drawBust(part, CUTTER_LOOKS[0], 5, 4, false)),
};

function yardPartPicture(name, level) {
  const [width, height] = PART_PICTURE_SIZE;
  const layer = new PixelLayer(width, height);
  YARD_PART_PICTURES[name](layer, level);
  return pictureOf(layer);
}
