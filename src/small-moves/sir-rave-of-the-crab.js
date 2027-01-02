// Sir Rave of the Crab hears his own music: four beats down and up, and his eyes go from side to side. Then he stands still again.
{
  const BEAT_SECONDS = 0.5;
  const DANCE = { first: 1.5, every: 10, seconds: BEAT_SECONDS * 4 };
  const DEPTH = 1.5; // squares: the legs bend, the feet stay on the floor

  SMALL_MOVES['sir-rave-of-the-crab'] = (visitor) => ({
    pose(pose) {
      const moment = momentOf(visitor, DANCE);
      const beat = Math.floor((moment ?? 0) / BEAT_SECONDS);
      const gaze = beat % 2 === 1 ? 'back' : undefined;
      return { ...pose, gaze };
    },
    motion(motion) {
      const moment = momentOf(visitor, DANCE);
      if (moment === null) return motion;
      const shareOfBeat = (moment % BEAT_SECONDS) / BEAT_SECONDS;
      const down = smooth(arch(shareOfBeat));
      return { ...motion, sink: motion.sink + DEPTH * down };
    },
  });
}
