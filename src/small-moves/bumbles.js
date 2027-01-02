// The bumblebee beats his wings for a moment, rises, holds them still and sinks slowly. And now and then he forgets to fly.
{
  const FLIGHT = { seconds: 2.4, beating: 0.6, height: 1.3 }; // one breath in the air
  const BEATS = 6; // per second
  const FALL = { wait: 0.15, seconds: 0.3, squares: 7 };
  const ON_FLOOR = { until: 1.5, blinks: [0.62, 0.9], blinkSeconds: 0.12 };
  const RISE = { seconds: 0.6 };
  const HABIT = { first: 2, every: 14, seconds: ON_FLOOR.until + RISE.seconds };
  const CATCH_UP = 0.5; // seconds until he is up again when the king answers meanwhile

  const isBlinkingAt = (moment) => ON_FLOOR.blinks.some((start) => moment >= start && moment < start + ON_FLOOR.blinkSeconds);

  // How far he has fallen, from 0 to 1: faster and faster, and softly up again.
  function fallenAt(moment) {
    const falling = shareOf(moment, FALL.wait, FALL.seconds);
    const rising = shareOf(moment, ON_FLOOR.until, RISE.seconds);
    return falling * falling * (1 - smooth(rising));
  }

  function hoverAt(time) {
    const inBreath = time % FLIGHT.seconds;
    const rising = shareOf(inBreath, 0, FLIGHT.beating);
    const sinking = shareOf(inBreath, FLIGHT.beating, FLIGHT.seconds - FLIGHT.beating);
    return FLIGHT.height * (smooth(rising) - smooth(sinking));
  }

  SMALL_MOVES.bumbles = (visitor) => {
    let fallen = 0;
    let lastMoment = 0; // the time of the visitor when the habit was last seen

    const momentNow = () => momentOf(visitor, HABIT);
    const fallenNow = (moment) => {
      if (moment !== null) {
        fallen = fallenAt(moment);
        lastMoment = visitor.time;
        return fallen;
      }
      const caughtUp = shareOf(visitor.time, lastMoment, CATCH_UP);
      return fallen * (1 - smooth(caughtUp));
    };
    const isBeating = (moment) => {
      if (visitor.isWalking) return true;
      if (moment !== null) return moment >= ON_FLOOR.until - 0.1;
      if (fallenNow(moment) > 0) return true;
      return visitor.time % FLIGHT.seconds < FLIGHT.beating && !wantsLessMotion.matches;
    };

    return {
      pose(pose) {
        const moment = momentNow();
        const areWingsDown = moment !== null && moment < ON_FLOOR.until - 0.1;
        const isDownbeat = isBeating(moment) && Math.floor(visitor.time * BEATS * 2) % 2 === 1;
        const wings = areWingsDown || isDownbeat ? 'low' : undefined;
        const eyesClosed = pose.eyesClosed || (moment !== null && isBlinkingAt(moment));
        return { ...pose, legs: 'stand', wings, eyesClosed };
      },
      // He falls with "sink" and not with a negative "lift": the shadow keeps its size then.
      motion(motion) {
        if (wantsLessMotion.matches) return { ...motion, sink: 0 };
        const usualHover = hoverOf(visitor.look, visitor.time);
        const share = fallenNow(momentNow());
        const lift = motion.lift - usualHover + hoverAt(visitor.time) * (1 - share);
        const crouch = visitor.isWalking ? 0 : motion.sink;
        return { lift, sink: crouch + FALL.squares * share, headDrop: motion.headDrop };
      },
    };
  };
}
