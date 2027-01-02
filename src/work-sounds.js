// What is heard while somebody works in the bakery or in the forest. Every sound belongs to a moment of a movement that is seen, see
// cutterRound() and crewRound(), so the two never drift apart. However many people work, there are only a few sounds, with rests between.
// isCommon: it happens so often that it waits longer for its turn. apart: at least so many seconds from one to the next of the same kind
const WORK_SOUNDS = {
  chop: { file: 'chop', volume: 0.13, isCommon: true },
  tree: { file: 'treefall', volume: 0.16, apart: 8 }, // of five woodcutters somebody fells one every other second
  log: { file: 'log1', volume: 0.12 },
  dough: { file: 'dough', volume: 0.13 }, // it is put on the table
  catch: { file: 'dough', volume: 0.07, tone: 3, isCommon: true }, // it comes down from the air into two hands
  oven: { file: 'oven', volume: 0.1 },
  rack: { file: 'sit', volume: 0.08, tone: 4 },
};
const WORK_REST = { least: 1.6, most: 4.4 }; // seconds from one sound to the next; the longer ones are for the common sounds
const WORK_BEGINS = 1; // seconds after the king has come in
const WORK_TONES = 1.5; // half tones up or down, so no two are the same
const LONGEST_PICTURE = 0.5; // seconds; after a longer one nobody has seen what happened

// Whether a moment that comes back in every round lies between the last picture and this one.
function isMomentPassed(at, round, before, now) {
  const roundsBefore = Math.floor((before - at) / round);
  const roundsNow = Math.floor((now - at) / round);
  return roundsNow > roundsBefore;
}

// When a step begins, in seconds of its round.
function startOfStep(steps, wanted) {
  const index = steps.findIndex(({ name }) => name === wanted);
  const earlier = steps.slice(0, index);
  return earlier.reduce((sum, { seconds }) => sum + seconds, 0);
}

class WorkSounds {
  constructor() {
    this.enter();
  }

  // The king comes in, and the clock of the room begins again.
  enter() {
    this.time = 0;
    this.lastAt = WORK_BEGINS - WORK_REST.least;
    this.rest = WORK_REST.least; // for the next common sound
    this.lastOf = new Map(); // name -> when it was heard
  }

  // rounds: { pace, head, seconds, moments: [{ name, at }] } for everybody who works. others: names of what has just happened besides.
  update(time, rounds, others = []) {
    const before = this.time;
    const passed = time - before;
    this.time = time;
    const isSeen = passed > 0 && passed <= LONGEST_PICTURE;
    if (!isSeen) return;
    const heard = rounds.flatMap(({ pace, head, seconds, moments }) => {
      const from = before * pace + head;
      const to = time * pace + head;
      return moments.filter(({ at }) => isMomentPassed(at, seconds, from, to));
    });
    const happened = [...others, ...heard.map(({ name }) => name)];
    const names = happened.filter((name) => this.isItsTurn(name));
    const rareOne = names.find((name) => !WORK_SOUNDS[name].isCommon);
    const name = rareOne ?? names[0];
    if (name) this.play(name);
  }

  // A sound that comes too soon after the last one is left out, and so is one that is not loaded yet: it would come too late.
  isItsTurn(name) {
    const { file, isCommon = false, apart = 0 } = WORK_SOUNDS[name];
    const rest = isCommon ? this.rest : WORK_REST.least;
    const lastOfThese = this.lastOf.get(name) ?? -Infinity;
    const hasRested = this.time - this.lastAt >= rest && this.time - lastOfThese >= apart;
    return hasRested && sound.canPlayNow(file);
  }

  play(name) {
    const { file, volume, tone = 0 } = WORK_SOUNDS[name];
    const change = randomBetween(-WORK_TONES, WORK_TONES);
    this.lastAt = this.time;
    this.lastOf.set(name, this.time);
    this.rest = randomBetween(WORK_REST.least, WORK_REST.most);
    sound.play(file, { volume, tone: tone + change });
  }
}
