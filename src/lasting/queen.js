// Isabella Rose after the wedding: in her queen's dress she stands beside the throne, where the guard has stood until then. An upright
// phone does not show that place, so there she stands on the other side of the throne. When somebody of the secret group asks for
// something, she whispers, see withWhisper() in quests/wedding.js.
const QUEEN_PLACES = { ofGuard: { x: 12, y: 96 }, besideSteps: { x: 83, y: 97 } };
const QUEEN_BLINKS_EVERY = 7; // seconds

class Queen {
  constructor(game) {
    this.game = game;
    this.look = TODAYS_LOOKS[`${WEDDING.guest} ${QUEEN_DRESS}`];
    this.isAway = false;
    this.time = 0;
  }

  // The phone can be turned while she stands there.
  get place() {
    return UPRIGHT_PHONE.matches ? QUEEN_PLACES.besideSteps : QUEEN_PLACES.ofGuard;
  }

  get x() { return this.place.x; }
  get y() { return this.place.y; }

  update(delta) {
    this.time += delta;
  }

  get isWhispering() {
    return !this.game.bubble.whisper.hidden;
  }

  draw(painter, levels, light) {
    const pose = { ...STANDING, eyesClosed: this.time % QUEEN_BLINKS_EVERY < BLINK_LENGTH };
    const sprite = personSprite(this.look, pose, false, levels.bread);
    drawShadow(painter, this.x, this.y, 8);
    stampPerson(painter, sprite, this.x, this.y, {}, this.isWhispering ? {} : light);
  }
}
