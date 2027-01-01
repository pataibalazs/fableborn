// The small window behind the gold, the bread, the wood and the people: how much there is, what it is good for, and what happens
// below zero. Happiness has a window of its own, see mood-window.js.
// Below the average happiness the people pay less, and the heart beside the sentence says why.
const isTaxSmaller = ({ happiness }) => happiness < HAPPINESS_RULES.average;

function taxNewsFor(amounts) {
  const tax = taxOf(amounts);
  if (!isTaxSmaller(amounts)) return `This evening the people pay ${tax} gold in taxes.`;
  const usual = taxOf({ ...amounts, happiness: HAPPINESS_RULES.average });
  return `This evening the people pay ${tax} gold in taxes, not ${usual}.`;
}

const heartOfTax = (amounts) => (isTaxSmaller(amounts) ? heartFor(amounts.happiness) : undefined);

function supperNewsFor(amounts, { bakery }) {
  const loaves = bakery.loavesFor(amounts);
  const isBakerAwaited = bakery.ownBakers > 0 && loaves === 0;
  if (isBakerAwaited) return `When your bakery opens, they eat ${loavesFor(amounts)} loaves every evening.`;
  if (loaves === 1) return 'This evening they eat 1 loaf.';
  return `This evening they eat ${loaves} loaves.`;
}

// From how much gold or wood on something looks better: the king with his throne and his crown, and the hall.
const LOOKS = {
  gold: { starts: [...LEVEL_STARTS.gold, ...CROWN_STARTS], next: (amount) => `The next beauty level of your king comes at ${amount} gold.`, best: 'Your king has the highest beauty level.' },
  wood: { starts: LEVEL_STARTS.wood, next: (amount) => `The next beauty level of your hall comes at ${amount} wood.`, best: 'Your hall has the highest beauty level.' },
};

function nextLookFor(key, amounts) {
  if (!(key in LOOKS)) return '';
  const { starts, next, best } = LOOKS[key];
  const nextStart = starts.find((start) => start > Math.max(0, amounts[key]));
  return nextStart === undefined ? best : next(nextStart);
}

// news: what the evening brings, when there is something to tell, iconOfNews: a small picture beside it
const GOODS_WORDS = {
  gold: {
    about: 'You pay your guests with it.',
    news: taxNewsFor,
    iconOfNews: heartOfTax,
    rule: `You can owe up to ${-STOCK_LIMITS.gold} gold, but then the tax collector comes.`,
  },
  bread: {
    about: `${PEOPLE_PER_LOAF} people eat 1 loaf every evening.`,
    news: supperNewsFor,
    rule: 'Without bread your people get sad, and nobody new comes.',
  },
  wood: {
    about: 'Your guests build things with it.',
  },
  people: {
    about: 'They live in your town and pay taxes.',
    news: moodNewsFor,
    rule: 'Happy people bring new people. Very unhappy people leave.',
  },
};

// ---- where the gold of the day came from, and where it went
const SOURCES_OF_GOLD = [
  { label: 'Guests', of: ({ guests }) => guests },
  { label: 'Taxes', of: ({ gifts }) => goldOfGifts(gifts, ({ id }) => id === TAXES) },
  { label: 'Deals', of: ({ gifts }) => goldOfGifts(gifts, ({ isDeal }) => isDeal === true) },
  { label: 'War with the Great Kingdom', of: ({ gifts }) => goldOfGifts(gifts, ({ id }) => id === WAR) },
];
const REST_OF_GOLD = 'Bakery and buildings'; // what the king has bought himself

function goldOfGifts(gifts, isWanted) {
  const wanted = gifts.filter(isWanted);
  return wanted.reduce((sum, { change }) => sum + (change.gold ?? 0), 0);
}

const isFromGuest = (gift) => !gift.isDeal && !isGiftOfRealm(gift);

// answered: everybody of today with his "gold", gifts: what the evening has brought, difference: between this evening and the morning.
// Returns [{ label, gold }] without those that brought nothing, or none at all when an older version has begun the day.
function sourcesOfGold({ answered, gifts, difference }) {
  const isKnown = answered.every(({ gold }) => gold !== undefined);
  if (!isKnown) return [];
  const goldOfAnswers = answered.reduce((sum, { gold }) => sum + gold, 0);
  const goldLater = goldOfGifts(gifts, isFromGuest);
  const guests = goldOfAnswers + goldLater;
  const known = SOURCES_OF_GOLD.map(({ label, of }) => ({ label, gold: of({ guests, gifts }) }));
  const sumOfKnown = known.reduce((sum, { gold }) => sum + gold, 0);
  const rest = { label: REST_OF_GOLD, gold: difference - sumOfKnown };
  return [...known, rest].filter(({ gold }) => gold !== 0);
}

function sourceRow({ label, gold }) {
  const row = document.createElement('li');
  const name = document.createElement('span');
  const number = document.createElement('b');
  name.textContent = translated(label);
  number.textContent = changeText(gold);
  number.className = changeKind(gold);
  row.append(name, number);
  return row;
}

class GoodsWindow {
  constructor(dialog, stockBar, audience) {
    this.dialog = dialog;
    this.audience = audience;
    this.stockBar = stockBar;
    this.onBakery = () => {};
    this.canVisitBakery = () => true; // not in the evening, and not when the king is there already
    this.isEveningTold = () => false; // as in mood-window.js
    this.goldOfToday = () => []; // the rows of the evening, see sourcesOfGold()
    const keys = Object.keys(GOODS_WORDS);
    keys.forEach((key) => this.listenTo(key));
    const closeButton = dialog.querySelector('#goods-close');
    closeButton.addEventListener('click', () => dialog.close());
    this.bakeryButton = dialog.querySelector('#goods-bakery'); // only in the window of the bread
    this.bakeryButton.addEventListener('click', () => {
      dialog.close();
      this.onBakery();
    });
    dialog.addEventListener('close', () => sound.play('button'));
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close(); // a tap on the dark area around the window
    });
  }

  listenTo(key) {
    const button = this.stockBar.labelOf(key);
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', () => this.open(key));
  }

  open(key) {
    this.write(key);
    this.dialog.showModal();
    sound.play('panel');
  }

  write(key) {
    const { dialog } = this;
    const { label } = STOCK_ITEMS.find((item) => item.key === key);
    const { about, news, iconOfNews, rule = '' } = GOODS_WORDS[key];
    const amounts = this.stockBar.amounts();
    const hasNews = news !== undefined && !this.isEveningTold();
    const newsText = hasNews ? news(amounts, this.audience) : '';
    const newsIcon = hasNews ? iconOfNews?.(amounts) : undefined;
    const newsElement = dialog.querySelector('.goods-news');
    dialog.querySelector('#goods-title').textContent = translated(label);
    dialog.querySelector('.mood-heart').innerHTML = iconPicture(key);
    dialog.querySelector('.goods-amount').textContent = shortAmount(amounts[key]);
    dialog.querySelector('.goods-about').textContent = translated(about);
    this.writeLine('.goods-look', nextLookFor(key, amounts));
    this.writeLine('.goods-rule', rule);
    newsElement.textContent = newsText && translated(newsText);
    if (newsIcon) newsElement.insertAdjacentHTML('afterbegin', iconPicture(newsIcon));
    newsElement.hidden = newsText === '';
    this.writeSources(key);
    const hasBakery = key === 'bread' && this.audience.bakery.isOpen;
    this.bakeryButton.hidden = !hasBakery || !this.canVisitBakery();
  }

  writeLine(selector, text) {
    const line = this.dialog.querySelector(selector);
    line.textContent = text && translated(text);
    line.hidden = text === '';
  }

  writeSources(key) {
    const list = this.dialog.querySelector('.goods-sources');
    const sources = key === 'gold' ? this.goldOfToday() : [];
    const rows = sources.map(sourceRow);
    list.replaceChildren(...rows);
    list.hidden = rows.length === 0;
  }
}
