// One of the black spots on Gubert's coat is a beetle: it puts out its feelers, crawls a little way, and is a spot again. The next time it
// crawls home.
{
  const WAY = 3; // squares
  const AWAKE = 0.35; // seconds, before and after the way
  const SQUARE = 0.25; // seconds for one square
  const HABIT = { first: 1.5, every: 9, seconds: AWAKE * 2 + SQUARE * WAY };

  SMALL_MOVES['barnaby-bugg'] = (visitor) => {
    let gone = 0; // how far it is from its usual place
    let way = null; // 'forward' or 'home' while it is awake
    return {
      pose(pose) {
        const moment = momentOf(visitor, HABIT);
        if (moment === null) {
          way = null;
          return gone === 0 ? pose : { ...pose, beetle: [gone] };
        }
        way ??= gone < WAY / 2 ? 'forward' : 'home';
        const steps = Math.ceil((moment - AWAKE) / SQUARE);
        const walked = clamp(steps, 0, WAY);
        gone = way === 'forward' ? Math.max(gone, walked) : Math.min(gone, WAY - walked);
        return { ...pose, beetle: [gone, way] };
      },
    };
  };
}
