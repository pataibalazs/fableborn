// What the rooms of the quests and of the food have in common: a wall with a board for papers and somebody who helps below it. The
// button at the foot of the hall is the same for the room of the deals.
const DEAL_SCROLL_STEP = 120; // pixels for one arrow key

class BoardPlace extends Place {
  // label: the name of the board for screen readers, nothing: what an empty board says
  constructor(name, tools, { label, nothing }) {
    super(name, tools);
    this.board = this.add('div', 'deal-board');
    this.board.tabIndex = 0;
    this.board.setAttribute('role', 'region');
    this.board.setAttribute('aria-label', translated(label));
    this.list = document.createElement('ul');
    this.list.className = 'deal-list';
    this.empty = document.createElement('p');
    this.empty.className = 'deal-paper deal-empty';
    this.empty.textContent = translated(nothing);
    this.board.append(this.list, this.empty);
    this.words = this.add('p', 'secretary-words');
    this.words.setAttribute('aria-live', 'polite');
    this.pictures = null; // drawn when the king comes for the first time
  }

  // Overwritten by each room: its papers as elements, and what the secretary says.
  papers() { return []; }
  greeting() { return ''; }
  drawRoom() { return null; }
  drawHelper(eyesClosed) { return drawSecretary(eyesClosed); }

  enter() {
    this.pictures ??= { room: this.drawRoom(), awake: this.drawHelper(false), blinking: this.drawHelper(true) };
    this.time = 0;
    this.board.scrollTop = 0;
    this.write();
    const greeting = this.greeting();
    this.words.textContent = translated(greeting);
  }

  write() {
    const papers = this.papers();
    this.list.replaceChildren(...papers);
    this.empty.hidden = papers.length > 0;
  }

  hold(key, isPressed) {
    if (!isPressed || this.board.contains(document.activeElement)) return; // then the browser scrolls by itself
    if (key === 'ArrowDown') this.board.scrollBy({ top: DEAL_SCROLL_STEP });
    if (key === 'ArrowUp') this.board.scrollBy({ top: -DEAL_SCROLL_STEP });
  }

  draw() {
    const { room, awake, blinking } = this.pictures;
    const isBlinking = this.time % SECRETARY.blinkEvery > SECRETARY.blinkEvery - SECRETARY.blinkSeconds;
    this.painter.stamp(room, 0, -CEILING_HEIGHT);
    this.painter.stamp(isBlinking ? blinking : awake, 0, -CEILING_HEIGHT);
  }
}

// The head of a paper: who it is about, its title and one line below it.
function paperHead({ id, look }, title, line) {
  const head = document.createElement('header');
  const heading = document.createElement('h3');
  const below = document.createElement('p');
  const names = document.createElement('div');
  heading.textContent = translated(title);
  below.textContent = translated(line);
  names.append(heading, below);
  head.append(dealBust({ id, look }), names);
  return head;
}

// The lines of a paper: [label, parts].
function paperTable(lines) {
  const table = document.createElement('dl');
  lines.forEach(([label, parts]) => {
    const term = document.createElement('dt');
    const value = document.createElement('dd');
    term.textContent = translated(label);
    value.append(...translatedParts(parts));
    table.append(term, value);
  });
  return table;
}

const FIRST_VISIT = 'first visit';

// The button of such a room. isThere(): whether the town has this place already. newsNow(): a name for everything that waits there. What he
// has not seen yet is counted: labelFor(count) is what a screen reader says, and badgeFor(count) what stands in the corner. "comesBack" is
// for news that can be over and begin again.
class BoardButton {
  constructor(button, places, { place, label, newsNow, labelFor, badgeFor = String, isThere = () => true, comesBack = false, isFounded = false }) {
    Object.assign(this, { button, places, place, label, newsNow, labelFor, badgeFor, isThere, comesBack, isFounded });
    const isNewKingdom = places.game.day === 1;
    this.seen = new SeenSigns(place, isNewKingdom);
    this.visits = new SeenSigns(`${place}-visit`, isNewKingdom);
    this.shownCount = null;
    this.button.innerHTML = `${pictureOf(drawIcon(place))}<span>${translated(label)}</span>`;
    this.button.addEventListener('click', () => places.go(place));
  }

  countUnseen() {
    const news = this.newsNow();
    const isHere = this.places.now === this.place;
    if (this.comesBack) this.seen.keepOnly(news);
    if (isHere) this.seen.note(news);
    const unseen = this.seen.unseenOf(news);
    return unseen.length;
  }

  // A place that was founded in the middle of the game: its button has a shining frame until the king has been there once.
  get isCalling() {
    if (!this.isFounded) return false;
    const isHere = this.places.now === this.place;
    if (isHere) this.visits.note([FIRST_VISIT]);
    const isUnvisited = this.visits.unseenOf([FIRST_VISIT]).length > 0;
    return isUnvisited && this.isThere();
  }

  showCount() {
    const isOpen = this.isThere();
    this.button.classList.toggle('is-not-there', !isOpen);
    this.button.classList.toggle('is-calling', this.isCalling);
    const count = this.countUnseen();
    if (count === this.shownCount) return;
    this.shownCount = count;
    this.button.dataset.count = count > 0 ? this.badgeFor(count) : '';
    const label = count > 0 ? this.labelFor(count) : this.label;
    this.button.setAttribute('aria-label', translated(label));
  }
}
