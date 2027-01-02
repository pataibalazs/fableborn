// Doctor Downside floats: he sinks a little and rises again, slowly and all the time. His stone stays on the floor, so it is drawn
// alone and the rope goes on behind it. He has no feet on the floor, so he does not walk but glides.
{
  const FLOAT = { depth: 1.5, seconds: 4.5 };

  function floatingNow({ time }) {
    if (wantsLessMotion.matches) return 0;
    const turn = (time / FLOAT.seconds) * 2 * Math.PI;
    return FLOAT.depth * (0.5 - 0.5 * Math.cos(turn));
  }

  SMALL_MOVES['doctor-downside'] = (visitor) => ({
    pose: (pose) => ({ ...pose, legs: STANDING.legs, onlyPart: 'man' }),
    // All of him moves as one piece, his hair is below row 44, where others have their feet.
    motion({ lift, sink, headDrop }) {
      const stepSink = visitor.isWalking ? 0 : sink;
      const lower = stepSink + headDrop + floatingNow(visitor);
      return { lift: lift - lower, sink: 0, headDrop: 0 };
    },
    front(painter, light) {
      const { look, flipped, x, y } = visitor;
      const stone = personSprite(look, { ...STANDING, onlyPart: 'stone' }, flipped, 1);
      stampPerson(painter, stone, x, y, {}, light);
    },
  });
}
