// How often the rare ones come, all in one place, and what they ask for in a town of each size. None of them stands in the plan of
// the day: their stories send them, see late-stories.js and quests/tribute.js. "restDays" is how long it is quiet after the end of
// the last time, and from then on they come on every evening with this "chance", so nobody can count the days.
const RARE_DAYS = {
  blocker: { restDays: 20, chance: 1 / 3 }, // the man on the road: about every 24 days, he stays for about three of them
  seer: { restDays: 12, chance: 1 / 2 }, // Blind Odile: every 14 days
  tribute: { afterYes: 7, afterNo: 10 }, // the envoy of the Great Kingdom; he also comes when the town has another size
  crown: { between: 5, wobble: 1, restDays: 3 }, // the secret group: nine people one by one, so each of them comes about every 48 days
  dealGuest: { restDays: 45, chance: 1 / 5, leastDeals: 2 }, // whoever harms a deal: about every 50 days
};
const isLuckyEvening = ({ chance }) => Math.random() < chance;

// A list of amounts has one for a village, a large village, a small town, a middle town and a city.
const RARE_TOWNS = [200, 1000, 2000, 3000]; // people: from here on the next one counts

function amountInTown(amounts, { people }) {
  const size = RARE_TOWNS.filter((least) => people >= least).length;
  return amounts[size];
}

// A share of the gold, but at least what stands there for a town of this size.
const RARE_PRICE_STEP = 5; // gold
function rarePrice({ share, least }, amounts) {
  const part = Math.floor((amounts.gold * share) / RARE_PRICE_STEP) * RARE_PRICE_STEP;
  const smallest = amountInTown(least, amounts);
  return Math.max(smallest, part);
}
const SAD_ABOUT_NO = { happiness: -1 }; // every no of the king
