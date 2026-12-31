// The trophy room in the real game: a new kingdom, an old save, everything found, and three sizes of the window.
import assert from 'node:assert/strict';
import { after, afterEach, before, test } from 'node:test';
import { CHROME, openBrowser, pause, startServer } from './browser.mjs';
import { openWindow } from './windows.mjs';

const options = { skip: CHROME ? false : 'no Chrome on this computer' };
const SIZES = {
  wide: { width: 1400, height: 788, pages: 3 },
  flat: { width: 844, height: 390, dots: 2, isPhone: true, pages: 3 },
  upright: { width: 390, height: 844, dots: 2, isPhone: true, pages: 5 },
};
const IS_READY = "typeof albumWindow === 'object' && document.querySelector('#day').textContent !== ''";
const FIND_ALL = `
  TROPHY_GIFTS.forEach(({ guest, visit }) => { game.audience.guestBook.planner.history.get(guest).visitsDone = visit; });
  ROYAL_SEALS.forEach(({ id }) => album.records.seals.set(id, { isNew: false }));
`;
let browser;
let server;
let openTab = null; // only one at a time, the sounds of several games together block each other

before(async () => {
  if (!CHROME) return;
  browser = await openBrowser();
  server = await startServer((request) => {
    const { pathname, searchParams } = new URL(request.url, 'http://localhost');
    if (pathname === '/api/me') return { body: { loginReady: false, user: null } };
    return { body: { date: searchParams.get('date'), guests: null } };
  });
});
afterEach(async () => {
  await openTab?.send('Page.close');
  openTab = null;
});
after(async () => {
  await browser?.close();
  server?.close();
});

const realProblems = (tab) => tab.problems.filter((text) => !text.includes('favicon'));
const plateOf = (tab) => tab.run("document.querySelector('.trophy-plate').textContent");
const foundTitles = (tab) => tab.run("[...document.querySelectorAll('.trophy-spot.is-found')].map((spot) => spot.getAttribute('aria-label'))");

async function openGame(size = SIZES.wide) {
  const tab = await browser.newPage(size);
  openTab = tab;
  await tab.goTo(`${server.address}/play`);
  await tab.until(IS_READY);
  return tab;
}

// With the button at the top, as a player goes there.
async function goToTrophies(tab) {
  await tab.click('#trophies-button');
  await tab.until("places.now === 'trophies' && !places.veil.isActive");
}

test('a new kingdom: the trophy room is open, its shelves are empty, and a yes fills one', options, async () => {
  const tab = await openGame();
  await goToTrophies(tab);
  assert.equal(await plateOf(tab), 'Empty shelves. How very tidy!');
  await tab.until("document.querySelector('.trophy-plate').textContent === 'Gifts: 0 of 15'");
  const labels = await tab.run("[...new Set([...document.querySelectorAll('.trophy-spot')].map((spot) => spot.getAttribute('aria-label')))]");
  assert.deepEqual(labels, ['An empty place']);
  const markup = await tab.run("document.querySelector('.place-trophies').innerHTML");
  const secrets = await tab.run('TROPHY_GIFTS.flatMap(({ guest, title, words }) => [guest, title, words])');
  assert.deepEqual(secrets.filter((secret) => markup.includes(secret)), []);
  await tab.click('.trophy-spot');
  assert.equal(await plateOf(tab), 'This place is still empty.');
  assert.equal(await tab.run("document.querySelector('.trophy-card').open"), false);

  await tab.click('#home');
  await tab.until("places.now === 'hall' && !places.veil.isActive");
  await tab.run(`(() => {
    const { guestBook } = game.audience;
    const request = guestBook.requestOf('paloma-daub');
    game.audience.record(request, game.day, true, 1);
    game.onAnswer(request, true);
  })()`);
  const isMarked = () => tab.run("document.querySelector('#trophies-button').classList.contains('has-news')");
  assert.deepEqual([await tab.run("document.querySelectorAll('.gift-in-hand').length"), await isMarked()], [1, false], 'it goes through the hand of the king');
  await tab.until("places.messages.includes('On the shelf: A Wall Full of Paint') || document.querySelector('.toast').textContent.includes('A Wall Full of Paint')");
  assert.deepEqual([await tab.run("document.querySelectorAll('.gift-in-hand').length"), await isMarked()], [0, true]);
  await goToTrophies(tab);
  assert.equal(await isMarked(), false, 'the star goes when he looks');
  assert.deepEqual(await foundTitles(tab), ['A Wall Full of Paint', 'Somebody at the Door']);
  await openWindow(tab, '.trophy-spot.is-found', '.trophy-card');
  const card = await tab.run("['h2', '.trophy-words', '.trophy-giver'].map((part) => document.querySelector(`.trophy-card ${part}`).textContent)");
  assert.deepEqual(card, ['A Wall Full of Paint', 'It does nothing at all, and it does it very well.', 'Brought by Coco Splatt']);
  await tab.click('.trophy-card .answer');
  await tab.until("!document.querySelector('.trophy-card').open");
  assert.deepEqual(realProblems(tab), []);
});

test('every thing on the shelf knows a joke, and a tap on its picture tells it again', options, async () => {
  const tab = await openGame();
  await tab.run(FIND_ALL);
  await goToTrophies(tab);
  const lazy = await tab.run(`(() => {
    const { room } = places;
    const canvas = room.card.querySelector('canvas');
    return room.gifts.filter((spot) => {
      room.lookAt(spot);
      const still = canvas.toDataURL();
      const pictures = new Set();
      for (let i = 0; i < 40 && room.joke; i += 1) { room.updateJoke(0.1); pictures.add(canvas.toDataURL()); }
      const isStillAgain = room.joke === null && canvas.toDataURL() === still;
      room.card.close();
      return pictures.size < 4 || !isStillAgain;
    }).map(({ gift }) => gift.title);
  })()`);
  assert.deepEqual(lazy, []);
  await tab.run('places.room.lookAt(places.room.gifts[0]); places.room.updateJoke(5); 0');
  assert.equal(await tab.run('places.room.joke'), null);
  await tab.run("document.querySelector('.trophy-picture').click()");
  assert.equal(await tab.run('places.room.joke !== null'), true);
  assert.deepEqual(realProblems(tab), []);
});

test('an old save fills the shelves', options, async () => {
  const tab = await openGame();
  await tab.run(`(() => {
    const { history } = game.audience.guestBook.planner;
    history.get('bumbles').visitsDone = 4;
    history.get('fungilina').visitsDone = 1;
    history.get('sir-cedric-clatterby').visitsDone = 4;
    saveKingdom();
    kingdomSave.isOff = true;
    const save = JSON.parse(localStorage.getItem(SAVE_KEY));
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  })()`);
  await tab.reload();
  await tab.until(IS_READY);
  await pause(300);
  await goToTrophies(tab);
  assert.deepEqual(await foundTitles(tab), ['Chest of Three Robbers', 'Honey with a Bump']);
  await tab.reload();
  await tab.until(IS_READY);
  await goToTrophies(tab);
  assert.equal((await foundTitles(tab)).length, 2);
  assert.deepEqual(realProblems(tab), []);
});

test('the keys walk along the gallery, Escape puts a thing back and then leaves', options, async () => {
  const tab = await openGame();
  await tab.run(FIND_ALL);
  await goToTrophies(tab);
  const press = async (key) => {
    await tab.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key, windowsVirtualKeyCode: { ArrowRight: 39, ArrowLeft: 37, Escape: 27 }[key] });
    await tab.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key });
  };
  await press('ArrowRight');
  await tab.until('Math.abs(places.room.camera - 168) < 0.5');
  await press('ArrowLeft');
  await tab.until('Math.abs(places.room.camera) < 0.5');
  await openWindow(tab, '.trophy-spot.is-found', '.trophy-card');
  await press('Escape');
  await tab.until("!document.querySelector('.trophy-card').open");
  assert.equal(await tab.run('places.now'), 'trophies');
  await press('Escape');
  await tab.until("places.now === 'hall'");
  assert.deepEqual(realProblems(tab), []);
});

for (const [name, size] of Object.entries(SIZES)) {
  test(`${name}: everything can be reached and read, and nothing is cut`, options, async () => {
    const tab = await openGame(size);
    await tab.run(FIND_ALL);
    await goToTrophies(tab);
    const reached = new Set();
    for (let page = 1; page <= size.pages; page += 1) {
      // What can really be tapped here: whole in the picture, and nothing lies over its middle.
      const spots = await tab.run(`(() => {
        const spots = [...document.querySelectorAll('.trophy-spot')];
        const free = spots.filter((spot) => {
          const { left, right, top, bottom } = spot.getBoundingClientRect();
          const isWhole = left >= -1 && right <= innerWidth + 1 && top >= 0 && bottom <= innerHeight;
          return isWhole && document.elementFromPoint((left + right) / 2, (top + bottom) / 2) === spot;
        });
        return free.map((spot) => spot.getAttribute('aria-label'));
      })()`);
      spots.forEach((title) => reached.add(title));
      const isLast = page === size.pages;
      assert.equal(await tab.run("document.querySelector('.trophy-walk:last-child').disabled"), isLast, `page ${page}`);
      if (isLast) break;
      const before = await tab.run('places.room.camera');
      await tab.click('.trophy-walk:last-child');
      await tab.until(`places.room.camera > ${before} && (() => { const now = places.room.camera; const share = now / 28; return Math.abs(share - Math.round(share)) < 0.02 && now === window.lastCamera || (window.lastCamera = now, false); })()`);
      await pause(120);
    }
    assert.equal(reached.size, 27);
    assert.equal(await plateOf(tab), 'Royal seals: 12 of 12');

    const problems = await tab.run(`(() => {
      const problems = [];
      const { room } = places;
      [...room.gifts, ...room.seals].forEach((spot) => {
        room.lookAt(spot);
        const card = room.card.getBoundingClientRect();
        const isWhole = card.left >= 0 && card.top >= 0 && card.right <= innerWidth && card.bottom <= innerHeight;
        const isFull = room.card.scrollHeight > room.card.clientHeight + 1 || room.card.scrollWidth > room.card.clientWidth + 1;
        if (!isWhole || isFull) problems.push(room.card.querySelector('h2').textContent);
        room.card.close();
      });
      document.querySelectorAll('.trophy-plate, .home, .trophy-walk').forEach((node) => {
        const { left, right, top, bottom } = node.getBoundingClientRect();
        const isInside = left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight;
        if (!isInside || node.scrollWidth > node.clientWidth + 1) problems.push(node.className);
      });
      return problems;
    })()`);
    assert.deepEqual(problems, []);
    assert.deepEqual(realProblems(tab), []);
  });
}
