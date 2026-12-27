// The small window behind the gold, the bread, the wood and the people: how much there is, what it is good for, and what happens
// below zero. Happiness has a window of its own, see mood-window.js.
function taxNewsFor(amounts) {
  return `This evening the people pay ${taxOf(amounts)} gold in taxes.`;
}

function supperNewsFor(amounts) {
  const loaves = loavesFor(amounts);
  if (loaves === 0) return 'So few people do not need your bread yet.';
  if (loaves === 1) return 'This evening they eat 1 loaf.';
  return `This evening they eat ${loaves} loaves.`;
}

// news: what the evening brings, when there is something to tell
const GOODS_WORDS = {
  gold: {
    about: 'You pay your guests with it.',
    news: taxNewsFor,
    rule: `You can owe up to ${-STOCK_LIMITS.gold} gold. But then the tax collector comes, and he makes people unhappy.`,
  },
  bread: {
    about: 'Your people eat it every evening.',
    news: supperNewsFor,
    rule: 'Below zero your people are hungry. Then they get sad, and fewer new people come.',
  },
  wood: {
    about: 'Your guests build things with it.',
    rule: `You can owe up to ${-STOCK_LIMITS.wood} wood. With a lot of wood your hall gets nicer.`,
  },
  people: {
    about: 'They live in your town and pay taxes.',
    news: moodNewsFor,
    rule: 'Happy people bring new people. Very unhappy people leave.',
  },
};

class GoodsWindow {
  constructor(dialog, stockBar) {
    this.dialog = dialog;
    this.stockBar = stockBar;
    const keys = Object.keys(GOODS_WORDS);
    keys.forEach((key) => this.listenTo(key));
    const closeButton = dialog.querySelector('#goods-close');
    closeButton.addEventListener('click', () => dialog.close());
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
    const { about, news, rule } = GOODS_WORDS[key];
    const amounts = this.stockBar.amounts();
    const newsText = news ? news(amounts) : '';
    const newsElement = dialog.querySelector('.goods-news');
    dialog.querySelector('#goods-title').textContent = translated(label);
    dialog.querySelector('.mood-heart').innerHTML = iconPicture(key);
    dialog.querySelector('.goods-amount').textContent = shortAmount(amounts[key]);
    dialog.querySelector('.goods-about').textContent = translated(about);
    dialog.querySelector('.goods-rule').textContent = translated(rule);
    newsElement.textContent = newsText && translated(newsText);
    newsElement.hidden = newsText === '';
  }
}
