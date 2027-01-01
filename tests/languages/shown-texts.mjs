// Every sentence that a player can read today, in English: those of the guests who come, of the realm, the deals, the evening,
// the rooms, the windows and the pages. The tests of the languages look each of them up.
import { readFileSync } from 'node:fs';
import { gameFile, loadGame } from '../load-game.mjs';

const PAGES = ['index.html', 'front.html', 'characters.html', 'privacy.html', 'news.html', 'ideas.html', 'rules.html'];
const CODE_WITH_TEXTS = [
  'bubble', 'sound', 'day-view', 'piece-counter', 'mood-window', 'goods-window', 'conflict-window', 'hurry-hint', 'stock', 'summary', 'evening-guests', 'news-cards', 'places', 'place', 'window-parts',
  'lost-parts', 'gate', 'ranking', 'account', 'album/window', 'trophies/place', 'deals/place', 'deals/paper', 'late/quest-place', 'food/place', 'food/workshop', 'wood/place', 'rules-page', 'characters/deals', 'characters/evenings', 'characters/page', 'start-over', 'main', 'distant-court', 'ideas/server', 'ideas/words-form', 'ideas/nickname', 'ideas/post', 'ideas/page',
].map((name) => `src/${name}.js`);
const CODE_OF_PAGES = ['front/front.js'];
// What the server says when something does not work is shown on the page Tell the king.
const SERVER_WITH_TEXTS = ['ideas', 'http', 'visitor', 'serve'].map((name) => `lib/${name}.mjs`);
// Only somebody who does not use our page could get these. The name of a kingdom has its own words, see NAME_TROUBLES in gate.js.
const NEVER_SHOWN = [
  'The words are missing', 'The nickname must be a text', 'The number is missing', 'It must be true or false', 'There is no such page', 'This request came from another site',
  'The content type must be application/json', 'The request is not valid JSON', 'The request must be a JSON object', 'Please sign in first', // there the page has its own words
  'Another kingdom already has this name', 'You changed it less than a day ago',
];
const MORE_FILES = ['src/characters/about.js'];
// Always the same in every language: the name of the game, signs, and the guest who speaks Chinese.
const NEEDS_NO_WORDS = /^[^a-z]*$|^.$|^FableBorn$|^Fable$|^Born$/i;
const MOST_BROTHERS = 11; // of a knight, with himself; the last name is for all later ones
const SAMPLE = '7'; // in the place of a value

const run = loadGame({ last: 'src/ranking.js', without: ['src/day-plan.js', 'src/sound.js', 'src/save.js'], more: [...MORE_FILES, 'src/gate.js', 'src/distant-court.js'], before: 'var BACKGROUND = {};' });
const plain = (value) => JSON.parse(JSON.stringify(value ?? null));
const constant = (name) => plain(run(name));
const allTexts = (value) => {
  if (typeof value === 'string') return [value];
  return value && typeof value === 'object' ? Object.values(value).flatMap(allTexts) : [];
};

// ---- who comes to the king
const book = run('new GuestBook()');
const guests = [...book.guests.values()].filter(({ comesToCourt }) => comesToCourt);
const comes = (id) => guests.some((guest) => guest.id === id);
const ofThoseWhoCome = (table) => Object.entries(table).filter(([id]) => comes(id)).map(([, value]) => value);

// Every speech bubble is shown alone, so each has a translation of its own.
const bubblesOf = run('bubblesOf');

// A guest's visit keeps what he says with the names of the numbers in it.
const sentencesOf = (visit) => ({ ...visit, ...visit.said });

function textsOfVisit(visit) {
  const { words, bubbles, again, thanks, sorry, news, wisdom, sells, third, calm } = sentencesOf(visit);
  const inCalmTown = calm ? [...textsOfVisit(calm.said), ...calm.plan.luck.good.lines, ...calm.plan.luck.bad.lines] : [];
  return [...inCalmTown, ...bubblesOf({ words, bubbles }), again, thanks, sorry, wisdom, sells?.ask, sells?.inLargeTown?.ask, third?.label, third?.thanks, ...allTexts(plain(news))];
}

function textsOfGuests() {
  return guests.flatMap(({ name, visits: usual, brother, wordsAfterNo = [] }) => {
    const visits = brother ? [...usual, brother] : usual;
    const names = brother ? Array.from({ length: MOST_BROTHERS }, (_, count) => run('nameOfBrother')(name, count)) : [name];
    return [...names, ...visits.flatMap(textsOfVisit), ...wordsAfterNo.flatMap(textsOfVisit)];
  });
}

function textsOfTheEvening() {
  const lucks = ofThoseWhoCome(constant('LUCK')).flat().filter(Boolean);
  const luck = lucks.flatMap(({ good, bad, outcomes = [] }) => [good, bad, ...outcomes].flatMap((side) => side?.lines ?? []));
  const evenings = [...ofThoseWhoCome(constant('EVENING_EVENTS')), ...ofThoseWhoCome(constant('EVENINGS_AFTER_NO'))];
  const events = evenings.flatMap(({ title, titles = [], lines }) => [title, ...titles, ...lines]);
  const ill = ofThoseWhoCome(constant('ILLNESS')).flatMap(({ lines }) => lines);
  return [...luck, ...events, ...ill];
}

function textsOfDeals() {
  const missions = ofThoseWhoCome(constant('MISSIONS'));
  const titles = missions.map(({ title }) => title);
  const linesOf = constant('EVENING_LINES_OF_MISSIONS');
  const lines = ofThoseWhoCome(linesOf).flat();
  const envoys = constant('ENVOYS').flatMap(({ announced, visits }) => [announced, ...Object.values(visits).flatMap(textsOfVisit)]);
  const pictures = ofThoseWhoCome(constant('DEAL_PICTURES')).map(({ words }) => words);
  const stops = ofThoseWhoCome(constant('MISSION_WORDS')).flatMap(({ stop }) => textsOfVisit(stop));
  const cutOffs = Object.values(constant('POWER_WORDS')).flatMap(textsOfVisit);
  return [...titles, ...lines, ...envoys, ...pictures, ...stops, ...cutOffs, ...allTexts(constant('UNPAID_WORDS')), ...allTexts(constant('SAD_EVENING_WORDS'))];
}

// The riddles of the Dark One, the miner who comes for help, and what only the real beast says.
const RIDDLES = constant('RIDDLES');
const riddles = [...RIDDLES.first, RIDDLES.offer, ...RIDDLES.second];

function textsOfDilemmas() {
  const { guest, thanks, sorry } = constant('REAL_BEAST');
  const askedByTheBeast = constant(`TODAYS_CAST.get('${guest}').visits.map((visit) => asRealBeast(visit).said.words)`);
  const asked = riddles.flatMap(({ ask, answers }) => [ask, ...answers]);
  const { buried, closed, ...lines } = constant('RESCUE_WORDS');
  const visits = [...buried, closed].flatMap(textsOfVisit);
  return [thanks, sorry, ...askedByTheBeast, ...asked, ...visits, ...Object.values(lines)];
}

export function linesOfTheDiplomat() {
  const announced = constant('ENVOYS').map((envoy) => envoy.announced);
  const picture = constant('DEAL_PICTURES')['al-liance'].words;
  return { announced, picture };
}

// The traps and quests make their sentences while the game is played, so each of them has a table "words" with all of them. What is
// said before an answer stands there under the name "words", too.
const wordsOfStories = [...run('LATE_STORIES').values()].map(({ words }) => plain(words));

function lateBubblesIn(value) {
  if (!value || typeof value !== 'object') return [];
  const entries = Object.entries(value);
  return entries.flatMap(([key, inner]) => (key === 'words' ? allTexts(inner).flatMap((text) => [...bubblesOf({ words: text })]) : lateBubblesIn(inner)));
}

function textsOfLateStories() {
  const names = plain(run('[...LATE_VISITORS].map((id) => realmVisitorsById.get(id).name)'));
  const texts = wordsOfStories.flatMap(allTexts);
  const ideas = allTexts(constant('THIRD_WORDS')); // nobody sees them before they are picked, but they are ready
  const herald = run('HERALD.name');
  return [herald, ...names, ...texts.flatMap((text) => [...bubblesOf({ words: text })]), ...ideas];
}

// The conversations with some guests, see quests/talks.js.
function textsOfTalks() {
  const tables = plain(run('[BRIDE_TALK, MOUNTAIN_TALK]'));
  return tables.flatMap(allTexts);
}

// Only what is said before an answer.
export function shownBubbles() {
  const visitsOfGuests = guests.flatMap(({ visits, brother }) => (brother ? [...visits, brother] : [...visits])).map(sentencesOf);
  const wordsAfterNo = guests.flatMap(({ wordsAfterNo: said = [] }) => said);
  const calmVisits = visitsOfGuests.map(({ calm }) => calm?.said).filter(Boolean);
  const visitsOfTheRealm = constant('REALM_VISITORS').flatMap(({ visits, forcedVisits = [] }) => [...visits, ...forcedVisits]);
  const usual = [...visitsOfGuests, ...wordsAfterNo, ...calmVisits, ...visitsOfTheRealm].flatMap((visit) => (visit.again ? [...bubblesOf(visit), visit.again] : [...bubblesOf(visit)]));
  const { buried, closed } = constant('RESCUE_WORDS');
  const asks = riddles.map(({ ask }) => ask);
  return [...usual, ...asks, ...[...buried, closed].flatMap(bubblesOf), ...wordsOfStories.flatMap(lateBubblesIn)];
}

function textsOfTheRealm() {
  const visitors = constant('REALM_VISITORS').filter(({ id }) => !id.startsWith('stop-'));
  const visits = visitors.flatMap(({ name, visits: usual, forcedVisits = [] }) => [name, ...[...usual, ...forcedVisits].flatMap(textsOfVisit)]);
  const rowsOfEvening = run('[...ROWS_OF_REALM.values()]').map(({ name }) => name);
  return [...visits, ...rowsOfEvening, ...allTexts(constant('REALM_WORDS'))];
}

// ---- the rooms and windows
function textsOfRooms() {
  const titled = ['ROYAL_SEALS', 'TROPHY_GIFTS'].flatMap((name) => constant(name).flatMap(({ title, words }) => [title, words]));
  const about = Object.entries(constant('ABOUT_CHARACTERS')).map(([, text]) => text);
  const tables = ['MOOD_WORDS', 'RANKING_WORDS', 'START_OVER_WORDS', 'TROPHY_WORDS', 'GATE_WORDS', 'NAME_TROUBLES', 'MESSENGER_WORDS', 'OLD_KINGDOM_WORDS', 'PARROT_WORDS'].flatMap((name) => allTexts(constant(name)));
  const closedRankings = constant('CLOSED_RANKINGS').flatMap(({ label, about }) => [label, about]);
  tables.push(...closedRankings);
  const paperOfTribute = allTexts(constant('TRIBUTE_PAPER'));
  const ofWedding = [...allTexts(constant('WEDDING_PAPER')), constant('QUEEN_WHISPER')];
  const single = ['ARRIVALS_TITLE', 'LOGIN_FAILED', 'NAME_RULE', 'NO_ANSWER', 'NO_QUESTS', 'START_ANEW'].map(constant);
  const labels = ['STOCK_ITEMS', 'RANKINGS'].flatMap((name) => constant(name).map(({ label }) => label));
  const places = Object.values(constant('PLACES')).map(({ title }) => title);
  const groups = Object.values(constant('ALBUM_GROUPS')).map(({ title }) => title);
  return [...paperOfTribute, ...ofWedding, ...titled, ...about, ...tables, ...single, ...labels, ...places, ...groups, ...Object.values(constant('GOODS_OF_LETTERS'))];
}

// ---- written in the code: whatever stands between quotes and begins like a sentence or belongs to translated()
const LITERAL = /'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g;
const isSentence = (text) => /^[A-Z+×$].*[a-z]|^\S+ \S+.*[a-z]/.test(text);
const NO_TEXT = /[<>=#]|^\.[a-z]|^7?(?:px|s|ch|\.mp3)$|^\d+\.mp3$|(?:^| )is-7|place-7|^(?:answer|change|timing|outcome) |^[a-z]+(?:-[a-z]+)+|^[\w-]+(?: [\w-]*(?:-[\w-]*)+)+$|^[A-Z][a-z]+(?:[A-Z][a-z]+)+$|^(?:Arrow|Escape|Enter|Content-Type|POST|PUT)/;
const ONLY_FOR_ADMINS = /admin panel|Admin panel|^Hide|^Show|^Hidden|The admin/;

export function textsOfCode(address) {
  const code = readFileSync(gameFile(address), 'utf8').replace(/^\s*\/\/.*$|\s\/\/ .*$/gm, '');
  const literals = [...code.matchAll(LITERAL)].map(([, quoted, template]) => (quoted ?? template).replace(/\\'/g, "'"));
  const called = [...code.matchAll(/(?:translated\(|\btext: |\bOR = )'([^']+)'/g)].map(([, text]) => text);
  const written = literals.filter((text) => isSentence(text) && !ONLY_FOR_ADMINS.test(text));
  const filled = [...written, ...called].map((text) => text.replace(/\$\{[^{}]*\}/g, SAMPLE));
  return filled.filter((text) => !NO_TEXT.test(text) && !text.includes('${'));
}

const SERVER_ERROR = /(?:HttpError\(\d+, |: \[\d+, |\{ error: )(?:'([^']+)'|`([^`]+)`)/g;

export function textsOfServer(address) {
  const code = readFileSync(gameFile(address), 'utf8');
  const errors = [...code.matchAll(SERVER_ERROR)].map(([, quoted, template]) => quoted ?? template);
  const filled = errors.map((text) => text.replace(/\$\{[^{}]*\}/g, SAMPLE));
  return filled.filter((text) => !NEVER_SHOWN.includes(text));
}

// ---- written in the pages
const ENTITIES = { '&amp;': '&', '&quot;': '"', '&#39;': "'", '&nbsp;': '\u00a0' };
const readable = (html) => html.replace(/&\w+;|&#39;/g, (sign) => ENTITIES[sign] ?? sign).replace(/\s+/g, ' ').trim();

export function textsOfPage(address) {
  const html = readFileSync(gameFile(address), 'utf8').replace(/<!--.*?-->|<script.*?<\/script>|<style.*?<\/style>/gs, '');
  const texts = [...html.matchAll(/>([^<>]+)</g)].map(([, text]) => text);
  const attributes = [...html.matchAll(/\s(?:alt|aria-label|placeholder|title)="([^"]+)"/g)].map(([, text]) => text);
  return [...texts, ...attributes].map(readable);
}

function withoutValues(text) {
  return text.replace(/\{\w+\}/g, SAMPLE);
}

// { "where": [texts] }, every text once and with a number in the place of its values
export function shownTexts() {
  const places = {
    guests: textsOfGuests(), evening: textsOfTheEvening(), deals: textsOfDeals(), dilemmas: textsOfDilemmas(), realm: textsOfTheRealm(), late: textsOfLateStories(), talks: textsOfTalks(), rooms: textsOfRooms(),
    code: [...CODE_WITH_TEXTS, ...CODE_OF_PAGES].flatMap(textsOfCode), pages: PAGES.flatMap(textsOfPage), server: SERVER_WITH_TEXTS.flatMap(textsOfServer),
  };
  const seen = new Set();
  const entries = Object.entries(places).map(([place, texts]) => {
    const wanted = texts.filter((text) => text && !NEEDS_NO_WORDS.test(withoutValues(text)));
    const fresh = wanted.filter((text) => !seen.has(text) && seen.add(text));
    return [place, fresh];
  });
  return Object.fromEntries(entries);
}

export { SAMPLE, withoutValues };
