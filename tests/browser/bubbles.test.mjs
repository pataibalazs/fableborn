// Somebody who speaks in several bubbles, and long bubbles, in the real game.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pause } from './browser.mjs';
import { assertNoProblems, options, pressKey, reopen, SIZES, tapWithFinger, useBrowser, WORST } from './realm-page.mjs';

const page = useBrowser();
const ONE_MOMENT = 450; // longer than a double click, see hall-input.js
const HALL = { x: 700, y: 740 }; // the floor, where nothing can be pressed
const THREE = ['Psst! Come closer.', 'I never gossip, Your Majesty, but I know who ate the pie of the mayor.', 'May I have a small bench by the well?'];
const ALL_SIZES = { ...SIZES, small: { width: 1100, height: 620 } };
// The clock of the game only moves when a test wants it.
const HOLD = 'places.realUpdate ??= places.update; places.update = () => {}; var tick = (seconds) => { for (let i = 0; i < seconds * 20; i += 1) places.realUpdate(1 / 20); };';

// "id" stands before the king and says these bubbles for this price.
const speak = (bubbles, { id = 'paloma-daub', gold = -10, keepsPieces = false } = {}) => `{
  const { first } = game.queue;
  const { name, rank, look } = audience.personOf('${id}');
  const usual = audience.guestBook.guests.has('${id}') ? audience.guestBook.requestOf('${id}') : {};
  const said = spokenWords(${JSON.stringify(bubbles.join(' // '))});
  first.look = look;
  const { plan, ${keepsPieces ? '' : 'sells, '}...others } = usual; // without a plan nothing is worked out, and he says what stands here
  first.request = { ...others, ...said, id: '${id}', name, rank, look, thanks: 'Thank you.', sorry: 'Oh.', change: { gold: ${gold} } };
  game.startAsking();
}`;
const seen = (tab) => tab.run(`({
  state: game.state, decisions: game.decisions, words: document.querySelector('.bubble .words').textContent.trim(), isWhole: game.bubble.isWhole,
  buttons: [...document.querySelectorAll('.answers .answer')].filter((button) => button.offsetWidth > 0).map(({ id }) => id),
})`);
const letGoOn = async (tab, seconds = 0.7) => {
  await tab.run(`tick(${seconds})`);
  await pause(ONE_MOMENT);
};
async function openWith(bubbles, wishes = {}, size = SIZES.wide) {
  const tab = await page.open(size);
  await tab.run(`goTo('asking'); setStock({ gold: 100, people: 30 }); ${HOLD} ${speak(bubbles, wishes)}`);
  return tab;
}

test('Continue stands alone until the last bubble, and A, D and S do nothing before it', options, async () => {
  const tab = await openWith(THREE, { id: 'lumber-jill' });
  await tab.run('tick(6)');
  for (const words of THREE.slice(0, 2)) {
    await pause(ONE_MOMENT);
    for (const key of ['a', 'd']) await tab.press(key);
    await pressKey(tab, 's', 'KeyS', 's');
    await tab.run('game.answer(true); game.answer(false); game.answerThird()');
    assert.deepEqual(await seen(tab), { state: 'asking', decisions: 0, words, isWhole: true, buttons: ['continue'] });
    await tab.click('#continue');
    await letGoOn(tab, 6);
  }
  assert.deepEqual(await seen(tab), { state: 'asking', decisions: 0, words: THREE[2], isWhole: true, buttons: ['accept', 'third', 'refuse'] });
  await tab.press('a');
  assert.deepEqual(await tab.run('[game.state, game.decisions, stockBar.amounts().gold]'), ['reacting', 1, 90]);
  await tab.run('tick(1)');
  assert.equal((await seen(tab)).words, 'Thank you.');
  await tab.run("places.update = places.realUpdate; goTo('asking')");
  assert.equal(await tab.run('game.bubble.bubbleIndex'), 0, 'the next one begins with his first bubble');
  assertNoProblems(tab);
});

test('Space, Enter, a click, a finger and a tap in the hall first finish the sentence, then go on', options, async () => {
  const ways = {
    space: (tab) => tab.press(' '),
    enter: (tab) => tab.press('Enter'),
    click: (tab) => tab.click('#continue'),
    finger: (tab) => tapWithFinger(tab, '#continue'),
    hall: (tab) => tab.clickAt(HALL),
  };
  const tab = await openWith(THREE);
  for (const [name, press] of Object.entries(ways)) {
    await tab.run(`document.activeElement.blur(); ${speak(THREE)} tick(0.4)`);
    await pause(ONE_MOMENT);
    assert.equal((await seen(tab)).isWhole, false, name);
    await press(tab);
    const { words, isWhole } = await seen(tab);
    assert.deepEqual([words, isWhole], [THREE[0], true], `${name} finishes the sentence`);
    await press(tab); // the second half of a double click
    assert.equal((await seen(tab)).words, THREE[0], `${name}: nothing is skipped`);
    await letGoOn(tab, 0.5);
    await press(tab);
    const next = await seen(tab);
    assert.deepEqual([next.words, next.isWhole], [THREE[1], false], `${name} goes on`);
  }
  assertNoProblems(tab);
});

test('hammering on every key and place never answers, and the answers need a calm moment after the last change', options, async () => {
  const tab = await openWith(THREE.slice(1));
  const isAtTheLast = '!game.bubble.hasMore';
  for (let i = 0; i < 40 && !(await tab.run(isAtTheLast)); i += 1) {
    await tab.press(['a', ' ', 'd', 'Enter'][i % 4]);
    if (i % 3 === 0) await tab.click('#continue');
    await tab.run('tick(0.1)');
  }
  assert.ok(await tab.run(isAtTheLast));
  await pause(ONE_MOMENT);
  await tab.press('a');
  assert.deepEqual(await tab.run('[game.state, game.decisions]'), ['asking', 0], 'too soon');
  await letGoOn(tab);
  await tab.press(' ');
  await tab.press('Enter');
  assert.deepEqual(await tab.run('[game.state, game.decisions, game.bubble.isWhole]'), ['asking', 0, true], 'Space only finishes the sentence');
  await pause(ONE_MOMENT);
  await tab.press('d');
  assert.deepEqual(await tab.run('[game.state, game.decisions, game.today[0].accepted]'), ['reacting', 1, false]);
});

test('every bubble is read aloud, and why a yes is not possible comes with the last one', options, async () => {
  const tab = await openWith(THREE, { gold: -900 });
  const heard = () => tab.run("({ text: document.querySelector('#announcer').textContent, reason: document.querySelector('.why-not').hidden })");
  for (const words of THREE.slice(0, 2)) {
    await tab.run('tick(1)');
    assert.deepEqual(await heard(), { text: `Coco Splatt: ${words}`, reason: true });
    await tab.run('game.goOn()');
  }
  const last = await heard();
  assert.match(last.text, /^Coco Splatt: May I have a small bench by the well\? You can only borrow 300/);
  assert.equal(last.reason, false);
  await tab.run(speak(THREE, { gold: -900 })); // the same guest begins again, as after a change with the panel
  assert.equal((await heard()).reason, true);
  assert.deepEqual((await seen(tab)).buttons, ['continue']);
});

test('after a window the focus is on Continue, so Space does not open the window again', options, async () => {
  const tab = await openWith(THREE);
  await tab.run('tick(6)');
  await tab.click('#gear');
  await tab.until("document.querySelector('#wardrobe').open");
  await tab.press(' ');
  await tab.run("document.querySelector('dialog[open]')?.close()");
  await tab.until("document.activeElement.id === 'continue'", 3);
  assert.equal((await seen(tab)).words, THREE[0]);
  await pause(ONE_MOMENT);
  await tab.press(' ');
  assert.equal((await seen(tab)).words, THREE[1]);
});

test('closed and opened again between two bubbles, nothing is decided and the same guest begins again', options, async () => {
  const tab = await page.open();
  const change = `audience.guestBook.guests.forEach(({ visits }) => visits.forEach((visit) => Object.assign(visit, spokenWords('Wait. // ' + visit.words), { plan: undefined })));`;
  await tab.run(`goTo('asking'); ${change} ${speak(THREE)} talkOver(); saveKingdom()`);
  const before = await tab.run('kingdomNow()');
  await reopen(tab);
  await tab.run("goTo('asking')");
  assert.deepEqual(await tab.run('kingdomNow()'), before);
  assert.equal(await tab.run('game.bubble.bubbleIndex'), 0);
  assertNoProblems(tab);
});

test('a whole day of guests with two bubbles ends in the evening, also with taxes and somebody who pushes in', options, async () => {
  const tab = await page.open();
  await tab.run(`{
    const withOneMore = (visit) => {
      visit.bubbles = ['Wait, {gold} {price}.', ...visit.bubbles];
      if (visit.again !== undefined) visit.again = \`Wait, {gold} {price}. // \${visit.again}\`; // the collector was here yesterday, too
    };
    REALM_VISITORS.forEach(({ visits, forcedVisits = [] }) => [...visits, ...forcedVisits].forEach(withOneMore));
    audience.bakery.isOpen = true; // so the baker does not come on the second day
    goTo('asking'); setStock(${JSON.stringify(WORST)}); finishDay(false); setStock({ gold: -300, happiness: 60 }); // glad people, or angry ones could push in, too
  }`); // the tax of the evening is spent
  await tab.run('goOn()');
  assert.equal(await tab.run('game.queue.first.request.id'), 'tax-collector');
  assert.deepEqual((await seen(tab)).buttons, ['continue']);
  assert.match((await seen(tab)).words, /^Wait, \d+ /);
  const day = await tab.run(`(() => {
    const visit = audience.guestBook.guests.get('telon-pusk').visits[0];
    audience.begin({ ...visit, id: 'telon-pusk' }, game.day);
    game.stopMission('telon-pusk'); // between two bubbles of the collector
    const heard = [];
    while (goTo('asking', 'summary') === 'asking') {
      const { first } = game.queue;
      heard.push([first.request.id, game.bubble.bubbles.length]);
      talkOver();
      game.answer(game.choice.canAccept);
      if (game.state === 'asking') game.decide(false); // he wants to know a number, or asks more
    }
    return { heard, decisions: game.decisions };
  })()`);
  assert.equal(day.decisions, 7);
  assert.deepEqual(day.heard.slice(0, 2), [['tax-collector', 2], ['stop-telon-pusk', 2]]);
  assertNoProblems(tab);
});

test('the Dark One can say more before his two questions, and a seller before he asks for the number', options, async () => {
  const tab = await openWith(['Psst.', 'First?'], { id: 'the-dark-one' });
  await tab.run('talkOver()');
  await tab.run('game.guess(audience.riddle.right[0])');
  assert.equal(await tab.run('game.questionsDone'), 1);
  assert.equal(await tab.run("document.querySelector('.words-room').childElementCount"), 0);
  await tab.run('game.guess(1)'); // he plays on
  await tab.run('game.guess(audience.riddle.right[1])');
  assert.deepEqual(await tab.run('[game.state, game.decisions, game.today[0].accepted]'), ['reacting', 1, true]);
  await tab.run("places.update = places.realUpdate; goTo('asking')");
  await tab.run(`${speak(['Logs!', 'How many?'], { id: 'timber-tom', keepsPieces: true })} talkOver(); game.answer(true)`);
  assert.equal(await tab.run('game.bubble.isCounting'), true);
  assertNoProblems(tab);
});

// ---- the room for the words
const longText = (length) => {
  const words = 'I am the queen of a very small country behind the hills, and my people have not slept since the big bell fell into the lake and rang there all night long, so may I borrow your quiet cellar for them until the frogs go?'.split(' ');
  const text = words.reduce((line, word) => (`${line} ${word}`.length < length ? `${line} ${word}` : line));
  return `${text}${'!'.repeat(length - text.length)}`;
};
// Where the bubble is without any motion. All of it is measured in one go.
const PLACES = `(() => {
  const box = (node) => { const { left, right, top, bottom } = node.getBoundingClientRect(); return { left, right, top, bottom }; };
  document.getAnimations().forEach((motion) => { try { motion.finish(); } catch { motion.cancel(); } });
  const bubble = document.querySelector('.bubble');
  const name = document.querySelector('.bubble .name');
  const words = document.querySelector('.bubble .words');
  const others = ['.gear', '.hud'].flatMap((kind) => [...document.querySelectorAll(kind)]).filter((node) => node.offsetWidth > 0).map(box);
  const letters = [...words.querySelectorAll('.letter')].map(box);
  return {
    bubble: box(bubble), name: box(name), answers: box(document.querySelector('.answers')), others,
    letters: { left: Math.min(...letters.map(({ left }) => left)), right: Math.max(...letters.map(({ right }) => right)), top: Math.min(...letters.map(({ top }) => top)), bottom: Math.max(...letters.map(({ bottom }) => bottom)) },
    letterSize: parseFloat(getComputedStyle(words).fontSize), width: innerWidth,
  };
})()`;
const isApart = (one, other) => one.right <= other.left + 1 || other.right <= one.left + 1 || one.bottom <= other.top + 1 || other.bottom <= one.top + 1;
const TALL = ['attila-the-hungry', 'horrible-beast', 'al-liance', 'grumbold', 'adam-wondra', 'mawrice', 'osmund-threeroof', 'paloma-daub'];

test('a wide bubble ends where its words end', options, async () => {
  const tab = await page.open();
  await tab.run(`goTo('asking'); setStock({ gold: 100 }); ${HOLD} document.fonts.ready.then(() => true)`);
  for (const length of [135, 150, 180]) {
    await tab.run(`${speak([longText(length)], { id: 'osmund-threeroof' })} tick(0.1); talkOver(); tick(0.7)`);
    await pause(300);
    const { bubble, letters, answers } = await tab.run(PLACES);
    const leftOver = (bubble.right - letters.right) - (letters.left - bubble.left);
    const isNarrowest = bubble.right - bubble.left < 44 * 14 + 2;
    assert.ok(leftOver < 8 || isNarrowest, `${length}: ${leftOver}`);
    assert.ok(answers.right <= bubble.right);
  }
  assertNoProblems(tab);
});

for (const [sizeName, size] of Object.entries(ALL_SIZES)) {
  test(`${sizeName}: usual words, 180 letters, and 215 in another language cover no button, number or name, also for the tallest guests`, options, async () => {
    const tab = await page.open(size);
    await tab.run(`goTo('asking'); setStock({ gold: -180 }); ${HOLD} document.fonts.ready.then(() => true)`);
    for (const length of [80, 123, 180, 215]) {
      for (const id of TALL) {
        for (const gold of [10, -251]) { // the king is in debt, so the second one has the line that says why
          await tab.run(`${speak([longText(length)], { id, gold })} tick(0.1); talkOver(); tick(0.7)`);
          await pause(300); // the bubble goes to its height
          const { bubble, name, others, answers, letters, letterSize, width } = await tab.run(PLACES);
          const what = `${id} ${length} ${gold} ${JSON.stringify({ bubble, name, others })}`;
          others.forEach((other) => assert.ok(isApart(bubble, other) && isApart(name, other), what));
          assert.ok(bubble.left >= 0 && bubble.right <= width && name.top >= 0, what);
          assert.ok(letters.left > bubble.left && letters.right < bubble.right && letters.bottom <= answers.top && letters.top >= bubble.top, what);
          assert.ok(letterSize >= 13, `${letterSize} px`);
        }
      }
    }
    assertNoProblems(tab);
  });

  test(`${sizeName}: the bubble stays where it is from one bubble to the next`, options, async () => {
    const tab = await openWith([THREE[0], longText(168), THREE[2]], { id: 'grumbold' }, size);
    const places = [];
    for (let i = 0; i < 3; i += 1) {
      await tab.run('wholeBubble(); tick(0.7)');
      await pause(400);
      const { bubble, name, answers } = await tab.run(PLACES);
      places.push({ bubble, name, answers });
      await tab.run('game.goOn()');
    }
    assert.deepEqual(places[1], places[0]);
    assert.deepEqual(places[2], places[0]);
  });
}

test('the page of the characters shows all bubbles after each other, each in its own translation', options, async () => {
  const tab = await page.open();
  await tab.goTo(`${page.server.address}/characters`);
  await tab.until("document.querySelectorAll('#characters .character').length > 0");
  assert.doesNotMatch(await tab.run('document.body.textContent'), / \/\/ /);
  const asked = await tab.run(`(() => {
    language.words = new Map([['One.', 'Eins.'], ['Two?', 'Zwei?']]);
    language.known.clear();
    const request = { ...spokenWords('One. // Two?'), id: 'granny-purl', thanks: 'A', sorry: 'B', change: {}, changeIfRefused: {} };
    return requestItem(request, 'funny').querySelector('.asked').textContent;
  })()`);
  assert.equal(asked, 'Eins. Zwei?');
});

test('what stands between two red signs is red, nobody sees the signs, and it is read aloud without them', options, async () => {
  const tab = await openWith(['The box hums. *It will always hum.* Do you mind?']);
  await tab.run('tick(6)');
  const { words, red, usual, aloud } = await tab.run(`(() => {
    const letters = [...document.querySelectorAll('.bubble .words .letter')];
    const redOnes = letters.filter((letter) => letter.classList.contains('is-red'));
    const [first] = letters;
    return {
      words: document.querySelector('.bubble .words').textContent.trim(),
      red: { text: redOnes.map((letter) => letter.textContent).join(''), color: getComputedStyle(redOnes[0]).color },
      usual: getComputedStyle(first).color,
      aloud: document.getElementById('announcer').textContent,
    };
  })()`);
  assert.equal(words, 'The box hums. It will always hum. Do you mind?');
  assert.equal(red.text, 'Itwillalwayshum.');
  assert.equal(red.color, 'rgb(181, 21, 46)');
  assert.notEqual(usual, red.color);
  assert.match(aloud, /It will always hum\. Do you mind/);
  assertNoProblems(tab);
});
