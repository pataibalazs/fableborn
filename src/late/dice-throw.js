// Two dice in the speech bubble: they roll for a moment and stay with the numbers that were thrown, see dice.js.
const DICE_SECONDS = 1.4; // the roll, and a short look at the numbers
const DICE_ROLL = { until: 1, step: 0.09 }; // seconds; so often another side is up
const DIE_SIZE = 9; // squares
const PIPS_OF_DIE = {
  1: [[4, 4]], 2: [[2, 2], [6, 6]], 3: [[2, 2], [4, 4], [6, 6]], 4: [[2, 2], [6, 2], [2, 6], [6, 6]],
  5: [[2, 2], [6, 2], [4, 4], [2, 6], [6, 6]], 6: [[2, 2], [6, 2], [2, 4], [6, 4], [2, 6], [6, 6]],
};

function dieDrawing(face) {
  const inside = DIE_SIZE - 2;
  const pips = PIPS_OF_DIE[face].map(([x, y]) => `<rect class="die-pip" x="${x}" y="${y}" width="1" height="1"/>`);
  const shapes = [
    `<rect class="die-edge" x="1" y="0" width="${inside}" height="${DIE_SIZE}"/>`,
    `<rect class="die-edge" x="0" y="1" width="${DIE_SIZE}" height="${inside}"/>`,
    `<rect class="die-side" x="1" y="1" width="${inside}" height="${inside}"/>`,
    `<rect class="die-shade" x="1" y="${inside}" width="${inside}" height="1"/>`,
    ...pips,
  ];
  return `<svg viewBox="0 0 ${DIE_SIZE} ${DIE_SIZE}">${shapes.join('')}</svg>`;
}

class DiceThrow {
  constructor(element) {
    this.element = element;
    this.faces = null; // the thrown ones
    this.dice = [];
    this.time = 0;
    this.shownStep = -1;
  }

  open(faces) {
    this.faces = faces;
    this.time = 0;
    this.shownStep = -1;
    this.element.hidden = false;
    this.dice = faces.map(() => this.newDie());
    this.element.replaceChildren(...this.dice);
    this.update(0);
  }

  // Every die stays the same element while it rolls, so it turns without a jump.
  newDie() {
    const die = document.createElement('span');
    die.className = 'die';
    return die;
  }

  close() {
    this.faces = null;
    this.element.hidden = true;
  }

  // Never the same side twice in a row, so it can be seen that they roll.
  sidesOfRoll(step) {
    return this.faces.map((face, index) => 1 + ((face + step * (2 + index) + 1) % 6));
  }

  update(delta) {
    if (this.faces === null) return;
    this.time += delta;
    const step = Math.floor(this.time / DICE_ROLL.step);
    const isRolling = this.time < DICE_ROLL.until && !wantsLessMotion.matches;
    this.element.classList.toggle('is-rolling', isRolling);
    if (step === this.shownStep) return;
    this.shownStep = step;
    const sides = isRolling ? this.sidesOfRoll(step) : this.faces;
    this.dice.forEach((die, index) => { die.innerHTML = dieDrawing(sides[index]); });
  }
}
