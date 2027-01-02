// The fish in Old Nemo's hand is still alive: it wriggles.
{
  const HABIT = { first: 1.5, every: 9, seconds: 0.4 };
  const WRIGGLE = [[0.1, -1], [0.2, 1], [0.3, -1]]; // how much lower its front half is

  SMALL_MOVES['old-nemo'] = (visitor) => ({
    pose(pose) {
      const moment = momentOf(visitor, HABIT);
      const fish = drawingAt(moment, WRIGGLE);
      return fish ? { ...pose, fish } : pose;
    },
  });
}
