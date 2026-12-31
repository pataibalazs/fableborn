// The lumber yard, behind the fourth button at the foot of the hall: how much wood can still be cut today, a slider for how much of it the
// king wants now, and what makes the yard larger. The rules are in src/yard.js, the paper is the one of the bakery, see food/workshop.js.
Object.assign(BACKGROUND, { yard: { ...BACKGROUND.deals } });

const CUTTER_WORDS = {
  closed: 'It is dark in the forest, Your Majesty. Come back tomorrow.',
  done: 'Enough for today, Your Majesty. The trees need a break, too.',
  usual: 'Fresh wood, Your Majesty! Stand a little to the side, please.',
};

class YardPlace extends WorkshopPlace {
  constructor(tools) {
    super('yard', tools, {
      label: 'The board of the woodcutter',
      title: 'Lumber yard',
      capacity: 'Capacity of the yard',
      amount: 'Logs to cut now',
      verb: 'Cut',
      goods: 'wood',
      price: YARD_RULES.logPrice,
      parts: { cutter: 'Woodcutter', axe: 'Axe', cart: 'Cart' },
    });
  }

  get yard() {
    return this.game.audience.yard;
  }

  // ---- the picture
  enter() {
    this.cartLoad = new CartLoad();
    this.drawParts();
    super.enter();
  }

  drawParts() {
    const level = this.yard.levelOf('cart');
    if (level === this.shownCart) return;
    const horseLook = this.game.audience.guestBook.lookOf('chestnut');
    this.shownCart = level;
    this.pictures ??= { forest: drawForestPicture(), horse: drawHorsePictures(horseLook) };
    this.pictures.cart = drawCartPicture(CART_LOADS[level - 1]);
  }

  // Who wants less motion sees them all standing still.
  draw() {
    const { yard, pictures, cartLoad, painter } = this;
    const time = wantsLessMotion.matches ? 0 : this.time;
    const levels = { cutters: yard.levelOf('cutter'), axeLevel: yard.levelOf('axe'), cartLevel: yard.levelOf('cart') };
    drawYard(painter, { pictures, cartLoad, ...levels }, time);
  }

  greeting() {
    if (!this.game.canVisitBaker) return CUTTER_WORDS.closed;
    return this.yard.logsLeftToday === 0 ? CUTTER_WORDS.done : CUTTER_WORDS.usual;
  }

  // ---- what the paper needs to know
  get numbers() {
    const { yard } = this;
    const amounts = this.game.stock.amounts();
    return { left: yard.logsLeftToday, most: yard.mostLogs, payable: yard.mostToCut(amounts) };
  }

  make(count) {
    this.game.cutWood(count);
  }

  grow(part) {
    this.game.growYard(part);
  }

  aboutPart(part) {
    const { yard } = this;
    const next = yard.nextOf(part);
    const canBuy = yard.canBuy(part, this.game.stock.amounts());
    return { level: yard.levelOf(part), mostLevels: 1 + YARD_PARTS[part].length, next, gain: next?.logs, canBuy };
  }

  pictureOfPart(part) {
    return yardPartPicture(part, this.yard.levelOf(part));
  }
}

// The small yellow sign says that something can be bought.
const createYardButton = (button, places) => new BoardButton(button, places, {
  place: 'yard',
  label: 'Wood',
  isThere: () => places.game.audience.yard.isOpen,
  countNow() {
    const { audience, stock, canVisitBaker } = places.game;
    const amounts = stock.amounts();
    const buyable = Object.keys(YARD_PARTS).filter((part) => audience.yard.canBuy(part, amounts));
    return canVisitBaker ? buyable.length : 0;
  },
  badgeFor: () => '+',
  labelFor: () => 'Wood, the lumber yard can grow',
});
