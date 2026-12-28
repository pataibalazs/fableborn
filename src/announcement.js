// The herald in the hall. Before the first guest he walks in alone, says one important thing, and goes when the king has read it.
// There is nothing to answer, and it is none of the decisions of the day. The words come from late-stories.js.
class Announcement {
  constructor(queue, words) {
    const { x, y } = QUEUE_ENTRANCE;
    this.queue = queue;
    this.herald = new Visitor({ ...HERALD, words, isAnnouncement: true }, x, y);
  }

  // He walks in front of the empty places of the queue, "onReady" is called when he stands before the king.
  enter(onReady) {
    const [place] = QUEUE_PLACES;
    this.queue.leaving.push(this.herald); // so he is drawn and moves like everybody, but nobody counts him as a guest
    this.herald.walk([place], { speed: EXIT_SPEED, onArrive: onReady });
  }

  leave() {
    const { queue, herald } = this;
    queue.leaving = queue.leaving.filter((other) => other !== herald);
    queue.walkOut(herald);
  }
}
