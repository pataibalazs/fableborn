// The pictures that move, in the evening and on the board of the deals. Each one is a file of its own in the folder moving-pictures/, and
// only those that can be seen soon are loaded, so the game begins as quickly as before. Until a file is there, or when it does not come, the picture stands still.
//
//   MOVING_PICTURES[name] = { intro, loop, make({ look, still }) -> draw(layer, time) }
//     intro   seconds that are seen once
//     loop    seconds that go round and round after them
//
// The name is the one of its drawing: that of a late picture, "guest-outcome", or only the guest, see movingNameOf().
const MOVING_TIMES = { patience: 0.4 }; // seconds
const MOVING_PICTURES = {};
const MOVING_NAMES = new Set([
  'accident-adam-wondra', 'accident-al-liance', 'accident-barnaby-bugg', 'accident-baron-bubbles', 'accident-shady-sid',
  'accident-sven-sweatson', 'accident-telon-pusk', 'accident-zark-muckerberg', 'adam-wondra', 'al-liance-desert-queen',
  'al-liance-drummer', 'al-liance-highlander', 'al-liance-hussar', 'al-liance-llama-trader', 'al-liance-mask-maker',
  'al-liance-northerner', 'al-liance-singer', 'al-liance-tea-master', 'al-liance', 'barnaby-bugg', 'baron-bubbles', 'blocker-bad',
  'blocker-good', 'blocker-lost', 'bridget-again-yes', 'cole-digwell-bad', 'cole-digwell-good', 'cole-digwell-lost', 'cole-digwell',
  'coughing-carl-ill', 'crown-meeting', 'doctor-downside', 'fire-bad', 'fire-good', 'florian-holdstill-yes', 'glitchy-glenn',
  'granny-purl-bad', 'granny-purl-good', 'griselda-the-witch-bad', 'griselda-the-witch-good', 'kingsley-knockoff-0', 'macs-bad',
  'macs-good', 'madame-dusa', 'nanette-slick-bad', 'nanette-slick-good', 'neighbour-bad', 'neighbour-good', 'roaches-bad', 'roaches-good',
  'scarlet-the-pirate-bad', 'scarlet-the-pirate-good', 'shady-sid', 'sir-evenfall-bad', 'sir-evenfall-good', 'sir-rave-of-the-crab-yes',
  'statue-fine-bad', 'statue-fine-good', 'sven-sweatson', 'telon-pusk', 'trouble-adam-wondra', 'trouble-barnaby-bugg',
  'trouble-baron-bubbles', 'trouble-shady-sid', 'trouble-sven-sweatson', 'trouble-telon-pusk', 'zark-muckerberg',
]);

function movingNameOf({ id, title, outcome, picture }) {
  if (lateDrawing(picture)) return picture;
  if (outcomePicture(id, outcome)) return `${id}-${outcome}`;
  const isInvention = INVENTION_PICTURES[title] !== undefined;
  return isInvention ? undefined : id;
}

const movingFiles = new Map(); // name -> the promise of its file

function loadMovingPicture(name) {
  if (movingFiles.has(name)) return movingFiles.get(name);
  const address = `moving-pictures/${name}.js`;
  const file = loadScript(address).catch(() => movingFiles.delete(name)); // another evening it is asked for again
  movingFiles.set(name, file);
  return file;
}

// The pictures of this evening, so that they are there when their card comes.
function loadMovingPicturesOf(cards) {
  const deals = cards.map(({ deal }) => deal).filter(Boolean);
  loadMovingPictures(deals);
}

function loadMovingPictures(deals) {
  if (wantsLessMotion.matches) return;
  const names = deals.map(movingNameOf).filter((name) => MOVING_NAMES.has(name));
  names.forEach(loadMovingPicture);
}

// Draws into the canvas of a card that shows the still picture already.
class MovingPicture {
  constructor(layer, deal) {
    this.layer = layer;
    this.look = deal.look;
    this.name = movingNameOf(deal);
    this.seconds = 0;
    this.draw = null;
  }

  // The first scene is left out when its file comes so late that the still picture, which is its end, has been seen already.
  begin() {
    const scene = MOVING_PICTURES[this.name];
    if (!scene) return;
    const { width, height } = this.layer;
    const still = new PixelLayer(width, height);
    still.stamp(this.layer);
    const isLate = this.seconds > MOVING_TIMES.patience;
    this.scene = scene;
    this.draw = scene.make({ look: this.look, still });
    this.seconds = isLate ? scene.intro : 0;
  }

  get timeOfScene() {
    const { intro, loop } = this.scene;
    const { seconds } = this;
    return seconds < intro ? seconds : intro + ((seconds - intro) % loop);
  }

  update(delta) {
    if (wantsLessMotion.matches) return;
    this.seconds += delta;
    if (!this.draw) this.begin();
    if (!this.draw) return;
    const { layer } = this;
    const { context } = layer;
    layer.clear();
    context.save();
    this.draw(layer, this.timeOfScene);
    context.restore();
  }
}
