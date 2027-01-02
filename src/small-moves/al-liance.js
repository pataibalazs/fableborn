// The flag of Al Liance: one wave after the other while he walks, and a single one now and then while he stands. An envoy with a movement
// of his own in small-moves/ can have it, too: { ...pose, wave: waveOfFlag(visitor) }.
function waveOfFlag(visitor) {
  const HABIT = { first: 2, every: 9, seconds: 1.2 };
  const WAVE = [[0.18, 'begins'], [0.5, 'both'], [0.68, 'ends']];
  if (wantsLessMotion.matches) return undefined;
  const walkingMoment = visitor.time % HABIT.seconds;
  const moment = visitor.isWalking ? walkingMoment : momentOf(visitor, HABIT);
  return drawingAt(moment, WAVE);
}

SMALL_MOVES['al-liance'] = (visitor) => ({
  pose(pose) {
    const wave = waveOfFlag(visitor);
    return wave ? { ...pose, wave } : pose;
  },
});
