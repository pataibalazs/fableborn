// The room of the lumber yard: a clearing in the summer forest with the trees (forest.js), the woodcutters (cutters.js) and the cart
// (cart.js). Everything the king buys can be seen here. The paper with the numbers hangs at the right end, see place.js.
const UPRIGHT_PHONE = window.matchMedia('(max-aspect-ratio: 1/1)'); // see food.css

const AXE_ICON = [
  '......hh...', '...ELLhh...', '..EELSSSs..', '..EELSSSs..', '..EELSsss..', '...ELL.hh..', '........hh.', '.........hh',
]; // an axe in a trunk
ICONS.yard = {
  size: [16, 16],
  draw(layer) {
    const { wood, stone, white } = PALETTE;
    const inks = { E: white[3], L: white[2], S: stone[3], s: stone[2], h: wood[4] };
    layer.outlined((part) => {
      part.rect(1, 9, 11, 6, wood[2]);
      part.rect(1, 9, 11, 2, wood[4]);
      part.rect(3, 12, 1, 3, wood[1]);
      part.rect(8, 12, 1, 3, wood[1]);
    });
    layer.outlined((part) => part.map(AXE_ICON, inks, 3, 1));
  },
};

const yardPlacesNow = () => (UPRIGHT_PHONE.matches ? YARD_PLACES.narrow : YARD_PLACES.wide);

// Everything is drawn from the back to the front, by where it stands. So whoever walks behind a tree is hidden by it.
function drawYard(painter, { pictures, cartLoad, cutters, axeLevel, cartLevel }, time) {
  const { context } = painter;
  const places = yardPlacesNow();
  const cutterCount = Math.min(cutters, CUTTER_WORK.length);
  const steps = CUTTER_WORK.slice(0, cutterCount).map((_, index) => cutterStepAt(index, places, time));
  const brought = steps.reduce((sum, _, index) => sum + logsBroughtBy(index, places, time), 0);
  const crew = `${cutterCount} ${cartLevel} ${places.cart}`;
  cartLoad.update(brought, { level: cartLevel, crew }, time);
  const things = YARD_TREES.map(({ y, kind }, index) => {
    const tree = { x: places.trees[index], y, kind };
    return { y, draw: () => drawTreeOf(painter, tree, steps[index]) };
  });
  steps.forEach((step, index) => {
    const y = step.from.y + (step.to.y - step.from.y) * step.share;
    things.push({ y, draw: () => drawCutter(painter, index, step, axeLevel) });
  });
  things.push({ y: CART_FLOOR, draw: () => drawCart(painter, { cartLoad, pictures, level: cartLevel, cartX: places.cart }, time) });
  things.sort((one, other) => one.y - other.y);
  context.save();
  context.translate(0, -CEILING_HEIGHT * ROOM_SCALE); // from here on everything is measured from the top of the whole picture
  painter.stamp(pictures.forest, FOREST.left, 0);
  things.forEach(({ draw }) => draw());
  context.restore();
}
