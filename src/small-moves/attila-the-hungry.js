// The horse of Attila the Hungry walks on four legs, and when nobody talks it scrapes the floor with a front hoof, twice.
{
  const SCRAPE_SECONDS = 0.5;
  const SCRAPE = [[0.14, 'up'], [0.21, 'front'], [0.28, undefined], [0.4, 'back']]; // the drawings of the hoof, see drawingAt()
  const HABIT = { first: 1.5, every: 10, seconds: SCRAPE_SECONDS * 2 };

  function pawOf(visitor) {
    const moment = momentOf(visitor, HABIT);
    const inScrape = moment === null ? null : moment % SCRAPE_SECONDS;
    return drawingAt(inScrape, SCRAPE);
  }

  SMALL_MOVES['attila-the-hungry'] = (visitor) => ({
    pose: (pose) => ({ ...pose, isOtherStep: visitor.isWalking && movesOtherFoot(visitor), paw: pawOf(visitor) }),
  });
}
