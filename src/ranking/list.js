// The list of the ranking: who has most people, and who has most gold. Every kingdom with a name is in it, a hundred on one page. It is shown
// on a page of its own (page.js) and in a window of the game (window.js). Both say how they ask the server, and where the parts are.
const RANKINGS = [{ key: 'people', label: 'People' }, { key: 'gold', label: 'Gold' }];
const RANKING_WORDS = {
  loading: 'Counting...',
  failed: 'The ranking cannot be read right now. Try again later.',
  empty: 'Nobody is in the ranking yet.',
  marked: 'This kingdom was changed by an admin, so it is not ranked.',
  hidden: 'An admin has taken your kingdom out of the ranking.',
  own: 'My place',
  next: 'Next',
  previous: 'Previous',
};

// 1,234 or -200, with a real minus sign; every language has its own way to write it
function wholeAmount(amount) {
  const digits = Math.abs(amount).toLocaleString(language.numbers);
  return amount < 0 ? `\u2212${digits}` : digits;
}

class RankingList {
  // parts: { tabs, list, words, pager, foot }, ask(path, method, values) answers with what the server says or throws
  constructor(parts, { ask, pictureOfTab, linkClass }) {
    Object.assign(this, parts, { ask, pictureOfTab, linkClass });
    this.chosen = RANKINGS[0].key;
    this.page = 1;
    this.rankings = null;
    this.isSignedIn = false;
    this.isBusy = false;
    const tabs = RANKINGS.map((ranking) => this.makeTab(ranking));
    this.tabs.append(...tabs);
  }

  goTo({ chosen = this.chosen, page = 1 }) {
    Object.assign(this, { chosen, page });
    return this.load();
  }

  // Whoever is signed in gets an answer of their own, everybody else the one that is the same for all.
  async load() {
    const wanted = new URLSearchParams({ page: this.page });
    if (this.isSignedIn) wanted.set('me', '');
    const asked = `${this.chosen} ${this.page}`;
    this.asked = asked;
    try {
      const rankings = await this.ask(`/api/ranking?${wanted}`);
      if (this.asked !== asked) return; // something else has been chosen since
      this.rankings = rankings;
      this.show();
    } catch {
      this.rankings = null;
      this.show(RANKING_WORDS.failed);
    }
  }

  // ---- the list
  makeTab({ key, label }) {
    const tab = makeElement('button', 'ranking-tab');
    const name = makeElement('span', '', translated(label));
    const image = this.pictureOfTab(key);
    tab.type = 'button';
    tab.dataset.ranking = key;
    tab.append(image, name);
    tab.addEventListener('click', () => this.goTo({ chosen: key }));
    return tab;
  }

  get shown() {
    return this.rankings?.[this.chosen] ?? { entries: [], own: null, hasMore: false };
  }

  show(note = '') {
    [...this.tabs.children].forEach((tab) => {
      const isChosen = tab.dataset.ranking === this.chosen;
      tab.setAttribute('aria-pressed', String(isChosen));
    });
    const { entries } = this.shown;
    const rows = entries.map((entry) => this.makeRow(entry));
    const isEmpty = this.rankings !== null && rows.length === 0;
    const words = note || (isEmpty ? RANKING_WORDS.empty : '');
    this.list.replaceChildren(...rows);
    this.list.hidden = rows.length === 0;
    this.words.textContent = translated(words);
    this.words.hidden = words === '';
    this.showPager();
    this.showFoot();
  }

  makeRow({ place, name, amount, day, isMine }) {
    const row = makeElement('li', 'ranking-row');
    const placeText = makeElement('b', 'ranking-place', String(place));
    const nameText = makeElement('span', 'ranking-name', name);
    const dayText = makeElement('span', 'ranking-day', translated(`Day ${day}`));
    const amountText = makeElement('b', 'ranking-amount', wholeAmount(amount));
    nameText.dir = 'auto'; // some languages are written from right to left
    amountText.classList.toggle('is-below', amount < 0); // debts
    if (place <= 3) row.dataset.place = place;
    row.classList.toggle('is-mine', isMine);
    row.append(placeText, nameText, dayText, amountText);
    if (this.isAdmin) row.append(this.makeHideButton(name, true));
    return row;
  }

  // ---- other pages, and the way to the own place
  showPager() {
    const { entries, own, hasMore } = this.shown;
    const isOwnHere = entries.some(({ isMine }) => isMine);
    const parts = [];
    if (this.page > 1) parts.push(this.makePagerButton('previous', () => this.turnTo(this.page - 1)));
    if (own && !isOwnHere) parts.push(this.makePagerButton('own', () => this.turnTo(own.page)));
    if (hasMore) parts.push(this.makePagerButton('next', () => this.turnTo(this.page + 1)));
    this.pager.replaceChildren(...parts);
    this.pager.hidden = parts.length === 0;
  }

  makePagerButton(kind, act) {
    const button = makeElement('button', `ranking-turn is-${kind}`, translated(RANKING_WORDS[kind]));
    button.type = 'button';
    button.addEventListener('click', act);
    return button;
  }

  async turnTo(page) {
    await this.goTo({ page });
    const own = this.list.querySelector('.is-mine');
    if (own) own.scrollIntoView({ block: 'center' });
    else this.scrollUp();
  }

  // ---- below the list
  get isAdmin() {
    return Boolean(this.rankings?.hidden);
  }

  showFoot() {
    const reason = this.makeReason();
    const hiddenOnes = this.isAdmin ? this.rankings.hidden.map((name) => this.makeHiddenLine(name)) : [];
    const parts = [...reason, ...hiddenOnes];
    this.foot.replaceChildren(...parts);
    this.foot.hidden = parts.length === 0;
  }

  // Why the own kingdom is not in the list.
  makeReason() {
    const mine = this.rankings?.mine;
    if (!mine) return [];
    const reason = mine.isHidden ? 'hidden' : mine.trouble;
    const text = RANKING_WORDS[reason];
    return text ? [makeElement('p', 'hint', translated(text))] : [];
  }

  // ---- for admins
  makeHideButton(name, isHidden) {
    const button = makeElement('button', this.linkClass, isHidden ? 'Hide' : 'Show again');
    button.type = 'button';
    button.addEventListener('click', () => this.hide({ name, isHidden }));
    button.setAttribute('aria-label', `${isHidden ? 'Hide' : 'Show'} ${name}`);
    return button;
  }

  makeHiddenLine(name) {
    const line = makeElement('p', 'hint ranking-hidden', 'Hidden: ');
    const nameText = makeElement('bdi', '', name);
    const button = this.makeHideButton(name, false);
    line.append(nameText, ' ', button);
    return line;
  }

  // One change at a time, and then everything is read again.
  async hide(values) {
    if (this.isBusy) return;
    this.isBusy = true;
    try {
      await this.ask('/api/ranking', 'PATCH', values);
      await this.load();
    } catch (error) {
      this.words.textContent = translated(error.message); // the server speaks English
      this.words.hidden = false;
    } finally {
      this.isBusy = false;
    }
  }
}
