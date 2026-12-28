// On the second day the player reads once that a click on the floor saves time, in the first wait after an answer.
// Whoever has clicked there already knows it, and never sees the hint.
const HURRY_HINT = { day: 2, key: 'king-game-hurry-known' };
const WAITING_STATES = ['entering', 'arriving', 'reacting'];

class HurryHint {
  constructor(element, game) {
    this.element = element;
    this.game = game;
    this.isKnown = this.savedKnowledge();
    this.isOpen = false;
  }

  savedKnowledge() {
    try {
      return localStorage.getItem(HURRY_HINT.key) === 'yes';
    } catch {
      return false;
    }
  }

  // It has been read or it is not needed: from now on it stays away.
  learn() {
    if (this.isKnown) return;
    this.isKnown = true;
    try {
      localStorage.setItem(HURRY_HINT.key, 'yes');
    } catch {
      // without storage it is known until the page is closed
    }
  }

  // A tap in the hall, see hall-input.js. Only one that makes somebody faster teaches something.
  noteTap() {
    if (WAITING_STATES.includes(this.game.state)) this.learn();
  }

  update() {
    const { day, decisions, state } = this.game;
    const isWaiting = WAITING_STATES.includes(state);
    const hasAnswered = decisions > 0;
    const isTime = day === HURRY_HINT.day && hasAnswered && isWaiting;
    const wasRead = this.isOpen && !isWaiting;
    if (wasRead) this.learn();
    this.show(isTime && !this.isKnown);
  }

  show(isOpen) {
    if (isOpen === this.isOpen) return;
    this.isOpen = isOpen;
    if (isOpen) this.element.textContent = translated('In a hurry? Click on the floor.'); // the words stay while it fades
    this.element.classList.toggle('is-open', isOpen);
  }
}
