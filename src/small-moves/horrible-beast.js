// The real beast walks on its fists: whoever knows the painted one of the children sees the difference.
SMALL_MOVES['horrible-beast'] = (visitor) => {
  const isReal = visitor.look === TODAYS_LOOKS['horrible-beast real'];
  if (!isReal) return null;
  return {
    pose: (pose) => (visitor.isWalking ? { ...pose, otherFoot: movesOtherFoot(visitor) } : pose),
    motion: (motion) => (visitor.isWalking ? { ...motion, sink: 0 } : motion), // the drawings sink by themselves
  };
};
