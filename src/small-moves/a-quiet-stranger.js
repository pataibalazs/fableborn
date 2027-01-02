// Diogenes trips along with bare feet under his barrel. His trousers would look out behind them, so they are not drawn meanwhile.
{
  SMALL_MOVES['a-quiet-stranger'] = (visitor) => ({
    pose: (pose) => (visitor.isWalking ? { ...pose, legs: 'none', feet: pose.legs } : pose),
  });
}
