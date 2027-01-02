// The room of the food, behind the third button at the foot of the hall: how much bread is needed tonight, what makes the bakery larger, and
// a slider for bread that the king wants to have at once. The rules are in src/bakery.js, the paper is in workshop.js.
Object.assign(BACKGROUND, { food: { 'music-bakery': 0.3, kitchen: 0.1 } }); // what can be heard there, see sound.js
const BAKERY_SOUNDS = ['dough', 'oven']; // only for this room, so they are loaded here

const BAKER_WORDS = {
  closed: 'The oven is cold already, Your Majesty. Come back tomorrow.',
  hungry: 'Some people went to bed hungry, Your Majesty. They need more bread.',
  short: 'There is not enough bread for tonight, Your Majesty.',
  noGold: 'I have no gold for flour, Your Majesty.',
  small: 'This bakery is too small for so many people, Your Majesty.',
  well: 'What is missing in the evening I bake by myself, Your Majesty.',
  full: 'I cannot bake more, Your Majesty. New people find no bread and turn back.',
};
const BAKERY_TROUBLES = ['hungry', 'short', 'noGold', 'small', 'full'];

// Why there is too little bread for this evening.
function troubleOfSupper(bakery, { gold }, loaves) {
  if (gold < BAKERY_RULES.loafPrice) return 'noGold';
  if (loaves > bakery.mostLoaves) return 'small';
  return bakery.isHungry ? 'hungry' : 'short';
}

// What the king has to hear about the bread now, or null when all is well.
function bakeryNews(game) {
  const { audience, stock } = game;
  const { bakery } = audience;
  const amounts = stock.amounts();
  const { isFed, loaves, wanting, arriving } = audience.planOfEvening(amounts);
  if (!isFed) return troubleOfSupper(bakery, amounts, loaves);
  return arriving < wanting ? 'full' : null;
}

class FoodPlace extends WorkshopPlace {
  constructor(tools) {
    super('food', tools, {
      label: 'The board of the baker',
      title: 'Bakery',
      needed: 'Bread for tonight',
      capacity: 'The baker can make',
      atOnce: 'Do you need bread now?',
      first: 10,
      amount: 'Loaves to bake now',
      verb: 'Bake',
      goods: 'bread',
      price: BAKERY_RULES.loafPrice,
      parts: { oven: 'Oven', worker: 'Worker', shelf: 'Shelf' },
    });
    this.shownParts = '';
    this.rackStock = new RackStock();
    this.workSounds = new WorkSounds();
  }

  get bakery() {
    return this.game.audience.bakery;
  }

  // ---- the picture
  enter() {
    this.drawParts();
    this.workSounds.enter();
    sound.prepareAll(BAKERY_SOUNDS);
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
    this.playWork(time);
  }

  // The dough and the bread of the picture that was just drawn.
  playWork(time) {
    const { bought } = this.bakery;
    const ovens = 1 + bought.oven;
    const crew = CREW_PLACES.slice(0, 1 + bought.worker);
    const rounds = crew.map((place) => crewRound(place, ovens));
    this.workSounds.update(time, rounds);
  }

  // Where the bread comes from: the baker at his table.
  get hands() {
    return { x: BAKER_TABLE.x + BAKER_TABLE.width / 2, y: BAKER_TABLE.y - 16 - CEILING_HEIGHT };
  }

  greeting() {
    const news = this.game.canVisitBaker ? bakeryNews(this.game) ?? 'well' : 'closed'; // so nobody thinks that he has to bake every day
    return BAKER_WORDS[news];
  }

  // ---- what the paper needs to know
  get numbers() {
    const { bakery } = this;
    const amounts = this.game.stock.amounts();
    const { loaves, isFed } = this.game.audience.planOfEvening(amounts);
    return { left: bakery.loavesLeftToday, most: bakery.mostLoaves, payable: bakery.mostToBake(amounts), needed: loaves, isEnough: isFed };
  }

  make(count) {
    this.game.bakeBread(count);
  }

  grow(part) {
    this.game.growBakery(part);
  }

  aboutPart(part) {
    const { bakery } = this;
    const next = bakery.nextOf(part);
    const canBuy = bakery.canBuy(part, this.game.stock.amounts());
    return { level: bakery.levelOf(part), mostLevels: 1 + BAKERY_PARTS[part].length, next, gain: next?.loaves, canBuy };
  }

  pictureOfPart(part) {
    return partPicture(part);
  }
}

const createFoodButton = (button, places) => new BoardButton(button, places, {
  place: 'food',
  label: 'Food',
  isThere: () => places.game.audience.bakery.isOpen,
  isFounded: true,
  newsNow() {
    const news = bakeryNews(places.game);
    const { bakery } = places.game.audience;
    const isHopeless = news === 'full' && !bakery.canGrow; // there is nothing left to buy
    return BAKERY_TROUBLES.includes(news) && !isHopeless ? [news] : [];
  },
  comesBack: true,
  badgeFor: () => '!',
  labelFor: () => 'Food, the baker needs you',
});
