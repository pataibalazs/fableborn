// The king can enlarge a deal in the room of the deals: every level brings and takes all goods once more, and it makes sad people one step
// sadder. Joy only grows where a deal brings nothing else. A level only counts while the town has the people that it needs. Not every deal has levels.
const DEAL_LEVELS = [{ gold: 100, wood: 50, people: 200 }, { gold: 250, wood: 125, people: 1000 }, { gold: 500, wood: 250, people: 2500 }]; // the second one, the third one, the fourth one
const MOST_DEAL_LEVEL = 1 + DEAL_LEVELS.length;
const DEALS_WITH_LEVELS = ['telon-pusk', 'zark-muckerberg', 'sven-sweatson', 'baron-bubbles', 'cole-digwell', 'shady-sid', 'adam-wondra', 'barnaby-bugg'];
// In a sad town the deals pay less gold, and in a very sad one none.
const SAD_DEALS = [{ below: 10, share: 0 }, { below: 30, share: 0.5 }]; // happiness

const hasLevels = ({ id, isOpen }) => isOpen === true && DEALS_WITH_LEVELS.includes(id);
const levelOfDeal = ({ level = 1 }) => level;

// The highest level that a town of this size can fill.
function levelForTown({ people }) {
  const reached = DEAL_LEVELS.filter((step) => people >= step.people);
  return 1 + reached.length;
}

function workingLevel(deal, amounts) {
  if (!hasLevels(deal)) return 1;
  return Math.min(levelOfDeal(deal), levelForTown(amounts));
}

// What the next level costs, or undefined after the last one.
const nextLevelOf = (deal) => (hasLevels(deal) ? DEAL_LEVELS[levelOfDeal(deal) - 1] : undefined);

const isDealAtRest = ({ isStopping, isCollapsed, isCutOff }) => Boolean(isStopping || isCollapsed || isCutOff);

function canGrowDeal(deal, amounts) {
  const next = nextLevelOf(deal);
  if (next === undefined || isDealAtRest(deal)) return false;
  return amounts.people >= next.people && canPayFor(next, amounts);
}

function shareOfSadTown({ happiness }) {
  const step = SAD_DEALS.find(({ below }) => happiness < below);
  return step?.share ?? 1;
}

// How the mood changes on a level. A larger sauna earns more gold, but nobody is happier in it than in a small one.
function moodOnLevel(mood, level, bringsGoods) {
  const moreSteps = level - 1;
  if (mood < 0) return mood - moreSteps;
  return bringsGoods ? mood : mood + moreSteps;
}

// { gold: 20, happiness: -3 } on the third level is { gold: 60, happiness: -5 }.
function changeOnLevel(change, level = 1) {
  const { happiness = 0, ...goods } = change;
  const bringsGoods = Object.values(goods).some((amount) => amount > 0);
  const entries = Object.entries(change).map(([key, amount]) => {
    const isMood = key === 'happiness';
    return [key, isMood ? moodOnLevel(happiness, level, bringsGoods) : amount * level];
  });
  return Object.fromEntries(entries);
}

// A sad town spends less gold there. What a deal costs stays the same.
function changeInSadTown(change, share = 1) {
  const { gold = 0 } = change;
  if (gold <= 0 || share === 1) return change;
  return { ...change, gold: Math.round(gold * share) };
}

// What an evening of a deal brings on the level that works now, and in a town that is as sad as this one, see followTown() in effects.js.
function changeOfDeal(change, { works = 1, goldShare = 1 }) {
  const onLevel = changeOnLevel(change, works);
  return changeInSadTown(onLevel, goldShare);
}

// Deals of an older kingdom have grown with the town by themselves. So that nobody loses his town's size, they begin with the level that
// this town can fill, and from now on they bring what a new one would bring.
function withDealLevels(effects, amounts) {
  if (effects?.running === undefined) return effects;
  const running = effects.running.map((saved) => {
    const effect = withoutEnd(saved);
    const isOpenDeal = effect.isMission === true && effect.isOpen === true && isKnownDeal(effect);
    if (!isOpenDeal) return effect;
    const { factor, cost, ahead, ...others } = effect;
    const mission = missionOf(effect.id);
    const { left, evenings, ...ofToday } = effectOfMission(mission);
    const level = hasLevels(effect) ? levelForTown(amounts) : 1;
    return { ...others, ...ofToday, level };
  });
  return { ...effects, running };
}
