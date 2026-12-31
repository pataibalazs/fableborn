// The big window before a yes that ends other deals at once: on the left whoever loses his power, on the right the one who wants it.
const CONFLICT_CALM = 0.6; // seconds, so that the second half of a double click decides nothing
const CONFLICT_KEYS = { a: 'accept', d: 'refuse' };

class ConflictWindow {
  constructor(dialog, audience) {
    this.dialog = dialog;
    this.audience = audience;
    this.goOn = null; // what a yes does
    this.openedAt = 0;
    this.buttons = { accept: dialog.querySelector('#conflict-yes'), refuse: dialog.querySelector('#conflict-no') };
    this.buttons.accept.addEventListener('click', () => this.answer(true));
    this.buttons.refuse.addEventListener('click', () => this.answer(false));
    dialog.addEventListener('keydown', (event) => this.pressKey(event));
  }

  get isCalm() {
    const now = performance.now() / 1000;
    return now - this.openedAt >= CONFLICT_CALM;
  }

  // "newcomer" and "rivals" are ids of guests. "isQuiet": the rivals do not come back because of it.
  ask({ newcomer, rivals, isQuiet = false }, goOn) {
    this.goOn = goOn;
    this.write(newcomer, rivals, isQuiet);
    this.openedAt = performance.now() / 1000;
    this.dialog.showModal();
    this.buttons.refuse.focus({ preventScroll: true });
    sound.play('panel');
    sound.play('refuse', { volume: 0.3, delay: 0.15 });
  }

  write(newcomer, rivals, isQuiet) {
    const { dialog, audience } = this;
    const fightersOf = (ids) => ids.map((id) => this.fighterOf(id));
    const warnings = rivals.map((id) => {
      const line = document.createElement('p');
      const { name } = audience.personOf(id);
      const warning = isQuiet ? `${name} loses the deal.` : `${name} loses the deal and comes back angry tomorrow.`;
      line.textContent = translated(warning);
      return line;
    });
    dialog.querySelector('.conflict-left').replaceChildren(...fightersOf(rivals));
    dialog.querySelector('.conflict-right').replaceChildren(...fightersOf([newcomer]));
    dialog.querySelector('.conflict-warnings').replaceChildren(...warnings);
  }

  fighterOf(id) {
    const { name, look } = this.audience.personOf(id);
    const figure = document.createElement('figure');
    const caption = document.createElement('figcaption');
    const title = document.createElement('span');
    const { canvas } = standingFigure(look);
    canvas.setAttribute('aria-hidden', 'true');
    title.textContent = translated(MISSIONS[id].title);
    caption.append(translated(name), title);
    figure.append(canvas, caption);
    return figure;
  }

  answer(isYes) {
    if (!this.isCalm) return;
    this.dialog.close();
    if (isYes) this.goOn();
    else sound.play('button');
  }

  // The same keys as in the hall.
  pressKey(event) {
    const { key, repeat } = event;
    const isShortcut = event.ctrlKey || event.altKey || event.metaKey;
    const name = CONFLICT_KEYS[key.toLowerCase()];
    if (!name || repeat || isShortcut) return;
    this.buttons[name].click();
  }
}
