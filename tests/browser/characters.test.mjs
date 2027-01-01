// The page that shows who comes to the king: exactly those of the game, each with a picture, and nothing to change.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { CHROME, openBrowser, startServer } from './browser.mjs';

const skip = CHROME ? false : 'Chrome is not here';
let server;
let browser;

before(async () => {
  if (skip) return;
  server = await startServer();
  browser = await openBrowser();
});

after(async () => {
  await browser?.close();
  server?.close();
});

test('everybody of the game is there with a picture and words, and nothing can be changed', { skip }, async () => {
  const tab = await browser.newPage({ width: 1280, height: 800 });
  await tab.goTo(`${server.address}/characters`);
  await tab.until("document.querySelectorAll('#characters .character').length > 0");
  const shown = await tab.run("[...document.querySelectorAll('#characters h3')].map((title) => title.textContent)");
  const guests = await tab.run('[...new GuestBook().guests.values()].filter(({ comesToCourt }) => comesToCourt).map(({ name }) => name)');
  const announced = await tab.run('[...COMING_SOON].map((id) => TODAYS_CAST.get(id).name)');
  assert.ok(announced.includes('Rick'));
  assert.equal(guests.length + announced.length, 56);
  assert.deepEqual([...shown].sort(), [...guests, 'Bill Overdue', 'The Angry Villagers', ...announced].sort());
  const soon = await tab.run("[...document.querySelectorAll('[data-kinds=\"soon\"]')].map((card) => [card.querySelector('h3').textContent, card.querySelectorAll('ol').length])");
  assert.deepEqual(soon, announced.map((name) => [name, 0])); // they are only announced
  const closed = await tab.run("[...document.querySelectorAll('#characters .character')].map((card) => card.innerText.split(/\\s+/).length)");
  closed.forEach((count) => assert.ok(count <= 14, `${count} words on a closed card`));
  const words = await tab.run("[...document.querySelectorAll('#characters .about, #characters li li p:not(.effect)')].map((quote) => quote.textContent)");
  words.forEach((text) => assert.match(text, /^[^{}]{8,}$/)); // the Dark One says little
  const everything = words.join('\n');
  const withNumbers = await tab.run('[...TODAYS_CAST.values()].filter(({ id }) => !COMING_SOON.has(id)).flatMap(({ visits }) => visits.map((visit) => requestWithNumbers(visit, EXAMPLE_KINGDOM)))'); // those of a usual village
  const usual = withNumbers.filter(({ takesAll }) => !takesAll);
  const riddles = await tab.run('[RIDDLES.first[0], RIDDLES.second[0]].map(({ ask }) => ask)');
  const later = [...usual.map(({ sells }) => sells?.ask).filter(Boolean), ...riddles];
  assert.equal(later.length, 7 + riddles.length);
  const withoutSigns = (text) => text.replaceAll(/[*_]/g, ''); // the signs are never shown, see RED_SIGN and ITALIC_SIGN in language.js
  const said = usual.flatMap(({ words: asked, thanks, sorry, wisdom = '' }) => [asked, thanks, sorry, wisdom]);
  const readable = [...later, ...said].map(withoutSigns);
  readable.forEach((text) => assert.ok(everything.includes(text), text));
  assert.ok(!everything.includes('*'));
  assert.equal(await tab.run("document.querySelectorAll('#characters .picture canvas').length"), shown.length + 16); // Big Gourdon has seven harvests, Isabella Rose is also a queen, and Al Liance comes alone or with one of nine people
  assert.equal(await tab.run("document.querySelectorAll('input, textarea, select').length"), 0); // the only buttons narrow the list
  assert.deepEqual(tab.problems, []);
  await tab.close();
});

test('it shows what a yes and a no change, as the game counts it', { skip }, async () => {
  const tab = await browser.newPage({ width: 1280, height: 800 });
  await tab.goTo(`${server.address}/characters`);
  await tab.until("document.querySelectorAll('#characters .character').length > 0");
  const effectsOf = (name) => tab.run(`(() => {
    const cards = [...document.querySelectorAll('.character')];
    const card = cards.find((item) => item.querySelector('h3').textContent === '${name}');
    return [...card.querySelectorAll('.effect')].map((line) => line.textContent);
  })()`);
  const [coco] = await effectsOf('Coco Splatt');
  assert.match(coco, /−25 gold/); // in a usual village
  const turbo = await effectsOf('Granny Turbo');
  assert.match(turbo.at(-2), /\+400 gold/);
  const angry = await effectsOf('The Angry Villagers');
  assert.match(angry[0], /−\d+ gold.*\+\d+ happiness/);
  assert.match(angry[1], /−\d+ happiness/);
  const badgesOf = (name) => tab.run(`[...[...document.querySelectorAll('.character')].find((item) => item.querySelector('h3').textContent === '${name}').querySelectorAll('.badge')].map((badge) => badge.textContent)`);
  assert.deepEqual(await badgesOf('Coco Splatt'), ['At once']);
  assert.deepEqual(await badgesOf('Granny Turbo'), ['In the evening', 'With luck']);
  assert.deepEqual(await badgesOf('Fungilina'), ['Magic', 'With luck']);
  const about = await tab.run('Object.entries(ABOUT_CHARACTERS)');
  assert.equal(about.length, 58);
  about.forEach(([id, text]) => assert.ok(text.split(/[.?!](?: |$)/).filter(Boolean).length <= 2, `${id}: ${text}`));
  const everything = await tab.run("[...document.querySelectorAll('.effect')].map((line) => line.textContent)");
  everything.forEach((text) => assert.doesNotMatch(text, /NaN|undefined|null|\{/));
  await tab.close();
});

test('the second page has every deal, with its evening picture and its numbers', { skip }, async () => {
  const tab = await browser.newPage({ width: 1280, height: 800 });
  await tab.goTo(`${server.address}/characters`);
  await tab.until("document.querySelectorAll('.deal').length > 0");
  const openOnes = () => tab.run("['characters', 'deals-page'].filter((id) => !document.getElementById(id).hidden)");
  assert.deepEqual(await openOnes(), ['characters']);
  await tab.click(".pages a[href='#deals']");
  await tab.until("!document.getElementById('deals-page').hidden");
  assert.deepEqual(await openOnes(), ['deals-page']);
  const titles = await tab.run("[...document.querySelectorAll('.deal h3')].map((title) => title.textContent)");
  const missions = await tab.run('Object.entries(MISSIONS).filter(([id]) => !COMING_SOON.has(id) && !LATE_VISITORS.has(id)).map(([, { title }]) => title)');
  assert.deepEqual([...titles].sort(), [...missions].sort());
  assert.equal(await tab.run("Number(document.querySelector('.pages a[href=\"#deals\"] b').textContent)"), missions.length);
  assert.deepEqual(titles.slice(0, 2), ['Sauna', 'Town bath']); // the newest ones
  await tab.run("document.querySelectorAll('.deal details').forEach((details) => { details.open = true; }); 0");
  const pictures = await tab.run("[...document.querySelectorAll('#deals-page .deal-picture')].map((canvas) => canvas.toDataURL())");
  assert.equal(new Set(pictures).size, missions.length); // one for each
  const isFilled = await tab.run("[...document.querySelectorAll('.deal')].every((deal) => Math.abs(deal.clientWidth - deal.querySelector('.deal-picture').clientWidth) <= 1)");
  assert.equal(isFilled, true, 'a picture is as wide as its column');
  const texts = await tab.run("[...document.querySelectorAll('.deal')].map((deal) => deal.innerText)");
  texts.forEach((text) => {
    assert.match(text, /(?:every evening|now and then)[^]*Ended by the king[^]*Signed again/i);
    assert.ok(text.split(/\s+/).length <= 50, `few words: ${text}`);
    assert.doesNotMatch(text, /for good|A bad/);
    assert.doesNotMatch(text, /NaN|undefined|null|\{|\d+ evenings/); // no deal has a last evening here
  });
  const data = texts.find((text) => text.includes('Data center'));
  assert.match(data, /At once[^]*\+100[^]*−40[^]*Every evening[^]*\+25[^]*−3/);
  assert.deepEqual(tab.problems, []);
  await tab.close();
});

test('the number of everybody stands at the top, and the list can be narrowed to one kind', { skip }, async () => {
  const tab = await browser.newPage({ width: 1280, height: 800 });
  await tab.goTo(`${server.address}/characters`);
  await tab.until("document.querySelectorAll('.deal').length > 0");
  const RANDOM = ['Granny Turbo', 'Brock Chain', 'Midnight Mittens', 'Captain Forgetbeard', 'Sir Osbert Rustwick', 'Sir Pip of the Pot', 'Adam Wondra', 'Nanette Slick', 'Fungilina', 'Goldie the Wish Fish', 'Kingsley Knockoff',
    'Chestnut', 'Doctor Pricey', 'Glitchy Glenn', 'Linus Hum', 'Old Nemo', 'Sir Bastian Steele', 'Timber Tom'];
  const comingCount = await tab.run('[...new GuestBook().guests.values()].filter(({ comesToCourt }) => comesToCourt).length');
  assert.equal(await tab.run("Number(document.querySelector('.pages a[href=\"#characters\"] b').textContent)"), comingCount + 2); // with the two of the realm
  const shown = () => tab.run("[...document.querySelectorAll('.character:not([hidden]) h3')].map((title) => title.textContent)");
  const everybody = await shown();
  assert.deepEqual(everybody.slice(0, 2), ['Sven Sweatson', 'Baron Bubbles']); // the newest ones
  const buttons = await tab.run("[...document.querySelectorAll('.filter button')].map((button) => [button.textContent, button.getAttribute('aria-pressed')])");
  assert.deepEqual(buttons.map(([text]) => text.replace(/ \d+$/, '')), ['Everybody', 'At once', 'In the evening', 'Every evening', 'Magic', 'With luck']);
  assert.deepEqual(buttons.map(([, isPressed]) => isPressed), ['true', 'false', 'false', 'false', 'false', 'false']);
  for (const [index, [text]] of buttons.entries()) {
    await tab.run(`document.querySelectorAll('.filter button')[${index}].click()`);
    const count = index === 0 ? everybody.length : Number(text.match(/\d+$/)[0]);
    assert.equal((await shown()).length, count, text);
    const emptyHeadings = await tab.run("[...document.querySelectorAll('#characters section:not([hidden])')].filter((section) => !section.querySelector('.character:not([hidden])')).length");
    assert.equal(emptyHeadings, 0, text);
  }
  assert.deepEqual((await shown()).sort(), [...RANDOM].sort());
  assert.deepEqual(tab.problems, []);
  await tab.close();
});

test('an open card stays in its place, and its words are short and take the whole width below the row', { skip }, async () => {
  const tab = await browser.newPage({ width: 1280, height: 800 });
  await tab.goTo(`${server.address}/characters`);
  await tab.until("document.querySelectorAll('#characters .character').length > 0");
  const placeOf = (index) => tab.run(`(() => {
    const card = document.querySelectorAll('.character')[${index}];
    const { left } = card.getBoundingClientRect();
    return { left, top: card.offsetTop };
  })()`);
  const press = (index, part) => tab.run(`document.querySelectorAll('.character')[${index}].querySelector('${part}').click()`);
  const openOnes = () => tab.run("[...document.querySelectorAll('.character')].flatMap((card, index) => (card.querySelector('details').open ? [index] : []))");
  const placeBefore = await placeOf(2);
  await press(2, 'summary');
  assert.deepEqual(await openOnes(), [2]);
  assert.deepEqual(await placeOf(2), placeBefore);
  const sides = await tab.run(`(() => {
    const panel = document.querySelector('.character details[open] .opened').getBoundingClientRect();
    const list = document.querySelector('.cards').getBoundingClientRect();
    return [panel.left - list.left, panel.right - list.right].map(Math.round);
  })()`);
  assert.deepEqual(sides, [0, 0]);
  await press(5, '.picture'); // the picture opens it, too, and only one is open
  assert.deepEqual(await openOnes(), [5]);
  await press(5, 'summary');
  assert.deepEqual(await openOnes(), []);
  const wordCounts = await tab.run(`[...document.querySelectorAll('.character > details')].map((details) => {
    details.open = true;
    const count = details.innerText.split(/\\s+/).length;
    details.open = false;
    return count;
  })`);
  wordCounts.forEach((count) => assert.ok(count <= 160, `${count} words on an open card`));
  assert.deepEqual(tab.problems, []);
  await tab.close();
});

test('it fits a narrow window', { skip }, async () => {
  const tab = await browser.newPage({ width: 360, height: 640 });
  await tab.goTo(`${server.address}/characters`);
  await tab.until("document.querySelectorAll('#characters .character').length > 0");
  assert.ok(await tab.run('document.documentElement.scrollWidth') <= 360);
  await tab.run("window.location.hash = '#deals'");
  await tab.until("!document.getElementById('deals-page').hidden");
  assert.ok(await tab.run('document.documentElement.scrollWidth') <= 360);
  await tab.close();
});

test('whoever leaves something for the evening has all of its pictures on the card', { skip }, async () => {
  const tab = await browser.newPage({ width: 1280, height: 800 });
  await tab.goTo(`${server.address}/characters`);
  await tab.until("document.querySelectorAll('#characters .character').length > 0");
  const shown = await tab.run(`Object.fromEntries([...document.querySelectorAll('#characters .character')].map((card) => {
    const titles = [...card.querySelectorAll('.evening-pictures figcaption')].map((caption) => caption.textContent);
    return [card.querySelector('h3').textContent, titles];
  }).filter(([, titles]) => titles.length > 0))`);
  const expected = await tab.run(`Object.fromEntries([...new GuestBook().guests.values()].filter(({ comesToCourt }) => comesToCourt).map(({ id, name }) => {
    const usual = id === MINE.guest ? 1 : 0; // most evenings of the mine are quiet
    const outcomes = Object.keys(OUTCOME_PICTURES[id] ?? {}).length + usual;
    return [name, outcomes || (pictureOfDeal(id) ? 1 : 0)];
  }).filter(([, count]) => count > 0))`);
  const counts = Object.fromEntries(Object.entries(shown).map(([name, titles]) => [name, titles.length]));
  assert.deepEqual(counts, expected);
  assert.deepEqual(shown['Granny Turbo'], ['With luck (10%)', 'Without luck (90%)']);
  assert.equal(shown['Madame Dusa'].length, 1);
  await tab.run("document.querySelectorAll('.character details').forEach((details) => { details.open = true; }); 0");
  const isWide = await tab.run("[...document.querySelectorAll('.evening-pictures canvas')].every((canvas) => canvas.getBoundingClientRect().width >= 180)");
  assert.equal(isWide, true);
  assert.deepEqual(tab.problems, []);
  await tab.close();
});
