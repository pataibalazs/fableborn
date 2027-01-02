// The painted beast: one of the two children ducks behind the wood and looks out again, by turns left and right. The real one has no
// habit, it walks on its fists: whoever knows the children sees the difference.
{
  const HABIT = { first: 2, every: 9, seconds: 1.5 };
  const DUCKS = [[0.1, 'low'], [0.9, 'gone'], [1.5, 'eyes']];

  const paintedBeast = (visitor) => {
    let side = 'right';
    let isDucking = false;
    return {
      pose(pose) {
        const moment = momentOf(visitor, HABIT);
        const step = drawingAt(moment, DUCKS);
        const begins = Boolean(step) && !isDucking;
        if (begins) side = side === 'right' ? 'left' : 'right';
        isDucking = Boolean(step);
        return step ? { ...pose, ducking: `${side} ${step}` } : pose;
      },
    };
  };

  const realBeast = (visitor) => ({
    pose: (pose) => (visitor.isWalking ? { ...pose, otherFoot: movesOtherFoot(visitor) } : pose),
    motion: (motion) => (visitor.isWalking ? { ...motion, sink: 0 } : motion), // the drawings sink by themselves
  });

  SMALL_MOVES['horrible-beast'] = (visitor) => {
    const isReal = visitor.look === TODAYS_LOOKS['horrible-beast real'];
    return isReal ? realBeast(visitor) : paintedBeast(visitor);
  };
}
