// The axe of the woodcutters on its five levels: the head hardly changes, the handle gets more and more colours. Every axe is a small
// picture that stands upright with its edge at the left, and axePicture() turns it square by square, so it is clean at every angle.
// E, L, S and s are the steel from its edge to the dark side, h is the handle.
const AXE_HEAD_ROWS = {
  small: ['........hh..', '...E....hh..', '..EELSSSSSs.', '..EELSSSSSs.', '..EELSSSSSs.', '..EELSSssss.', '...E....hh..'],
  large: ['........hh..', '..E.....hh..', '..ELLSSSSSs.', '.EELLSSSSSs.', '.EELLSSSSSs.', '.EELLSSssss.', '..ELL...hh..', '..E.....hh..'],
};
const AXE_STEELS = { // edge, light, middle, dark
  stone: ['#d8d3dc', '#a9a3b4', '#8b8499', '#6b647d'],
  iron: ['#e9e6ee', '#b9b6c6', '#918da6', '#6d6886'],
  steel: ['#ffffff', '#cfdbe8', '#a3b4c9', '#74869f'],
};
const AXE_PAINTS = { // light, dark
  pale: ['#e5aa56', '#c0783a'], green: ['#4fae7c', '#2f7f62'], blue: ['#4d86c9', '#345d9b'], red: ['#e2533f', '#ab2f3a'], cream: ['#fff1cf', '#dfc797'],
};
const AXE_LEATHER = ['#6d3f33', '#4d2a2b'];
// stripes: rows of the handle in another colour, hasGrip: leather for the hands
const AXE_LOOKS = [
  { head: 'small', steel: 'stone', paint: 'pale', stripes: [], stripe: 'red', hasGrip: false },
  { head: 'small', steel: 'iron', paint: 'pale', stripes: [9], stripe: 'red', hasGrip: false },
  { head: 'large', steel: 'iron', paint: 'green', stripes: [], stripe: 'cream', hasGrip: true },
  { head: 'large', steel: 'steel', paint: 'blue', stripes: [9], stripe: 'cream', hasGrip: true },
  { head: 'large', steel: 'steel', paint: 'red', stripes: [8, 10], stripe: 'cream', hasGrip: true },
];
const AXE_LONG = 20; // squares
const AXE_HANDLE = [8, 9]; // its two columns
const AXE_GRIP_FROM = 14;
const AXE_HAND = { row: 16, column: 9 }; // where the first hand holds it
const AXE_PICTURE = { size: 42, middle: 21 }; // the first hand is in the middle
const AXE_ANGLES = 24; // different pictures for one radian

function handleInk({ paint, stripes, stripe, hasGrip }, row, side) {
  const isLeather = hasGrip && row >= AXE_GRIP_FROM;
  if (isLeather) return AXE_LEATHER[row % 2 === 1 ? side : 1];
  const colors = AXE_PAINTS[stripes.includes(row) ? stripe : paint];
  return colors[side];
}

// The colour of one square of the upright picture, or null.
function axeInkAt(look, row, column) {
  if (row < 0 || row >= AXE_LONG) return null;
  const side = AXE_HANDLE.indexOf(column);
  const headRow = AXE_HEAD_ROWS[look.head][row];
  const letter = headRow?.[column];
  const tone = ['E', 'L', 'S', 's'].indexOf(letter);
  if (tone >= 0) return AXE_STEELS[look.steel][tone];
  return side >= 0 ? handleInk(look, row, side) : null;
}

// angle: 0 points to the left, a quarter turn points up.
function drawAxe(layer, level, angle) {
  const { size, middle } = AXE_PICTURE;
  const look = AXE_LOOKS[level - 1];
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  layer.outlined((part) => {
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const right = x + 0.5 - middle;
        const down = y + 0.5 - middle;
        const along = -right * cos - down * sin;
        const across = down * cos - right * sin;
        const ink = axeInkAt(look, Math.floor(AXE_HAND.row - along), Math.floor(AXE_HAND.column - across));
        if (ink) part.dot(x, y, ink);
      }
    }
  });
}

const axePictures = new Map();
function axePicture(level, angle) {
  const step = Math.round(angle * AXE_ANGLES);
  const key = `${level} ${step}`;
  if (!axePictures.has(key)) {
    const layer = new PixelLayer(AXE_PICTURE.size, AXE_PICTURE.size);
    drawAxe(layer, level, step / AXE_ANGLES);
    axePictures.set(key, layer);
  }
  return axePictures.get(key);
}
