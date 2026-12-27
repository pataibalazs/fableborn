// The window behind the gear button: the sound, the language and a new beginning. What stands in it takes care of itself.
const OLD_SEAT_KEY = 'king-game-seat'; // once the king could choose his seat

class SettingsWindow {
  constructor(dialog) {
    this.dialog = dialog;
    this.closeButton = dialog.querySelector('#wardrobe-close');
    this.closeButton.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => sound.play('button'));
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close(); // a tap on the dark area around the window
    });
    this.forgetOldSeat();
  }

  open() {
    this.dialog.showModal();
    sound.play('panel');
    this.closeButton.focus({ focusVisible: false });
  }

  forgetOldSeat() {
    try {
      localStorage.removeItem(OLD_SEAT_KEY);
    } catch {
      // nothing was remembered
    }
  }
}
