// The wish fish swims one lap in her bowl now and then: ahead, she turns, back, she turns, home. Then a bubble goes up.
// In between she floats slowly. The bowl and the cart are solid.
{
  const LAP = [ // [seconds, the pose of the fish]; between the walls of the bowl she has two squares on each side
    [0.24, { view: 'ahead', shift: 1, drop: 0 }], [0.34, { view: 'ahead', shift: 2, drop: 0 }], [0.14, { view: 'turning', shift: 2, drop: 0 }],
    [0.24, { view: 'back', shift: 1, drop: 0 }], [0.18, { view: 'back', shift: 0, drop: 0 }], [0.24, { view: 'back', shift: -1, drop: 0 }],
    [0.38, { view: 'back', shift: -2, drop: 0 }], [0.14, { view: 'turning', shift: -2, drop: 0 }],
    [0.24, { view: 'ahead', shift: -1, drop: 0 }],
  ];
  const LOW = { view: 'ahead', shift: 0, drop: 1 }; // she floats up and down, and after a no she stays down
  const FLOAT = { every: 4.4 }; // seconds
  const LAP_SECONDS = LAP.reduce((sum, [seconds]) => sum + seconds, 0);
  const BUBBLE = { start: LAP_SECONDS + 0.25, seconds: 0.8, column: 29, mouthRow: 35, surfaceRow: 31 };
  const HABIT = { first: 1, every: 13, seconds: BUBBLE.start + BUBBLE.seconds };

  const swimAt = (time) => {
    let end = 0;
    const part = LAP.find(([seconds]) => {
      end += seconds;
      return time < end;
    });
    return part?.[1];
  };

  SMALL_MOVES['goldie-the-wish-fish'] = (visitor) => {
    const momentNow = () => momentOf(visitor, HABIT);
    const floating = () => {
      const isLow = visitor.time % FLOAT.every > FLOAT.every / 2;
      const isCalm = visitor.isWalking || wantsLessMotion.matches;
      return isLow && !isCalm ? LOW : undefined;
    };
    return {
      pose(pose) {
        const moment = momentNow();
        const isSad = visitor.reaction === 'sad' && visitor.reactionTime > 0;
        const legs = visitor.isWalking ? pose.legs : 'stand';
        const lap = moment === null ? undefined : swimAt(moment);
        const swim = isSad ? LOW : lap ?? floating();
        return { ...pose, legs, swim };
      },
      motion: ({ lift }) => ({ lift, sink: 0, headDrop: 0 }),
      front(painter, light, motion) {
        const moment = momentNow();
        const share = moment === null ? 0 : shareOf(moment, BUBBLE.start, BUBBLE.seconds);
        if (share <= 0 || share >= 1) return;
        const row = BUBBLE.mouthRow + (BUBBLE.surfaceRow - BUBBLE.mouthRow) * share;
        const { x, y } = placeOnVisitor(visitor, BUBBLE.column, row, motion);
        const left = visitor.flipped ? x - 1 : x;
        painter.rect(left, y, 1, 1, '#ffffff');
      },
    };
  };
}
