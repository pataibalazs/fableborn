// The rooms of the castle that the king can go to: the throne room, and those of the deals, the quests, the food and the wood behind the
// buttons at the foot. Each of them is there at once. While he is away, the queue waits exactly as he left it. The news at the top of the
// picture are here as well.
const PLACES = {
  hall: { title: 'Throne room' },
  deals: { title: 'Deals' },
  quests: { title: 'Quests' },
  food: { title: 'Food' },
  yard: { title: 'Lumber yard' },
};
const TOAST_SECONDS = { last: 5, more: 2.8, gap: 0.35 }; // shorter when more news is waiting

class Places {
  constructor(stage, { game, stockBar, goods }) {
    this.stage = stage;
    this.canvas = stage.querySelector('#room');
    this.hallLabel = this.canvas.getAttribute('aria-label');
    this.game = game;
    this.stockBar = stockBar;
    this.goods = goods;
    this.now = 'hall';
    this.toast = stage.querySelector('#toast');
    this.toastLeft = 0;
    this.messages = []; // news that waits for its turn
    this.rooms = {};
    this.gearButton = stage.querySelector('#gear');
    this.boardButtons = {
      deals: stage.querySelector('#deals-button'), quests: stage.querySelector('#quests-button'), food: stage.querySelector('#food-button'), yard: stage.querySelector('#yard-button'),
    };
    this.footButtons = Object.values(this.boardButtons);
    this.homeButton = stage.querySelector('#home');
    this.homeButton.addEventListener('click', () => this.go('hall'));
    this.listen();
    game.handsAtWork = () => this.room?.hands ?? MORNING_WINDOW;
    stage.dataset.place = 'hall';
  }

  get room() {
    return this.rooms[this.now];
  }

  // A room is built when the king goes there for the first time.
  build(name) {
    const { game, stockBar, goods } = this;
    const Room = { deals: DealsPlace, quests: QuestsPlace, food: FoodPlace, yard: YardPlace }[name];
    const room = new Room({ game, stockBar, goods, painter: game.painter });
    this.stage.querySelector('#places').append(room.root);
    this.rooms[name] = room;
  }

  get isAway() {
    return this.now !== 'hall';
  }

  // ---- going there
  go(name) {
    if (name === this.now) return;
    sound.play('button-in');
    this.arrive(name);
  }

  arrive(name) {
    this.goods.finish();
    const buttonOfRoom = this.boardButtons[this.now]; // he comes back to it
    if (this.isAway) this.room.leave();
    else this.game.finishTalk(); // so the whole sentence stands there when he comes back
    this.now = name;
    if (this.isAway && !this.room) this.build(name);
    this.stage.dataset.place = name;
    document.body.classList.toggle('is-away', this.isAway);
    this.homeButton.hidden = !this.isAway;
    this.gearButton.disabled = this.isAway; // his seat is not here
    this.footButtons.forEach((button) => { button.hidden = this.isAway; });
    this.canvas.setAttribute('aria-label', this.isAway ? translated(PLACES[name].title) : this.hallLabel);
    sound.time = this.isAway ? name : 'day';
    this.room?.enter();
    document.activeElement?.blur(); // so the space bar belongs to the place, not to the button at the top
    this.focusNext = this.isAway ? this.room.startButton : buttonOfRoom;
  }

  // For the keyboard: the button that comes next is ready.
  giveFocus() {
    if (!this.focusNext) return;
    if (document.activeElement === document.body) this.focusNext.focus();
    this.focusNext = null;
  }

  // ---- news
  announce(text) {
    this.messages.push(text);
  }

  // One after the other, and never while the king is busy with something else: in front of an open window nobody would see it.
  updateToast(delta) {
    const isShown = this.toast.classList.contains('is-open');
    const isWindowOpen = document.querySelector('dialog[open]') !== null;
    if (isWindowOpen) return;
    this.toastLeft -= delta;
    if (this.toastLeft > 0) return;
    if (isShown) {
      this.toast.classList.remove('is-open');
      this.toastLeft = TOAST_SECONDS.gap;
    } else if (this.messages.length > 0) this.showToast(this.messages.shift());
  }

  showToast(text) {
    this.toast.textContent = translated(text);
    this.toast.classList.add('is-open');
    this.toastLeft = this.messages.length > 0 ? TOAST_SECONDS.more : TOAST_SECONDS.last;
  }

  // ---- taps and keys, in room squares. A finger may also be next to the picture, on a phone there is more room for it.
  listen() {
    const placeOf = ({ clientX, clientY }) => {
      const box = this.canvas.getBoundingClientRect();
      return [((clientX - box.left) / box.width) * VIEW.width, ((clientY - box.top) / box.height) * PLACE_HEIGHT - CEILING_HEIGHT];
    };
    const isListening = () => this.room && !document.querySelector('dialog[open]');
    document.addEventListener('pointermove', (event) => { if (isListening()) this.room.point(...placeOf(event)); });
    document.addEventListener('pointerdown', (event) => {
      if (isListening() && !event.target.closest('button')) this.room.tap(...placeOf(event));
    });
    const isForButton = ({ key, target }) => (key === ' ' || key === 'Enter') && target.closest?.('button');
    document.addEventListener('keydown', (event) => {
      if (!isListening() || isForButton(event)) return;
      this.room.hold?.(event.key, true);
      if (event.key === 'Escape') this.go('hall');
      if (event.key !== ' ') return;
      event.preventDefault();
      if (!event.repeat) this.room.press(' ');
    });
    document.addEventListener('keyup', (event) => this.room?.hold?.(event.key, false));
  }

  // ---- every frame. In the hall the game itself goes on, elsewhere the place does.
  update(delta) {
    const { game } = this;
    if (this.isAway) {
      this.room.update(delta);
      this.goods.update(delta);
    } else game.update(delta);
    this.updateToast(delta);
    this.giveFocus();
    const isNight = NIGHT_STATES.includes(game.state);
    this.footButtons.forEach((button) => { button.disabled = isNight; });
  }

  draw() {
    if (this.isAway) this.room.draw();
    else this.game.draw();
  }
}
