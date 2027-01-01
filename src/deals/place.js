// The room of the deals, behind the button at the foot of the hall. On the board hangs the picture of one deal, and below it is a tile for
// every deal that runs: whoever is called there shows his picture and his paper, see paper.js. The king can enlarge a deal here, see
// quests/deal-levels.js, and end it, see quests/missions.js. On an upright phone the board has the whole page below the numbers.
Object.assign(BACKGROUND, { deals: { 'music-night': 0.2, hall: 0.12 } }); // what can be heard there, see sound.js

const DEALS_WORDS = {
  board: 'The board with the deals',
  none: 'No deals now',
  nothing: 'When you accept a deal, it hangs here.',
  end: 'Really end it?',
  close: 'Really close the mine?',
  lost: (title) => `${title}, each evening`,
  noFriends: 'Then no more friends come to visit.',
  inside: 'The miners are inside!',
  stay: 'No, keep it',
};
const ONE_ROW = 5; // more tiles than these hang in two rows
const LEAST_TILES = 3; // so wide is a tile at the most, a third of the row
const SCENE_BLINK = { every: 3.4, seconds: 0.14 };

// The mine that has fallen in has pictures of its own, with the people inside and without them.
function outcomeOfMine({ isCollapsed, isBuried }) {
  if (!isCollapsed) return undefined;
  return isBuried ? 'bad' : 'lost';
}

const isWorkingDeal = (deal) => restOfDeal(deal) === undefined;
const dealsToGrow = (deals, amounts) => deals.filter((deal) => canGrowDeal(deal, amounts));

class DealsPlace extends Place {
  constructor(tools) {
    super('deals', tools);
    this.pictures = null; // drawn when the king comes for the first time
    this.scenes = new Map(); // the pictures of the deals and the owners for their tiles, drawn once each
    this.owners = new Map();
    this.open = null; // whose picture hangs there
    this.calledAt = -Infinity;
    this.board = this.add('div', 'deals-board');
    this.board.setAttribute('role', 'region');
    this.board.setAttribute('aria-label', translated(DEALS_WORDS.board));
    this.question = this.makeQuestion();
  }

  get deals() {
    return this.game.audience.effects.missions;
  }

  get openDeal() {
    return this.deals.find(({ id }) => id === this.open);
  }

  // For the keyboard, see giveFocus() in places.js.
  get startButton() {
    return this.board.querySelector('[aria-pressed="true"]');
  }

  enter() {
    this.pictures ??= { room: drawDealRoom(), clerk: drawClerkFrames() };
    this.time = 0;
    this.calledAt = -Infinity;
    const [firstToGrow] = dealsToGrow(this.deals, this.game.stock.amounts());
    if (firstToGrow) this.open = firstToGrow.id;
    this.write();
    this.board.scrollTop = 0;
  }

  leave() {
    this.question.close();
  }

  // ---- what hangs on the board. After every change it is written anew, and the button that was in use keeps the focus.
  write({ isFresh = false } = {}) {
    const { deals, board } = this;
    const amounts = this.game.stock.amounts();
    const focused = document.activeElement?.dataset?.part;
    const canBuy = this.game.canVisitBaker;
    this.couldBuy = canBuy;
    if (!this.openDeal) this.open = deals[0]?.id ?? null;
    const isTwoRows = deals.length > ONE_ROW;
    board.classList.toggle('has-two-rows', isTwoRows);
    board.classList.toggle('is-empty', deals.length === 0);
    board.classList.toggle('is-fresh', isFresh);
    if (deals.length === 0) {
      const paper = this.emptyPaper();
      board.replaceChildren(paper);
      return;
    }
    const inRow = isTwoRows ? Math.ceil(deals.length / 2) : deals.length;
    const { openDeal } = this;
    const canEnd = this.canEnd(openDeal);
    const acts = { grow: () => this.grow(openDeal.id), end: canEnd ? () => this.askBeforeEnd(openDeal) : null };
    const scene = this.sceneOf(openDeal);
    const tiles = deals.map((deal, index) => this.tileOf(deal, index >= inRow, amounts));
    const row = dealPart('div', 'deal-tiles', ...tiles);
    const paper = paperOfDeal(openDeal, { amounts, canBuy, acts });
    board.style.setProperty('--in-row', Math.max(LEAST_TILES, inRow));
    board.dataset.deals = deals.length;
    board.replaceChildren(scene, row, paper);
    this.namePartsForFocus();
    if (focused) board.querySelector(`[data-part="${focused}"]:not(:disabled)`)?.focus({ preventScroll: true });
    this.move();
  }

  namePartsForFocus() {
    const grow = this.board.querySelector('.deal-grow');
    const end = this.board.querySelector('button.deal-leave');
    if (grow) grow.dataset.part = 'grow';
    if (end) end.dataset.part = 'end';
  }

  emptyPaper() {
    const heading = dealText('h3', 'deal-heading', DEALS_WORDS.none);
    const words = dealText('p', 'deal-tale', DEALS_WORDS.nothing);
    return dealPart('section', 'deal-sheet is-plain', heading, words);
  }

  // The large picture, with a sign over it when the deal rests.
  sceneOf(deal) {
    const rest = restOfDeal(deal);
    const frames = this.scenesOf(deal);
    const { width, height } = DEAL_PICTURE;
    this.scene = { frames, shown: null, canvas: document.createElement('canvas'), isStill: rest !== undefined };
    Object.assign(this.scene.canvas, { width, height });
    const scene = dealPart('div', 'deal-scene', this.scene.canvas);
    scene.setAttribute('aria-hidden', 'true');
    if (!rest) return scene;
    const sign = dealText('b', 'deal-sign', RESTING_WORDS[rest].sign);
    scene.classList.add('is-resting');
    scene.classList.toggle('is-fallen-in', rest === 'collapsed');
    scene.append(sign);
    return scene;
  }

  scenesOf(deal) {
    const { id } = deal;
    const title = titleOfDeal(deal);
    const outcome = outcomeOfMine(deal);
    const name = [id, title, outcome].join();
    if (this.scenes.has(name)) return this.scenes.get(name);
    const { look } = this.game.audience.personOf(id);
    const shown = { id, look, title, outcome };
    const frames = { usual: dealPicture(shown), blinking: blinkingDealPicture(shown) };
    this.scenes.set(name, frames);
    return frames;
  }

  ownersOf({ id }) {
    if (this.owners.has(id)) return this.owners.get(id);
    const { look } = this.game.audience.personOf(id);
    const frames = drawOwnerFrames({ id, look });
    this.owners.set(id, frames);
    return frames;
  }

  tileOf(deal, isInSecondRow, amounts) {
    const { id } = deal;
    const frames = this.ownersOf(deal);
    const { width, height } = frames.usual;
    const isOpen = id === this.open;
    const isGrowing = canGrowDeal(deal, amounts);
    const canvas = document.createElement('canvas');
    Object.assign(canvas, { width, height });
    canvas.style.setProperty('--wide', width);
    canvas.style.setProperty('--tall', height);
    const owner = dealPart('span', 'deal-owner', canvas);
    const tile = dealButton('deal-tile', () => this.call(id), owner);
    const mark = dealPart('i', 'deal-can-grow', upArrow());
    tile.dataset.part = id;
    tile.dataset.deal = id;
    tile.setAttribute('aria-pressed', String(isOpen));
    tile.setAttribute('aria-label', this.nameOfTile(deal, isGrowing));
    tile.classList.toggle('is-resting', !isWorkingDeal(deal));
    tile.classList.toggle('is-second', isInSecondRow);
    if (isGrowing && !isOpen) tile.append(mark);
    return tile;
  }

  nameOfTile(deal, isGrowing) {
    const title = titleOfDeal(deal);
    const rest = restOfDeal(deal);
    const parts = [title];
    if (hasLevels(deal)) parts.push(PAPER_WORDS.level(levelOfDeal(deal)));
    if (rest) parts.push(RESTING_WORDS[rest].sign);
    const names = parts.map(translated);
    if (isGrowing) names.push(translated('can grow'));
    return names.join(', ');
  }

  // ---- what the king does
  call(id) {
    if (id === this.open) return;
    this.open = id;
    this.calledAt = this.time;
    this.write();
    sound.play('button-in', { volume: 0.4 });
  }

  // The arrows go from one tile to the next one.
  hold(key, isPressed) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[key];
    if (!isPressed || !step || this.deals.length === 0) return;
    const ids = this.deals.map(({ id }) => id);
    const index = ids.indexOf(this.open);
    const next = (index + step + ids.length) % ids.length;
    this.call(ids[next]);
    this.startButton.focus({ preventScroll: true });
  }

  grow(id) {
    const before = levelOfDeal(this.openDeal);
    buyOnce(() => this.game.growDeal(id));
    const isLarger = levelOfDeal(this.openDeal) > before;
    if (isLarger) sound.play('button');
    this.write({ isFresh: isLarger });
    if (document.activeElement === document.body) this.startButton?.focus({ preventScroll: true });
  }

  // An ended deal cannot be ended again, and nobody gets rid of the miner who is coming. But the king can close the mine while people
  // are still inside, see closeFallenMine() in court.js.
  canEnd({ isStopping, isAsking, isBuried }) {
    if (isStopping) return false;
    if (isBuried) return !this.game.isMinerHere;
    return !isAsking;
  }

  end(id) {
    this.question.close();
    this.game.stopMission(id);
    sound.play('refuse', { volume: 0.3 });
    this.write();
    this.startButton?.focus({ preventScroll: true });
  }

  // ---- the question before the end
  makeQuestion() {
    const dialog = this.add('dialog', 'deal-question');
    dialog.setAttribute('role', 'alertdialog');
    dialog.setAttribute('aria-labelledby', 'deal-question-title');
    dialog.addEventListener('click', ({ target }) => { if (target === dialog) dialog.close(); }); // beside the paper
    return dialog;
  }

  askBeforeEnd(deal) {
    const { question } = this;
    const heading = dealText('h3', 'deal-heading', deal.isBuried ? DEALS_WORDS.close : DEALS_WORDS.end);
    const lost = this.lostWith(deal);
    const stay = dealButton('deal-stay', () => question.close(), translated(DEALS_WORDS.stay));
    const words = translated(deal.isBuried ? PAPER_WORDS.closeMine : PAPER_WORDS.end);
    const sure = dealButton('deal-sure', () => this.end(deal.id), words);
    const buttons = dealPart('div', 'deal-answers', stay, sure);
    const paper = dealPart('div', 'deal-question-paper', heading, lost, buttons);
    heading.id = 'deal-question-title';
    question.replaceChildren(paper);
    question.showModal();
    stay.focus({ preventScroll: true });
    sound.play('refuse', { volume: 0.2 });
  }

  // What the end costs the king: every evening, or at once when people are in the mine.
  lostWith(deal) {
    const { isBuried, isCollapsed } = deal;
    const title = titleOfDeal(deal);
    if (isBuried) {
      const goods = dealGoods({ change: changeWhenLost(deal) });
      const words = dealText('span', 'deal-hint', DEALS_WORDS.inside);
      return dealPart('p', 'deal-lost', words, ...goods);
    }
    if (isCollapsed) return dealText('p', 'deal-lost', title);
    if (isFriendDeal(deal)) return dealText('p', 'deal-lost', DEALS_WORDS.noFriends);
    const evening = eveningNow(deal, this.game.stock.amounts());
    const goods = dealGoods(changeAfterEnd(evening));
    const words = dealText('span', 'deal-hint', DEALS_WORDS.lost(title));
    return dealPart('p', 'deal-lost', words, ...goods);
  }

  // ---- every frame
  update(delta) {
    super.update(delta);
    if (this.couldBuy !== this.game.canVisitBaker) this.write(); // an answer was still on its way
    this.move();
  }

  move() {
    if (this.deals.length === 0 || !this.scene) return;
    const time = wantsLessMotion.matches ? 1 : this.time; // then everybody stands still with open eyes
    const isBlinking = time % SCENE_BLINK.every > SCENE_BLINK.every - SCENE_BLINK.seconds;
    this.show(this.scene, this.scene.isStill || !isBlinking ? 'usual' : 'blinking');
    const tiles = [...this.board.querySelectorAll('.deal-tile')];
    tiles.forEach((tile, index) => {
      const { deal } = tile.dataset;
      const isCalled = deal === this.open && !wantsLessMotion.matches;
      const calledAgo = isCalled ? time - this.calledAt : Infinity;
      const isAwake = !tile.classList.contains('is-resting') && !wantsLessMotion.matches;
      const frame = isAwake ? ownerFrameAt(time, index, calledAgo) : 'usual';
      this.showOwner(tile, deal, frame);
    });
  }

  showOwner(tile, id, frame) {
    if (tile.dataset.frame === frame) return;
    tile.dataset.frame = frame;
    const canvas = tile.querySelector('canvas');
    this.paint(canvas, this.owners.get(id)[frame].canvas);
  }

  show(scene, frame) {
    if (scene.shown === frame) return;
    scene.shown = frame;
    this.paint(scene.canvas, scene.frames[frame]);
  }

  paint(canvas, drawing) {
    const context = canvas.getContext('2d');
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(drawing, 0, 0);
  }

  draw() {
    const { room, clerk } = this.pictures;
    const frame = wantsLessMotion.matches ? 'usual' : clerkFrameAt(this.time);
    this.painter.stamp(room, 0, -CEILING_HEIGHT);
    this.painter.stamp(clerk[frame], CLERK.x, CLERK.y - CEILING_HEIGHT);
  }
}

// In its corner stands how many deals the king can enlarge now.
const createDealsButton = (button, places) => new BoardButton(button, places, {
  place: 'deals',
  label: 'Deals',
  countNow: () => {
    const { audience, stock } = places.game;
    const amounts = stock.amounts();
    const ready = dealsToGrow(audience.effects.missions, amounts);
    return ready.length;
  },
  labelFor: (count) => `Deals, ${count} can grow`,
});
