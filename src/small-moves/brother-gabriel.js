// Brother Gabriel lifts his staff in every second step and puts it down again.
{
  const IN_THE_AIR = ['push', 'pass']; // the drawings of that step
  SMALL_MOVES['brother-gabriel'] = (visitor) => ({
    pose(pose) {
      const step = Math.floor(visitor.distanceLeft / STEP_LENGTH);
      const isStaffStep = visitor.isWalking && step % 2 === 1;
      const isLifted = isStaffStep && IN_THE_AIR.includes(pose.legs);
      return isLifted ? { ...pose, staffLift: 1 } : pose;
    },
  });
}
