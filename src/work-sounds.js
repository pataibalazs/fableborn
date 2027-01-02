// What is heard while the woodcutters work. Every sound belongs to a moment of a movement that is seen: each hit of an axe, each tree that
// falls and each log that lands on the cart, see cutterRound(). Nothing is left out, but the more people work, the softer each of them is.
const WORK_SOUNDS = {
  chop: { file: 'chop', volume: 0.15 },
  tree: { file: 'treefall', volume: 0.16 }, // it cracks, and the tree lands at the end of it
  log: { file: 'log1', volume: 0.12 },
};
const WORK_TONES = 1; // half tones up or down, so no two are the same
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
    const names = [...others, ...heard.map(({ name }) => name)];
    const softer = 1 / Math.sqrt(Math.max(1, rounds.length));
    names.forEach((name) => this.play(name, softer));
  }

  // One that is not loaded yet is left out: it would come too late.
  play(name, softer) {
    const { file, volume } = WORK_SOUNDS[name];
    if (!sound.canPlayNow(file)) return;
    const tone = randomBetween(-WORK_TONES, WORK_TONES);
    sound.play(file, { volume: volume * softer, tone });
  }
}
