// The royal seals: small honours for meeting people and for answering them. An empty one shows only its title.
// isEarned(album, visit): visit is { id, accepted, isStoryOver } right after an answer, otherwise null.
// wax: a colour of the palette, sign: a drawing in pictures.js
const ENOUGH = { animals: 3, refusals: 10, visits: 5 };

const metAtLeast = (count) => (album) => album.metCount() >= count;
const metWholeGroup = (group) => (album) => album.isGroupComplete(group);

const ROYAL_SEALS = [
  { id: 'first-guest', title: 'Somebody at the Door', words: 'Your very first guest. You even looked up.', wax: 'red', sign: 'door', isEarned: metAtLeast(1) },
  { id: 'faces-10', title: 'Ten Names to Forget', words: 'Ten faces met. You still call all of them Ben.', wax: 'red', sign: 'ten', isEarned: metAtLeast(10) },
  { id: 'everybody', title: 'Not One Stranger Left', words: 'You know everybody. Everybody knows your nightgown.', wax: 'gold', sign: 'crown', isEarned: (album) => album.isComplete() },
  { id: 'whole-village', title: 'Every Door in the Village', words: 'You know all villagers. They want soup.', wax: 'green', sign: 'house', isEarned: metWholeGroup('village') },
  { id: 'whole-court', title: 'So Much Bowing', words: 'You met the whole court. All their backs hurt now.', wax: 'purple', sign: 'shield', isEarned: metWholeGroup('court') },
  { id: 'whole-animals', title: 'Who Let Them In?', words: 'You met all the animals. The carpet is very dirty now.', wax: 'brown', sign: 'paw', isEarned: metWholeGroup('animals') },
  { id: 'whole-special', title: 'Nothing Is Odd Any More', words: 'You met all the odd guests. They find you odd too.', wax: 'blue', sign: 'question', isEarned: metWholeGroup('special') },
  { id: 'animal-lover', title: 'Hair on the Throne', words: 'Three animals got a yes. Now hair is everywhere.', wax: 'pink', sign: 'heart', isEarned: (album) => album.animalsWithYes() >= ENOUGH.animals },
  { id: 'ten-refusals', title: 'No, No and Also No', words: 'Ten times no in a row. The queue is very quiet.', wax: 'black', sign: 'cross', isEarned: (album) => album.refusedInRow >= ENOUGH.refusals },
  { id: 'regular', title: 'The Usual, Your Majesty?', words: 'Somebody came five times. That is almost family.', wax: 'orange', sign: 'mug', isEarned: (album) => album.mostVisits() >= ENOUGH.visits },
  { id: 'story-end', title: 'And Then What Happened?', words: 'You heard a story to its end. Nobody fell asleep.', wax: 'teal', sign: 'book', isEarned: (album, visit) => Boolean(visit?.isStoryOver) },
  { id: 'rare-guest', title: 'A Very Rare Guest', words: 'A guest who almost never comes. You had crumbs in your beard.', wax: 'blue', sign: 'moon', isEarned: (album) => album.hasMetOneOf(RARE_GUESTS) },
];
