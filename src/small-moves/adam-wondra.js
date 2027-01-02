// Adam Wondra hops for joy, and his rock stays where it is: it is drawn for itself then, behind his hand.
SMALL_MOVES['adam-wondra'] = (visitor) => {
  const isHopping = () => visitor.reaction === 'happy' && visitor.reactionTime > 0 && !visitor.isWalking;
  return {
    pose: (pose) => (isHopping() ? { ...pose, withoutRock: true } : pose),
    behind(painter, light) {
      if (!isHopping()) return;
      const rock = personSprite(PICTURE_LOOKS['rock-of-adam'], STANDING, visitor.flipped, 1);
      stampPerson(painter, rock, visitor.x, visitor.y, {}, light);
    },
  };
};
