// The three doors of the Dark One. While he asks for one of them, the hall gets dark, they stand there, and the king opens one himself.
// First only a line of light can be seen. Behind the right one something shines like gold, and from a wrong one two red eyes look
// back. Which one is right is known by the rules alone, see quests/riddles.js. The other riddles have their usual buttons.
const DOOR_ROWS = [
  '....kkkkkkkkkk....',
  '..kkaaaaaaaaaakk..',
  '.kaabbbbbbbbbbaak.',
  '.kabbbcbbbcbbbbak.',
  ...Array(2).fill('kabbbbcbbbcbbbbbak'),
  'kammmmmmmmmmmmmmak',
  ...Array(6).fill('kabbbbcbbbcbbbbbak'),
  'kabbbbcbbbcbyybbak',
  'kabbbbcbbbcbyybbak',
  ...Array(4).fill('kabbbbcbbbcbbbbbak'),
  'kammmmmmmmmmmmmmak',
  ...Array(7).fill('kabbbbcbbbcbbbbbak'),
  'kkkkkkkkkkkkkkkkkk',
];
const DOORWAY_ROWS = DOOR_ROWS.map((row) => row.replace(/[bcmy]/g, 'i'));
const DOOR_COLORS = { k: '#160c22', a: '#7b6a8c', b: '#8a4f2c', c: '#6b3a20', m: '#3d3350', y: '#ffcf4a', i: '#05030a' };
const GOLDEN_COLORS = { ...DOOR_COLORS, i: '#ffd75e' };
const EYE_ROWS = ['rr...rr', 'rwr.rwr', '.r...r.'];
const EYE_COLORS = { r: '#e4352f', w: '#ffe36b' };
const DOOR_TIMES = { light: 0.6, all: 2 }; // seconds after the choice is known: the line of light, and everything together
const [DOOR_RIDDLE] = RIDDLES.first;

const asksForDoor = ({ asks, done }) => asks[done] === DOOR_RIDDLE.ask;

function pictureOfRows(rows, colors, className) {
  const layer = new PixelLayer(rows[0].length, rows.length);
  layer.map(rows, colors, 0, 0);
  const picture = document.createElement('img');
  Object.assign(picture, { src: addressOf(layer), alt: '', className });
  return picture;
}

class Doors {
  constructor(stage) {
    this.stage = stage;
    this.element = document.createElement('div');
    this.element.className = 'doors';
    this.element.hidden = true;
    stage.append(this.element);
    this.chosen = null; // the number of the door that the king has opened
    this.lightLeft = 0; // seconds until it opens, once it is known what is behind it
    this.isRight = null;
    this.whenOpen = null; // what the king and the guest do when everybody can see it
    this.onChoose = () => {};
  }

  get isChosen() {
    return this.chosen !== null;
  }

  open(answers) {
    const buttons = answers.map((answer, index) => this.buttonFor(answer, index));
    Object.assign(this, { chosen: null, isRight: null, whenOpen: null });
    this.element.className = 'doors';
    this.element.replaceChildren(...buttons);
    this.element.hidden = false;
    this.stage.classList.add('has-doors');
  }

  buttonFor(answer, index) {
    const button = document.createElement('button');
    const inside = document.createElement('span');
    const eyes = pictureOfRows(EYE_ROWS, EYE_COLORS, 'door-eyes');
    button.type = 'button';
    button.className = 'door';
    button.setAttribute('aria-label', translated(answer));
    button.style.setProperty('--place', index);
    inside.className = 'door-inside';
    inside.innerHTML = iconPicture('gold').repeat(3);
    inside.prepend(eyes);
    const behind = pictureOfRows(DOORWAY_ROWS, DOOR_COLORS, 'door-behind is-dark');
    const golden = pictureOfRows(DOORWAY_ROWS, GOLDEN_COLORS, 'door-behind is-golden');
    const leaf = pictureOfRows(DOOR_ROWS, DOOR_COLORS, 'door-leaf');
    button.append(behind, golden, inside, leaf);
    button.addEventListener('click', () => this.onChoose(index));
    return button;
  }

  choose(index) {
    if (this.element.hidden || this.isChosen) return;
    this.chosen = index;
    this.element.classList.add('is-chosen');
    this.element.children[index].classList.add('is-this');
    sound.play('chop', { volume: 0.3 });
  }

  // The rules have said whether it was the right one.
  reveal(isRight, whenOpen) {
    Object.assign(this, { isRight, whenOpen, lightLeft: DOOR_TIMES.light });
  }

  update(delta) {
    if (this.isRight === null) return;
    this.lightLeft -= delta;
    if (this.lightLeft > 0) return;
    this.element.classList.add('is-open', this.isRight ? 'is-right' : 'is-wrong');
    this.isRight = null;
    this.whenOpen?.();
    this.whenOpen = null;
  }

  // Whoever does not want to wait still gets everything that belongs to it.
  close() {
    if (this.element.hidden) return;
    this.whenOpen?.();
    Object.assign(this, { chosen: null, isRight: null, whenOpen: null });
    this.element.hidden = true;
    this.element.replaceChildren();
    this.stage.classList.remove('has-doors');
  }
}
