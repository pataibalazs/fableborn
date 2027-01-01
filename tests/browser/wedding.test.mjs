// Isabella Rose as the queen in the hall: she stands beside the throne, whispers about the secret group, and says nothing about others.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { options, realProblems, SIZES, useBrowser } from './realm-page.mjs';

const page = useBrowser();

// The king is married for some days, and somebody of the secret group stands before him ("isSecret"), or a usual guest.
const ASK = `var askAs = (isSecret) => {
  setStock({ gold: 900, bread: 300, wood: 300, people: 120, happiness: 60 });
  Object.assign(audience.guestBook.planner.history.get(WEDDING.guest), { visitsDone: 5, lastPlanned: -5 });
  game.lasting.renew(3);
  goTo('asking');
  const ready = audience.readyRequest;
  audience.readyRequest = (request) => request;
  const id = isSecret ? 'crown-apples' : 'mawrice';
  const { name, words, thanks, sorry, change } = isSecret ? CROWN_PEOPLE[id] : TODAYS_CAST.get(id).visits[0];
  const visitor = game.queue.first;
  visitor.request = { id, name: name ?? 'Mawrice', rank: 'common', words, thanks, sorry, change, changeIfRefused: {}, look: visitor.look };
  game.startAsking();
  audience.readyRequest = ready;
  wholeBubble();
}`;
const SHOWN = `(() => {
  const boxOf = (element) => { const { left, top, right, bottom } = element.getBoundingClientRect(); return { left, top, right, bottom }; };
  const whisper = document.querySelector('#whisper');
  const others = [...document.querySelectorAll('.stage button, .bubble, .stock')].filter((element) => element.checkVisibility({ visibilityProperty: true, opacityProperty: true }));
  const box = boxOf(whisper);
  const touches = others.filter((element) => {
    const other = boxOf(element);
    return other.left < box.right && other.right > box.left && other.top < box.bottom && other.bottom > box.top;
  });
  return { isHidden: whisper.hidden, text: whisper.textContent, box, touches: touches.map(({ id, className }) => id || className) };
})()`;

Object.entries(SIZES).forEach(([name, size]) => {
  test(`the whisper of the queen can be read and covers nothing, ${name}`, options, async () => {
    const tab = await page.open(size);
    await tab.run(ASK);
    await tab.run('askAs(true)');
    await tab.run("document.querySelector('#whisper').getAnimations().forEach((animation) => animation.finish())");
    const shown = await tab.run(SHOWN);
    assert.deepEqual([shown.isHidden, shown.text], [false, 'I would not trust this one.']);
    assert.deepEqual(shown.touches, []);
    const { left, top, right, bottom } = shown.box;
    assert.ok(left >= 0 && top >= 0 && right <= size.width && bottom <= size.height, JSON.stringify(shown.box));
    await tab.run('game.decide(false)');
    assert.equal(await tab.run("document.querySelector('#whisper').hidden"), true);
    assert.deepEqual(realProblems(tab), []);
  });
});

test('she says nothing about a usual guest, and she wears her crown in the hall', options, async () => {
  const tab = await page.open();
  await tab.run(ASK);
  await tab.run('askAs(false)');
  assert.equal((await tab.run(SHOWN)).isHidden, true);
  const look = await tab.run("audience.personOf(WEDDING.guest).look === TODAYS_LOOKS['florian-holdstill queen']");
  assert.equal(look, true);
  assert.deepEqual(realProblems(tab), []);
});

test('from the morning after the wedding she stands where the guard stood, and on an upright phone beside the steps', options, async () => {
  const placeIn = async (size) => {
    const tab = await page.open(size);
    await tab.run(ASK);
    await tab.run('setStock({ gold: 900, bread: 300, wood: 300, people: 120, happiness: 60 }); game.morningStock = game.stock.amounts(); game.welcomeGuard()');
    const before = await tab.run('game.hasGuard');
    await tab.run('askAs(false); game.welcomeGuard()');
    const [after, distance] = await tab.run('[game.hasGuard, Math.abs(game.lasting.residents.find((one) => one instanceof Queen).x - game.guard.x)]');
    return [before, after, distance < 5];
  };
  assert.deepEqual(await placeIn(SIZES.wide), [true, false, true]);
  assert.deepEqual(await placeIn(SIZES.upright), [true, false, false]);
});
