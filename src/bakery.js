// The bakery of the town, see the room in food/place.js. What the king bakes is ready at once, one gold for a loaf, and the ovens make
// only so many loaves a day. More ovens, workers and shelves make more of them, and new people only come as long as the bakery can feed
// everybody. Nothing here needs the page, so the server counts with this file as well.
const BAKERY_RULES = {
  firstLoaves: 20, // a day, with the one oven that is there from the beginning
  loafPrice: 1,
  villageOf: 20, // so few people always find a loaf
  hunger: [5, 10, 15], // the happiness that every hungry evening costs, more and more
  few: { share: 0.1, costs: 1 }, // when hardly anybody goes to bed hungry, it costs only this, and it is no hungry evening
};
// What can be bought, one after the other: how many loaves more a day, and for how much gold and wood.
const BAKERY_PARTS = {
  oven: [{ loaves: 40, gold: 250, wood: 50 }, { loaves: 80, gold: 750, wood: 150 }, { loaves: 150, gold: 1350, wood: 350 }, { loaves: 250, gold: 1850, wood: 450 }, { loaves: 360, gold: 2150, wood: 550 }, { loaves: 460, gold: 2350, wood: 650 }],
  worker: [{ loaves: 10, gold: 60, wood: 20 }, { loaves: 20, gold: 160, wood: 40 }, { loaves: 50, gold: 480, wood: 120 }, { loaves: 100, gold: 1050, wood: 250 }, { loaves: 150, gold: 1450, wood: 350 }, { loaves: 200, gold: 1750, wood: 450 }],
  shelf: [{ loaves: 5, gold: 30, wood: 10 }, { loaves: 10, gold: 80, wood: 20 }, { loaves: 25, gold: 250, wood: 50 }, { loaves: 50, gold: 580, wood: 120 }, { loaves: 75, gold: 820, wood: 180 }, { loaves: 100, gold: 1060, wood: 240 }],
};

class Bakery {
  constructor() {
    this.isOpen = false; // until the baker has come and the king has said yes, see quests/founders.js
    this.bought = { oven: 0, worker: 0, shelf: 0 };
    this.bakedToday = 0;
    this.isAutomatic = true; // in the evening the baker makes what is still missing
    this.ownBakers = 0; // people of a kingdom from before the bakery: they need no bread from the king until it opens
    this.hungryEvenings = 0; // a good supper takes one of them away
    this.isHungry = false; // whether more than a few got nothing on the last evening
    this.areFewHungry = false; // whether it was only a few
    this.isFull = false; // whether somebody stayed away on it because the bakery could not feed him
    this.fullEvenings = 0; // how often that has happened since the last purchase
  }

  // The baker has got his yes. In a town that is larger than a new one he opens a bakery that can feed everybody in it.
  open(people) {
    this.isOpen = true;
    if (this.ownBakers === 0) return;
    this.ownBakers = 0;
    while (this.mostPeople < people && this.canGrow) this.addPart(this.cheapestPart);
  }

  get cheapestPart() {
    const parts = Object.keys(BAKERY_PARTS).filter((part) => this.canGetBetter(part));
    const priceOf = (part) => this.nextOf(part).gold;
    return parts.reduce((cheapest, part) => (priceOf(part) < priceOf(cheapest) ? part : cheapest));
  }

  // How many loaves a day.
  get mostLoaves() {
    if (!this.isOpen) return 0;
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
    const { hunger, few } = BAKERY_RULES;
    if (this.areFewHungry) return few.costs;
    if (!this.isHungry) return 0;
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
  // "breadToCome" and "goldToCome" are what guests and deals still bring.
  // "alsoBaked" is what the king would still bake before.
  planFor(amounts, breadToCome = 0, goldToCome = 0, alsoBaked = 0) {
    const loaves = this.loavesFor(amounts);
    const there = amounts.bread + breadToCome;
    const baked = this.loavesByHimself(amounts, { loaves, there, goldToCome, alsoBaked });
    const isFed = there + baked >= loaves;
    const wanting = arrivalsFor(amounts);
    const places = isFed ? this.placesFor(amounts) : 0;
    const arriving = Math.min(wanting, places);
    return { loaves, baked, isFed, wanting, arriving };
  }

  // He is paid from the purse, the tax of the evening and the gold of the deals. Nobody bakes for debts. The deals pay after him, and
  // until then he can only lend what a king can owe.
  loavesByHimself(amounts, { loaves, there, goldToCome, alsoBaked }) {
    const missing = Math.max(0, loaves - there);
    if (!this.isAutomatic || missing === 0) return 0;
    const beforeDeals = amounts.gold + taxOf(amounts);
    const afterDeals = beforeDeals + goldToCome;
    const mostToLend = beforeDeals - STOCK_LIMITS.gold;
    const purse = Math.max(0, Math.min(afterDeals, mostToLend));
    const payable = Math.floor(purse / BAKERY_RULES.loafPrice);
    const left = Math.max(0, this.loavesLeftToday - alsoBaked);
    return Math.min(missing, left, payable);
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
  endDay({ loaves, wanting, arriving }, missing) {
    const mostForFew = loaves * BAKERY_RULES.few.share;
    this.bakedToday = 0;
    this.areFewHungry = missing > 0 && missing <= mostForFew;
    this.isHungry = missing > mostForFew;
    this.isFull = missing === 0 && arriving < wanting;
    if (this.isFull) this.fullEvenings += 1;
    if (this.areFewHungry) return; // neither a hungry evening nor a good one
    const change = this.isHungry ? 1 : -1;
    this.hungryEvenings = Math.max(0, this.hungryEvenings + change);
  }

  // Whether the king has to hear in the evening that people have turned back: once, and again only after a purchase that was not enough.
  // Without anything left to buy there is nothing to tell.
  get isFullNews() {
    if (!this.isOpen) return this.isFull;
    return this.isFull && this.canGrow && this.fullEvenings === 1;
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

  // Whether there is anything left to buy.
  get canGrow() {
    const parts = Object.keys(BAKERY_PARTS);
    return parts.some((part) => this.canGetBetter(part));
  }

  // Also as a present of a friend, see quests/envoys.js.
  addPart(part) {
    this.bought = { ...this.bought, [part]: this.bought[part] + 1 };
    this.isFull = false;
    this.fullEvenings = 0;
  }

  // ---- saving
  pack() {
    const { isOpen, bought, bakedToday, isAutomatic, ownBakers, hungryEvenings, isHungry, areFewHungry, isFull, fullEvenings } = this;
    return { isOpen, bought: { ...bought }, bakedToday, isAutomatic, ownBakers, hungryEvenings, isHungry, areFewHungry, isFull, fullEvenings };
  }

  unpack(saved = {}) {
    Object.assign(this, saved);
  }
}

// Where the bakery is open, everybody eats from it: one that did not yet feed the older part of the town grows at once.
function withBreadForAll(saved) {
  const { bakery, stock } = saved;
  const isForAll = !bakery.isOpen || bakery.ownBakers === 0;
  if (isForAll) return saved;
  const grown = new Bakery();
  grown.unpack(bakery);
  grown.open(stock.people);
  return { ...saved, bakery: grown.pack() };
}

// A kingdom from before the bakery: nobody there needs bread from the king until the baker comes, and nobody owes bread any more.
function withBakery(saved) {
  if (saved.bakery !== undefined) return saved;
  const withoutBreadDebt = (amounts) => ({ ...amounts, bread: Math.max(0, amounts.bread) });
  const stock = withoutBreadDebt(saved.stock);
  const morning = withoutBreadDebt(saved.morning);
  const isNew = saved.day === 1;
  const bakery = { ...new Bakery().pack(), ownBakers: isNew ? 0 : saved.stock.people };
  return { ...saved, stock, morning, bakery };
}
