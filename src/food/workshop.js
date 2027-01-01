// The paper in the bakery and in the lumber yard: how much can still be made today, a slider for how much of it the king wants now, the
// button that makes it at once, and what makes the place larger, with its levels and prices.
const LONG_NUMBER = 1000; // from here on the button of the making needs smaller letters

function goodsPart(key, amount, sign = '') {
  const part = document.createElement('span');
  const name = document.createElement('span');
  part.className = 'deal-change';
  part.innerHTML = iconPicture(key);
  name.className = 'only-for-readers';
  name.textContent = ` ${translated(key)}`;
  part.append(`${sign}${shortAmount(amount)}`, name);
  return part;
}

// The second half of a double click must not buy once more.
let lastPurchase = -Infinity;
function buyOnce(act) {
  const now = performance.now() / 1000;
  const isTooSoon = now - lastPurchase < SECONDS_BETWEEN_PRESSES;
  if (isTooSoon) return;
  lastPurchase = now;
  act();
}

function textPart(text) {
  const part = document.createElement('span');
  part.textContent = translated(text);
  return part;
}

// Each place says itself: numbers { left, most, payable }, make(count), grow(part), aboutPart(part) and pictureOfPart(part).
class WorkshopPlace extends BoardPlace {
  // words: { label, title, capacity, amount, verb, goods, price, parts }, parts: { name: what it is called }
  constructor(name, tools, words) {
    super(name, tools, { label: words.label, nothing: '' });
    this.root.classList.add('workshop');
    this.texts = words;
    this.paper = null; // it stays, so a finger on the slider never loses it
    this.chosen = null; // how many the king has set, null until he touches the slider: then it stands at the most
  }

  write() {
    if (!this.paper) {
      this.paper = this.makePaper();
      this.list.append(this.paper);
      this.empty.hidden = true;
    }
    this.showNumbers();
  }

  makePaper() {
    const { title, capacity, parts } = this.texts;
    const paper = document.createElement('li');
    const shop = document.createElement('div');
    const head = document.createElement('header');
    const heading = document.createElement('h3');
    const left = document.createElement('p');
    this.leftToday = document.createElement('b');
    this.slider = this.makeSlider();
    this.makingButton = this.makeButton('workshop-make', () => this.makeChosen());
    const shopHead = document.createElement('h4');
    this.partRows = Object.keys(parts).map((part) => this.makePartRow(part));
    const rows = this.partRows.map(({ row }) => row);
    paper.className = 'deal-paper workshop-paper';
    shop.className = 'workshop-shop';
    left.className = 'workshop-left';
    heading.textContent = translated(title);
    left.append(textPart('Left today'), this.leftToday);
    head.append(heading, left);
    this.capacity = document.createElement('b');
    shopHead.append(textPart(capacity), this.capacity);
    shop.append(shopHead, ...rows);
    paper.append(head, this.slider, this.makingButton, shop);
    return paper;
  }

  makeSlider() {
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = 1;
    slider.className = 'workshop-slider';
    slider.setAttribute('aria-label', translated(this.texts.amount));
    slider.addEventListener('input', () => {
      this.chosen = Number(slider.value);
      this.showMaking();
    });
    return slider;
  }

  makeButton(className, act) {
    const button = document.createElement('button');
    const face = document.createElement('span');
    button.type = 'button';
    button.className = `answer accept deal-end ${className}`;
    face.className = 'face';
    button.append(face);
    button.addEventListener('click', () => {
      buyOnce(act);
      this.showNumbers();
    });
    return button;
  }

  // The picture, what it is, and the button with the price.
  makePartRow(part) {
    const row = document.createElement('div');
    const picture = document.createElement('span');
    const about = document.createElement('div');
    const button = this.makeButton('workshop-part', () => this.grow(part));
    row.className = 'workshop-row';
    picture.className = 'workshop-picture';
    row.append(picture, about, button);
    return { part, row, picture, about, button, shownLevel: 0 };
  }

  makeChosen() {
    const count = Number(this.slider.value);
    this.chosen = null;
    this.make(count);
  }

  showNumbers() {
    const { left, most } = this.numbers;
    this.leftToday.textContent = shortAmount(left);
    this.capacity.textContent = shortAmount(most);
    this.showMaking();
    this.partRows.forEach((partRow) => this.showPart(partRow));
    this.drawParts();
    const greeting = this.greeting();
    this.words.textContent = greeting && translated(greeting);
    this.words.hidden = greeting === '';
  }

  // The slider and the button that makes it at once.
  showMaking() {
    const { slider, makingButton } = this;
    const { verb, goods, price } = this.texts;
    const { left, payable } = this.numbers;
    const most = Math.max(1, payable);
    const chosen = this.chosen ?? payable;
    const count = clamp(chosen, 1, most);
    const canMake = this.game.canVisitBaker && payable > 0;
    const face = makingButton.querySelector('.face');
    const filled = ((count - 1) / Math.max(1, most - 1)) * 100;
    slider.max = most;
    slider.value = count;
    slider.disabled = !canMake;
    slider.style.setProperty('--filled', `${filled}%`);
    makingButton.disabled = !canMake;
    if (left === 0) face.replaceChildren(textPart('No more today'));
    else face.replaceChildren(textPart(verb), goodsPart(goods, count), goodsPart('gold', count * price));
    makingButton.classList.toggle('is-long', count >= LONG_NUMBER);
  }

  // Its name, how much the next level adds to the capacity, the levels, and the price.
  showPart(partRow) {
    const { part, picture, about, button } = partRow;
    const { level, mostLevels, next, gain, canBuy } = this.aboutPart(part);
    const face = button.querySelector('.face');
    const line = document.createElement('p');
    const partName = this.texts.parts[part];
    line.append(textPart(partName));
    button.disabled = !this.game.canVisitBaker || !canBuy;
    button.classList.toggle('is-complete', next === undefined);
    if (level !== partRow.shownLevel) picture.innerHTML = this.pictureOfPart(part);
    partRow.shownLevel = level;
    if (next) {
      const more = document.createElement('b');
      const prices = [goodsPart('gold', next.gold), goodsPart('wood', next.wood)];
      more.textContent = `+${shortAmount(gain)}`;
      line.append(more);
      face.replaceChildren(...prices);
      button.setAttribute('aria-label', `${translated(partName)}: ${next.gold} ${translated('gold')}, ${next.wood} ${translated('wood')}`);
    } else {
      face.replaceChildren(textPart('All bought'));
      button.removeAttribute('aria-label');
    }
    const steps = this.levelSteps(level, mostLevels);
    about.replaceChildren(line, steps);
  }

  // One square for every level: the ones it has, the next one, and the others.
  levelSteps(level, mostLevels) {
    const steps = document.createElement('div');
    const squares = Array.from({ length: mostLevels }, (_, index) => {
      const square = document.createElement('i');
      square.classList.toggle('is-reached', index < level);
      square.classList.toggle('is-next', index === level);
      return square;
    });
    steps.className = 'workshop-steps';
    steps.setAttribute('role', 'img');
    steps.setAttribute('aria-label', translated(`Level ${level}`));
    steps.append(...squares);
    return steps;
  }
}
