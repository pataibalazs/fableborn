// The speech bubble: name ribbon, words that appear letter by letter, two answers. Somebody can speak in several bubbles, then
// "Continue" stands in the place of the answers until the last one.
const LETTERS_PER_SECOND = 42; // without a voice; with one the words take as long as the babble
const SLOWEST_LETTERS = 32;
const FASTEST_LETTERS = 75;
const VOICE_DELAY = 0.2; // seconds after the bubble starts to open
const MARK_SECONDS = 0.45; // a hen, a lute or a bell is heard before the voice
const RESIZE = { duration: 240, easing: 'cubic-bezier(.2, .8, .3, 1)' };
const LONGEST_USUAL_WORDS = 126; // letters; with more the bubble is wider, see is-long in motion.css
const TALL = 13; // squares that the bubble goes up; so high there is less room for words
const LONGEST_WORDS_OF_TALL = 85;
const BUTTONS_AT_THE_TOP = 11; // squares of the hall, a long bubble stays below them
const NAME_OVER_BUBBLE = 3.5; // squares; on a phone on its side the buttons are so large that the name stays below them, too
const LEAST_WIDE = 44; // em, as wide as the usual bubble
const MOST_WIDE = 58;
const LOW_OVER_A_HEAD = 4; // squares; a bubble that should be so much higher has a short tail, or it would lie in a face
const LINE_END = ' / '; // in the words of a rhyme
const RANK_EMBLEMS = { noble: 'crown', church: 'faith', court: 'note' };

// When a yes brings what it brings, see promiseOf() in quests/effects.js.
function promiseText({ evenings, isUnsure = false }) {
  if (isUnsure) return translated('this evening we will know');
  if (evenings === null) return translated('every day');
  return evenings === 1 ? translated('this evening') : translated(`for ${evenings} days`);
}

class SpeechBubble {
  constructor(root) {
    this.root = root;
    this.name = root.querySelector('.name-text');
    this.emblem = root.querySelector('.emblem');
    this.wordsElement = root.querySelector('.words');
    this.roomElement = root.querySelector('.words-room');
    this.answers = root.querySelector('.answers');
    this.continueButton = root.querySelector('.continue');
    this.acceptButton = root.querySelector('.accept');
    this.refuseButton = root.querySelector('.refuse');
    this.thirdButton = root.querySelector('.third');
    this.guessButtons = [...root.querySelectorAll('.guess')]; // three answers of somebody who asks a riddle
    this.whyNot = root.querySelector('.why-not');
    this.bakeButton = root.querySelector('.bake-bread'); // in the place of the reason, when the baker can do something about it
    this.comesLater = root.querySelector('.comes-later');
    this.dice = new DiceThrow(root.querySelector('.dice'));
    this.counter = new PieceCounter(root.querySelector('.pieces'), (accepted) => (accepted ? this.acceptButton : this.refuseButton).click());
    this.whisper = document.getElementById('whisper'); // the queen has something to say about this guest
    this.doors = new Doors(root.closest('.stage')); // instead of the three answers when he asks for a door
    this.gear = document.getElementById('gear');
    this.announcer = document.getElementById('announcer');
    window.addEventListener('resize', () => {
      this.fitWords();
      this.limitRaise();
    });
    this.visitor = null;
    this.next = null; // whoever stands behind the visitor and can join in
    this.speaker = null; // which of the two is talking
    this.bubbles = []; // what the visitor says before the answer
    this.bubbleIndex = 0; // the one that can be read now
    this.letters = []; // one element for each letter
    this.letterCount = 0;
    this.lettersPerSecond = LETTERS_PER_SECOND;
    this.wholeSeconds = 0; // how long the sentence has been there whole
    this.waitLeft = 0; // seconds until somebody starts to talk
    this.whatIsNext = null; // what happens when the wait is over
    this.isRiddle = false; // the guest has said something to think about, and the king goes on when he likes
  }

  // "whyNot" is the reason that will stand below the last words, or ''.
  ask(visitor, whyNot, next = null) {
    const { request } = visitor;
    const hasMark = sound.isMarkHeard(request.mark);
    const delay = VOICE_DELAY + (hasMark ? MARK_SECONDS : 0);
    Object.assign(this, { visitor, next, speaker: visitor });
    this.bubbles = bubblesOf(request);
    this.bubbleIndex = 0;
    this.makeRoomFor(this.bubbles);
    this.root.classList.remove('is-long');
    this.widen(whyNot);
    this.showSpeaker();
    this.answers.hidden = false;
    this.showButtons();
    this.comesLater.hidden = true;
    this.dice.close();
    this.counter.close();
    this.showDoors();
    this.release();
    sound.play('panel', { volume: 0.4 });
    if (hasMark) sound.play(request.mark, { volume: 0.4, delay: 0.1 });
    this.say(this.bubbles[0], 'ask', delay);
    this.addCoins();
    this.fitWords();
    this.limitRaise();
    this.root.classList.add('is-open');
  }

  // Long words need a wider and so a flatter bubble, and so do a reason below them and a third button. It stays wide until the guest goes.
  widen(whyNot) {
    const raise = Number(this.root.style.getPropertyValue('--raise'));
    const mostLetters = raise >= TALL ? LONGEST_WORDS_OF_TALL : LONGEST_USUAL_WORDS;
    const lengths = this.bubbles.map((english) => translated(english).length);
    const hasLongWords = Math.max(...lengths) > mostLetters;
    const hasReason = whyNot !== '';
    const hasThreeAnswers = this.visitor.request.third !== undefined;
    if (hasLongWords || hasReason || hasThreeAnswers) this.root.classList.add('is-long');
  }

  // A wide bubble ends where its longest line ends, so no empty paper is beside the words. Three buttons need all of the width. What comes
  // later in the same visit, like the thanks, finds its place in this width.
  fitWords() {
    const { root, visitor } = this;
    root.style.removeProperty('--wide');
    if (!visitor || !root.classList.contains('is-long')) return;
    const { third, questions } = visitor.request;
    if (third || questions) return;
    const words = [...root.querySelectorAll('.words .word, .words-room .word')];
    const others = [this.whyNot, this.bakeButton].filter((element) => element.offsetWidth > 0);
    const parts = [...words, ...others];
    const start = Math.min(...parts.map((part) => part.offsetLeft));
    const end = Math.max(...parts.map((part) => part.offsetLeft + part.offsetWidth));
    const { fontSize, paddingLeft, paddingRight } = getComputedStyle(root);
    const roundedAway = 2;
    const pixels = end - start + roundedAway + parseFloat(paddingLeft) + parseFloat(paddingRight);
    const width = pixels / parseFloat(fontSize);
    const wide = clamp(width, LEAST_WIDE, MOST_WIDE);
    root.style.setProperty('--wide', `${wide.toFixed(2)}em`);
  }

  // For somebody tall the bubble goes up, see game.js. A long one goes only as far as there is room below the buttons at the top, and
  // so does every bubble where these are large.
  limitRaise() {
    const { root } = this;
    const isLong = root.classList.contains('is-long');
    const square = root.offsetParent.offsetWidth / VIEW.width;
    const buttons = (this.gear.offsetTop + this.gear.offsetHeight) / square;
    const areLarge = buttons > BUTTONS_AT_THE_TOP;
    if (!isLong && !areLarge) {
      root.style.removeProperty('--most-raise');
      root.classList.remove('is-low');
      return;
    }
    const top = root.offsetTop / square; // without the raise
    const highest = areLarge ? buttons + NAME_OVER_BUBBLE : BUTTONS_AT_THE_TOP;
    const room = Math.max(0, Math.floor(top - highest));
    const wanted = Number(root.style.getPropertyValue('--raise'));
    root.style.setProperty('--most-raise', room);
    root.classList.toggle('is-low', wanted - room >= LOW_OVER_A_HEAD);
  }

  // The name and the tail belong to whoever says this bubble.
  showSpeaker() {
    const isFromQueue = this.visitor.request.speakers?.[this.bubbleIndex] === FROM_QUEUE;
    this.speaker.isTalking = false;
    this.speaker = isFromQueue ? this.next : this.visitor;
    const { name, rank } = this.speaker.request;
    this.name.textContent = translated(name);
    this.showRank(rank);
    this.root.classList.toggle('is-from-queue', isFromQueue);
  }

  get hasMore() {
    return this.bubbleIndex < this.bubbles.length - 1;
  }

  // The answers come with the last bubble.
  showButtons() {
    const { hasMore } = this;
    const { third, questions, isAnnouncement = false } = this.visitor.request; // to an announcement there is no answer
    const hasContinue = hasMore || isAnnouncement;
    const hasYesAndNo = !hasContinue && !questions;
    const hasGuesses = !hasMore && questions !== undefined;
    this.continueButton.hidden = !hasContinue;
    this.acceptButton.hidden = !hasYesAndNo;
    this.refuseButton.hidden = !hasYesAndNo;
    this.thirdButton.hidden = !hasYesAndNo || !third;
    if (third) this.thirdButton.querySelector('.face').textContent = translated(third.label);
    this.guessButtons.forEach((button) => { button.hidden = true; });
    if (hasGuesses) this.nameGuesses(questions.answers[questions.done]);
    if (hasContinue) this.hideReason();
    this.showWhisper(!hasContinue);
  }

  // Only together with the last words of the guest, when the king has to decide.
  showWhisper(isTimeToDecide) {
    const { whisper } = this.visitor.request;
    const isHeard = isTimeToDecide && whisper !== undefined;
    this.whisper.hidden = !isHeard;
    this.whisper.textContent = isHeard ? translated(whisper) : '';
  }

  // The next bubble of the same person.
  goOn() {
    this.bubbleIndex += 1;
    const words = this.bubbles[this.bubbleIndex];
    sound.endVoice();
    sound.play('button', { volume: 0.3 });
    this.showButtons();
    this.showSpeaker();
    this.showDoors();
    this.say(words, 'ask', VOICE_DELAY);
    this.addCoins();
  }

  get isDoorOpening() {
    return this.doors.isChosen;
  }

  showDoors() {
    const { questions } = this.visitor.request;
    const hasDoors = !this.hasMore && questions !== undefined && asksForDoor(questions);
    if (hasDoors) this.doors.open(questions.answers[questions.done]);
    else this.doors.close();
  }

  // Behind the last words about "a few coins" lie one to three of them, see coinsOf() in court.js. They come like letters.
  addCoins() {
    const { coins = 0 } = this.visitor.request;
    if (this.hasMore || coins === 0) return;
    const place = document.createElement('span');
    place.className = 'word price-coins';
    place.innerHTML = iconPicture('gold').repeat(coins);
    const pictures = [...place.children];
    pictures.forEach((picture) => picture.classList.add('letter'));
    this.wordsElement.append(place);
    this.letters.push(...pictures);
  }

  // Behind the words lie all bubbles of this visit, invisible. So there is room for the longest, and nothing moves when one
  // follows the other.
  makeRoomFor(bubbles) {
    const sentences = bubbles.length > 1 ? bubbles : [];
    const elements = sentences.map((english) => {
      const words = translated(english);
      const element = document.createElement('p');
      element.append(...this.spelled(words));
      return element;
    });
    this.roomElement.replaceChildren(...elements);
  }

  // Sometimes there are only two of them.
  nameGuesses(answers) {
    this.guessButtons.forEach((button, index) => {
      const answer = answers[index];
      button.hidden = answer === undefined;
      if (answer) button.querySelector('.face').textContent = translated(answer);
    });
  }

  // The next question of somebody who has several, with other answers. When he has asked for a door, it opens first. "greet" is what the
  // king does when he sees that he was right.
  askNext(words, answers, greet) {
    if (!this.isDoorOpening) {
      greet();
      this.askAtOnce(words, answers);
      return;
    }
    this.doors.reveal(true, greet);
    this.waitLeft = DOOR_TIMES.all;
    this.whatIsNext = () => this.askAtOnce(words, answers);
  }

  askAtOnce(words, answers) {
    this.resized(() => {
      this.doors.close();
      this.makeRoomFor([]);
      this.nameGuesses(answers);
      this.say(words, 'ask', VOICE_DELAY);
    });
  }

  // After the yes to a seller: a field for the number, and the same two buttons.
  askHowMany(sells, most) {
    this.resized(() => {
      this.makeRoomFor([]);
      this.say(sells.ask, 'ask', 0);
      this.counter.open(sells, most);
      this.thirdButton.hidden = true; // he has said yes, now it is only about the number
    });
    this.counter.takeFocus();
  }

  get isCounting() {
    return this.counter.isOpen;
  }

  // A whole number from 1 on, or null while there is none in the field.
  get count() {
    return this.counter.count;
  }

  pointAtCount() {
    sound.play('refuse', { volume: 0.2 });
    this.counter.takeFocus();
  }

  // What the king can answer, and one line that says why something is not possible, or ''. "toBake" is how many loaves the baker can make
  // now, so that it becomes possible.
  showChoice({ canAccept, canRefuse, whyNot: reason, toBake = 0 }) {
    const whyNot = reason && translated(reason);
    this.acceptButton.setAttribute('aria-disabled', String(!canAccept));
    this.refuseButton.setAttribute('aria-disabled', String(!canRefuse));
    this.whyNot.textContent = whyNot;
    this.whyNot.hidden = whyNot === '' || toBake > 0;
    this.showBaking(toBake);
    if (whyNot) this.announcer.textContent += ` ${whyNot}`;
    this.widen(reason); // the purse can change while somebody waits
    this.fitWords();
    this.limitRaise();
  }

  // A small button with pictures: the loaves that are missing, and what they cost.
  showBaking(toBake) {
    const { bakeButton } = this;
    const face = bakeButton.querySelector('.face');
    const price = toBake * BAKERY_RULES.loafPrice;
    bakeButton.hidden = toBake === 0;
    face.replaceChildren(textPart('Bake'), goodsPart('bread', toBake), goodsPart('gold', price));
  }

  hideReason() {
    this.whyNot.hidden = true;
    this.bakeButton.hidden = true;
  }

  // Somebody has pressed a button that does nothing now: the reason shakes its head.
  pointAtReason() {
    sound.play('refuse', { volume: 0.2 });
    if (wantsLessMotion.matches) return;
    const reason = this.bakeButton.hidden ? this.whyNot : this.bakeButton;
    reason.animate({ translate: ['0', '-1.5%', '1.5%', '-1%', '0'] }, 300);
  }

  showRank(rank = 'common') {
    const emblemName = RANK_EMBLEMS[rank];
    this.root.dataset.rank = rank;
    this.emblem.innerHTML = emblemName ? pixelSvg(emblemName) : '';
  }

  // A button is down, and no other one can be pressed until reply() or release().
  press(name, guess = null) {
    const usualButton = { accept: this.acceptButton, refuse: this.refuseButton, third: this.thirdButton }[name];
    const chosen = guess === null ? usualButton : this.guessButtons[guess];
    this.answers.classList.add('is-given');
    chosen.classList.add('is-chosen');
  }

  release() {
    this.answers.classList.remove('is-given');
    this.answers.querySelectorAll('.is-chosen').forEach((button) => button.classList.remove('is-chosen'));
  }

  // The chosen button stays down while the king nods, then come the last words, and a small line when something comes later.
  // Somebody with dice throws them before he says how it went. "guess" is the number of the button when there were three of them.
  reply(accepted, delay, promise = null, guess = null) {
    const { request } = this.visitor;
    const yesOrNo = accepted ? this.acceptButton : this.refuseButton;
    const answerButton = guess === null ? yesOrNo : this.guessButtons[guess];
    const chosen = request.isThird ? this.thirdButton : answerButton;
    const mood = moodOfAnswer(request, accepted);
    this.visitor.isTalking = false;
    this.whisper.hidden = true;
    this.answers.classList.add('is-given');
    chosen.classList.add('is-chosen');
    const sayLastWords = () => this.resized(() => {
      this.doors.close();
      this.answers.hidden = true;
      this.counter.close();
      this.hideReason();
      this.makeRoomFor([]);
      this.say(accepted ? request.thanks : request.sorry, mood, 0);
      if (promise) this.showPromise(promise);
    });
    const dice = diceOfAnswer(request, accepted);
    const isThrowing = dice !== undefined;
    this.waitLeft = this.isDoorOpening ? DOOR_TIMES.all : delay;
    this.whatIsNext = isThrowing ? () => this.throwDice(dice, sayLastWords) : sayLastWords;
  }

  throwDice({ faces }, sayLastWords) {
    this.resized(() => {
      this.answers.hidden = true;
      this.dice.open(faces);
    });
    this.waitLeft = DICE_SECONDS;
    this.whatIsNext = sayLastWords;
  }

  // Something to think about after the thanks. It stays until the king presses the button.
  sayRiddle(words) {
    this.isRiddle = true;
    this.resized(() => {
      this.answers.classList.remove('is-given');
      this.answers.hidden = false;
      this.acceptButton.hidden = true;
      this.refuseButton.hidden = true;
      this.continueButton.hidden = false;
      this.say(words, 'ask', 0);
    });
  }

  // One more thought after the thanks.
  sayMore(words) {
    this.resized(() => {
      this.comesLater.hidden = true;
      this.say(words, 'happy', 0);
    });
  }

  // Which goods, as small pictures, and when. Never how many.
  showPromise(promise) {
    const { keys } = promise;
    const when = document.createElement('span');
    when.textContent = promiseText(promise);
    const icons = keys.map(iconPicture);
    this.comesLater.innerHTML = icons.join('');
    this.comesLater.append(when);
    this.comesLater.hidden = false;
    const goods = keys.map(translated);
    this.announcer.textContent += ` ${goods.join(', ')} ${when.textContent}.`;
  }

  // Changes what is inside, and lets the bubble grow or shrink softly.
  resized(change) {
    const before = this.root.offsetHeight;
    change();
    this.limitRaise();
    const after = this.root.offsetHeight;
    if (wantsLessMotion.matches || before === after) return;
    this.root.animate([{ height: `${before}px` }, { height: `${after}px` }], RESIZE);
  }

  // mood: ask | happy | sad
  say(english, mood, delay) {
    const { speaker } = this;
    const { name, voice, tone, volume } = speaker.request;
    const words = translated(english);
    const seconds = sound.say(voice, mood, delay, tone, volume);
    const wantedSpeed = seconds ? words.replaceAll(' ', '').length / seconds : LETTERS_PER_SECOND;
    this.lettersPerSecond = clamp(wantedSpeed, SLOWEST_LETTERS, FASTEST_LETTERS);
    this.letterCount = 0;
    this.wholeSeconds = 0;
    const wordsWithSigns = translatedWithSigns(english);
    this.placeLetters(wordsWithSigns);
    const inOneLine = words.replace(LINE_END, ' ');
    const whispered = this.whisper.hidden ? '' : ` ${this.whisper.textContent}`;
    this.announcer.textContent = `${translated(name)}: ${inOneLine}${whispered}`;
    this.waitLeft = delay;
    this.whatIsNext = () => { speaker.isTalking = true; };
  }

  // All letters are there from the start but invisible, so the bubble keeps its size while the words appear.
  placeLetters(words) {
    const parts = this.spelled(words);
    this.wordsElement.replaceChildren(...parts);
    this.letters = [...this.wordsElement.querySelectorAll('.letter')];
  }

  // One element for each word and in it one for each letter, with a space behind every word. The sign between the
  // lines of a rhyme begins a new one, and what stands between two red or two italic signs is red or in italics.
  spelled(words) {
    let isRed = false;
    let isItalic = false;
    const spelledLetter = (letter) => {
      const element = document.createElement('span');
      element.className = 'letter';
      element.classList.toggle('is-red', isRed);
      element.classList.toggle('is-italic', isItalic);
      element.textContent = letter;
      return element;
    };
    const wordElements = words.split(' ').map((word) => {
      if (word === LINE_END.trim()) return document.createElement('br');
      const element = document.createElement('span');
      element.className = 'word';
      [...word].forEach((letter) => {
        if (letter === RED_SIGN) {
          isRed = !isRed;
          return;
        }
        if (letter === ITALIC_SIGN) {
          isItalic = !isItalic;
          return;
        }
        const letterElement = spelledLetter(letter);
        element.append(letterElement);
      });
      return element;
    });
    return wordElements.flatMap((element) => [element, ' ']);
  }

  close() {
    this.doors.close();
    this.whisper.hidden = true;
    this.root.classList.remove('is-open');
    this.speaker.isTalking = false;
    Object.assign(this, { visitor: null, next: null, speaker: null });
    this.bubbles = [];
    this.bubbleIndex = 0;
    this.whatIsNext = null;
    this.isRiddle = false;
  }

  update(delta) {
    if (!this.visitor) return;
    this.dice.update(delta);
    this.doors.update(delta);
    this.waitLeft -= delta;
    if (this.waitLeft > 0) return;
    if (this.whatIsNext) {
      const next = this.whatIsNext;
      this.whatIsNext = null;
      next();
      return;
    }
    this.showLetters(delta);
  }

  // The voice may still go on.
  get isWhole() {
    return !this.whatIsNext && this.letterCount >= this.letters.length;
  }

  showLetters(delta) {
    if (this.isWhole) {
      this.wholeSeconds += delta;
      return;
    }
    const before = Math.floor(this.letterCount);
    this.letterCount = Math.min(this.letters.length, this.letterCount + delta * this.lettersPerSecond);
    this.letters.slice(before, Math.floor(this.letterCount)).forEach((letter) => letter.classList.add('is-said'));
    if (this.letterCount === this.letters.length) this.speaker.isTalking = false;
  }
}
