// How many people can come to a town in one evening, when everybody is as happy as possible. The same as arrivalsFor() in
// src/realm-rules.js; tools/ranking/write-numbers.mjs compares them.
function shareAt(people, [few, many]) {
  if (people <= few.people) return few.share;
  if (people >= many.people) return many.share;
  const way = (people - few.people) / (many.people - few.people);
  return few.share + (many.share - few.share) * way;
}

// "growth" is what lib/ranking-numbers.mjs tells: { shares, factor }.
export function mostArrivals(people, { shares, factor }) {
  const share = shareAt(people, shares);
  const exact = people * share * factor;
  const precise = Math.round(exact * 1e6) / 1e6; // a tenth of 70 is 7, also when the computer says 7.000000000000001
  const roundedUp = Math.ceil(precise);
  return Math.max(1, roundedUp);
}
