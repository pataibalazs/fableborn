// Coughing Carl coughs twice, and his flies jump away from him. They are alive, so they always fly a little.
{
  const COUGH = 0.12; // seconds
  const PAUSE = 0.15;
  const SECOND = COUGH + PAUSE;
  const SCATTER = { seconds: 0.6, squares: 2.5 };
  const HABIT = { first: 1, every: 11, seconds: SECOND + SCATTER.seconds };
  const COUGHS = [[COUGH, 'cough'], [SECOND, null], [SECOND + COUGH, 'cough']];
  // Where they are, in squares from his middle and above the floor, and how they fly.
  const FLIES = [
    { x: 10, y: -23, wide: 1.6, high: 1, speed: 1.3, phase: 0 },
    { x: -9, y: -29, wide: 1.2, high: 1.4, speed: 1.1, phase: 2 },
    { x: 8, y: -32, wide: 1.8, high: 0.8, speed: 0.9, phase: 4 },
  ];
  const HEAD = { x: 0, y: -24 };

  // From 0 to 1 and back: quickly away with a cough, slowly home.
  const scatteredAt = (moment) => {
    if (moment === null) return 0;
    const sinceCough = moment < SECOND ? moment : moment - SECOND;
    const away = shareOf(sinceCough, 0, COUGH);
    const home = shareOf(sinceCough, COUGH, SCATTER.seconds - COUGH);
    const atStart = moment < SECOND ? 0 : 0.6; // the second cough finds them on their way home
    return Math.max(atStart, smooth(away)) * (1 - smooth(home));
  };

  SMALL_MOVES['coughing-carl'] = (visitor) => {
    const momentNow = () => momentOf(visitor, HABIT);
    const placeOfFly = ({ x, y, wide, high, speed, phase }) => {
      const scattered = scatteredAt(momentNow()) * SCATTER.squares;
      const awayX = Math.sign(x - HEAD.x) * scattered;
      const awayY = Math.sign(y - HEAD.y) * scattered;
      const time = wantsLessMotion.matches ? 0 : visitor.time;
      const roundX = wide * Math.sin(time * speed * 2 + phase);
      const roundY = high * Math.sin(time * speed * 3 + phase * 2);
      return { x: visitor.x + x + roundX + awayX, y: visitor.y + y + roundY + awayY };
    };
    return {
      pose(pose) {
        const isCoughing = drawingAt(momentNow(), COUGHS) === 'cough';
        const eyesClosed = pose.eyesClosed || isCoughing;
        return { ...pose, withoutFlies: true, isCoughing, eyesClosed };
      },
      front(painter) {
        const places = FLIES.map(placeOfFly);
        places.forEach(({ x, y }) => painter.rect(x, y, 1, 1, OUTLINE));
      },
    };
  };
}
