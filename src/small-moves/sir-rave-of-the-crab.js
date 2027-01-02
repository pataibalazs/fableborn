// Sir Rave of the Crab hears his own music: four beats down and up, and his eyes go from side to side. Then he stands still again. In the
// middle of his rest he closes one claw slowly, keeps it shut for a moment, and it springs open. The next time it is the other one.
{
  const BEAT_SECONDS = 0.5;
  const EVERY = 10;
  const DANCE = { first: 1.5, every: EVERY, seconds: BEAT_SECONDS * 4 };
  const DEPTH = 1.5; // squares: the legs bend, the feet stay on the floor
  const SNAP = { first: 6, every: EVERY, seconds: 1.4 };
  const SNAP_DRAWINGS = [[0.3, 'half'], [1.2, 'shut'], [1.4, 'wide']]; // see drawingAt()

  SMALL_MOVES['sir-rave-of-the-crab'] = (visitor) => {
    let side = 'right';
    let wasSnapping = false;

    const clawsNow = () => {
      const moment = momentOf(visitor, SNAP);
      const state = drawingAt(moment, SNAP_DRAWINGS);
      const isSnapping = state !== undefined;
      const begins = isSnapping && !wasSnapping;
      if (begins) side = side === 'right' ? 'left' : 'right';
      wasSnapping = isSnapping;
      return isSnapping ? { side, state } : undefined;
    };

    return {
      pose(pose) {
        const moment = momentOf(visitor, DANCE);
        const beat = Math.floor((moment ?? 0) / BEAT_SECONDS);
        const gaze = beat % 2 === 1 ? 'back' : undefined;
        return { ...pose, gaze, claws: clawsNow() };
      },
      motion(motion) {
        const moment = momentOf(visitor, DANCE);
        if (moment === null) return motion;
        const shareOfBeat = (moment % BEAT_SECONDS) / BEAT_SECONDS;
        const down = smooth(arch(shareOfBeat));
        return { ...motion, sink: motion.sink + DEPTH * down };
      },
    };
  };
}
