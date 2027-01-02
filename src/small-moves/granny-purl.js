// Granny Turbo warms up for her record: six quick steps on the spot, and then she stands quite still.
{
  const STEPS = 6;
  const HABIT = { first: 1.5, every: 10, seconds: 0.9 };
  const DRAWINGS = ['kneeUp', 'kickBack']; // one for each step, by turns, see cast/village.js

  SMALL_MOVES['granny-purl'] = (visitor) => {
    const stepNow = () => {
      const moment = momentOf(visitor, HABIT);
      return moment === null ? null : (moment / HABIT.seconds) * STEPS;
    };
    return {
      pose(pose) {
        const step = stepNow();
        if (step === null) return pose;
        const drawing = Math.floor(step) % DRAWINGS.length;
        return { ...pose, legs: DRAWINGS[drawing] };
      },
      motion(motion) {
        const step = stepNow();
        if (step === null) return motion;
        const sink = WALK_SINK * (0.5 + 0.5 * Math.cos(step * 2 * Math.PI));
        return { ...motion, sink: motion.sink + sink };
      },
    };
  };
}
