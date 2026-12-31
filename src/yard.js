// The lumber yard of the town, see the room in wood/place.js. What the king has cut is ready at once, one gold for a log, and the yard cuts
// only so many logs a day. A better cart, sharper axes and more woodcutters make more of them. Nothing here needs the page, so the
// server counts with this file as well.
const YARD_RULES = {
  firstLogs: 10, // a day, with what is there from the beginning
  logPrice: 1,
};
// What can be bought, one after the other: how many logs more a day, and for how much gold and wood.
const YARD_PARTS = {
  cart: [{ logs: 5, gold: 60, wood: 20 }, { logs: 10, gold: 200, wood: 40 }, { logs: 10, gold: 500, wood: 80 }, { logs: 15, gold: 1000, wood: 150 }],
  axe: [{ logs: 5, gold: 80, wood: 20 }, { logs: 10, gold: 250, wood: 50 }, { logs: 15, gold: 650, wood: 100 }, { logs: 20, gold: 1300, wood: 200 }],
  cutter: [{ logs: 10, gold: 120, wood: 30 }, { logs: 10, gold: 350, wood: 60 }, { logs: 15, gold: 800, wood: 130 }, { logs: 25, gold: 1700, wood: 250 }],
};

// Everything that is built costs gold and wood. Nobody builds on credit.
function canPayFor(price, { gold, wood }) {
  return price !== undefined && gold >= price.gold && wood >= price.wood;
}

const changeOfPrice = ({ gold, wood }) => ({ gold: -gold, wood: -wood });

class Yard {
  constructor() {
    this.isOpen = false; // until the woodcutter has come and the king has said yes, see quests/founders.js
    this.bought = { cart: 0, axe: 0, cutter: 0 };
    this.cutToday = 0;
  }

  // How many logs a day.
  get mostLogs() {
    if (!this.isOpen) return 0;
    const logsOf = (part) => {
      const mine = YARD_PARTS[part].slice(0, this.bought[part]);
      return mine.reduce((sum, { logs }) => sum + logs, 0);
    };
    const parts = Object.keys(YARD_PARTS);
    return parts.reduce((sum, part) => sum + logsOf(part), YARD_RULES.firstLogs);
  }

  get logsLeftToday() {
    return Math.max(0, this.mostLogs - this.cutToday);
  }

  endDay() {
    this.cutToday = 0;
  }

  // ---- what the king decides. Everything that costs something returns it, like { gold: -8, wood: 8 }.
  mostToCut({ gold }) {
    const payable = Math.max(0, Math.floor(gold / YARD_RULES.logPrice));
    return Math.min(this.logsLeftToday, payable);
  }

  cut(count) {
    this.cutToday += count;
    return { gold: -count * YARD_RULES.logPrice, wood: count };
  }

  // Everything is at level 1 in the beginning, and every purchase is one level more.
  levelOf(part) {
    return 1 + this.bought[part];
  }

  // The next one of this kind, or undefined when all of them are there.
  nextOf(part) {
    return YARD_PARTS[part][this.bought[part]];
  }

  canBuy(part, amounts) {
    return this.isOpen && canPayFor(this.nextOf(part), amounts);
  }

  buy(part) {
    const next = this.nextOf(part);
    this.addPart(part);
    return changeOfPrice(next);
  }

  canGetBetter(part) {
    return this.isOpen && this.nextOf(part) !== undefined;
  }

  // Also as a present of a friend, see quests/envoys.js.
  addPart(part) {
    this.bought = { ...this.bought, [part]: this.bought[part] + 1 };
  }

  // ---- saving
  pack() {
    const { isOpen, bought, cutToday } = this;
    return { isOpen, bought: { ...bought }, cutToday };
  }

  unpack(saved = {}) {
    Object.assign(this, saved);
  }
}
