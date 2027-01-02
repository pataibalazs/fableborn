// The hair of Madame Dusa is alive: the snakes sway slowly all the time, always only one of them at a moment. Now and then one of
// the two upper ones shows its tongue.
{
  const COUNTS = 16; // see SNAKES in cast/medusa-looks.js
  const COUNT_SECONDS = 0.25;
  const COUNTS_IN_A_STEP = 2; // fewer drawings while she walks
  const TONGUE = { first: 1.5, every: 6, seconds: 0.55 };
  const TONGUE_SHOWS = [{ from: 0, to: 0.2 }, { from: 0.32, to: 0.55 }]; // seconds
  const UPPER_SNAKES = ['upperLeft', 'upperRight'];

  SMALL_MOVES['madame-dusa'] = (visitor) => {
    let turn = 0;
    let wasShowing = false;

    const countNow = () => {
      const count = Math.floor(visitor.time / COUNT_SECONDS) % COUNTS;
      return visitor.isWalking ? count - (count % COUNTS_IN_A_STEP) : count;
    };
    const tongueNow = () => {
      const moment = momentOf(visitor, TONGUE);
      const isShowing = moment !== null;
      if (wasShowing && !isShowing) turn = 1 - turn; // the other one next time
      wasShowing = isShowing;
      const isOut = isShowing && TONGUE_SHOWS.some(({ from, to }) => moment >= from && moment < to);
      return isOut ? UPPER_SNAKES[turn] : undefined;
    };

    return {
      pose(pose) {
        const snakes = wantsLessMotion.matches ? 0 : countNow();
        return { ...pose, snakes, tongue: tongueNow() };
      },
    };
  };
}
