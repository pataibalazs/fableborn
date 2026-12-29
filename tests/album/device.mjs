// One opened page of the game without its pictures: the book of faces and the save, over a storage that stays when the page is
// opened again.
import { loadGame } from '../load-game.mjs';

const SCRIPTS = ['src/album/members.js', 'src/album/records.js', 'src/album/seals.js', 'src/album.js', 'src/save.js', 'src/window-parts.js', 'src/account.js'];
export const SAVE_KEY = 'king-game-kingdom';
const STOCK = '{ gold: 50, bread: 40, wood: 20, people: 10 }';

export function memoryStorage(entries = {}) {
  const stored = new Map(Object.entries(entries));
  return {
    getItem: (key) => stored.get(key) ?? null,
    setItem: (key, value) => stored.set(key, String(value)),
    removeItem: (key) => stored.delete(key),
  };
}

// The part of main.js that saves, and a king who answers whoever the test sends to him.
const MAIN = `
  const audience = new Audience();
  const opened = kingdomSave.read();
  const kingdom = { day: opened?.day ?? 1, decisions: opened?.decisions ?? 0 };
  if (opened) unpackAudience(audience, opened);
  function saveKingdom() {
    const fleet = { ships: [], levels: { sails: 0, hold: 0, chest: 0 }, hasMaster: false, gold: 0, worms: 0, wormDay: 0 };
    kingdomSave.write({
      savedAt: clock.now, ...kingdom, stock: ${STOCK}, morning: ${STOCK}, ...packAudience(audience, []),
      fleet, paid: { kitchen: 0, forest: 0, inn: 0 }, known: [], shown: [],
    });
  }
  function meet(id, accepted = true, isStoryOver = false) {
    kingdom.decisions += 1;
    const seals = album.meet({ id, day: kingdom.day, accepted, isStoryOver });
    return JSON.stringify(seals.map((seal) => seal.id));
  }`;

export class Device {
  constructor({ storage = memoryStorage() } = {}) {
    this.storage = storage;
    this.clock = { now: 1000 };
    this.open();
    this.save();
  }

  // Opens the page, or opens it again.
  open() {
    this.isReloading = false;
    const location = { protocol: 'file:', reload: () => { this.isReloading = true; } };
    const world = { localStorage: this.storage, location, clock: this.clock };
    this.run = loadGame({ more: SCRIPTS, world });
    this.run(MAIN);
  }

  save() {
    this.clock.now += 1000;
    this.run('saveKingdom()');
  }

  meet(id, accepted = true, isStoryOver = false) {
    const earned = this.run(`meet(${JSON.stringify(id)}, ${accepted}, ${isStoryOver})`);
    return JSON.parse(earned);
  }

  get album() {
    return JSON.parse(this.run('JSON.stringify(album.pack())'));
  }

  get names() {
    return Object.keys(this.album.faces).sort();
  }

  get saved() {
    return JSON.parse(this.storage.getItem(SAVE_KEY));
  }

  // The button in the settings, see start-over.js.
  restart() {
    this.run('album.forgetEverybody()');
    this.startOver();
  }

  startOver() {
    this.run('kingdomSave.startOver()');
    this.open();
    this.save();
  }
}
