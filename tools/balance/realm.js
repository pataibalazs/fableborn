// What the simulator needs to know about debts, taxes and happiness. The rules themselves stand in src/realm-rules.js.
const { GOODS } = require('./requests.js');

const FELT_SHARE = 0.1; // a price is felt when it takes at least so much of what the king has of that good

const hasRealm = (game) => game.changeOfAnswer !== undefined; // older games have no debts

function possibleAnswers(game, request, amounts) {
  const missingGood = game.missingGoodFor(request.change, amounts);
  return { canAccept: missingGood === undefined, canRefuse: !request.isForced };
}

// free: a yes costs nothing. small: the price is hardly felt. dilemma: both answers hurt, because the price is felt or leads
// into debt, and a no often makes somebody unhappy. cannot: a yes is blocked. forced: the king has no choice.
function judgeInRealm({ change, before, canAccept, canRefuse, request }) {
  if (!canRefuse) return 'forced';
  if (!canAccept) return 'cannot';
  if (request.id === 'tax-collector') return 'dilemma'; // gold against happiness
  const costs = GOODS.filter((key) => change[key] < 0);
  if (costs.length === 0) return 'free';
  const isFelt = costs.some((key) => {
    const left = before[key] + change[key];
    return left < 0 || -change[key] >= before[key] * FELT_SHARE;
  });
  return isFelt ? 'dilemma' : 'small';
}

// How many pieces a king who thinks would ask for: he keeps so many of them and so much gold. validate.js also uses it in the page.
function countOfUsefulPieces(request, amounts, mostPiecesOf) {
  const kept = { bread: 30, wood: 60, gold: 20 }; // the wood is enough for something big
  const { good, price } = request.sells;
  const missing = kept[good] - amounts[good];
  const payable = Math.floor((amounts.gold - kept.gold) / price);
  const most = mostPiecesOf(request, amounts);
  const wanted = Math.min(missing, payable, most);
  return Math.max(1, wanted);
}

// The request of somebody who sells pieces, with that number.
function withUsefulPieces(game, request, amounts) {
  if (!request.sells) return request;
  const count = countOfUsefulPieces(request, amounts, game.mostPiecesOf);
  return game.withPieces(request, count);
}

module.exports = { hasRealm, countOfUsefulPieces, withUsefulPieces, possibleAnswers, judgeInRealm };
