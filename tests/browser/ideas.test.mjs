// The page Tell the king in a real Chrome: our words are in the language of the player, the words of players stay as they are.
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { CHROME, openBrowser, startServer } from './browser.mjs';

const skip = CHROME ? false : 'Chrome is not here';
const WIDE = { width: 1200, height: 800 };
const DAY = 24 * 60 * 60 * 1000;
const ONLY_ENGLISH = /\b(?:the|you|your|answer|answers|vote|votes|edited|today|yesterday|send|save|cancel|delete|newest|first|sign|nickname)\b/i;
let server;
let browser;
let world; // what the server knows

const daysAgo = (days) => new Date(Date.now() - days * DAY).toISOString();
const makeIdea = (id, name, words, more = {}) => ({
  id, name, words, writtenAt: daysAgo(0), votes: 2, answers: [], answerCount: 0, isEdited: false, isDone: false, isHidden: false, isMine: false, isVoted: false, ...more,
});

function answerFor(request, body) {
  const { pathname } = new URL(request.url, 'http://localhost');
  if (world.trouble) return world.trouble;
  if (pathname === '/api/nickname') return { body: { name: body.name } };
  if (pathname !== '/api/ideas') return null;
  if (request.method === 'POST') return { status: 201, body: { idea: makeIdea(9, 'Ada', body.words, { isMine: true }) } };
  return { body: { ideas: world.ideas, next: null, reader: world.reader, loginReady: true } };
}

before(async () => {
  if (skip) return;
  server = await startServer(answerFor);
  browser = await openBrowser();
});
beforeEach(() => {
  const answers = [{ id: 1, name: 'Settings', words: 'Yes', writtenAt: daysAgo(1), isEdited: true, isHidden: false, isMine: false }];
  // Names and words that our own texts have, too: they must not be translated.
  const ideas = [
    makeIdea(3, 'Ada', 'Next day', { isMine: true, isEdited: true, votes: 1 }),
    makeIdea(2, 'Privacy', 'Done', { writtenAt: '2025-08-14T12:00:00Z', answers, answerCount: 3 }),
    makeIdea(1, 'Ben', 'Day 5 is over', { isDone: true }),
  ];
  world = { ideas, reader: { name: 'Ada', isAdmin: false }, trouble: null };
});
after(async () => {
  await browser?.close();
  server?.close();
});

async function openIdeas(language, { size = WIDE, path = '/ideas' } = {}) {
  const tab = await browser.newPage({ ...size, languages: language });
  await tab.goTo(`${server.address}${path}`);
  await tab.until("document.querySelector('.idea, #note:not(:empty)') !== null");
  return tab;
}
const textOf = (tab, selector) => tab.run(`document.querySelector('${selector}').textContent`);
const textsOf = (tab, selector) => tab.run(`[...document.querySelectorAll('${selector}')].map((node) => node.textContent)`);
const realProblems = (tab) => tab.problems.filter((text) => !text.includes('/api/'));

test('in English everything reads as before', { skip }, async () => {
  const tab = await openIdeas('en-US');
  assert.equal(await textOf(tab, '#nickname'), '');
  assert.equal(await textOf(tab, '.page-foot > button'), 'Nickname: Ada');
  assert.deepEqual(await textsOf(tab, '.idea:first-child .facts > *'), ['Ada, today, edited', 'Answer', 'Edit', 'Delete']);
  assert.equal(await textOf(tab, '.idea:nth-child(2) .facts time'), '14 August 2025');
  assert.equal(await textOf(tab, '.idea:nth-child(2) .idea-body > .quiet'), '2 earlier answers');
  assert.deepEqual(await tab.run("[...document.querySelectorAll('.vote')].map((button) => button.getAttribute('aria-label'))"), ['Vote for this, 1 vote', 'Vote for this, 2 votes', 'Vote for this, 2 votes']);
  assert.deepEqual(realProblems(tab), []);
  await tab.close();
});

test('our words and the dates are in the language of the player, what players wrote stays', { skip }, async () => {
  const dates = { hu: ['tegnap', '2025. augusztus 14.'], es: ['ayer', '14 de agosto de 2025'], de: ['gestern', '14. August 2025'] };
  for (const [language, [yesterday, date]] of Object.entries(dates)) {
    const tab = await openIdeas(language);
    assert.equal(await textOf(tab, '.answers time'), yesterday);
    assert.equal(await textOf(tab, '.idea:nth-child(2) .facts time'), date);
    assert.equal(await textOf(tab, '.idea:nth-child(2) .idea-body .words'), 'Done');
    assert.match(await textOf(tab, '.idea:nth-child(2) .facts > span'), /^Privacy, /);
    assert.match(await textOf(tab, '.answers .words'), /^Settings Yes /);
    assert.match(await textOf(tab, '.idea:nth-child(3) .words'), / Day 5 is over$/);
    assert.equal(await textOf(tab, '.idea:first-child .words'), 'Next day');
    await tab.click('.idea:first-child .facts button');
    await tab.click('.page-foot > button');
    const ours = await tab.run(`(() => {
      const page = document.body.cloneNode(true);
      page.querySelectorAll('.words, .facts > span, script, .languages').forEach((node) => node.remove());
      const hidden = [...page.querySelectorAll('[aria-label], [placeholder]')].map((node) => [node.getAttribute('aria-label'), node.placeholder].join(' '));
      return [page.innerText, ...hidden].join(' ');
    })()`);
    assert.doesNotMatch(ours, ONLY_ENGLISH, language);
    assert.deepEqual(realProblems(tab), []);
    await tab.close();
  }
});

test('a nickname that is also one of our words is not translated', { skip }, async () => {
  world.reader.name = 'Privacy';
  const tab = await openIdeas('hu');
  assert.equal(await textOf(tab, '.page-foot > button'), 'Becenév: Privacy');
  await tab.close();
});

test('what the server says is translated, too', { skip }, async () => {
  const tab = await openIdeas('hu');
  const troubles = [
    [429, 'That was enough for today. Come back tomorrow.', 'Mára ennyi elég volt. Gyere vissza holnap.'],
    [400, 'This is 1234 letters long. 1000 is the most.', 'Ez 1234 betű. Legfeljebb 1000 lehet.'],
    [500, 'Something went wrong', 'Valami nem sikerült'],
    [401, 'Please sign in first', 'Előbb jelentkezz be Google-fiókkal'],
  ];
  for (const [status, error, words] of troubles) {
    world.trouble = { status, body: { error } };
    await tab.run("document.querySelector('#writer textarea').value = 'More hens'; document.querySelector('#writer .send').click()");
    await tab.until(`document.querySelector('#writer .message').textContent === ${JSON.stringify(words)}`);
  }
  assert.equal(await tab.run("document.querySelector('#writer .message a').getAttribute('href')"), '/api/auth/google?from=ideas');
  await tab.reload();
  await tab.until("document.querySelector('#note').textContent === 'Az ötletek nem töltődtek be. Újra'");
  await tab.close();
});

test('the buttons at the top lead to the front page and into the game', { skip }, async () => {
  for (const path of ['/ideas', '/privacy']) {
    const tab = await browser.newPage(WIDE);
    await tab.goTo(`${server.address}${path}`);
    assert.deepEqual(await textsOf(tab, '.ways .way'), ['Back', 'Play!']);
    await tab.waitForLoad(() => tab.click('.ways .way:first-child'));
    assert.equal(await tab.run('location.pathname'), '/');
    await tab.close();
  }
});

test('nothing sticks out on a phone in any language, also while somebody writes', { skip }, async () => {
  for (const width of [390, 360, 320]) {
    for (const language of ['en', 'es', 'hu', 'de']) {
      world.reader = { name: null, isAdmin: true };
      const tab = await openIdeas(language, { size: { width, height: 700 } });
      await tab.run('document.fonts.ready.then(() => true)');
      await tab.click('.idea:first-child .facts button');
      const { over, king } = await tab.run("({ over: document.documentElement.scrollWidth - innerWidth, king: document.querySelector('#king').offsetWidth })");
      assert.ok(over <= 0, `${width} ${language}: ${over}`);
      assert.equal(king, 60, `${width} ${language}: the king is not squeezed`);
      await tab.close();
    }
  }
});
