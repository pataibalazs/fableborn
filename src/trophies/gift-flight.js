// What somebody leaves for the shelf goes through the king's hand: it comes out of the hands of the guest, the king holds it up, and
// then it flies to the button of the trophy room. There a small star stays until he goes and looks. Nothing waits for it.
const GIFT_BOX = 28; // squares, as wide as a column of the gallery
const KING_HAND = { x: 57, y: 62 }; // squares of the stage: the hand that he lifts
const GIFT_TIMES = { appear: 380, rest: 200, toHand: 700, held: 1100, toShelf: 800 };
const GIFT_RAYS = 8;
const BELOW_THE_NEWS = 16; // so it does not fly behind the line at the top

class GiftFlight {
  constructor(goods, button) {
    this.goods = goods; // knows where something stands on the stage, see goods.js
    this.button = button;
  }

  // onShelf: what happens when it has arrived.
  async bring(gift, hands, onShelf) {
    if (!wantsLessMotion.matches) await this.fly(gift, hands);
    this.button.classList.add('has-news');
    onShelf();
  }

  seen() {
    this.button.classList.remove('has-news');
  }

  async fly(gift, hands) {
    const start = { x: hands.x, y: hands.y + CEILING_HEIGHT - 6 };
    const above = { x: start.x, y: start.y - 12 };
    const middle = { x: (above.x + KING_HAND.x) / 2, y: above.y - 18 };
    const element = this.createGift(gift);
    this.goods.root.append(element);
    const { appear, rest, toHand, held, toShelf } = GIFT_TIMES;
    await this.move(element, [[start, 0.2], [above, 1.1], [above, 1]], appear);
    await this.move(element, [[above, 1], [above, 1]], rest);
    await this.move(element, [[above, 1], [middle, 1], [KING_HAND, 1]], toHand);
    element.classList.add('is-held');
    sound.play('shimmer', { volume: 0.35 });
    await this.move(element, [[KING_HAND, 1], [KING_HAND, 1.35], [KING_HAND, 1.2], [KING_HAND, 1.2]], held);
    element.classList.remove('is-held');
    const shelf = this.goods.placeOf(this.button);
    const highest = { x: (KING_HAND.x + shelf.x) / 2, y: shelf.y + BELOW_THE_NEWS };
    await this.move(element, [[KING_HAND, 1.2], [highest, 1], [shelf, 0.35]], toShelf);
    element.remove();
  }

  createGift(gift) {
    const element = document.createElement('i');
    const layer = trophyLayer(gift, true);
    element.className = 'gift-in-hand';
    element.innerHTML = pictureOf(layer);
    for (let index = 0; index < GIFT_RAYS; index += 1) {
      const ray = document.createElement('b');
      ray.style.setProperty('--turn', `${index / GIFT_RAYS}turn`);
      element.prepend(ray);
    }
    return element;
  }

  // steps: [[{ x, y }, size]], the middle of the gift in squares of the stage
  move(element, steps, duration) {
    const frames = steps.map(([{ x, y }, size]) => {
      const left = x - GIFT_BOX / 2;
      const top = y - GIFT_BOX / 2;
      return { transform: `translate(calc(${left} * var(--p)), calc(${top} * var(--p))) scale(${size})` };
    });
    const animation = element.animate(frames, { duration, easing: 'ease-in-out', fill: 'forwards' });
    return animation.finished;
  }
}
