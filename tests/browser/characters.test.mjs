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
  const soon = await tab.run("[...document.querySelectorAll('.timing.is-soon')].map((badge) => [badge.textContent, badge.closest('li').querySelector('h3').textContent, badge.closest('li').querySelectorAll('details').length])");
  assert.deepEqual(soon, announced.map((name) => ['Coming soon', name, 0])); // they are only announced
  const words = await tab.run("[...document.querySelectorAll('#characters .character > p:not(.timing), #characters li li p:not(.effect)')].map((quote) => quote.textContent)");
  words.forEach((text) => assert.match(text, /^[^{}]{8,}$/)); // the Dark One says little
  const everything = words.join('\n');
  const visits = await tab.run('[...TODAYS_CAST.values()].filter(({ id }) => !COMING_SOON.has(id)).flatMap(({ visits }) => visits)');
  const usual = visits.filter(({ takesAll }) => !takesAll);
  const later = usual.flatMap(({ sells, questions }) => [sells?.ask, ...(questions?.asks ?? [])]).filter(Boolean);
  assert.equal(later.length, 8);
  later.forEach((text) => assert.ok(everything.includes(text), text));
  usual.forEach((visit) => [visit.words, visit.thanks, visit.sorry, visit.wisdom ?? ''].forEach((text) => assert.ok(everything.includes(text), text)));
  assert.equal(await tab.run("document.querySelectorAll('#characters .picture canvas').length"), shown.length + 15); // Big Gourdon has seven harvests, and Al Liance comes alone or with one of nine people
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
  assert.match(coco, /−100 gold/);
  const turbo = await effectsOf('Granny Turbo');
  assert.match(turbo.at(-2), /\+400 gold/);
  const angry = await effectsOf('The Angry Villagers');
  assert.match(angry[0], /−150 gold.*\+\d+ happiness/);
  assert.match(angry[1], /−\d+ happiness/);
  const timingFor = (name) => tab.run(`[...document.querySelectorAll('.character')].find((item) => item.querySelector('h3').textContent === '${name}').querySelector('.timing').textContent`);
  assert.equal(await timingFor('Coco Splatt'), 'Works at once');
  assert.equal(await timingFor('Granny Turbo'), 'Works at the end of the day');
  assert.equal(await timingFor('Fungilina'), 'Magic, works at once');
  const about = await tab.run('Object.entries(ABOUT_CHARACTERS)');
  assert.equal(about.length, 58);
  about.forEach(([id, text]) => assert.ok(text.split(/[.?!](?: |$)/).filter(Boolean).length <= 2, `${id}: ${text}`));
  const statistics = await tab.run("[...document.querySelectorAll('#characters .statistics div')].map((row) => [row.className, Number(row.querySelector('dd').textContent)])");
  const badges = await tab.run("[...document.querySelectorAll('.timing')].map((badge) => badge.className.replace('timing ', ''))");
  const [everybody, ...byKind] = statistics;
  const comingCount = await tab.run('[...new GuestBook().guests.values()].filter(({ comesToCourt }) => comesToCourt).length');
  assert.deepEqual(everybody, ['is-all', comingCount + 2]); // the first number: how many there are, with the two of the realm
  assert.equal(byKind.length, 4);
  byKind.forEach(([kind, count]) => assert.equal(count, badges.filter((badge) => badge === kind).length, kind));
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
  const missions = await tab.run('Object.entries(MISSIONS).filter(([id]) => !COMING_SOON.has(id)).map(([, { title }]) => title)');
  assert.deepEqual([...titles].sort(), [...missions].sort());
  assert.equal(await tab.run("Number(document.querySelector('#deals-page .statistics dd').textContent)"), missions.length);
  const pictures = await tab.run("[...document.querySelectorAll('#deals-page .deal-picture')].map((canvas) => canvas.toDataURL())");
  assert.equal(new Set(pictures).size, missions.length); // one for each
  const texts = await tab.run("[...document.querySelectorAll('.deal')].map((deal) => deal.innerText)");
  texts.forEach((text) => {
    assert.match(text, /How long[^]*Result[^]*every (?:fourth )?evening[^]*At once[^]*Ended by the king[^]*Signed again[^]*When it is ended:/);
    assert.doesNotMatch(text, /for good|A bad/);
    assert.doesNotMatch(text, /NaN|undefined|null|\{|\d+ evenings/); // no deal has a last evening here
  });
  const data = texts.find((text) => text.includes('Data center'));
  assert.match(data, /until the king ends it[^]*\+10[^]*−3[^]*\+100/);
  assert.deepEqual(tab.problems, []);
  await tab.close();
});

test('everybody is marked with a sure or a random outcome, and the list can be narrowed to one of them', { skip }, async () => {
  const tab = await browser.newPage({ width: 1280, height: 800 });
  await tab.goTo(`${server.address}/characters`);
  await tab.until("document.querySelectorAll('.deal').length > 0");
  const RANDOM = ['Granny Turbo', 'Brock Chain', 'Midnight Mittens', 'Captain Forgetbeard', 'Sir Osbert Rustwick', 'Sir Pip of the Pot', 'Adam Wondra', 'Nanette Slick'];
  const shownIn = (page) => tab.run(`[...document.querySelectorAll('#${page} [data-outcome]:not([hidden]) h3')].map((title) => title.textContent)`);
  const buttonsOf = (page) => tab.run(`[...document.querySelectorAll('#${page} .filter button')].map((button) => [button.textContent, button.getAttribute('aria-pressed')])`);
  const press = (page, number) => tab.run(`document.querySelectorAll('#${page} .filter button')[${number}].click()`);
  const announced = await tab.run('[...COMING_SOON].map((id) => TODAYS_CAST.get(id).name)');
  const randomCount = RANDOM.length;
  const sureCount = 49;
  assert.deepEqual(await buttonsOf('characters'), [[`Everybody ${sureCount + randomCount}`, 'true'], [`Sure outcome ${sureCount}`, 'false'], [`Random outcome ${randomCount}`, 'false']]);
  await press('characters', 2);
  assert.deepEqual((await shownIn('characters')).sort(), [...RANDOM].sort());
  assert.equal((await buttonsOf('characters'))[2][1], 'true');
  const emptyHeadings = await tab.run("[...document.querySelectorAll('#characters section:not([hidden])')].filter((section) => !section.querySelector('li:not([hidden])')).length");
  assert.equal(emptyHeadings, 0);
  await press('characters', 1);
  const sure = await shownIn('characters');
  assert.equal(sure.length, sureCount);
  assert.ok(RANDOM.every((name) => !sure.includes(name)));
  await press('characters', 0);
  assert.equal((await shownIn('characters')).length, sureCount + randomCount + announced.length); // with those who come soon
  await press('deals-page', 2);
  assert.deepEqual((await shownIn('deals-page')).sort(), ['Boulder bar']);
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
    const outcomes = Object.keys(OUTCOME_PICTURES[id] ?? {}).length;
    return [name, outcomes || (pictureOfDeal(id) ? 1 : 0)];
  }).filter(([, count]) => count > 0))`);
  const counts = Object.fromEntries(Object.entries(shown).map(([name, titles]) => [name, titles.length]));
  assert.deepEqual(counts, expected);
  assert.deepEqual(shown['Granny Turbo'], ['In the evening, with luck (10%)', 'In the evening, without luck (90%)']);
  assert.equal(shown['Madame Dusa'].length, 1);
  const isWide = await tab.run("[...document.querySelectorAll('.evening-pictures canvas')].every((canvas) => canvas.getBoundingClientRect().width >= 180)");
  assert.equal(isWide, true);
  assert.deepEqual(tab.problems, []);
  await tab.close();
});
