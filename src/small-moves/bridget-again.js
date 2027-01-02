// The end of Bridget's veil stays one square behind while she walks, and falls into its place soon after she has stopped.
{
  const FALLS_AFTER = 0.3; // seconds
  SMALL_MOVES['bridget-again'] = (visitor) => {
    let hasWalked = false;
    return {
      pose(pose) {
        hasWalked = hasWalked || visitor.isWalking;
        const isBehind = hasWalked && visitor.stoodFor < FALLS_AFTER;
        return isBehind ? { ...pose, veilBehind: 1 } : pose;
      },
    };
  };
}
