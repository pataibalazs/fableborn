// The rules of the game on the server: the same files that the page loads, in the same order, in a namespace of their own. They are
// read once and kept while the function is warm. A kingdom is opened in it, asked one thing and packed again, all in one go, so two
// requests never meet in here.
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ROOT = new URL('../../', import.meta.url);
const LAST_SCRIPT = 'src/save.js';
const NOT_NEEDED = ['src/lost-parts.js', 'src/languages/page.js', 'src/day-plan.js', 'src/sound.js'];
const ALSO_NEEDED = ['src/stock.js', 'src/old-places.js', 'src/lasting/keepsakes.js', 'src/panel/kingdom.js'];
const ON_SERVER = ['lib/kingdom/server-kingdom.js', 'lib/kingdom/panel-on-server.js'];

const read = (address) => readFileSync(new URL(address, ROOT), 'utf8');

function rulesOfGame() {
  const page = read('index.html');
  const tags = [...page.matchAll(/<script src="([^"]+)"/g)];
  const all = tags.map(([, address]) => address);
  const end = all.indexOf(LAST_SCRIPT) + 1;
  if (end === 0) throw new Error(`${LAST_SCRIPT} is not in index.html`);
  const wanted = all.slice(0, end).filter((address) => !NOT_NEEDED.includes(address));
  return [...wanted, ...ALSO_NEEDED];
}

// Nothing is drawn here. Some files make a canvas or look at the page while they load, so these only have to be there.
const nothing = new Proxy(() => nothing, { get: () => nothing, set: () => true });
const matchMedia = () => ({ matches: false, addEventListener() {} });
const PAGE = {
  console, matchMedia, window: { matchMedia }, document: { createElement: () => nothing, addEventListener() {} }, navigator: { languages: ['en-US'] }, location: { pathname: '/play', search: '', hash: '' },
};

// Instead of day-plan.js: "plan" is what the database says about today, and only while a new day begins.
const BEFORE_RULES = `
  Math.random = () => chance.next();
  const localDate = () => plan.date;
  const dayPlan = { guestsOn: (date) => (date === plan.date ? plan.guests : null), isExpecting: () => false };`;

// Chance that only the server can know: the seed never leaves it. The same part of the same moment always has the same luck, so
// nobody can ask again until the dice fall as he likes.
export function chanceOf(seed, moment, part) {
  const digestOf = (block) => createHmac('sha256', seed).update(`${moment}:${part}:${block}`).digest();
  const bytesPerNumber = 6;
  let block = 0;
  let bytes = Buffer.alloc(0);
  return () => {
    if (bytes.length < bytesPerNumber) {
      bytes = digestOf(block);
      block += 1;
    }
    const number = bytes.readUIntBE(0, bytesPerNumber);
    bytes = bytes.subarray(bytesPerNumber);
    return number / 2 ** 48;
  };
}

const NO_PLAN = { date: '', guests: null };

export function loadRules() {
  const chance = { next: Math.random }; // while the files load, nothing of it is kept
  const plan = { ...NO_PLAN };
  const context = vm.createContext({ ...PAGE, chance, plan });
  const run = (code, filename) => vm.runInContext(code, context, { filename });
  run(BEFORE_RULES, 'before-rules.js');
  rulesOfGame().forEach((address) => run(read(address), address));
  ON_SERVER.forEach((address) => run(read(address), address));
  const { ServerKingdom, ServerPanel, RefusedAction } = run('({ ServerKingdom, ServerPanel, RefusedAction })');

  // Every value that leaves has been text, so nothing of the kingdom is still tied to it.
  const copyOf = (value) => JSON.parse(JSON.stringify(value ?? null));

  function resultOf(kingdom, now) {
    kingdom.savedAt = now;
    const state = copyOf(kingdom.pack());
    const view = copyOf(kingdom.view());
    return { state, view, reply: copyOf(kingdom.reply) };
  }

  const chanceFor = (seed, turn) => (part, moment = turn) => { chance.next = chanceOf(seed, moment, part); };

  // turn: the number that the kingdom has now. today: { date, guests }, what is planned for today's date. now: in milliseconds.
  // Each of these returns { state, view, reply }.
  return {
    run,
    RefusedAction,

    begin({ seed, today, now }) {
      Object.assign(plan, NO_PLAN, today);
      const kingdom = new ServerKingdom(null, chanceFor(seed, 0));
      return resultOf(kingdom, now);
    },

    // A kingdom that the first game has saved. Null when it cannot be one.
    takeOver({ saved, seed, now }) {
      Object.assign(plan, NO_PLAN);
      const kingdom = ServerKingdom.fromFirstGame(saved, chanceFor(seed, 0));
      return kingdom && resultOf(kingdom, now);
    },

    // Only looks. "isWelcoming": the guests of today's date can come now, with the action "welcome".
    look({ state, seed, turn, today, now }) {
      Object.assign(plan, NO_PLAN);
      const kingdom = new ServerKingdom(state, chanceFor(seed, turn));
      Object.assign(plan, today);
      const { isWelcoming } = kingdom;
      return { ...resultOf(kingdom, now), isWelcoming };
    },

    // Does one thing. Throws a RefusedAction when it is not possible.
    play({ state, seed, turn, action, today, now }) {
      Object.assign(plan, NO_PLAN);
      const kingdom = new ServerKingdom(state, chanceFor(seed, turn));
      Object.assign(plan, today);
      kingdom.act(action);
      return resultOf(kingdom, now);
    },

    // The admin panel, see panel-on-server.js. Its view is another one than that of the game. Without commands it only looks.
    changeWithPanel({ state, seed, turn, commands }) {
      Object.assign(plan, NO_PLAN);
      const kingdom = new ServerKingdom(state, chanceFor(seed, turn));
      const panel = new ServerPanel(kingdom);
      if (commands.length > 0) panel.run(commands);
      const view = copyOf(panel.view());
      return { state: copyOf(kingdom.pack()), view };
    },
  };
}
