// Shady Sid comes with a closed coat. Only before the king he opens it and shows what he sells, and after the answer he shuts it.
{
  const AJAR_SECONDS = 0.12;

  function coatOf(visitor) {
    const { isWalking, stoodFor, reaction, reactionTime } = visitor;
    const isShowing = isBeforeKing(visitor) && !isWalking;
    if (!isShowing) return 'closed';
    const isShutting = reaction && reactionTime >= 0;
    const sinceChange = isShutting ? reactionTime : stoodFor;
    const isOnItsWay = sinceChange < AJAR_SECONDS && !wantsLessMotion.matches;
    if (isOnItsWay) return 'ajar';
    return isShutting ? 'closed' : undefined; // the open coat is his usual drawing
  }

  SMALL_MOVES['shady-sid'] = (visitor) => ({
    pose: (pose) => ({ ...pose, isOtherStep: visitor.isWalking && movesOtherFoot(visitor), coat: coatOf(visitor) }),
  });
}
