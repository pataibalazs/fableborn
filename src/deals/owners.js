// The owners of the deals for the small tiles on the board: each of them whole, cut to what is drawn, so that he stands in the middle of his
// tile, and all of them with their feet on one line.
// Some of them carry something that is far away from them. Here it comes closer: parts of the drawing from left to right, each one moved by "by".
const OWNER_PARTS = {
  'telon-pusk': [{ from: 0, to: 17, by: 5 }, { from: 17, to: SPRITE.width, by: 0 }],
};
const LEFT_AT_HOME = ['adam-wondra', 'al-liance']; // a rock with a flag and a flag are too large for a tile

function drawOwner(id, lookInHall) {
  const look = LEFT_AT_HOME.includes(id) ? PICTURE_LOOKS[id] : lookInHall;
  const pose = { ...STANDING, smiling: true };
  const { legs, body, head } = personSprite(look, pose, false, 1);
  const whole = blankSprite();
  [legs, body, head].forEach((part) => whole.stamp(part));
  forgetDrawings(look);
  const parts = OWNER_PARTS[id];
  if (!parts) return whole;
  const closer = blankSprite();
  parts.forEach(({ from, to, by }) => {
    const width = to - from;
    closer.context.drawImage(whole.canvas, from, 0, width, SPRITE.height, from + by, 0, width, SPRITE.height);
  });
  return closer;
}

// The smallest box around everything that is drawn: { x, y, width, height }.
function boxOfDrawing({ context, width, height }) {
  const { data } = context.getImageData(0, 0, width, height);
  const columns = [];
  const rows = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const isDrawn = data[(y * width + x) * 4 + 3] > 0;
      if (!isDrawn) continue;
      columns.push(x);
      rows.push(y);
    }
  }
  const left = Math.min(...columns);
  const top = Math.min(...rows);
  return { x: left, y: top, width: Math.max(...columns) - left + 1, height: Math.max(...rows) - top + 1 };
}

function cutToBox(layer, box) {
  const small = new PixelLayer(box.width, box.height);
  small.stamp(layer, -box.x, -box.y);
  return small;
}

// He stands still: many small faces that move call the eye away from the large picture.
function drawOwnerForTile({ id, look }) {
  const usual = drawOwner(id, look);
  const box = boxOfDrawing(usual);
  return cutToBox(usual, box);
}
