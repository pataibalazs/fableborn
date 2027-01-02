// Giga Chadwick shows his muscle, and his teeth shine for a moment.
{
  const HABIT = { first: 1.5, every: 10, seconds: 1.4 };
  const ARM = [[0.1, 'half'], [1.3, 'up'], [1.4, 'half']];
  const SHINE = { start: 0.45, end: 0.65 };

  SMALL_MOVES['count-valentin-plumeworth'] = (visitor) => ({
    pose(pose) {
      const moment = momentOf(visitor, HABIT);
      const muscle = drawingAt(moment, ARM);
      if (!muscle) return pose;
      const isShining = moment >= SHINE.start && moment < SHINE.end;
      return { ...pose, muscle, isShining };
    },
  });
}
