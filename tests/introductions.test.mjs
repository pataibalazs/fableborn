// The name of a guest stands above his bubble, and his picture shows the rest. So nobody says who he is, in no language.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gameFile, loadGame } from './load-game.mjs';

// What may stay, because the sentence would lose its sense without it.
const MAY_SAY_HIS_NAME = [
  ['Envoy of the Great Kingdom', 'The Great Kingdom'], // his land, not he himself
  ['Jonas and Little Ida', 'Ida wants to paint'], // the father speaks about his child
];
// An illness is a warning. The others claim to be somebody, and whether that is true is their story: the children in the costume of the
// beast, the barefoot prince, and the king of the ants.
const MAY_SAY_WHAT_HE_IS = ['I am a bit ill', 'ROAR! I am', 'I am your brother', 'Bend down, other king'];
// Usual words that are a part of somebody's name in one of the languages, like the cellar of Pankraz Keller.
const USUAL_WORDS = ['Solo', 'Csak', 'Der', 'Oma', 'Topf', 'Krabbe', 'Keller', 'Netz', 'Wasser', 'Laterne', 'Páros', 'Páratlan'];

const run = loadGame({ last: 'src/start-over.js', without: ['src/day-plan.js', 'src/sound.js', 'src/save.js'], before: 'var BACKGROUND = {};' });
const plain = (value) => JSON.parse(JSON.stringify(value ?? null));
const allTexts = (value) => (typeof value === 'string' ? [value] : Object.values(value ?? {}).flatMap(allTexts));
const bubblesOf = (words) => plain(run('bubblesOf')({ words }));

const guests = [...run('new GuestBook()').guests.values()].filter(({ comesToCourt }) => comesToCourt);
const nameOfGuest = new Map(guests.map(({ id, name }) => [id, name]));

function saidOnVisits({ name, visits, forcedVisits = [], brother }) {
  const all = [...visits, ...forcedVisits, ...(brother ? [brother] : [])];
  return all.flatMap((visit) => {
    const { words, again, thanks, sorry, wisdom, sells, third } = plain(visit);
    const texts = [...allTexts(plain(run('bubblesOf')(visit))), again, thanks, sorry, wisdom, sells?.ask, sells?.inLargeTown?.ask, third?.thanks];
    return words === '' ? [] : texts.filter(Boolean).map((text) => ({ name, text }));
  });
}

// The tables of the traps and quests: whatever stands under "words", "thanks" and "sorry" is said by the last "name" above it, and in
// a strike by the guest whose id is the key.
const SAID = ['words', 'thanks', 'sorry'];

function saidInStory(table, name) {
  if (!table || typeof table !== 'object') return [];
  const speaker = typeof table.name === 'string' ? table.name : name;
  return Object.entries(table).flatMap(([key, value]) => {
    if (!SAID.includes(key)) return saidInStory(value, nameOfGuest.get(key) ?? speaker);
    const bubbles = allTexts(value).flatMap(bubblesOf);
    return bubbles.map((text) => ({ name: speaker, text }));
  });
}

const visitors = plain(run('REALM_VISITORS').map(({ name, visits, forcedVisits }) => ({ name, visits, forcedVisits })));
const stories = [...run('LATE_STORIES').values()].flatMap(({ words }) => saidInStory(plain(words), ''));
const everything = [...guests, ...visitors].flatMap(saidOnVisits).concat(stories);

function wordsOfLanguage(id) {
  if (id === 'en') return {};
  const code = readFileSync(gameFile(`src/languages/${id}.js`), 'utf8');
  let learnt = {};
  const learnLanguage = ({ words }) => { learnt = words; };
  new Function('learnLanguage', code)(learnLanguage);
  return learnt;
}

// "Sir Bastian Steele" is found as "Bastian" and as "Steele". Small words and titles are not a name.
const NO_NAME = /^(?:Sir|Lord|Lady|Queen|King|Doctor|Captain|Baron|Old|Big|The|Envoy|Of)$/i;

function partsOfName(name) {
  const parts = name.match(/\p{Lu}[\p{L}'-]*/gu) ?? [];
  return parts.filter((part) => part.length > 2 && !NO_NAME.test(part) && !USUAL_WORDS.includes(part));
}

const isAllowed = ({ name, text }) => MAY_SAY_HIS_NAME.some(([who, start]) => who === name && text.includes(start));

for (const id of ['en', 'es', 'hu', 'de']) {
  test(`nobody says his own name: ${id}`, () => {
    const translations = wordsOfLanguage(id);
    const shown = (text) => translations[text] ?? text;
    assert.ok(everything.length > 900, String(everything.length));
    const wrong = everything.filter(({ name, text }) => {
      const spoken = shown(text).match(/[\p{L}'-]+/gu) ?? [];
      return partsOfName(shown(name)).some((part) => spoken.includes(part));
    });
    const notAllowed = wrong.filter((said) => !isAllowed(said)).map(({ name, text }) => `${name}: ${shown(text)}`);
    assert.deepEqual(notAllowed, []);
  });
}

test('nobody begins with what he is, his picture shows it', () => {
  const INTRODUCTION = /^(?:[^.!?]*[.!?] )?(?:I am|We are|I'm) (?:a|an|the|your) |\bmy name is\b/i;
  const beginnings = everything.map(({ text }) => text).filter((text) => INTRODUCTION.test(text));
  const notAllowed = beginnings.filter((text) => !MAY_SAY_WHAT_HE_IS.some((start) => text.startsWith(start)));
  assert.deepEqual([...new Set(notAllowed)], []);
});
