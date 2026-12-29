// The button in the settings that starts the whole game again: the kingdom, the trophies and the book of faces
// are gone, here and in the account. Only the name of the kingdom stays. It takes two taps.
const SECOND_TAP = { from: 0.6, to: 6 }; // seconds in which the second tap counts, so a double tap forgets nothing; also in deals/place.js
const START_OVER_WORDS = {
  sure: 'Yes, restart',
  warning: 'Really? Your kingdom, your trophies and your book of faces will be gone for good.',
};

class StartOver {
  constructor(button, hint, dialog) {
    this.button = button;
    this.hint = hint;
    this.label = button.firstElementChild;
    this.words = { label: this.label.textContent, hint: hint.textContent };
    this.timer = null;
    this.askedAt = null;
    button.addEventListener('click', () => this.tap());
    dialog.addEventListener('close', () => this.reset());
  }

  tap() {
    const now = performance.now() / 1000;
    if (this.askedAt === null) this.ask(now);
    else if (now - this.askedAt > SECOND_TAP.from) this.restart();
  }

  ask(now) {
    this.askedAt = now;
    this.button.classList.add('is-sure');
    this.label.textContent = translated(START_OVER_WORDS.sure);
    this.hint.textContent = translated(START_OVER_WORDS.warning);
    sound.play('refuse', { volume: 0.2 });
    this.timer = setTimeout(() => this.reset(), SECOND_TAP.to * 1000);
  }

  restart() {
    clearTimeout(this.timer);
    if (distantKingdom) {
      this.restartDistantly();
      return;
    }
    album.forgetEverybody();
    forgetPanelCopy();
    kingdomSave.startOver();
  }

  // Until the server has answered nothing can be pressed: an answer to the guest who still stands there would go to the new kingdom.
  async restartDistantly() {
    this.button.disabled = true;
    playGate.show({ title: 'One moment', words: MESSENGER_WORDS.slow }, []);
    await distantKingdom.messenger.send({ type: 'restart' });
    location.reload();
  }

  reset() {
    clearTimeout(this.timer);
    this.askedAt = null;
    this.button.classList.remove('is-sure');
    this.label.textContent = this.words.label;
    this.hint.textContent = this.words.hint;
  }
}
