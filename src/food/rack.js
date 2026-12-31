// The rack beside the ovens, made of the same wood as the table. It grows by one board with every shelf the king buys. The bakers fill it
// loaf by loaf, four on a board, and when it is full everything is sold and they begin again.
const BREAD_RACK = { x: 103, width: 39, post: 2, foot: 94, firstBoard: 87, step: 10 };
const LOAVES_ON_BOARD = 4;
const LOAF_ROOM = 9; // squares from one loaf to the next
const RACK_FULL_AT_FIRST = 0.4; // the share that is there when the king comes in
const BREAD_SALE = { wait: 1.2, seconds: 1.8, coinSeconds: 0.5, coinRise: 5 };
const BREAD_INKS = { L: '#ffc861', w: '#fff1c4', l: '#f39237', d: '#a8482a' };
const BREAD_ROWS = ['..LLLL..', '.LwLLwL.', 'LLLwLLwL', 'llllllll', '.dddddd.'];
const BOARDS_AT_FIRST = 2;

const boardsOf = (bought) => BOARDS_AT_FIRST + bought.shelf;
const loavesOnRack = (boards) => boards * LOAVES_ON_BOARD;

// The middle and the bottom of one loaf, counted from the first one on the lowest board.
function rackPlace(index) {
  const { x, post, firstBoard, step } = BREAD_RACK;
  const board = Math.floor(index / LOAVES_ON_BOARD);
  const column = index % LOAVES_ON_BOARD;
  return { x: x + post + 4 + column * LOAF_ROOM, y: firstBoard - board * step };
}

function drawRackFrame(part, boards) {
  const { wood } = PALETTE;
  const { x, width, post, foot, firstBoard, step } = BREAD_RACK;
  const top = firstBoard - (boards - 1) * step - step;
  part.rect(x, top, width, foot - top, wood[0]);
  for (let board = 0; board < boards; board += 1) {
    const y = firstBoard - board * step;
    part.rect(x, y, width, 2, wood[4]);
    part.rect(x, y + 1, width, 1, wood[3]);
  }
  [x, x + width - post].forEach((left) => {
    part.rect(left, top, post, foot - top, wood[2]);
    part.rect(left, top, 1, foot - top, wood[3]);
  });
  part.rect(x - 1, top - 1, width + 2, 2, wood[4]);
  part.rect(x - 1, top + 1, width + 2, 1, wood[2]);
}

// What lies on the rack now. "delivered" counts every loaf that the bakers have ever put there.
class RackStock {
  constructor() {
    this.count = null; // nobody has looked at it yet
    this.crew = ''; // who works here, see drawCrew()
    this.boards = 0;
    this.delivered = 0;
    this.fullSince = null;
  }

  // A new board or a new baker does not bring bread by itself.
  begin(boards, delivered) {
    const isFirstLook = this.count === null;
    const most = loavesOnRack(boards);
    if (isFirstLook) this.count = Math.floor(most * RACK_FULL_AT_FIRST);
    this.count = Math.min(this.count, most);
    this.boards = boards;
    this.delivered = delivered;
    this.fullSince = null;
  }

  update(delivered, time) {
    const most = loavesOnRack(this.boards);
    const added = Math.max(0, delivered - this.delivered);
    this.delivered = delivered;
    this.count = Math.min(most, this.count + added);
    if (this.count === most) this.fullSince ??= time;
    if (this.fullSince !== null && time - this.fullSince > BREAD_SALE.wait + BREAD_SALE.seconds) {
      this.count = 0;
      this.fullSince = null;
    }
  }

  // How many are sold already, with a part of the next one.
  soldAt(time) {
    if (this.fullSince === null) return 0;
    const share = shareOf(time, this.fullSince + BREAD_SALE.wait, BREAD_SALE.seconds);
    return share * this.count;
  }

  get nextPlace() {
    const isFull = this.fullSince !== null;
    return rackPlace(isFull ? 0 : this.count);
  }
}

// The loaves one by one, and a coin for everyone that has just been sold.
function drawRackStock(painter, stock, time) {
  const sold = stock.soldAt(time);
  const coin = crewThing('coin');
  const soldInCoinTime = (BREAD_SALE.coinSeconds / BREAD_SALE.seconds) * stock.count;
  for (let index = 0; index < stock.count; index += 1) {
    const { x, y } = rackPlace(index);
    const since = (sold - index) / soldInCoinTime;
    if (sold <= index) drawBreadAt(painter, x, y);
    else if (since < 1) painter.stamp(coin, x - coin.width / 2, y - coin.height - since * BREAD_SALE.coinRise - CEILING_HEIGHT);
  }
}
