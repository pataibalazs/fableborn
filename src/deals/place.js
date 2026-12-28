// The room of the deals, behind the button at the foot of the hall. Every deal that runs has a paper on the board: with whom,
// since when, how often it brings something and how much, and a red button that ends it with a second tap, see quests/missions.js. The papers
// scroll, the secretary below them always stays in sight.
Object.assign(BACKGROUND, { deals: { 'music-night': 0.2, hall: 0.12 } }); // what can be heard there, see sound.js

const DEAL_SCROLL_STEP = 120; // pixels for one arrow key
const EVERY_EVENING = 'every evening';
const EVERY_FOURTH_EVENING = 'every fourth evening'; // see ENVOY_RULES
const SOMEBODY_COMES = 'somebody comes with an offer';

const SECRETARY_WORDS = {
  none: 'No deals today, Your Majesty. I was a little bored.',
  one: 'One deal, Your Majesty. That is easy to remember.',
  some: (count) => `${count} deals, Your Majesty. I have read the small print. You should not.`,
  many: (count) => `${count} deals, Your Majesty! We need a larger board. Or a smaller yes.`,
  ended: (name) => `${name} knows it already, Your Majesty. I can hear the footsteps.`,
};
const NO_DEALS = 'Nothing is going on now. Some guests start something that takes days. Then a paper here says what it brings and what it costs.';
const REALLY_END = 'Really end it?';
const STANDS_STILL = 'nothing, until you pay for the repair';
const OWNER_IS_COMING = 'Closed. The miner is on his way to you';
const MANY_DEALS = 5;

const signedAmount = (amount) => (amount > 0 ? `+${amount}` : `\u2212${Math.abs(amount)}`);

function secretaryWords(count) {
  if (count === 0) return SECRETARY_WORDS.none;
  if (count === 1) return SECRETARY_WORDS.one;
  if (count < MANY_DEALS) return SECRETARY_WORDS.some(count);
  return SECRETARY_WORDS.many(count);
}

// An ended deal still has its paper until its owner has been here, but it brings nothing any more.
function countOfWorkingDeals(deals) {
  const working = deals.filter(({ isStopping }) => !isStopping);
  return working.length;
}

// How many evenings of it are over. Only an invention ends by itself.
function eveningsBehind({ id, evenings, isOpen, lived = 0 }) {
  return isOpen ? lived : MISSIONS[id].evenings - evenings;
}

function eveningsAhead({ evenings, isOpen }) {
  if (isOpen) return 'until you end it';
  return evenings === 1 ? '1 more evening' : `${evenings} more evenings`;
}

// "mostGold" when the gold is not the same every evening.
function dealChanges(change, mostGold) {
  const entries = Object.entries(change).filter(([, amount]) => amount !== 0);
  if (entries.length === 0) return [translated('nothing')];
  return entries.map(([key, amount]) => {
    const part = document.createElement('span');
    const name = document.createElement('span');
    part.className = amount < 0 ? 'deal-change is-loss' : 'deal-change';
    part.innerHTML = iconPicture(key);
    name.className = 'only-for-readers';
    name.textContent = ` ${translated(key)}`;
    const isChanging = key === 'gold' && mostGold !== undefined;
    const text = isChanging ? translated(`${signedAmount(amount)} to ${signedAmount(mostGold)}`) : signedAmount(amount);
    part.append(text, name);
    return part;
  });
}

// What it does on one evening: [label, change, mostGold].
function dealEvening(deal) {
  const { id, ahead } = deal;
  if (!ahead) return ['Each time', partOfEvening(deal)];
  const { everyEvening: [everyEvening], mostGold } = MISSIONS[id];
  return ['Each time', everyEvening, mostGold];
}

// The lines on a paper: [label, parts].
function dealLines(deal, today) {
  const { atOnce = {}, isSecret, soFar } = deal;
  const since = Math.max(1, today - eveningsBehind(deal));
  const lines = [[`Since day ${since}`, [eveningsAhead(deal)]], ['Result', [isFriendship(deal) ? EVERY_FOURTH_EVENING : EVERY_EVENING]]];
  const [label, change, mostGold] = dealEvening(deal);
  if (isSecret) lines.push(['Each time', ['we will see tonight']]);
  else if (deal.isCollapsed) lines.push(['Each time', [STANDS_STILL]]);
  else if (isFriendship(deal)) lines.push(['Each time', [SOMEBODY_COMES]]);
  else lines.push([label, dealChanges(change, mostGold)]);
  if (!isEmptyChange(atOnce)) lines.push(['At once', dealChanges(atOnce)]);
  if (soFar) lines.push(['So far', dealChanges(sumOfMission(deal))]);
  return lines;
}

class DealsPlace extends Place {
  constructor(tools) {
    super('deals', tools);
    this.board = this.add('div', 'deal-board');
    this.board.tabIndex = 0;
    this.board.setAttribute('role', 'region');
    this.board.setAttribute('aria-label', translated('The board with the deals'));
    this.list = document.createElement('ul');
    this.list.className = 'deal-list';
    this.empty = document.createElement('p');
    this.empty.className = 'deal-paper deal-empty';
    this.empty.textContent = translated(NO_DEALS);
    this.board.append(this.list, this.empty);
    this.words = this.add('p', 'secretary-words');
    this.words.setAttribute('aria-live', 'polite');
    this.asked = null; // the button that waits for its second tap
    this.pictures = null; // drawn when the king comes for the first time
  }

  get deals() {
    return this.game.audience.effects.missions;
  }

  enter() {
    this.pictures ??= { room: drawDealRoom(), awake: drawSecretary(false), blinking: drawSecretary(true) };
    this.time = 0;
    this.board.scrollTop = 0;
    this.write();
    const count = countOfWorkingDeals(this.deals);
    this.words.textContent = translated(secretaryWords(count));
  }

  write() {
    const papers = this.deals.map((deal) => this.paperOf(deal));
    this.list.replaceChildren(...papers);
    this.empty.hidden = papers.length > 0;
  }

  paperOf(deal) {
    const { id, isSecret, isStopping } = deal;
    const { name, look } = this.game.audience.personOf(id);
    const { title } = deal.title && !isSecret ? deal : MISSIONS[id];
    const paper = document.createElement('li');
    const head = document.createElement('header');
    const heading = document.createElement('h3');
    const owner = document.createElement('p');
    const names = document.createElement('div');
    const table = document.createElement('dl');
    paper.className = isStopping ? 'deal-paper is-ended' : 'deal-paper';
    heading.textContent = translated(title);
    owner.textContent = translated(`with ${name}`);
    names.append(heading, owner);
    head.append(dealBust({ id, look }), names);
    dealLines(deal, this.game.day).forEach(([label, parts]) => {
      const term = document.createElement('dt');
      const value = document.createElement('dd');
      term.textContent = translated(label);
      value.append(...translatedParts(parts));
      table.append(term, value);
    });
    paper.append(head, table, this.endButton(deal, title));
    return paper;
  }

  // An ended deal cannot be ended again, and nobody gets rid of the miner who is coming for help.
  endButton({ id, isStopping, isAsking }, title) {
    const button = document.createElement('button');
    const face = document.createElement('span');
    button.type = 'button';
    button.className = 'answer refuse deal-end';
    button.disabled = isStopping === true || isAsking === true;
    button.setAttribute('aria-label', isStopping ? translated(`${title} is over`) : translated(`End the deal: ${title}`));
    face.className = 'face';
    const usualWords = isAsking ? OWNER_IS_COMING : 'End the deal';
    face.textContent = isStopping ? translated('Over. An angry visit is coming') : translated(usualWords);
    button.append(face);
    button.addEventListener('click', () => this.tapEnd(button, id));
    return button;
  }

  // The first tap only asks, so a slip ends nothing. After a while the question goes away again.
  tapEnd(button, id) {
    const now = performance.now() / 1000;
    if (this.asked?.button !== button) this.askBeforeEnd(button, now);
    else if (now - this.asked.at > SECOND_TAP.from) this.end(id);
  }

  askBeforeEnd(button, now) {
    this.takeQuestionBack();
    const face = button.firstElementChild;
    const words = { face: face.textContent, label: button.getAttribute('aria-label') };
    const timer = setTimeout(() => this.takeQuestionBack(), SECOND_TAP.to * 1000);
    this.asked = { button, words, at: now, timer };
    button.classList.add('is-sure');
    face.textContent = translated(REALLY_END);
    button.setAttribute('aria-label', translated(REALLY_END));
    sound.play('refuse', { volume: 0.2 });
  }

  takeQuestionBack() {
    if (!this.asked) return;
    const { button, words, timer } = this.asked;
    clearTimeout(timer);
    button.classList.remove('is-sure');
    button.firstElementChild.textContent = words.face;
    button.setAttribute('aria-label', words.label);
    this.asked = null;
  }

  end(id) {
    this.takeQuestionBack();
    const { name } = this.game.audience.personOf(id);
    this.game.stopMission(id);
    sound.play('refuse', { volume: 0.3 });
    this.write();
    this.words.textContent = translated(SECRETARY_WORDS.ended(name));
    this.board.focus({ preventScroll: true });
  }

  hold(key, isPressed) {
    if (!isPressed || document.activeElement === this.board) return; // then the browser scrolls by itself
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

// The button at the foot of the hall, with the number of deals that run.
class DealsButton {
  constructor(button, places) {
    Object.assign(this, { button, places });
    this.shownCount = null;
    this.button.innerHTML = `${pictureOf(drawIcon('deals'))}<span>${translated('Deals')}</span>`;
    this.button.addEventListener('click', () => places.go('deals'));
  }

  showCount() {
    const { missions } = this.places.game.audience.effects;
    const count = countOfWorkingDeals(missions);
    if (count === this.shownCount) return;
    this.shownCount = count;
    this.button.dataset.count = count > 0 ? count : '';
    this.button.setAttribute('aria-label', count > 0 ? translated(`Deals, ${count} running`) : translated('Deals'));
  }
}
