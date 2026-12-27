// Takes all pictures of the front page from the running game, and packs them small: hall.webp in English, hall-de.webp in German.
// After every change of the hall:
//   node tools/front/pictures.mjs            everything, from this folder
//   node tools/front/pictures.mjs evening    only some, by their names, in every language
// Write new widths and heights into front.html, tests/server/front.test.mjs tells when they do not fit.
//   GAME=/another/folder node tools/front/pictures.mjs    another copy of the game
// Needs Chrome and cwebp ("brew install webp").
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const OWN = fileURLToPath(new URL('../../', import.meta.url));
const GAME = resolve(process.env.GAME ?? OWN);
const TARGET = resolve(process.env.TARGET ?? join(OWN, 'front/pictures'));
const LANGUAGE_IDS = ['en', 'es', 'hu', 'de'];
const SCREEN = { width: 1456, height: 819 }; // seven dots for every square of the hall

const GROWN = {
  day: 23, stock: { gold: 340, bread: 74, wood: 118, people: 130, happiness: 55 },
  yeses: { button: 2, 'granny-purl': 2, 'orlando-archwright': 2, 'azura-of-the-woods': 2, 'linus-hum': 2, 'odo-bigpumpkin': 1, 'greta-goldenrind': 1, 'paloma-daub': 1, 'hopkin-barleybrew': 1, 'corin-woolley': 2, 'poppy-the-baker': 2, 'little-moo': 1, glint: 1 },
};
const ABOUT_THE_THIEF = 'Sir Honk caught a thief, Your Majesty! It was the postman. A medal is forty gold. Shall we?';
const WITH_GWEN = [{ id: 'gwen-goosegirl', visit: 1 }, { id: 'toby-tadpole' }, { id: 'professor-inky' }];
// The whole day is fixed, so every language shows the same evening, and it fits the words for readers in front.html.
const WHOLE_DAY = [
  { id: 'linus-hum', visit: 1 }, { id: 'chestnut', visit: 3 }, { id: 'the-dark-one' }, { id: 'chancellor-quillby', visit: 2 },
  { id: 'old-nemo' }, { id: 'queen-mimi-the-small' }, { id: 'dozy-dave' },
];
// Gwen does not come to the king any more, so the game has no translation of what she says.
const WORDS_OF_GWEN = {
  es: { 'Gwen Goosegirl': 'Gwen de los Gansos', [ABOUT_THE_THIEF]: '¡Sir Honk ha atrapado a un ladrón, Majestad! Era el cartero. Una medalla son cuarenta de oro. ¿Se la damos?' },
  hu: { 'Gwen Goosegirl': 'Libás Gwen', [ABOUT_THE_THIEF]: 'Sir Honk elkapott egy tolvajt, felség! A postás volt. Egy érem negyven arany. Adjunk?' },
  de: { 'Gwen Goosegirl': 'Gänse-Gwen', [ABOUT_THE_THIEF]: 'Sir Honk hat einen Dieb gefangen, Majestät! Es war der Postbote. Eine Medaille kostet vierzig Gold. Machen wir das?' },
};

// setup: calls of FrontMoments; cut: only this part of the screen, an element or [left, top, width, height]
const PICTURES = {
  hall: { setup: [['begin', GROWN], ['hall', WITH_GWEN]] },
  evening: { setup: [['begin', GROWN], ['hall', WHOLE_DAY], ['evening', [true, true, false]]] },
};

const { openBrowser, pause, startServer } = await import(pathToFileURL(join(GAME, 'tests/browser/browser.mjs')));
const helpers = readFileSync(new URL('moments.js', import.meta.url), 'utf8');
const work = mkdtempSync(join(tmpdir(), 'king-game-pictures-'));

function pack(name, data) {
  const rawPath = join(work, `${name}.png`);
  const path = join(TARGET, `${name}.webp`);
  writeFileSync(rawPath, data);
  execFileSync('cwebp', ['-quiet', '-lossless', '-z', '9', rawPath, '-o', path]);
  const { size } = statSync(path);
  console.log(`${name}: ${Math.round(size / 1024)} KB`);
}

// Loads the admin panel's kingdom, which a player never gets.
async function addHelpers(tab) {
  await tab.run(`new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'src/panel/kingdom.js';
    script.addEventListener('load', () => resolve(true));
    script.addEventListener('error', () => reject(new Error('src/panel/kingdom.js is missing')));
    document.body.append(script);
  })`);
  await tab.run(`${helpers}\n0;`);
}

// The part of the screen that belongs on the picture.
async function placeOf(tab, cut) {
  if (!cut) return { x: 0, y: 0, ...SCREEN, scale: 1 };
  if (Array.isArray(cut)) {
    const [x, y, width, height] = cut;
    return { x, y, width, height, scale: 1 };
  }
  const box = await tab.run(`(() => {
    const { left, top, width, height } = document.querySelector(${JSON.stringify(cut)}).getBoundingClientRect();
    return { left, top, width, height };
  })()`);
  const x = Math.ceil(box.left);
  const y = Math.ceil(box.top);
  const width = Math.floor(box.left + box.width) - x;
  const height = Math.floor(box.top + box.height) - y;
  return { x, y, width, height, scale: 1 };
}

async function take(browser, address, name, languageId) {
  const { setup, cut } = PICTURES[name];
  const before = `try { localStorage.setItem('king-game-language', '${languageId}'); } catch {}`; // an empty page has no storage
  const tab = await browser.newPage({ ...SCREEN, before });
  await tab.goTo(`${address}/index.html`);
  await tab.until('typeof game !== "undefined" && game.state');
  await addHelpers(tab);
  await tab.run(`FrontMoments.learn(${JSON.stringify(WORDS_OF_GWEN[languageId] ?? {})}); 0;`);
  for (const [method, value] of setup) {
    await tab.run(`FrontMoments.${method}(${JSON.stringify(value) ?? ''}); 0;`);
  }
  await pause(3200); // what is animated by the style sheet comes to its end
  await tab.run('document.activeElement?.blur()'); // no button looks chosen
  const clip = await placeOf(tab, cut);
  const { data } = await tab.send('Page.captureScreenshot', { format: 'png', clip });
  const picture = Buffer.from(data, 'base64');
  const fileName = languageId === 'en' ? name : `${name}-${languageId}`;
  pack(fileName, picture);
  const problems = tab.problems.filter((problem) => !problem.includes('404'));
  if (problems.length > 0) console.log(fileName, problems);
  await tab.close();
}

const wanted = process.argv.slice(2);
const names = wanted.length > 0 ? wanted : Object.keys(PICTURES);
const server = await startServer();
const browser = await openBrowser();
try {
  for (const name of names) {
    for (const languageId of LANGUAGE_IDS) await take(browser, server.address, name, languageId);
  }
} finally {
  await browser.close();
  server.close();
  rmSync(work, { recursive: true, force: true });
}
