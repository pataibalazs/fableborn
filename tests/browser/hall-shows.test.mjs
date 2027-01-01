// The small scenes in the hall, see src/hall-shows.js: they come after the yes, they end, and everybody looks as before.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { gameFile } from '../load-game.mjs';
import { assertNoProblems, options, useBrowser } from './realm-page.mjs';

const page = useBrowser();
const LESS_MOTION = { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] };
const RICH = { gold: 2000, bread: 400, wood: 400, people: 120, happiness: 60 };
const HELP = `
  var ALL_SHOWS = ['glenn-trembles', 'glenn-breaks', ...Object.values(SHOWS_AFTER_YES).flatMap(({ names }) => names)];
  var fishOfGeese = () => {
    const { visits } = audience.guestBook.guests.get('goldie-the-wish-fish');
    return visits.findIndex((visit) => bubblesOf(visit).join(' ').includes(GEESE_ARE_HERE));
  };
  // This guest stands before the king now, and the chance of his scene is known.
  var bring = (id, { chance = 0, visit = 0 } = {}) => {
    goTo('arriving', 'asking');
    const { history } = audience.guestBook.planner;
    const past = history.get(id);
    Object.assign(past, { visitsDone: visit, refused: 0, ending: visit }); // after the first yes the fish has only one ending
    const request = audience.introduce(audience.guestBook.requestOf(id));
    Object.assign(game.queue.first, { request, look: request.look });
    game.shows.guestWhoAsked = null;
    const plainRandom = Math.random;
    Math.random = () => chance;
    game.startAsking();
    wholeBubble();
    talkOver();
    Math.random = plainRandom;
  };
  // "chance" 0 means that it comes, 0.99 that it does not.
  var afterYes = (chance = 0) => {
    const plainRandom = Math.random;
    Math.random = () => chance;
    game.decide(true);
    Math.random = plainRandom;
    for (let i = 0; i < 400 && game.state === 'reacting' && !game.shows.isAfterAnswer; i += 1) places.update(1 / 20);
    return game.shows.isAfterAnswer;
  };
  var traces = () => {
    const everybody = [...game.queue.everyone(), game.guard, game.king];
    const isChanged = (figure) => ['draw', 'pose', 'motion'].some((name) => Object.hasOwn(figure, name)) || Boolean(figure.style);
    return everybody.filter(isChanged).length;
  };
  var pictureNow = () => { places.draw(); return game.output.canvas.toDataURL(); };
`;
const AFTER_YES = {
  'dragon-passes': 'sir-evenfall', sword: 'sir-evenfall', visor: 'sir-cedric-clatterby', pot: 'sir-pip-of-the-pot',
  claws: 'sir-rave-of-the-crab', dove: 'brother-gabriel', yawn: 'dozy-dave', geese: 'goldie-the-wish-fish',
};

async function openHall(people = RICH.people) {
  const tab = await page.open();
  await tab.run(HELP);
  await tab.run(`setStock(${JSON.stringify({ ...RICH, people })}); game.hasGuard = ${people >= 50}`);
  await tab.run('window.requestAnimationFrame = () => 0'); // only the test moves the clock
  await tab.run('Promise.all(ALL_SHOWS.map(loadHallShow)).then(() => 1)');
  return tab;
}

test('every scene has its file, and every file is used', options, async () => {
  const tab = await openHall();
  const files = readdirSync(gameFile('hall-shows')).map((file) => file.replace('.js', '')).sort();
  assert.deepEqual(await tab.run('Object.keys(HALL_SHOWS).sort()'), files);
  const sounds = await tab.run('Object.values(HALL_SHOWS).flatMap(({ sounds = [] }) => sounds)');
  const recordings = readdirSync(gameFile('sound'));
  sounds.forEach((name) => assert.ok(recordings.includes(`${name}.mp3`), name));
  assert.ok(await tab.run('fishOfGeese() >= 0'), 'the fish still brings the geese');
});

for (const people of [120, 20]) {
  test(`every scene after a yes moves, ends, and leaves no traces, in a town of ${people}`, options, async () => {
    for (const [name, id] of Object.entries(AFTER_YES)) {
      const tab = await openHall(people);
      await tab.run(`SHOWS_AFTER_YES['${id}'].names = ['${name}']; bring('${id}', { visit: '${name}' === 'geese' ? fishOfGeese() : 0 })`);
      const lookBefore = await tab.run('game.queue.first.look.id');
      assert.equal(await tab.run('afterYes()'), true, name);
      const pictures = new Set();
      const { seconds } = await tab.run(`({ seconds: HALL_SHOWS['${name}'].seconds })`);
      for (let moment = 0; moment < 5; moment += 1) {
        pictures.add(await tab.run('pictureNow()'));
        await tab.run(`step(${seconds / 8})`);
      }
      assert.ok(pictures.size >= 3, `${name}: ${pictures.size}`);
      assert.equal(await tab.run('game.shows.isPlaying'), true, name);
      const after = await tab.run(`(() => {
        const guest = game.queue.first;
        step(${seconds / 2});
        const isGone = game.queue.first !== guest;
        const look = guest.look.id;
        const isPlaying = game.shows.isPlaying;
        goTo('asking', 'summary');
        step(8);
        return { isGone, look, isPlaying, traces: traces(), actors: game.shows.actors.length, shadows: SHADOWS.areDrawn };
      })()`);
      assert.deepEqual(after, { isGone: true, look: lookBefore, isPlaying: false, traces: 0, actors: 0, shadows: true }, name);
      await assertNoProblems(tab);
    }
  });
}

test('a tap ends a scene at any moment, and the guest goes', options, async () => {
  const tab = await openHall();
  for (const [name, id] of Object.entries(AFTER_YES)) {
    const ended = await tab.run(`(() => {
      SHOWS_AFTER_YES['${id}'].names = ['${name}'];
      if (game.isDayOver) { goTo('summary'); goOn(); }
      bring('${id}', { visit: '${name}' === 'geese' ? fishOfGeese() : 0 });
      const guest = game.queue.first;
      const hasBegun = afterYes();
      step(0.3);
      game.hurry();
      const isPlaying = game.shows.isPlaying;
      return { hasBegun, isPlaying, isGone: game.queue.first !== guest, traces: traces(), actors: game.shows.actors.length };
    })()`);
    assert.deepEqual(ended, { hasBegun: true, isPlaying: false, isGone: true, traces: 0, actors: 0 }, name);
  }
  await assertNoProblems(tab);
});

test('a scene comes only now and then, never after a no, and the fish has the geese only when she makes a wish come true', options, async () => {
  const tab = await openHall();
  const chosen = await tab.run(`(() => {
    const request = (id, visit = 0) => audience.guestBook.guests.get(id).visits[visit];
    const isChosen = (asked, id, accepted, chance) => {
      const plainRandom = Math.random;
      Math.random = () => chance;
      game.shows.chooseAfter({ ...asked, id }, accepted);
      Math.random = plainRandom;
      return game.shows.chosen !== null;
    };
    const dave = request('dozy-dave');
    const fish = 'goldie-the-wish-fish';
    const other = audience.guestBook.guests.get(fish).visits.findIndex((visit, index) => index !== fishOfGeese());
    return {
      lucky: isChosen(dave, 'dozy-dave', true, 0.2), unlucky: isChosen(dave, 'dozy-dave', true, 0.3), no: isChosen(dave, 'dozy-dave', false, 0),
      geese: isChosen(request(fish, fishOfGeese()), fish, true, 0.2), wish: isChosen(request(fish, other), fish, true, 0),
    };
  })()`);
  assert.deepEqual(chosen, { lucky: true, unlucky: false, no: false, geese: true, wish: false });
});

test('while Glenn speaks the picture trembles, now and then he comes apart, and the answer ends it', options, async () => {
  const tab = await openHall();
  for (const chance of [0.9, 0]) {
    const seen = await tab.run(`(() => {
      if (game.isDayOver) { goTo('summary'); goOn(); }
      bring('glitchy-glenn', { chance: ${chance} });
      const { seconds, isPlaying, isAfterAnswer } = game.shows;
      step(0.6);
      const isChanging = Boolean(game.shows.show);
      game.decide(true);
      const isStillPlaying = game.shows.isPlaying;
      goTo('arriving', 'evening');
      return { seconds, isPlaying, isAfterAnswer, isChanging, isStillPlaying, traces: traces(), actors: game.shows.actors.length };
    })()`);
    const seconds = chance === 0 ? 6 : 2.2;
    assert.deepEqual(seen, { seconds, isPlaying: true, isAfterAnswer: false, isChanging: true, isStillPlaying: false, traces: 0, actors: 0 });
  }
  const long = await tab.run(`(() => {
    if (game.isDayOver) { goTo('summary'); goOn(); }
    bring('glitchy-glenn', { chance: 0 });
    step(7);
    return { state: game.state, isPlaying: game.shows.isPlaying, traces: traces() };
  })()`);
  assert.deepEqual(long, { state: 'asking', isPlaying: false, traces: 0 });
  await assertNoProblems(tab);
});

test('whoever wants less motion sees none of them', options, async () => {
  const tab = await openHall();
  await tab.send('Emulation.setEmulatedMedia', LESS_MOTION);
  await tab.run("bring('glitchy-glenn')");
  assert.equal(await tab.run('game.shows.isPlaying'), false);
  await tab.run("game.decide(false); goTo('asking', 'summary')");
  await tab.run("if (game.isDayOver) goOn(); bring('dozy-dave')");
  assert.equal(await tab.run('afterYes()'), false);
  await assertNoProblems(tab);
});
