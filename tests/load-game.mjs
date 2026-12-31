// Runs the game's own scripts in Node, without a page: everything index.html loads up to one file.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
export const ROOT = join(here, '..');

export const gameFile = (address) => join(ROOT, address);

export function gameScripts(last) {
  const page = readFileSync(join(ROOT, 'index.html'), 'utf8');
  const tags = [...page.matchAll(/<script src="([^"]+)"/g)];
  const all = tags.map(([, address]) => address);
  const end = all.indexOf(last) + 1;
  return all.slice(0, end);
}

const NEEDS_A_PAGE = 'src/languages/page.js';

// Nothing is drawn here, so a canvas only has to be there.
const matchMedia = () => ({ matches: false, addEventListener() {} });
const nothing = new Proxy(() => nothing, { get: () => nothing, set: () => true });
const document = { createElement: () => nothing, addEventListener() {} };
const navigator = { languages: ['en-US'] };
const location = { pathname: '/play', search: '', hash: '' };
const EMPTY_WORLD = { console, setTimeout, clearTimeout, AbortController, window: { matchMedia }, matchMedia, document, navigator, location };

// Most tests are about a town that has its lumber yard and its bakery already, so nobody has to come and open them. For "after" below.
export const WITH_BOTH_PLACES = {
  'src/yard.js': 'Yard = class extends Yard { constructor() { super(); this.isOpen = true; } };',
  'src/bakery.js': 'Bakery = class extends Bakery { constructor() { super(); this.isOpen = true; } };',
};

// Returns a function that evaluates a piece of code among the game's constants.
// "world" has the few things of a browser that a test wants to play with, "before" is code that runs first,
// "after" has code that runs after a file, and "replace" (a Map) has another code for some files.
export function loadGame({ last = 'src/audience.js', without = [], more = [], world = {}, before = '', after = {}, replace = new Map() } = {}) {
  const context = vm.createContext({ ...EMPTY_WORLD, ...world });
  vm.runInContext(before, context);
  const wanted = gameScripts(last).filter((address) => address !== NEEDS_A_PAGE && !without.includes(address));
  [...wanted, ...more].forEach((address) => {
    const code = replace.get(address) ?? readFileSync(gameFile(address), 'utf8');
    vm.runInContext(code, context, { filename: address });
    if (after[address]) vm.runInContext(after[address], context);
  });
  return (code) => vm.runInContext(code, context);
}
