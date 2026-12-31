// The owners of the deals for the small tiles on the board: each of them whole, with what belongs to him, and cut to what is drawn, so
// that he stands in the middle of his tile. Three drawings: as usual, blinking, and saying something when the king calls him.
const OWNER_POSES = { usual: {}, blinking: { eyesClosed: true }, talking: { mouthOpen: true } };
// Some of them carry something that is far away from them. Here it comes closer: parts of the drawing from left to right, each one moved by "by".
const OWNER_PARTS = {
  'telon-pusk': [{ from: 0, to: 17, by: 5 }, { from: 17, to: SPRITE.width, by: 0 }],
  'adam-wondra': [{ from: 0, to: 28, by: 0 }, { from: 28, to: 33, by: 0, isOnlyHead: true }, { from: 33, to: SPRITE.width, by: -5, isOnlyBody: true }],
};
const OWNER_NECK = 18; // the row of the drawing below the head

function drawOwner(id, look, change) {
  const pose = { ...STANDING, smiling: true, ...change };
  const { legs, body, head } = personSprite(look, pose, false, 1);
  const whole = blankSprite();
  [legs, body, head].forEach((part) => whole.stamp(part));
  forgetDrawings(look);
  const parts = OWNER_PARTS[id];
  if (!parts) return whole;
  const closer = blankSprite();
  parts.forEach(({ from, to, by, isOnlyHead = false, isOnlyBody = false }) => {
    const top = isOnlyBody ? OWNER_NECK + 1 : 0;
    const bottom = isOnlyHead ? OWNER_NECK : SPRITE.height;
    const width = to - from;
    const height = bottom - top;
    closer.context.drawImage(whole.canvas, from, top, width, height, from + by, top, width, height);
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

// { usual, blinking, talking }, all of one size.
function drawOwnerFrames({ id, look }) {
  const usual = drawOwner(id, look, OWNER_POSES.usual);
  const box = boxOfDrawing(usual);
  const frames = Object.entries(OWNER_POSES).map(([name, change]) => {
    const drawing = drawOwner(id, look, change);
    return [name, cutToBox(drawing, box)];
  });
  return Object.fromEntries(frames);
}

// Everybody blinks at another moment. "calledAgo": how many seconds ago the king has called him, Infinity when somebody else is open.
const OWNER_TIMES = { talkSeconds: 1.4, mouthsPerSecond: 7, blinkSeconds: 0.14, blinkEvery: 4.1, blinkLater: 0.6, startLater: 1.7 };
function ownerFrameAt(time, index, calledAgo) {
  const { talkSeconds, mouthsPerSecond, blinkSeconds, blinkEvery, blinkLater, startLater } = OWNER_TIMES;
  const isMouthOpen = Math.floor(time * mouthsPerSecond) % 2 === 0;
  if (calledAgo < talkSeconds && isMouthOpen) return 'talking';
  const ownTime = time + index * startLater;
  const ownPause = blinkEvery + index * blinkLater;
  return ownTime % ownPause < blinkSeconds ? 'blinking' : 'usual';
}
