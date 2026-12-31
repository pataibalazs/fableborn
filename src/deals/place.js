// The room of the deals, behind the button at the foot of the hall. Every deal that runs has a paper on the board: with whom,
// since when, how often it brings something and how much, and a red button that ends it with a second tap, see quests/missions.js. The papers
// scroll, the secretary below them always stays in sight, see board.js.
Object.assign(BACKGROUND, { deals: { 'music-night': 0.2, hall: 0.12 } }); // what can be heard there, see sound.js

const EVERY_EVENING = 'every evening';
const NOW_AND_THEN = 'now and then'; // see ENVOY_RULES
const SOMEBODY_COMES = 'a friend comes with a present';

const SECRETARY_WORDS = {
  none: 'No deals today, Your Majesty. I was a little bored.',
  one: 'One deal, Your Majesty. That is easy to remember.',
  some: (count) => `${count} deals, Your Majesty. I have read the small print. You should not.`,
  many: (count) => `${count} deals, Your Majesty! We need a larger board. Or a smaller yes.`,
  minersLost: 'The mine is closed, Your Majesty. The eight people did not come home.',
  mineOver: 'It is over, Your Majesty. Nobody goes into that hill again.',
  ended: (name) => `${name} knows it already, Your Majesty. I can hear the footsteps.`,
};
const NO_DEALS = 'Nothing is going on now. Some guests start something that takes days. Then a paper here says what it brings and what it costs.';
const REALLY_END = 'Really end it?';
const CLOSE_MINE = 'Close the mine'; // while people are inside
const REALLY_CLOSE = 'Eight people are inside! Close it?';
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
  const { everyEvening, mostGold } = MISSIONS[id];
  const least = changeOfDeal(everyEvening, deal);
  const most = changeOfDeal({ gold: mostGold }, deal);
  const { wage = 0 } = deal;
  return ['Each time', withoutWage(least, deal), most.gold - wage];
}

// The lines on a paper: [label, parts].
function dealLines(deal, today) {
  const { atOnce = {}, isSecret, soFar, strike } = deal;
  const since = Math.max(1, today - eveningsBehind(deal));
  const lines = [[`Since day ${since}`, [eveningsAhead(deal)]], ['Result', [isFriendship(deal) ? NOW_AND_THEN : EVERY_EVENING]]];
  if (strike) lines.push(['On strike', [strike === 1 ? '1 more evening' : `${strike} more evenings`]]);
  const [label, change, mostGold] = dealEvening(deal);
  if (isSecret) lines.push(['Each time', ['we will see tonight']]);
  else if (deal.isBuried) lines.push(['Each time', dealChanges(MINE.fear)]); // people are still inside
  else if (deal.isCollapsed) lines.push(['Each time', [STANDS_STILL]]);
  else if (isFriendship(deal)) lines.push(['Each time', [SOMEBODY_COMES]]);
  else lines.push([label, dealChanges(change, mostGold)]);
  if (!isEmptyChange(atOnce)) lines.push(['At once', dealChanges(atOnce)]);
  if (soFar) lines.push(['So far', dealChanges(sumOfMission(deal))]);
  return lines;
}

class DealsPlace extends BoardPlace {
  constructor(tools) {
    super('deals', tools, { label: 'The board with the deals', nothing: NO_DEALS });
    this.asked = null; // the button that waits for its second tap
  }

  get deals() {
    return this.game.audience.effects.missions;
  }

  papers() {
    return this.deals.map((deal) => this.paperOf(deal));
  }

  greeting() {
    const count = countOfWorkingDeals(this.deals);
    return secretaryWords(count);
  }

  paperOf(deal) {
    const { id, isSecret, isStopping } = deal;
    const { name, look } = this.game.audience.personOf(id);
    const { title } = deal.title && !isSecret ? deal : MISSIONS[id];
    const paper = document.createElement('li');
    const head = paperHead({ id, look }, title, `with ${name}`);
    const lines = dealLines(deal, this.game.day);
    const table = paperTable(lines);
    paper.className = isStopping ? 'deal-paper is-ended' : 'deal-paper';
    paper.append(head, table, this.endButton(deal, title));
    return paper;
  }

  // An ended deal cannot be ended again, and nobody gets rid of the miner who is coming. But the king can close the mine while people
  // are still inside, see closeFallenMine() in court.js.
  endButton({ id, isStopping, isAsking, isBuried }, title) {
    const canClose = isBuried === true && !this.game.isMinerHere;
    const isWaiting = isAsking === true && !canClose;
    const button = document.createElement('button');
    const face = document.createElement('span');
    button.type = 'button';
    button.className = 'answer refuse deal-end';
    button.disabled = isStopping === true || isWaiting;
    button.setAttribute('aria-label', isStopping ? translated(`${title} is over`) : translated(`End the deal: ${title}`));
    face.className = 'face';
    const openWords = canClose ? CLOSE_MINE : 'End the deal';
    const usualWords = isWaiting ? OWNER_IS_COMING : openWords;
    face.textContent = isStopping ? translated('Over. An angry visit is coming') : translated(usualWords);
    button.append(face);
    button.addEventListener('click', () => this.tapEnd(button, id, canClose ? REALLY_CLOSE : REALLY_END));
    return button;
  }

  // The first tap only asks, so a slip ends nothing. After a while the question goes away again.
  tapEnd(button, id, question) {
    const now = performance.now() / 1000;
    if (this.asked?.button !== button) this.askBeforeEnd(button, now, question);
    else if (now - this.asked.at > SECOND_TAP.from) this.end(id);
  }

  askBeforeEnd(button, now, question) {
    this.takeQuestionBack();
    const face = button.firstElementChild;
    const words = { face: face.textContent, label: button.getAttribute('aria-label') };
    const timer = setTimeout(() => this.takeQuestionBack(), SECOND_TAP.to * 1000);
    this.asked = { button, words, at: now, timer };
    button.classList.add('is-sure');
    face.textContent = translated(question);
    button.setAttribute('aria-label', translated(question));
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

  // What the secretary says when this deal ends now.
  wordsOfEnd({ id, isBuried, isCollapsed }) {
    if (isBuried) return SECRETARY_WORDS.minersLost;
    if (isCollapsed) return SECRETARY_WORDS.mineOver;
    const { name } = this.game.audience.personOf(id);
    return SECRETARY_WORDS.ended(name);
  }

  end(id) {
    this.takeQuestionBack();
    const deal = this.game.audience.effects.missionOf(id);
    const words = this.wordsOfEnd(deal);
    this.game.stopMission(id);
    sound.play('refuse', { volume: 0.3 });
    this.write();
    this.words.textContent = translated(words);
    this.board.focus({ preventScroll: true });
  }
}

const createDealsButton = (button, places) => new BoardButton(button, places, {
  place: 'deals',
  label: 'Deals',
  countNow: () => countOfWorkingDeals(places.game.audience.effects.missions),
  labelFor: (count) => `Deals, ${count} running`,
});
