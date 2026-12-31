// The two rankings: who has most people, and who has most gold. Every kingdom that began in the game of now is in them, under its own
// name and with the numbers that the server has counted, see lib/ranking.mjs. Those of the games before are closed: a memory.
const RANKINGS = [
  { key: 'people', label: 'People' },
  { key: 'gold', label: 'Gold' },
];
const PLACES_AT_FIRST = 10; // after them there is only the player's own place
const PODIUM_ROWS = [
  '.....oo.....', '....ollo....', '...olllmo...', '....olmo....', '...oooooo...', '...ollmmo...',
  'oooolmmmo...', 'ollolmmmoooo', 'olmolmmmolmo', 'olmolmmmolmo', 'olmolmmmolmo', 'oooooooooooo',
];
const RANKING_WORDS = {
  loading: 'Counting...',
  failed: 'The ranking cannot be read right now. Try again later.',
  empty: 'Nobody is in the ranking yet.',
  marked: 'This kingdom was changed with the admin panel, so it is not ranked. A new kingdom will be.',
  old: 'This kingdom began in an earlier game, so it is not ranked. A new kingdom will be.',
  hidden: 'An admin has taken your kingdom out of the ranking.',
  back: 'Back to the ranking of now', // from a closed one
};
// The closed ones, by their names in the answer of the server.
const CLOSED_RANKINGS = [
  { key: 'secondGame', label: 'Ranking of 2.0', about: 'This is how 2.0 ended. It stays like this.' },
  { key: 'firstGame', label: 'Ranking of the first game', about: 'This is how the first game ended. It stays like this.' },
];
function podiumPicture() {
  const { gold } = PALETTE;
  const colors = { l: gold[4], m: gold[3], o: OUTLINE };
  const box = new PixelLayer(16, 16);
  box.map(PODIUM_ROWS, colors, 2, 2);
  return pictureOf(box);
}

// 1,234 or -200, with a real minus sign; every language has its own way to write it
function wholeAmount(amount) {
  const digits = Math.abs(amount).toLocaleString(language.numbers);
  return amount < 0 ? `\u2212${digits}` : digits;
}

class RankingWindow {
  // "account" knows who plays, see account.js.
  constructor(button, account) {
    this.button = button;
    this.account = account;
    this.chosen = RANKINGS[0].key;
    this.rankings = null;
    this.closed = null; // which of CLOSED_RANKINGS is shown
    this.isBusy = false;
    this.build();
    button.innerHTML = podiumPicture();
    button.addEventListener('click', () => this.open());
  }

  build() {
    this.dialog = makeElement('dialog', 'wardrobe ranking-window');
    this.dialog.setAttribute('aria-labelledby', 'ranking-title');
    const top = makeElement('header', 'wardrobe-top');
    const heading = makeElement('h2', '', translated('Ranking'));
    heading.id = 'ranking-title';
    const closeButton = makeAnswer('Close');
    closeButton.addEventListener('click', () => this.dialog.close());
    top.append(heading, closeButton);
    this.tabs = RANKINGS.map((ranking) => this.makeTab(ranking));
    const tabRow = makeElement('nav', 'ranking-tabs');
    tabRow.setAttribute('aria-label', translated('What is compared'));
    tabRow.append(...this.tabs);
    this.list = makeElement('ol', 'ranking-list');
    this.words = makeElement('p', 'ranking-words');
    this.words.setAttribute('role', 'status');
    this.foot = makeElement('footer', 'ranking-foot');
    this.memory = this.makeMemory();
    this.dialog.append(top, tabRow, this.list, this.words, this.foot, this.memory);
    this.dialog.addEventListener('click', (event) => {
      if (event.target === this.dialog) this.dialog.close(); // a tap on the dark area around the window
    });
    document.querySelector('.stage').append(this.dialog);
  }

  // The ways to the closed rankings, and the way back.
  makeMemory() {
    const place = makeElement('footer', 'ranking-memory');
    this.memoryButtons = CLOSED_RANKINGS.map((closed) => this.makeMemoryButton(closed.label, closed));
    this.backButton = this.makeMemoryButton(RANKING_WORDS.back, null);
    place.append(...this.memoryButtons, this.backButton);
    return place;
  }

  makeMemoryButton(label, closed) {
    const button = makeLinkButton(label);
    button.addEventListener('click', () => {
      const left = this.closed;
      this.closed = closed;
      this.show();
      const next = closed ? this.backButton : this.memoryButtons[CLOSED_RANKINGS.indexOf(left)];
      next.focus(); // the pressed one is gone, and the keyboard goes on from here
      sound.play('button');
    });
    return button;
  }

  makeTab({ key, label }) {
    const tab = makeElement('button', 'ranking-tab');
    const name = makeElement('span', '', translated(label));
    tab.type = 'button';
    tab.dataset.ranking = key;
    tab.innerHTML = iconPicture(key);
    tab.append(name);
    tab.addEventListener('click', () => {
      this.chosen = key;
      this.show();
      sound.play('button');
    });
    return tab;
  }

  async open() {
    this.rankings = null;
    this.closed = null;
    this.show(RANKING_WORDS.loading);
    this.dialog.showModal();
    sound.play('panel');
    await this.load();
  }

  // Whoever is signed in gets an answer of their own, everybody else the one that is the same for all.
  async load(note = '') {
    const address = this.account.user ? '/api/ranking?me' : '/api/ranking';
    try {
      const { status, body } = await askServer(address);
      if (status !== 200) throw new Error('refused');
      this.rankings = body;
      this.show(note);
    } catch {
      this.rankings = null;
      this.closed = null;
      this.show(RANKING_WORDS.failed);
    }
  }

  // ---- the list
  show(note = '') {
    this.tabs.forEach((tab) => {
      const isChosen = tab.dataset.ranking === this.chosen;
      tab.setAttribute('aria-pressed', String(isChosen));
    });
    const shown = this.closed ? this.rankings[this.closed.key] : this.rankings;
    const entries = shown ? shown[this.chosen] : [];
    const rows = entries.map((entry, i) => this.makeRow(entry, i));
    this.list.replaceChildren(...rows);
    this.list.hidden = rows.length === 0;
    const isEmpty = this.rankings !== null && rows.length === 0;
    this.showFoot();
    this.showMemory();
    this.say(note || (isEmpty ? RANKING_WORDS.empty : ''));
  }

  say(words) {
    this.words.textContent = translated(words);
    this.words.hidden = words === '';
  }

  makeRow({ place, name, amount, day, isMine }, index) {
    const row = makeElement('li', 'ranking-row');
    const placeText = makeElement('b', 'ranking-place', String(place));
    const nameText = makeElement('span', 'ranking-name', name);
    nameText.dir = 'auto'; // some languages are written from right to left
    const dayText = makeElement('span', 'ranking-day', translated(`Day ${day}`));
    const amountText = makeElement('b', 'ranking-amount', wholeAmount(amount));
    amountText.classList.toggle('is-below', amount < 0); // debts
    if (place <= 3) row.dataset.place = place;
    row.classList.toggle('is-mine', isMine);
    row.classList.toggle('is-further-down', index === PLACES_AT_FIRST);
    row.append(placeText, nameText, dayText, amountText);
    if (this.isAdmin && !this.closed) row.append(this.makeHideButton(name, true));
    return row;
  }

  // ---- below the list
  get isAdmin() {
    return Boolean(this.rankings?.hidden);
  }

  // Only those in which somebody is.
  showMemory() {
    CLOSED_RANKINGS.forEach(({ key }, i) => {
      const entries = this.rankings?.[key]?.people ?? [];
      this.memoryButtons[i].hidden = this.closed !== null || entries.length === 0;
    });
    this.backButton.hidden = this.closed === null;
    this.memory.hidden = [...this.memory.children].every((button) => button.hidden);
  }

  showFoot() {
    const ofNow = this.rankings ? this.makeFoot() : [];
    const parts = this.closed ? [makeElement('p', 'ranking-hint', translated(this.closed.about))] : ofNow;
    this.foot.replaceChildren(...parts);
    this.foot.hidden = parts.length === 0;
  }

  makeFoot() {
    const { mine } = this.rankings;
    const hiddenOnes = this.isAdmin ? this.makeHiddenOnes() : [];
    const own = mine ? this.makeReason(mine) : [];
    return [...own, ...hiddenOnes];
  }

  // Why the own kingdom is not in the list.
  makeReason({ isHidden, trouble }) {
    const reason = isHidden ? 'hidden' : trouble;
    const text = RANKING_WORDS[reason];
    return text ? [makeElement('p', 'ranking-hint', translated(text))] : [];
  }

  // ---- for admins
  makeHideButton(name, isHidden) {
    const button = makeLinkButton(isHidden ? 'Hide' : 'Show again');
    const what = isHidden ? 'Hide' : 'Show';
    button.setAttribute('aria-label', `${what} ${name}`);
    button.addEventListener('click', () => this.hide({ name, isHidden }));
    return button;
  }

  makeHiddenOnes() {
    return this.rankings.hidden.map((name) => {
      const line = makeElement('p', 'ranking-hint ranking-hidden', 'Hidden: ');
      const nameText = makeElement('bdi', '', name);
      const button = this.makeHideButton(name, false);
      line.append(nameText, ' ', button);
      return line;
    });
  }

  // One change at a time, and then everything is read again.
  async hide(values) {
    if (this.isBusy) return;
    this.isBusy = true;
    try {
      const { status, body } = await sendToServer('/api/ranking', 'PATCH', values);
      const isDone = status === 200;
      if (isDone) await this.load();
      else this.say(body.error);
    } catch {
      this.say(RANKING_WORDS.failed);
    } finally {
      this.isBusy = false;
    }
  }
}
