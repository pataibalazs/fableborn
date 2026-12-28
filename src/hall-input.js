// What the player does in the hall: the two answers, the next bubble of somebody who has more to say, the news and the way to the next day, their keys, and a tap that skips waiting.
const ANSWER_KEYS = { a: 'accept', d: 'refuse', [THIRD_KEY]: 'third' };
const ASK_KEYS = ['1', '2']; // the king's own questions, see quests/talks.js
const GUESS_KEYS = ['a1', 'b2', 'c3']; // while somebody asks a riddle: both keys of each button
// The buttons need a calm moment before a press: what comes sooner is the rest of a double click, or a tap to go on.
const SECONDS_BETWEEN_PRESSES = 0.4;
const SECONDS_BEFORE_ANSWER = 0.6; // about how long the two buttons need to spring up, see motion.css
const TYPING_PLACES = 'input, textarea, select, [contenteditable]';
const PRESSED_PLACES = 'button, a, dialog, label, input, textarea, select'; // a tap there belongs to them

class HallInput {
  constructor(stage, { game, places, newsCards, summary, hurryHint }) {
    this.stage = stage;
    this.game = game;
    this.places = places;
    this.newsCards = newsCards;
    this.summary = summary;
    this.hurryHint = hurryHint;
    this.continueButton = stage.querySelector('#continue'); // only there while somebody has more to say
    this.acceptButton = stage.querySelector('#accept');
    this.refuseButton = stage.querySelector('#refuse');
    this.thirdButton = stage.querySelector('#third'); // only there for some guests, see quests/third-answer.js
    this.guessButtons = [...stage.querySelectorAll('.guess')]; // only there while somebody asks a riddle
    this.askButtons = [...stage.querySelectorAll('.king-ask')]; // only there while the king may ask something himself
    this.nextDayButton = stage.querySelector('#next-day');
    this.nextNewsButton = stage.querySelector('#next-news');
    this.skipNewsButton = stage.querySelector('#skip-news');
    this.hideDealButton = stage.querySelector('#hide-deal');
    this.lastPress = -Infinity;
    this.isTooSoon = false; // the press that is just being handled
    this.listen();
    this.askFirst = () => false; // true when something else has to be settled before the night, see account.js
  }

  listen() {
    this.stage.addEventListener('click', (event) => this.notePress(event), { capture: true }); // before the buttons hear it
    this.continueButton.addEventListener('click', () => this.goOn());
    this.acceptButton.addEventListener('click', () => this.answer(true));
    this.refuseButton.addEventListener('click', () => this.answer(false));
    this.thirdButton.addEventListener('click', () => this.answerThird());
    this.guessButtons.forEach((button, index) => button.addEventListener('click', () => this.guess(index)));
    this.askButtons.forEach((button, index) => button.addEventListener('click', () => this.askBack(index)));
    this.nextDayButton.addEventListener('click', () => this.goToSleep());
    this.nextNewsButton.addEventListener('click', () => this.readOn());
    this.skipNewsButton.addEventListener('click', () => this.skipNews());
    this.hideDealButton.addEventListener('click', () => this.hideDeal());
    this.stage.addEventListener('click', (event) => this.tap(event));
    document.addEventListener('keydown', (event) => this.pressKey(event));
    const afterWindow = () => this.focusAfterWindow();
    this.stage.addEventListener('close', afterWindow, { capture: true }); // a window closes, "close" does not bubble
  }

  notePress({ target }) {
    const isCounting = target.closest('.pieces') !== null; // plus and minus may be pressed fast, and the answer right after them
    if (isCounting) return;
    const now = performance.now() / 1000;
    const sinceLast = now - this.lastPress;
    this.isTooSoon = sinceLast < SECONDS_BETWEEN_PRESSES;
    if (!this.isTooSoon) this.lastPress = now; // a press that does not count does not make the next one wait
  }

  // Nothing lies over the hall and the king is not on his way.
  get isInHall() {
    const { places } = this;
    const isWindowOpen = document.querySelector('dialog[open]') !== null;
    return !places.isAway && !places.veil.isActive && !isWindowOpen;
  }

  get canAnswer() {
    const isReady = this.game.stateTime >= SECONDS_BEFORE_ANSWER;
    return !this.isTooSoon && isReady;
  }

  answer(accepted) {
    if (this.canAnswer) this.game.answer(accepted);
  }

  answerThird() {
    if (this.canAnswer) this.game.answerThird();
  }

  guess(index) {
    if (this.canAnswer) this.game.guess(index);
  }

  askBack(index) {
    if (this.canAnswer) this.game.askBack(index);
  }

  // First the sentence stands there whole, and only then the next one comes. So a double click never skips a sentence.
  goOn() {
    const { game } = this;
    const { bubble } = game;
    if (bubble.isRiddle && !this.isTooSoon) game.hurry();
    if (game.state !== 'asking') return;
    if (!bubble.isWhole) game.finishTalk();
    else if (bubble.wholeSeconds >= SECONDS_BETWEEN_PRESSES) game.goOn();
  }

  goToSleep() {
    const isReady = this.game.stateTime >= this.summary.secondsToButton;
    if (this.isTooSoon || !isReady || this.askFirst()) return;
    this.game.goToSleep();
  }

  // The first card needs a calm moment, too: the tap that comes with it was still for the last guest.
  get canReadOn() {
    const isReady = this.game.stateTime >= SECONDS_BEFORE_ANSWER;
    return !this.isTooSoon && isReady;
  }

  readOn() {
    if (this.canReadOn) this.game.nextNews();
  }

  skipNews() {
    if (this.canReadOn) this.game.skipNews();
  }

  hideDeal() {
    if (!this.canReadOn) return;
    this.game.hideDeal();
    this.focusEvening(); // the button is gone on the next card
  }

  // Somebody who taps again and again goes on too, only the second half of a double click on an answer does not count.
  tap({ target }) {
    const isElsewhere = target.closest(PRESSED_PLACES) !== null;
    const isDoubleClick = this.game.state === 'reacting' && this.game.stateTime < SECONDS_BETWEEN_PRESSES;
    if (isElsewhere || isDoubleClick || !this.isInHall) return;
    if (this.game.state === 'news') this.readOn();
    else if (this.game.state === 'asking') this.goOn();
    else this.hurry();
  }

  hurry() {
    this.hurryHint.noteTap();
    this.game.hurry();
  }

  pressKey(event) {
    const { key, target, repeat } = event;
    const isButtonKey = key === ' ' || key === 'Enter';
    const isTyping = target.closest?.(TYPING_PLACES);
    const isShortcut = event.ctrlKey || event.altKey || event.metaKey;
    if (isTyping || isShortcut || !this.isInHall) return;
    if (repeat) {
      if (isButtonKey) event.preventDefault(); // a key that is held down presses a button only once
      return;
    }
    if (isButtonKey) this.pressToGoOn(event);
    else if (key === 'Escape') this.leaveNews();
    else this.pressAnswer(event);
  }

  // The same as a click on the button. The letter must not be written into the field of a seller, which opens with this very key.
  pressAnswer(event) {
    const button = this.buttonOfKey(event.key.toLowerCase());
    const isAway = !button || button.hidden || button.parentElement.hidden;
    if (isAway || this.game.state !== 'asking') return;
    event.preventDefault();
    button.click();
  }

  buttonOfKey(key) {
    const guess = GUESS_KEYS.findIndex((keys) => keys.includes(key));
    const guessButton = this.guessButtons[guess];
    if (guessButton && !guessButton.hidden) return guessButton;
    if (ASK_KEYS.includes(key)) return this.askButtons[ASK_KEYS.indexOf(key)];
    const name = ANSWER_KEYS[key];
    return { accept: this.acceptButton, refuse: this.refuseButton, third: this.thirdButton }[name];
  }

  // Space and Enter: the next bubble, or the button of the evening. A button with the focus hears the key itself.
  pressToGoOn(event) {
    const { state } = this.game;
    const isForButton = event.target.closest?.('button, a');
    const button = { news: this.nextNewsButton, summary: this.nextDayButton }[state];
    const isAsking = state === 'asking' || this.game.bubble.isRiddle;
    if (isForButton || (!button && !isAsking)) return;
    event.preventDefault();
    if (isAsking) this.goOn();
    else button.click();
  }

  leaveNews() {
    if (this.game.state === 'news') this.skipNewsButton.click();
  }

  // When a window was open, the focus went back to the button that had opened it, and Space would open it again.
  focusAfterWindow() {
    const isMoreToSay = this.game.state === 'asking' && this.game.bubble.hasMore;
    if (isMoreToSay) this.continueButton.focus({ preventScroll: true });
    else this.focusEvening();
  }

  focusEvening() {
    if (this.game.state === 'news') this.newsCards.takeFocus();
    if (this.game.state === 'summary') this.summary.takeFocus();
  }
}
