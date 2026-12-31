// The small plate with the name of a button at the top, of a number on the left, or of the dots of the day. It is there for a
// mouse and for the keyboard. For a finger there is none: a tap opens the thing itself.
const NAMED_THINGS = '.gear:not(.deals-button), .stock-label, .day-dots';
const HAPPINESS_PURPOSE = 'Happy people bring new people every evening.';
const TIP_GAP = 8; // pixels between the thing and its plate

class NameTips {
  constructor(stage) {
    this.stage = stage;
    this.plate = document.createElement('span');
    this.plate.className = 'name-tip';
    this.plate.setAttribute('aria-hidden', 'true'); // the things have the same name for readers
    this.plate.hidden = true;
    stage.append(this.plate);
    stage.addEventListener('pointerover', (event) => this.followPointer(event));
    stage.addEventListener('focusin', ({ target }) => this.followFocus(target));
    stage.addEventListener('focusout', () => this.hide());
    stage.addEventListener('pointerleave', () => this.hide());
    stage.addEventListener('click', () => this.hide());
  }

  followPointer({ target, pointerType }) {
    const thing = target.closest(NAMED_THINGS);
    const isFinger = pointerType === 'touch';
    if (thing && !isFinger) this.show(thing);
    else this.hide();
  }

  followFocus(target) {
    const isNamed = target.matches(NAMED_THINGS);
    const isByKeyboard = target.matches(':focus-visible');
    if (isNamed && isByKeyboard) this.show(target);
  }

  show(thing) {
    const name = thing.dataset.name ?? thing.getAttribute('aria-label');
    this.plate.textContent = name;
    this.addPurpose(thing.dataset.key);
    this.plate.hidden = false;
    this.place(thing);
  }

  // What one of the five numbers is good for, in a second line.
  addPurpose(key) {
    if (!key) return;
    const purpose = document.createElement('small');
    const about = key === 'happiness' ? HAPPINESS_PURPOSE : GOODS_WORDS[key].about;
    purpose.textContent = translated(about);
    this.plate.append(purpose);
  }

  // Beside a number, below a button. It never leaves the window.
  place(thing) {
    const { plate, stage } = this;
    const frame = stage.getBoundingClientRect();
    const box = thing.getBoundingClientRect();
    const isUpright = window.innerHeight > window.innerWidth; // there the numbers stand in a row above the hall
    const isBeside = thing.closest('.hud') !== null && !isUpright;
    const middle = box.left + box.width / 2 - plate.offsetWidth / 2;
    const wantedLeft = isBeside ? box.right + 2 * TIP_GAP : middle;
    const mostLeft = window.innerWidth - plate.offsetWidth - TIP_GAP;
    const left = clamp(wantedLeft, TIP_GAP, mostLeft);
    const top = isBeside ? box.top + (box.height - plate.offsetHeight) / 2 : box.bottom + TIP_GAP;
    plate.style.left = `${left - frame.left}px`;
    plate.style.top = `${top - frame.top}px`;
  }

  hide() {
    this.plate.hidden = true;
  }
}
