// Letterings for the big title "FableBorn" on the front page, drawn by hand for this game. One of them is picked, nothing loads
// this file yet. drawTitleWord('Fable', 'chunky') gives a canvas in squares of the night picture: show it with
// width: calc(canvas.width * var(--p)) and image-rendering: pixelated. The word stands on the lower edge of the canvas.
// "bold" is not here: it is Baloo 2 with the weight 800, already in fonts/.
const TITLE_STYLES = {
  chunky: {
    cell: 4,
    isRound: true,
    letters: {
      F: ['#######', '#######', '##.....', '##.....', '######.', '######.', '##.....', '##.....', '##.....'],
      a: ['#####.', '....##', '.#####', '##..##', '##..##', '.#####'],
      b: ['##....', '##....', '##....', '#####.', '######', '##..##', '##..##', '######', '#####.'],
      l: ['##', '##', '##', '##', '##', '##', '##', '##', '##'],
      e: ['.####.', '##..##', '######', '##....', '######', '.#####'],
      B: ['######.', '#######', '##...##', '######.', '#######', '##...##', '##...##', '#######', '######.'],
      o: ['.####.', '######', '##..##', '##..##', '######', '.####.'],
      r: ['##.##', '#####', '###..', '##...', '##...', '##...'],
      n: ['#####.', '######', '##..##', '##..##', '##..##', '##..##'],
    },
    face: '#fff6de', light: '#ffffff', shade: '#e3c79a', edge: '#1d1230', thickness: 2,
  },
  gold: {
    cell: 3,
    isUpperCase: true,
    letters: {
      F: ['#######', '#######', '##.....', '##.....', '##.....', '#####..', '#####..', '##.....', '##.....', '##.....', '##.....'],
      A: ['..####..', '.######.', '##....##', '##....##', '##....##', '########', '########', '##....##', '##....##', '##....##', '##....##'],
      B: ['#######.', '########', '##....##', '##....##', '#######.', '#######.', '##....##', '##....##', '##....##', '########', '#######.'],
      L: ['##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '#######', '#######'],
      E: ['#######', '#######', '##.....', '##.....', '######.', '######.', '##.....', '##.....', '##.....', '#######', '#######'],
      O: ['.######.', '########', '##....##', '##....##', '##....##', '##....##', '##....##', '##....##', '##....##', '########', '.######.'],
      R: ['#######.', '########', '##....##', '##....##', '##....##', '#######.', '#######.', '##.###..', '##..###.', '##...###', '##....##'],
      N: ['##....##', '###...##', '####..##', '####..##', '#####.##', '##.#####', '##..####', '##..####', '##...###', '##....##', '##....##'],
    },
    face: '#fccb42', light: '#fff18e', shade: '#b5631e', edge: '#1d1230', thickness: 2, hasGem: true,
  },
  serif: {
    cell: 3,
    letters: {
      F: ['#########', '.##....##', '.##.....#', '.##......', '.##...#..', '.##..##..', '.######..', '.##..##..', '.##...#..', '.##......', '.##......', '.##......', '####.....'],
      a: ['.#####..', '##...##.', '.....##.', '.######.', '##...##.', '##...##.', '##..###.', '.###.###'],
      b: ['###.....', '.##.....', '.##.....', '.##.....', '.##.....', '.##.###.', '.###..##', '.##...##', '.##...##', '.##...##', '.##...##', '.###..##', '.#.####.'],
      l: ['###.', '.##.', '.##.', '.##.', '.##.', '.##.', '.##.', '.##.', '.##.', '.##.', '.##.', '.##.', '####'],
      e: ['..####.', '.#...##', '##...##', '#######', '##.....', '##.....', '.##...#', '..####.'],
      B: ['#######..', '.##...##.', '.##....##', '.##....##', '.##...##.', '.######..', '.##...##.', '.##....##', '.##....##', '.##....##', '.##....##', '.##...##.', '#######..'],
      o: ['..####..', '.##..##.', '##....##', '##....##', '##....##', '##....##', '.##..##.', '..####..'],
      r: ['###.###', '.###.##', '.##....', '.##....', '.##....', '.##....', '.##....', '####...'],
      n: ['###.###..', '.###..##.', '.##...##.', '.##...##.', '.##...##.', '.##...##.', '.##...##.', '####.####'],
    },
    face: '#fff6de',
  },
};

// Every square of one letter, as a function that says whether it is filled.
function titleLetterSquares(rows, { cell, isRound = false }) {
  const isFilled = (column, row) => rows[row]?.[column] === '#';
  return (x, y) => {
    const column = Math.floor(x / cell);
    const row = Math.floor(y / cell);
    const insideX = x - column * cell;
    const insideY = y - row * cell;
    const isLeft = insideX < cell / 2;
    const isUpper = insideY < cell / 2;
    const besideX = column + (isLeft ? -1 : 1);
    const besideY = row + (isUpper ? -1 : 1);
    const fromSide = isLeft ? insideX : cell - 1 - insideX;
    const fromTop = isUpper ? insideY : cell - 1 - insideY;
    const isCornerSquare = fromSide + fromTop < (isFilled(column, row) ? 2 : 1);
    const neighbours = [isFilled(besideX, row), isFilled(column, besideY), isFilled(besideX, besideY)];
    if (isRound && isCornerSquare && isFilled(column, row) && !neighbours.includes(true)) return false;
    if (isRound && isCornerSquare && !isFilled(column, row) && !neighbours.includes(false)) return true;
    return isFilled(column, row);
  };
}

function drawTitleWord(word, styleName) {
  const style = TITLE_STYLES[styleName];
  const { cell, letters, face, light, shade, edge, thickness = 0, isUpperCase = false, hasGem = false } = style;
  const margin = edge ? 1 : 0;
  const text = isUpperCase ? word.toUpperCase() : word;
  const rowsOfLetters = [...text].map((letter) => letters[letter]);
  const heights = rowsOfLetters.map((rows) => rows.length);
  const tallest = Math.max(...heights) * cell;
  const filled = new Set();
  const gems = [];
  let left = margin;
  rowsOfLetters.forEach((rows, index) => {
    const width = rows[0].length * cell;
    const height = rows.length * cell;
    const top = margin + tallest - height;
    const isSquareFilled = titleLetterSquares(rows, style);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (isSquareFilled(x, y)) filled.add(`${left + x},${top + y}`);
      }
    }
    if (hasGem && text[index] === 'O') gems.push({ x: left + 2 * cell, y: top + 2 * cell, width: width - 4 * cell, height: height - 4 * cell });
    left += width + cell;
  });
  const canvas = document.createElement('canvas');
  canvas.width = left - cell + margin;
  canvas.height = tallest + 2 * margin + thickness;
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('2d');
  const paintSquare = (x, y, color) => { context.fillStyle = color; context.fillRect(x, y, 1, 1); };
  const places = [...filled].map((place) => place.split(',').map(Number));
  if (edge) {
    places.forEach(([x, y]) => {
      for (let down = 0; down <= thickness; down += 1) {
        context.fillStyle = edge;
        context.fillRect(x - 1, y - 1 + down, 3, 3);
      }
    });
  }
  if (shade) places.forEach(([x, y]) => { for (let down = 1; down <= thickness; down += 1) paintSquare(x, y + down, shade); });
  gems.forEach(({ x, y, width, height }) => {
    context.fillStyle = '#4c2270';
    context.fillRect(x, y + thickness, width, height - thickness);
    context.fillStyle = '#a659bd';
    context.fillRect(x + 2, y + thickness + 2, width - 4, height - thickness - 4);
    context.fillStyle = '#d78bd9';
    context.fillRect(x + 2, y + thickness + 2, 3, height - thickness - 8);
  });
  places.forEach(([x, y]) => {
    const isUpperEdge = !filled.has(`${x},${y - 1}`);
    const isLeftEdge = !filled.has(`${x - 1},${y}`);
    const isLit = light && (isUpperEdge || (hasGem && isLeftEdge));
    paintSquare(x, y, isLit ? light : face);
  });
  return canvas;
}
