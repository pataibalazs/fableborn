// The hen on the roof of Osmund's village pecks twice. The houses do not move.
{
  const HABIT = { first: 1.5, every: 9, seconds: 1 };
  const PECKS = [[0.06, 'half'], [0.24, 'down'], [0.3, 'half'], [0.5, null], [0.56, 'half'], [0.74, 'down'], [0.8, 'half']];

  SMALL_MOVES['osmund-threeroof'] = (visitor) => ({
    pose(pose) {
      const moment = momentOf(visitor, HABIT);
      const hen = drawingAt(moment, PECKS);
      return hen ? { ...pose, hen } : pose;
    },
  });
}
