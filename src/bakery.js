// The bakery of the town, see the room in food/place.js. What the king bakes is ready at once, one gold for a loaf, and the ovens make
// only so many loaves a day. More ovens, workers and shelves make more of them, and new people only come as long as the bakery can feed
// everybody. Nothing here needs the page, so the server counts with this file as well.
const BAKERY_RULES = {
  firstLoaves: 20, // a day, with the one oven that is there from the beginning
  loafPrice: 1,
  villageOf: 20, // so few people always find a loaf
  hunger: [5, 10, 15], // the happiness that every hungry evening costs, more and more
};
// What can be bought, one after the other: how many loaves more a day, and for how much gold.
const BAKERY_PARTS = {
  oven: [{ loaves: 40, price: 300 }, { loaves: 80, price: 900 }, { loaves: 150, price: 1700 }, { loaves: 250, price: 2300 }, { loaves: 360, price: 2700 }, { loaves: 460, price: 3000 }],
  worker: [{ loaves: 10, price: 80 }, { loaves: 20, price: 200 }, { loaves: 50, price: 600 }, { loaves: 100, price: 1300 }, { loaves: 150, price: 1800 }, { loaves: 200, price: 2200 }],
  shelf: [{ loaves: 5, price: 40 }, { loaves: 10, price: 100 }, { loaves: 25, price: 300 }, { loaves: 50, price: 700 }, { loaves: 75, price: 1000 }, { loaves: 100, price: 1300 }],
};

class Bakery {
  constructor() {
    this.bought = { oven: 0, worker: 0, shelf: 0 };
    this.bakedToday = 0;
    this.isAutomatic = true; // in the evening the baker makes what is still missing
    this.ownBakers = 0; // people of an older kingdom who have always baked for themselves
    this.hungryEvenings = 0; // a good supper takes one of them away
    this.isHungry = false; // whether somebody got nothing on the last evening
    this.isFull = false; // whether somebody stayed away on it because the bakery could not feed him
  }

  // How many loaves a day.
  get mostLoaves() {
    const loavesOf = (part) => {
      const mine = BAKERY_PARTS[part].slice(0, this.bought[part]);
      return mine.reduce((sum, { loaves }) => sum + loaves, 0);
    };
    const parts = Object.keys(BAKERY_PARTS);
    return parts.reduce((sum, part) => sum + loavesOf(part), BAKERY_RULES.firstLoaves);
  }

  get mostPeople() {
    return this.mostLoaves * PEOPLE_PER_LOAF;
  }

  get loavesLeftToday() {
    return Math.max(0, this.mostLoaves - this.bakedToday);
  }

  // What the hunger of the last evening costs in the morning.
  get hunger() {
    if (!this.isHungry) return 0;
    const { hunger } = BAKERY_RULES;
    const step = Math.min(this.hungryEvenings, hunger.length) - 1;
    return hunger[step];
  }

  eatersOf({ people }) {
    return Math.max(0, people - this.ownBakers);
  }

  // How much bread the king's bakery needs for a supper.
  loavesFor(amounts) {
    const people = this.eatersOf(amounts);
    return loavesFor({ people });
  }

  // Everything that this evening does with the bread: what is eaten, what the baker still makes for it, and who comes.
  // "breadToCome" is what guests still bring.
  planFor(amounts, breadToCome = 0) {
    const loaves = this.loavesFor(amounts);
    const there = amounts.bread + breadToCome;
    const baked = this.loavesByHimself(amounts, { loaves, there });
    const isFed = there + baked >= loaves;
    const wanting = arrivalsFor(amounts);
    const places = isFed ? this.placesFor(amounts) : 0;
    const arriving = Math.min(wanting, places);
    return { loaves, baked, isFed, wanting, arriving };
  }

  // He is paid from the purse and the tax of the evening. Nobody bakes for debts.
  loavesByHimself(amounts, { loaves, there }) {
    const missing = Math.max(0, loaves - there);
    if (!this.isAutomatic || missing === 0) return 0;
    const purse = Math.max(0, amounts.gold + taxOf(amounts));
    const payable = Math.floor(purse / BAKERY_RULES.loafPrice);
    return Math.min(missing, this.loavesLeftToday, payable);
  }

  // So many can still move in.
  placesFor(amounts) {
    const eaters = this.eatersOf(amounts);
    if (eaters < BAKERY_RULES.villageOf) return Infinity;
    return Math.max(0, this.mostPeople - eaters);
  }

  // Whether somebody will find no bread at the next supper, if nothing else happens. Before the first evening nobody has counted yet.
  isShortFor(amounts) {
    if (amounts.people === undefined) return false;
    return !this.planFor(amounts).isFed;
  }

  // The evening is over: "missing" loaves were not there for the supper.
  endDay({ wanting, arriving }, missing) {
    this.bakedToday = 0;
    this.isHungry = missing > 0;
    this.isFull = !this.isHungry && arriving < wanting;
    const change = this.isHungry ? 1 : -1;
    this.hungryEvenings = Math.max(0, this.hungryEvenings + change);
  }

  // ---- what the king decides. Everything that costs something returns it, like { gold: -8, bread: 8 }.
  mostToBake({ gold }) {
    const payable = Math.max(0, Math.floor(gold / BAKERY_RULES.loafPrice));
    return Math.min(this.loavesLeftToday, payable);
  }

  bake(count) {
    this.bakedToday += count;
    return { gold: -count * BAKERY_RULES.loafPrice, bread: count };
  }

  // Everything is at level 1 in the beginning, and every purchase is one level more.
  levelOf(part) {
    return 1 + this.bought[part];
  }

  // The next one of this kind, or undefined when all of them are there.
  nextOf(part) {
    return BAKERY_PARTS[part][this.bought[part]];
  }

  canBuy(part, { gold }) {
    const next = this.nextOf(part);
    return next !== undefined && gold >= next.price;
  }

  buy(part) {
    const { price } = this.nextOf(part);
    this.bought = { ...this.bought, [part]: this.bought[part] + 1 };
    this.isFull = false;
    return { gold: -price };
  }

  // ---- saving
  pack() {
    const { bought, bakedToday, isAutomatic, ownBakers, hungryEvenings, isHungry, isFull } = this;
    return { bought: { ...bought }, bakedToday, isAutomatic, ownBakers, hungryEvenings, isHungry, isFull };
  }

  unpack(saved = {}) {
    Object.assign(this, saved);
  }
}

// A kingdom from before the bakery: whoever lives there goes on baking for himself, and nobody owes bread any more.
function withBakery(saved) {
  if (saved.bakery !== undefined) return saved;
  const withoutBreadDebt = (amounts) => ({ ...amounts, bread: Math.max(0, amounts.bread) });
  const stock = withoutBreadDebt(saved.stock);
  const morning = withoutBreadDebt(saved.morning);
  const isNew = saved.day === 1;
  const bakery = { ...new Bakery().pack(), ownBakers: isNew ? 0 : saved.stock.people };
  return { ...saved, stock, morning, bakery };
}
