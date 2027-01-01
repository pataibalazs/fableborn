// The quest of Isabella Rose: what she wants and how often she comes stands in WEDDING, see todays-cast.js, and how her wishes are
// counted in guest-book.js. Here is her paper on the board of the quests, what she says when the king has too little gold, and what she
// whispers to him when she is the queen.
const WEDDING_PAPER = {
  title: 'A Ring for Isabella',
  goal: 'Grant her five wishes, and she marries you. One no, and they begin again. With too little gold she only waits.',
  rows: { next: 'She wants', price: 'It costs', comes: 'She asks again' },
  wishes: ['A dress for the ball', 'A golden carriage', 'A rose garden', 'A ring like an egg', 'The wedding'],
  granted: 'Wishes granted',
  soon: 'soon', tomorrow: 'tomorrow', later: 'in {days} days',
};
const QUEEN_WHISPER = 'I would not trust this one.';
const SECRET_GROUP = Object.keys(CROWN_PEOPLE);

function dayOfNextWish(nextDay, day) {
  const { soon, tomorrow, later } = WEDDING_PAPER;
  const days = nextDay - day;
  if (days <= 0) return soon;
  return days === 1 ? tomorrow : filled(later, { days });
}

// The paper hangs there from the first yes to the wedding: a list with one paper, or an empty one.
function weddingPapers({ planner, wishesGranted, hasQueen }, amounts, day) {
  const isGoingOn = wishesGranted > 0 && !hasQueen;
  if (!isGoingOn) return [];
  const { guest, prices } = WEDDING;
  const { title, goal, rows: labels, wishes, granted } = WEDDING_PAPER;
  const { nextDay } = planner.history.get(guest);
  const price = priceOfWish(wishesGranted, amounts);
  const rows = [
    [labels.next, wishes[wishesGranted]],
    [labels.price, price],
    [labels.comes, dayOfNextWish(nextDay, day)],
  ];
  const bar = { value: wishesGranted, of: prices.town.length, label: granted };
  return [{ id: guest, look: guest, title, goal, rows, bar }];
}

// Whoever cannot pay does not say no: his answer costs nothing, and she asks for the same again, see noteWish() in guest-book.js.
function withPatience(request, amounts) {
  const isTooDear = missingGoodFor(request.change, amounts) !== undefined;
  if (!isTooDear) return request;
  return { ...request, isTooDear, sorry: WEDDING.waits, changeIfRefused: {} };
}

// The queen stands beside the throne from the morning after the wedding. She knows who belongs to the secret group.
function withWhisper(request, { guestBook }, day) {
  const { planner, hasQueen } = guestBook;
  const weddingDay = planner.history.get(WEDDING.guest).lastPlanned;
  const isQueenThere = hasQueen && weddingDay < day;
  const isSecret = SECRET_GROUP.includes(request.id);
  return isQueenThere && isSecret ? { ...request, whisper: QUEEN_WHISPER } : request;
}
