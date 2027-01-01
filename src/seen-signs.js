// What the king has seen already in a room, so the sign on its button at the foot of the hall tells him nothing twice. It is kept on this
// device. A new kingdom begins with nothing seen.
const SEEN_KEY = 'king-game-seen';

class SeenSigns {
  constructor(place, isNewKingdom) {
    this.key = `${SEEN_KEY}-${place}`;
    const known = isNewKingdom ? [] : this.read();
    this.signs = new Set(known);
  }

  read() {
    try {
      const known = JSON.parse(localStorage.getItem(this.key));
      return Array.isArray(known) ? known : [];
    } catch {
      return [];
    }
  }

  save() {
    try {
      const text = JSON.stringify([...this.signs]);
      localStorage.setItem(this.key, text);
    } catch {
      // without storage they are known until the page is closed
    }
  }

  unseenOf(signs) {
    return signs.filter((sign) => !this.signs.has(sign));
  }

  note(signs) {
    const unseen = this.unseenOf(signs);
    if (unseen.length === 0) return;
    unseen.forEach((sign) => this.signs.add(sign));
    this.save();
  }

  // What is over can begin again one day, and then it is new.
  keepOnly(signs) {
    const over = [...this.signs].filter((sign) => !signs.includes(sign));
    if (over.length === 0) return;
    over.forEach((sign) => this.signs.delete(sign));
    this.save();
  }
}
