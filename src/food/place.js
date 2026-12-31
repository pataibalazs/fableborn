// The room of the food, behind the third button at the foot of the hall: how much bread can still be baked today, a slider for how much of
// it the king wants now, and what makes the bakery larger. The rules are in src/bakery.js.
Object.assign(BACKGROUND, { food: { ...BACKGROUND.deals } });

const BAKER_WORDS = {
  closed: 'The oven is cold already, Your Majesty. Come back tomorrow.',
  hungry: 'Some people went to bed hungry, Your Majesty. They need more bread.',
  short: 'There is not enough bread for tonight, Your Majesty.',
  full: 'I cannot bake more, Your Majesty. New people find no bread and turn back.',
  village: 'So few people hardly need me, Your Majesty. I eat the cakes myself.',
  usual: 'Fresh bread, Your Majesty! Careful, it is hot.',
};
const BAKERY_TROUBLES = ['hungry', 'short', 'full'];
const PART_NAMES = { oven: 'Oven', worker: 'Worker', shelf: 'Shelf' };

// Which of his words the baker needs now.
function bakeryNews(game) {
  const { audience, stock } = game;
  const { bakery } = audience;
  const amounts = stock.amounts();
  const { isFed } = bakery.planFor(amounts, audience.breadToCome);
  if (!isFed) return 'short';
  if (bakery.isHungry) return 'hungry';
  if (bakery.isFull) return 'full';
  return bakery.eatersOf(amounts) < BAKERY_RULES.villageOf ? 'village' : 'usual';
}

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

function textPart(text) {
  const part = document.createElement('span');
  part.textContent = translated(text);
  return part;
}

const LONG_NUMBER = 1000; // from here on the button of the baking needs smaller letters

class FoodPlace extends BoardPlace {
  constructor(tools) {
    super('food', tools, { label: 'The board of the baker', nothing: '' });
    this.paper = null; // it stays, so a finger on the slider never loses it
    this.chosen = null; // how many loaves the king has set, null until he touches the slider: then it stands at the most
    this.shownParts = '';
    this.rackStock = new RackStock();
  }

  get bakery() {
    return this.game.audience.bakery;
  }

  // ---- the picture
  enter() {
    this.drawParts();
    super.enter();
  }

  // Again after everything that is bought.
  drawParts() {
    const { bought } = this.bakery;
    const parts = JSON.stringify(bought);
    if (parts === this.shownParts) return;
    const ovens = 1 + bought.oven;
    this.shownParts = parts;
    this.pictures = { room: drawFoodRoom(bought), table: drawBakerTable() };
    this.fires = [drawOvenFire(ovens, 0), drawOvenFire(ovens, 1)];
  }

  // The fire burns behind the bakers. Who wants less motion sees them all standing still.
  draw() {
    const { painter, pictures, fires } = this;
    const { bought } = this.bakery;
    const time = wantsLessMotion.matches ? 0 : this.time;
    const step = Math.floor(time * OVEN_FLAMES_A_SECOND) % fires.length;
    const isBlinking = time % SECRETARY.blinkEvery > SECRETARY.blinkEvery - SECRETARY.blinkSeconds;
    const drawTable = () => painter.stamp(pictures.table, 0, -CEILING_HEIGHT);
    [pictures.room, fires[step]].forEach((layer) => painter.stamp(layer, 0, -CEILING_HEIGHT));
    drawCrew(painter, { workers: bought.worker, ovens: 1 + bought.oven, stock: this.rackStock, boards: boardsOf(bought), time, isBlinking }, drawTable);
  }

  greeting() {
    const news = this.game.canVisitBaker ? bakeryNews(this.game) : 'closed';
    return BAKER_WORDS[news];
  }

  // ---- the paper
  write() {
    if (!this.paper) {
      this.paper = this.makePaper();
      this.list.append(this.paper);
      this.empty.hidden = true;
    }
    this.showNumbers();
  }

  makePaper() {
    const paper = document.createElement('li');
    const shop = document.createElement('div');
    const head = document.createElement('header');
    const heading = document.createElement('h3');
    const left = document.createElement('p');
    this.leftToday = document.createElement('b');
    this.slider = this.makeSlider();
    this.bakeButton = this.makeButton('bakery-bake', () => this.bakeChosen());
    const shopHead = document.createElement('h4');
    this.partRows = Object.keys(PART_NAMES).map((part) => this.makePartRow(part));
    const rows = this.partRows.map(({ row }) => row);
    paper.className = 'deal-paper bakery-paper';
    shop.className = 'bakery-shop';
    left.className = 'bakery-left';
    heading.textContent = translated('Bakery');
    left.append(textPart('Left today'), this.leftToday);
    head.append(heading, left);
    this.capacity = document.createElement('b');
    shopHead.append(textPart('Capacity of the bakery'), this.capacity);
    shop.append(shopHead, ...rows);
    paper.append(head, this.slider, this.bakeButton, shop);
    return paper;
  }

  makeSlider() {
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = 1;
    slider.className = 'bakery-slider';
    slider.setAttribute('aria-label', translated('Loaves to bake now'));
    slider.addEventListener('input', () => {
      this.chosen = Number(slider.value);
      this.showBaking();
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
      act();
      this.showNumbers();
    });
    return button;
  }

  // The picture, what it is, and the button with the price.
  makePartRow(part) {
    const row = document.createElement('div');
    const picture = document.createElement('span');
    const about = document.createElement('div');
    const button = this.makeButton('bakery-part', () => this.game.growBakery(part));
    row.className = 'bakery-row';
    picture.className = 'bakery-picture';
    picture.innerHTML = partPicture(part);
    row.append(picture, about, button);
    return { part, row, about, button };
  }

  bakeChosen() {
    const count = Number(this.slider.value);
    this.chosen = null;
    this.game.bakeBread(count);
  }

  showNumbers() {
    this.leftToday.textContent = shortAmount(this.bakery.loavesLeftToday);
    this.capacity.textContent = shortAmount(this.bakery.mostLoaves);
    this.showBaking();
    this.partRows.forEach((partRow) => this.showPart(partRow));
    this.drawParts();
    this.words.textContent = translated(this.greeting());
  }

  // The slider and the button that bakes at once.
  showBaking() {
    const { bakery, slider, bakeButton } = this;
    const { stock, canVisitBaker } = this.game;
    const most = bakery.mostToBake(stock.amounts());
    const chosen = this.chosen ?? most;
    const count = clamp(chosen, 1, Math.max(1, most));
    const canBake = canVisitBaker && most > 0;
    const face = bakeButton.querySelector('.face');
    const price = count * BAKERY_RULES.loafPrice;
    const isDone = bakery.loavesLeftToday === 0;
    slider.max = Math.max(1, most);
    slider.value = count;
    slider.disabled = !canBake;
    slider.style.setProperty('--filled', `${((count - 1) / Math.max(1, most - 1)) * 100}%`);
    bakeButton.disabled = !canBake;
    if (isDone) face.replaceChildren(textPart('No more today'));
    else face.replaceChildren(textPart('Bake'), goodsPart('bread', count), goodsPart('gold', price));
    bakeButton.classList.toggle('is-long', count >= LONG_NUMBER);
  }

  // Its name, how much the next level adds to the capacity, the levels, and the price.
  showPart({ part, about, button }) {
    const { bakery } = this;
    const { stock, canVisitBaker } = this.game;
    const next = bakery.nextOf(part);
    const face = button.querySelector('.face');
    const line = document.createElement('p');
    const partName = translated(PART_NAMES[part]);
    line.append(textPart(PART_NAMES[part]));
    button.disabled = !canVisitBaker || !bakery.canBuy(part, stock.amounts());
    button.classList.toggle('is-complete', next === undefined);
    if (next) {
      const gain = document.createElement('b');
      const prices = [goodsPart('gold', next.gold), goodsPart('wood', next.wood)];
      gain.textContent = `+${shortAmount(next.loaves)}`;
      line.append(gain);
      face.replaceChildren(...prices);
      button.setAttribute('aria-label', `${partName}: ${next.gold} ${translated('gold')}, ${next.wood} ${translated('wood')}`);
    } else {
      face.replaceChildren(textPart('All bought'));
      button.removeAttribute('aria-label');
    }
    const steps = this.levelSteps(part);
    about.replaceChildren(line, steps);
  }

  // One square for every level: the ones it has, the next one, and the others.
  levelSteps(part) {
    const level = this.bakery.levelOf(part);
    const mostLevels = 1 + BAKERY_PARTS[part].length;
    const steps = document.createElement('div');
    const squares = Array.from({ length: mostLevels }, (_, index) => {
      const square = document.createElement('i');
      square.classList.toggle('is-reached', index < level);
      square.classList.toggle('is-next', index === level);
      return square;
    });
    steps.className = 'bakery-steps';
    steps.setAttribute('role', 'img');
    steps.setAttribute('aria-label', translated(`Level ${level}`));
    steps.append(...squares);
    return steps;
  }
}

const createFoodButton = (button, places) => new BoardButton(button, places, {
  place: 'food',
  label: 'Food',
  isThere: () => places.game.audience.bakery.isOpen,
  countNow() {
    const news = bakeryNews(places.game);
    return BAKERY_TROUBLES.includes(news) ? 1 : 0;
  },
  badgeFor: () => '!',
  labelFor: () => 'Food, the baker needs you',
});
