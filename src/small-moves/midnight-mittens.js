// Midnight Mittens walks in on four legs, sits down, and now and then flicks the tip of his tail. Everything else keeps still.
{
  const SITTING_DOWN_SECONDS = 0.14;
  const FLICK = { first: 1.5, every: 7, seconds: 0.6 };
  const FLICK_DRAWINGS = [[0.12, 'out'], [0.4, 'up'], [0.55, 'out']]; // see drawingAt()

  function tailOf(visitor) {
    const moment = momentOf(visitor, FLICK);
    return drawingAt(moment, FLICK_DRAWINGS);
  }

  SMALL_MOVES['midnight-mittens'] = (visitor) => ({
    pose(pose) {
      const { isWalking, stoodFor } = visitor;
      const isSittingDown = !isWalking && stoodFor < SITTING_DOWN_SECONDS;
      return { ...pose, isOtherStep: visitor.isWalking && movesOtherFoot(visitor), isSittingDown, tail: tailOf(visitor) };
    },
  });
}
