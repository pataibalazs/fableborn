// The third button (S): the flirt, how luck decides, and the ideas that nobody has in the game before the owner has picked them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadGame } from './load-game.mjs';

const IDEAS = ['ragnar-lothbrok', 'grumbold', 'don-banana', 'griselda-the-witch', 'kingsley-knockoff', 'madame-dusa', 'tax-collector', 'angry-villagers', 'neighbour', 'late-dice'];
const RICH = { gold: 3000, bread: 300, wood: 300, people: 60, happiness: 60 };
const POOR = { gold: 0, bread: 0, wood: 0, people: 12, happiness: 40 };
const DAY = 30;
const WITHOUT_SERVER = ['src/day-plan.js'];
const plain = (value) => JSON.parse(JSON.stringify(value));

const DICE_ROUND = { round: 1, offer: { from: 8, times: 1 }, faces: [2, 3], comesDay: DAY };
const RUNNING = { neighbour: { beginDay: DAY, evenings: 5, rival: 93, isOn: false }, dice: DICE_ROUND };

// Somebody stands before the king, in a game where these ids are picked.
function standsThere(id, amounts, { picked = IDEAS } = {}) {
  const run = loadGame({ without: WITHOUT_SERVER });
  run(`approvedThirds.push(...${JSON.stringify(picked)}); var audience = new Audience(); audience.late.running = ${JSON.stringify(RUNNING)};`);
  run("Object.assign(audience.late.expected, { neighbour: 'neighbour', 'late-dice': 'dice' });");
  run(`var request = audience.guestBook.guests.has('${id}') ? audience.guestBook.requestOf('${id}') : realmRequest({ id: '${id}' });`);
  run(`var ready = audience.readyRequest(request, ${DAY}, ${JSON.stringify(amounts)});`);
  return run;
}
const thirdOf = (id, amounts, more) => plain(standsThere(id, amounts, more)('ready.third ?? null'));

test('nobody has an idea of the list in the game before he is picked', () => {
  const run = loadGame({ without: WITHOUT_SERVER });
  assert.deepEqual(plain(run('approvedThirds')), []);
  assert.deepEqual(plain(run('Object.keys(THIRD_IDEAS)')), IDEAS);
  IDEAS.forEach((id) => assert.equal(thirdOf(id, RICH, { picked: [] }), null, id));
});

test('only Lumber Jill has a third button now, with a new answer on every visit, and it is no yes', () => {
  const run = loadGame({ without: WITHOUT_SERVER });
  const withThird = plain(run('[...TODAYS_CAST.values()].filter(({ visits }) => visits.some(({ third }) => third)).map(({ id }) => id)'));
  assert.deepEqual(withThird, ['lumber-jill']);
  const visits = plain(run("TODAYS_CAST.get('lumber-jill').visits"));
  const answers = visits.map(({ third }) => third.thanks);
  assert.equal(new Set(answers).size, visits.length);
  const pressed = plain(run("withThird(TODAYS_CAST.get('lumber-jill').visits[0])"));
  assert.deepEqual([pressed.sorry, pressed.changeIfRefused, pressed.isThird, pressed.moodOfThird], [answers[0], { happiness: 1 }, true, 'happy']);
});

test('luck chooses among the outcomes by their shares', () => {
  const run = loadGame({ without: WITHOUT_SERVER });
  const thanksAt = (luck) => run(`withThird({ third: { outcomes: [{ share: 0.3, thanks: 'one' }, { share: 0.7, thanks: 'two' }] } }, ${luck}).sorry`);
  assert.deepEqual([0, 0.29, 0.3, 0.999].map(thanksAt), ['one', 'one', 'two', 'two']);
});

test('every idea has a short label, all its answers, shares that make one whole, and a rich king can pay it', () => {
  IDEAS.forEach((id) => {
    const third = thirdOf(id, RICH);
    assert.ok(third, id);
    const { label, outcomes = [{ ...third, share: 1 }] } = third;
    const shares = outcomes.reduce((sum, { share }) => sum + share, 0);
    assert.ok(label.length <= 15, label);
    assert.ok(Math.abs(shares - 1) < 1e-9, id);
    outcomes.forEach(({ thanks, evening }) => {
      assert.doesNotMatch(thanks, /\bI am\b/, 'his name stands above the bubble');
      assert.ok(thanks.length <= 66 && !/[{}]/.test(thanks), thanks);
      if (evening) assert.ok(evening.line.length <= 80, evening.line);
    });
  });
});

test('a poor king is not offered what he could not pay', () => {
  const without = IDEAS.filter((id) => thirdOf(id, POOR) === null);
  ['griselda-the-witch', 'kingsley-knockoff', 'madame-dusa', 'angry-villagers', 'neighbour', 'late-dice'].forEach((id) => assert.ok(without.includes(id), id));
});

test('with the dice turned around the king wins the stake when the player would have won', () => {
  const third = thirdOf('late-dice', RICH); // five is less than eight
  assert.deepEqual([third.change, third.dice], [{ gold: 300 }, { faces: [2, 3] }]);
  assert.match(third.thanks, /5\..*300 gold/);
});

test('the doubled bet pays a thousand gold, and the usual one still five hundred', () => {
  const endOfBetAfter = (answer) => {
    const run = standsThere('neighbour', RICH);
    run(`audience.late.record(${answer}, { day: ${DAY}, accepted: ${answer === 'ready'}, amounts: ${JSON.stringify(RICH)} });`);
    const own = plain(run('audience.late.running.neighbour'));
    const end = run(`endOfBet({ ...${JSON.stringify(own)}, rival: 10 }, ${JSON.stringify(RICH)})`);
    return end.change.gold;
  };
  assert.deepEqual([endOfBetAfter('withThird(ready)'), endOfBetAfter('ready')], [1000, 500]);
});

test('what the evening brings is told on a card of its own', () => {
  const run = standsThere('grumbold', RICH);
  run('audience.beginThird(withThird(ready, 0));');
  const evening = plain(run(`audience.endDay(${DAY}, ${JSON.stringify(RICH)}); audience.effects.arrived.find(({ id }) => id === 'grumbold')`));
  assert.deepEqual(evening.change, { wood: 40, happiness: 3 });
  assert.match(evening.line, /carried whole trees/);
});
