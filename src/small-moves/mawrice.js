// Mawrice stamps in, one heavy leg after the other. When he stops he stands like the rock that he is.
SMALL_MOVES.mawrice = (visitor) => ({
  pose: (pose) => ({ ...pose, isOtherStep: visitor.isWalking && movesOtherFoot(visitor) }),
});
