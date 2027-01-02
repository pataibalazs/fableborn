// Grumbold stamps in: his feet and his fists go by turns, see troll() in cast/evening-looks.js.
SMALL_MOVES.grumbold = (visitor) => ({
  pose: (pose) => (visitor.isWalking ? { ...pose, otherFoot: movesOtherFoot(visitor) } : pose),
  motion: (motion) => (visitor.isWalking ? { ...motion, sink: 0 } : motion), // the drawings sink by themselves
});
