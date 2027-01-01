// The page of the ranking: who has most people, and who has most gold. Every kingdom with a name is in it, a hundred on one page.
// The address knows what is shown, for example /ranking?by=gold&page=2, so the arrows of the browser work as well.
const RANKINGS = [
  { key: 'people', label: 'People', picture: 'front/pictures/people.webp' },
  { key: 'gold', label: 'Gold', picture: 'front/pictures/gold.webp' },
];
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

class RankingPage {
  constructor() {
    this.tabs = document.getElementById('ranking-tabs');
    this.list = document.getElementById('ranking-list');
    this.words = document.getElementById('ranking-words');
    this.pager = document.getElementById('ranking-pager');
    this.foot = document.getElementById('ranking-foot');
    this.rankings = null;
    this.isSignedIn = false;
    this.isBusy = false;
  }

  async begin() {
    const tabs = RANKINGS.map((ranking) => this.makeTab(ranking));
    this.tabs.append(...tabs);
    this.readAddress();
    this.show(RANKING_WORDS.loading);
    window.addEventListener('popstate', () => {
      this.readAddress();
      this.load();
    });
    this.isSignedIn = await this.findReader();
    await this.load();
  }

  async findReader() {
    try {
      const { user } = await askServer('/api/me');
      return Boolean(user);
    } catch {
      return false; // the ranking can be read without an account
    }
  }

  // ---- what the address says
  readAddress() {
    const { searchParams } = new URL(location.href);
    const wanted = searchParams.get('by');
    const known = RANKINGS.find(({ key }) => key === wanted) ?? RANKINGS[0];
    const page = Number(searchParams.get('page'));
    this.chosen = known.key;
    this.page = Number.isInteger(page) && page > 0 ? page : 1;
  }

  goTo({ chosen = this.chosen, page = 1 }) {
    const address = new URL(location.href);
    address.searchParams.set('by', chosen);
    address.searchParams.set('page', page);
    history.pushState(null, '', address);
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
      const rankings = await askServer(`/api/ranking?${wanted}`);
      if (this.asked !== asked) return; // something else has been chosen since
      this.rankings = rankings;
      this.show();
    } catch {
      this.rankings = null;
      this.show(RANKING_WORDS.failed);
    }
  }

  // ---- the list
  makeTab({ key, label, picture }) {
    const tab = makeElement('button', 'ranking-tab');
    const image = makeElement('img');
    const name = makeElement('span', '', translated(label));
    image.src = picture;
    image.alt = '';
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
    else window.scrollTo(0, 0);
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
    const button = makeQuietButton(isHidden ? 'Hide' : 'Show again', () => this.hide({ name, isHidden }));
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
      await askServer('/api/ranking', 'PATCH', values);
      await this.load();
    } catch (error) {
      tellTrouble(this.words, error);
      this.words.hidden = false;
    } finally {
      this.isBusy = false;
    }
  }
}

const rankingPage = new RankingPage();
rankingPage.begin();
