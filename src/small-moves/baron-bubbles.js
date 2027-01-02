// Baron Bubbles squeezes his rubber duck twice. Only the first time in a visit it squeaks, very quietly.
{
  const SQUEEZE = 0.18; // seconds
  const PAUSE = 0.25;
  const SECOND = SQUEEZE + PAUSE;
  const HABIT = { first: 1, every: 11, seconds: SECOND + SQUEEZE };
  const DUCK = [[SQUEEZE, 'flat'], [SECOND, 'round'], [SECOND + SQUEEZE, 'flat']];
  const SQUEAK = { from: 1250, to: 1750, seconds: 0.12, shape: 'triangle', volume: 0.05 };

  SMALL_MOVES['baron-bubbles'] = (visitor) => {
    let hasSqueaked = false;
    const squeak = () => {
      hasSqueaked = true;
      sound.slide(SQUEAK);
      sound.slide({ ...SQUEAK, delay: SECOND });
    };
    return {
      pose(pose) {
        const moment = momentOf(visitor, HABIT);
        const shape = drawingAt(moment, DUCK);
        const isFirst = Boolean(shape) && !hasSqueaked && isBeforeKing(visitor);
        if (isFirst) squeak();
        return shape === 'flat' ? { ...pose, isDuckSqueezed: true } : pose;
      },
    };
  };
}
