# Balance: what was measured, and three options

> **Up to date: "The whole economy".** The map with the harbour, the kitchen, the forest and the inn left the game in December 2026. Everything from "What happens now" to "Three options" belongs to the game before the days by role and is only history.

`tools/balance/` loads the real files of `src/` and plays kingdoms without drawing them.
The numbers of the old parts: 1000 kingdoms x 60 days for every player and option.

```
node tools/balance/run.js <results.json> 1000 60          # about 2 minutes, parallel
node tools/balance/report.js <results.json> <balance.json> # data for the balance page
node tools/balance/validate.js <work folder> 15 1,2,3      # compares with the real page in headless Chrome
node tools/balance/check-roles.js                          # which visits do not fit the role of their character
node tools/balance/difficulty.js 300                       # only games with debts and happiness: is it as hard as we want?
GAME_FOLDER=<other copy of the game> node ...              # measures that copy instead
```

**Is the simulator right?** With the same chance and the same answers, the real page and the simulator had the same visitors,
amounts and morning gifts in every line (`validate.js` prints SAME).

**Players:** yes, no, random, kind (yes if he can pay), greedy (knows all numbers), careful (keeps 15 of everything).

## The whole economy (up to date)

`node tools/balance/difficulty.js 200 careful,sensible,saver,yes,no` plays 200 kingdoms x 60 days with the bigger amounts, the
debts, the taxes of the evening, the growth and the happiness. All rules are in `src/realm-rules.js`; `tests/economy.test.mjs` and `tests/realm/` watch the limits.

**What 3.0 has changed** (December 31, 2026). The numbers below this part were measured before it.
- A new kingdom has 150 gold, 40 bread, 100 wood and 15 people, and neither a lumber yard nor a bakery (`src/quests/founders.js`).
- The bakery and the yard (`src/yard.js`) grow for gold and wood. The deals cost gold and wood once, bring the same in every town, and
  grow in levels (`src/quests/deal-levels.js`). Below 30 happiness they pay half of the gold, below 10 none.
- The king can owe 300 gold. The tax collector cannot be refused: he fills the purse up to 100 gold, and that costs 15 happiness, 20 for the
  second time within a week and 25 after that, and 1 more for every 50 gold.
- The tax grows once more above 10,000 people. The envoy of the Great Kingdom comes every 7 days and takes 25% of the gold, at least 120, 300, 500, 1200 or 2000 by the size of the town, also into debts down to -300; a no is a war
  that costs half of the gold and a quarter of the people on the same evening.

Measured with `tests/economy.test.mjs` (30 kingdoms x 60 days, the same players in both games):

| | evenings of unrest, 2.0 | 3.0 | visits of the collector in a kingdom, 2.0 | 3.0 |
|---|---|---|---|---|
| Sensible | 0.1% | 2.3% | 11.4 | 12.4 |
| Careful | 0.1% | 0.3% | 0 | 0 |
| Always yes | 2.6% | 11.8% | 23.0 | 31.3 |
| Random | 2.6% | 33.8% | 12.3 | 19.7 |

That comes from the strict tax collector alone: with 8, 12 and 16 happiness and nothing for the amount it is 7.1% for the random king.

**How hard it should be:** 6.5, where Sort the Court is 5. For us this means, for a king who thinks a little ("sensible"):
one to three short troubles a month, a calm evening on most days, several answers a day that are not obvious (also after day 30), a thing
of 100 to 250 gold about once a week, one of 300 to 500 after two or three weeks of saving, and a way out of the worst state.

**With the rules of 27 December 2026 the game is easier than that.** They are measured here as they were decided, without any change of
the prices: 50 gold on every evening end nearly every debt, and fewer answers are hard after day 30.

"Before" is the game of 26 December 2026.

| | sensible before | sensible | careful | saver | always yes | always no |
|---|---|---|---|---|---|---|
| Evenings in debt | 11% | 1% | 0% | 0% | 4% | 0% |
| Calm evenings | 97% | 99% | 100% | 99% | 100% | 1% |
| First visit of the tax collector | day 46 | day 3 | never | never | day 2 | never |
| Taxes of the collector a month | 0.2 | 2.2 | 0 | - | 10.2 | 0 |
| Troubles a month / 3 days or longer | - | 0.6 / 0 | 0.1 / 0 | 0.3 / 0 | 0.9 / 0 | 1 / 1 |
| First unrest | never | never | never | never | never | day 3 |
| Answers a day that are not obvious (days 1-5, 6-30, 31-60) | - | 4.3, 3.7, 2.8 | 4.0, 3.4, 2.7 | 3.0, 1.7, 0.9 | 4.1, 3.1, 2.1 | - |
| Buys something for 100 to 250 gold (days 1-30, 31-60) | - | every 1.8, 2.1 days | 2.6, 2.6 | 4.2, 2.5 | 1.4, 1.8 | never |
| Buys something for 300 to 500 gold | - | every 17 days | 18 | 7 | 11 | never |
| Gold on day 30 / 60 (average) | - | 529 / 898 | 536 / 675 | 1531 / 1871 | 889 / 948 | 1650 / 3150 |
| Happiness on day 30 / 60 (0 to 100) | 55 / - | 65 / 70 | 65 / 69 | 61 / 70 | 66 / 71 | 0 / 0 |

The players are assumptions. "Sensible" pays into a small debt when it is worth it; "saver" lets the middle things go and waits for a
huge one; "careful" always keeps 50 gold. "Not obvious" means that a yes leads into debt or costs a good part of what the king has of something. Wood
and bread are often scarce, so small costs count here too, and the number is higher than what a player would call a real dilemma.

**Out of the worst state** (-200 gold, -20 bread and wood, happiness 0): it does not matter how many people there are. For a careful king
the unrest ends after 3 days in the middle, the slowest of all needed 7. Everybody is calm after 5 days in the middle, the slowest needed 8.
The debt is paid on the first day, because the tax collector comes at once.

**The tax and the growth of the evening.** After the last answer the people pay 50 gold, below a happiness of 50 less and less, and at 0
nothing. Then the town grows by a share of its people: 10% up to 100 people, 5% at 1000, 3% from 3000 on, and straight lines between them. The happiness is the factor: 2 at 100, 1 at
50, 0 at 20, on straight lines between them. The result is rounded up, so at least one person comes above 20. Below 20 people leave: 1% just
below it, 3% at 15, 9% at 10, 18% at 5 and 30% at 0, also rounded up; the last 5 stay. The people in the middle of 200 kingdoms, hall
only, measured on December 27, 2026, when it was still 5% from 1000 people on:

| | day 10 | day 30 | day 60 | day 100 | gold on day 100 | happiness on day 100 |
|---|---|---|---|---|---|---|
| Sensible | 50 (before 19) | 459 (43) | 3718 (122) | 48067 (322) | 581 (116) | 69 (57) |
| Careful | 52 (22) | 472 (52) | 3828 (144) | 47880 (358) | 511 (221) | 70 (59) |
| Always yes | 49 (20) | 341 (35) | 1978 (72) | 10896 (106) | 589 (47) | 70 (66) |
| Always no | 5 (5) | 5 (5) | 5 (5) | 5 (5) | 5150 (150) | 0 (0) |

From 3000 people on a town doubles every 23 days at a happiness of 50, and every 12 days at 100. Nothing is ever more than 1,000,000,000,000 (`STOCK_MOST`), otherwise a very old
kingdom could not be saved any more.

What other numbers would do (sensible, the middle of 200 kingdoms):

| | people on day 30 / 100 | gold on day 30 / 100 | evenings in debt | visits of the collector a month | not obvious a day |
|---|---|---|---|---|---|
| As it is | 459 / 48067 | 283 / 581 | 0% | 3.3 | 2.8 |
| A tax of 20 | 396 / 31373 | 195 / 227 | 2% | 4.6 | 3.4 |
| No tax | 329 / 23251 | 136 / 184 | 6% | 6.3 | 3.8 |
| Growth of 5% to 2% instead of 10% to 5% | 126 / 2149 | 283 / 581 | 0% | 3.3 | 2.8 |

**What hangs on the number of people.** The stages of the town begin with 20, 120, 330 and 900 people. A sensible king has 120 on day 18,
330 on day 27 and 900 on day 38; before he had 120 on day 60, and the others not within 100 days. The gold for the angry villagers goes up in
three steps and stays the same from 60 people on.

A kingdom from before keeps every house: `leastTown` in its save is the number of people that shows the same town today, and the town is
never drawn for fewer. The guard still comes with 50 people. The royal seals count faces and the places open through stories, so neither
depends on the people. Nobody eats bread by the day, so hunger does not grow with the kingdom either: a sensible king has a hungry evening
on 10% of days 31-60, on 9% of days 61-100 and on 7% of days 101-150, when he has 800 people and more.

**How the rules do it**
- The tax collector comes as soon as the gold is below 0: he is the very next one, instead of a guest who was still to come today, or the
  first of the next morning. He comes at most once a day. He collects 200 gold, and the happiness falls by 12.
- He can be refused until -190 gold. The next day he is there again if there is still a debt.
- **Every answer moves the happiness,** which is a scale of its own from 0 to 100, however many people there are. 50 is average, below 40
  they grumble, below 20 there is unrest. A yes to a villager or a funny guest brings 6, to lasting 2, to trade 1; a no costs 3, 2, 1 and 1.
  From 50 on a yes adds only 40% of its step (at least 1), and every morning a quarter of what stands above 50 melts. So a normal king
  settles a little above the average, and 100 is hard to reach and harder to keep. A tax costs 12, a hungry night 5, a no to the angry
  villagers 3, and a yes to them brings back 70% of what is missing to 50 (at least 10).
- Two noes a day are fine: next to no unrest and little grumbling (`tests/economy.test.mjs`).
- **A large town stays exciting** (December 27, 2026). Grumbold, Ragnar and Attila take a tenth of the people after a no, and the others
  lose 3 happiness, 5 above 50 people, 7 above 120 and 10 above 330. Above 300 people one of them comes at least every four days. An
  evening without enough bread brings only half of the new people, and above 300 people the baker sells up to 100 loaves. With the player
  of `tests/economy.test.mjs` who thinks a little ("sensible", 120 kingdoms) the town of day 60 has 1200 people in the middle, before it had 3400.
- **Wood is for building** (December 28, 2026). The sauna costs 40 wood, the climbing bar 50, the bath 60, the beetle museum 30 and the
  three data centers 40, 50 and 60, besides their gold; fences, shelves, signs and boats cost 3 to 8. A kingdom begins with 20 and can owe 20,
  so whoever wants two big things has to gather. In exchange Timber Tom sells as many logs as the king can pay, and seven more visits
  bring wood. A sensible king gets and spends about 200 wood a month, before it was 90, and 1.6 times a month he has too little for something.
- **Help in need.** When bread or wood is below 0 in the morning, somebody who brings at least 10 of it or sells it comes on that day, instead
  of a trade guest (`helpersFor()` in `src/audience.js`). Only the tax collector can still send him away, when nobody else is left.
- **The late game costs something** (December 28, 2026). All numbers are in the table below.
  - *The tribute* (`src/quests/tribute.js`): whoever has once had 1000 gold or 500 people is visited by the envoy of the Great Kingdom. After a
    yes 5% of the gold goes there every evening, at least 50, but never the tax of the same evening and never into a debt. After a no its
    soldiers take 25% of the gold (at least 100) and 8 happiness, and he asks again after 7 days, if there are 200 gold or more.
  - *Ragnar and Attila* always ask for 150 to 200 gold, however large the town is, and say that people are in danger. A no still kills a tenth
    of the people and costs happiness.
  - *The tax* falls with the happiness below 50. *Angry villagers* take 10% of the gold after a no, at least 50.
  - *Sellers* of bread and of new people bring as many times more as they ask for. *Grumbold* never asks for more bread than there is (at
    least 15). *Shady Sid* costs 2 happiness every evening. The *wish fish* brings 80 gold instead of 200. Joy that costs 40 gold or more
    counts fully (before 80), also for happy people.
  - *The growth* falls from 5% to 3% between 1000 and 3000 people. The ranking still allows the old 5%, because a kingdom may have grown like that.
- The Dark One gives a fifth of the king's gold for four right answers, but at least 100. The ranking counts this in `giftOfPurse()`.
- Kingdoms of the older scale are converted once when they are opened: happiness / people * 50. The mark in the save is `happinessScale`.
- The king begins with 150 gold: one big thing on the first days, but not a huge one. A 500 thing needs 300 gold in hand, but the dearest
  of today's guests asks for 250, since Telon Pusk pays the king.

The late game before and after these changes, the middle of 100 kingdoms (`thrifty` saves whatever he can, `careless` says yes to all he can pay):

| | gold on day 30 / 60 / 100, before | after | people on day 30 / 60 / 100, before | after |
|---|---|---|---|---|
| Thrifty | 4476 / 8503 / 18393 | 2427 / 1917 / 2004 | 271 / 1759 / 12222 | 260 / 1962 / 7568 |
| Sensible | 177 / 128 / 129 | 144 / 101 / 100 | 426 / 1435 / 3964 | 447 / 2003 / 6076 |
| Careless | 253 / 207 / 159 | 215 / 131 / 103 | 238 / 986 / 1335 | 242 / 1175 / 2625 |
| Random | 261 / 191 / 190 | 248 / 100 / 82 | 241 / 680 / 1029 | 258 / 714 / 1269 |

**Amounts for new visits** (`check-roles.js` checks them): a villager 10-30 gold, 3-10 bread or wood, 1-4 people; a funny guest costs or
brings 10-40, a few big madnesses 100-500; trade 40-200, a few up to 300, and 5-30 bread or wood; lasting 20-100 or 150-500. Gold is
round from 10 on. What the king would gain is never told in numbers. Every visit changes gold, bread, wood or people. About half of the
trade has to pay the king, otherwise nobody can save.

**Prices in the words:** from 50 gold on a guest says the exact number. Below it, and for bread, he only says about how much it is. Whoever
takes wood builds something, and he always says how much wood and how much gold ("40 gold and 8 wood"), also below 50 gold. The hints are in
`tools/balance/price-hints.js`: below 50 gold everything is small; bread is small to 9 and middle to 19. A new hint is entered there.
`said-prices.js` compares words and amounts, `check-roles.js` prints what does not fit. Nobody understands the black shape, so its
5 loaves are the only price without a word.

## What happens now

| Evening, average (10%-90% of kingdoms) | gold | bread | wood | people |
|---|---|---|---|---|
| Start | 50 | 40 | 20 | 10 |
| Normal, day 10 | 49 | 114 | 29 | 121 |
| Normal, day 30 | 88 (32-148) | 271 (217-320) | 75 (39-112) | 469 (431-511) |
| Normal, day 60 | 128 | 526 | 153 | 1088 |
| Never leaves the hall, day 60 | 232 | 173 | 22 | 943 |
| Keen in all places, day 60 | 47 | 2255 | 685 | 1430 |
| Always no, day 60 | 40 | 22 | 13 | 10 |

- **Nobody can lose.** An amount stops at 0 and nothing follows from it.
- **A price that cannot be paid is a gift.** A yes is always possible; the king pays what he has and gets everything. Seen in the
  real page too. "Always yes" leaves 14% of the wood he owes unpaid when he never leaves the hall.
- **Wood runs out first.** It reaches 0 in 79% of the "always yes" kingdoms (98% without the side places), typically on day 3-4.
  In days 1-5 visitors ask for 33 wood and bring 12. Gold reaches 0 in 29%, bread almost never.
- **People and bread grow without limit.** The picture is finished at 200 people (day 16) and 50 bread (day 2).
- **Gold is the opposite:** 400 gold, the richest throne, was not reached by a normal player in any of 1000 kingdoms.
- **The dilemmas disappear**, because prices stay the same while the kingdom grows (normal player, decisions a day):

| | only a gain, obvious yes | price hardly felt | real dilemma | cannot pay |
|---|---|---|---|---|
| Days 1-5 | 1.4 | 3.2 | 2.2 | 0.3 |
| Days 6-30 | 1.7 | 4.8 | 1.1 | 0.1 |
| Days 31-60 | 2.0 | 6.2 | 0.4 | 0.0 |

A real dilemma: the price is at least 10% of what the king has of that good, or a no takes something away.

## The 15 characters who move the balance most

Worth in 30 days for a normal player, with the gifts of every evening (people count 2, the rest 1).

| Character | Worth | Why |
|---|---|---|
| Woody the Woodcutter | +44 | 47 wood, as much as the next three together, for almost nothing |
| Prince Leander | +36 | 22 gold and 7 people in one free visit |
| Doug Deepwell | +30 | one more person every evening, for ever |
| Linus Hum | +26 | one more bread every evening, for ever |
| Robin the Bard | +25 | comes most often (4.4 times), 19 people |
| Luna the Magician | +24 | even a no gives 24 gold, so there is no wrong answer |
| Calla the Messenger | +23 | 10 people for 3 wood |
| Tess the Shipwright | -21 | 11 wood and 10 gold, but she opens the harbour |
| Princess Cordelia | +20 | 10 gold for nothing, then 10 people for 10 gold |
| Farmer Gus | +20 | always 8 bread for nothing |
| Ben the Carpenter | +20 | takes the most wood (17), brings 18 people |
| Scarlet the Pirate | +18 | 11 gold for nothing, then 5 people for 4 gold |
| Henny Penny | +17 | three visits, almost only gains |
| Ada the Inventor | +16 | 12 gold and 3 people for nothing |
| Jingle the Jester | +15 | comes often, 11 cheap people |

Just outside: Dame Tally Coffers (one more gold every evening, for ever) and Paloma Daub (20-25 gold and nothing back).

## Three options

All three share two repairs: **a yes only counts when the king can pay**, and **characters bring fewer people (x0.6) and more gold
(x1.5)**. The dial is **what a visitor asks from a richer king**: for every step of the picture (`LEVEL_STARTS`) a bit more of that good.
The steps add up from today's price, they do not multiply: a price of 4 becomes 5, 6, 7 in easy and 6, 8, 10 in medium and hard.
The steps count from the poorest picture, and a new kingdom does not begin there: with 50 gold it is on step 2, with 40 bread and
20 wood on step 1. So in medium the gold prices are already doubled on the first day.

| | Easy | Medium (recommended) | Hard |
|---|---|---|---|
| Price per step of the picture | +25% | +50% | +50% |
| People eat every evening | no | 1 bread for 80 people | 1 bread for 30 people |
| Who only gives | stays free | stays free | asks for 25% of its worth in another good |
| Start | 40 wood instead of 20 | as now | as now |

For every loaf that is missing in the evening, one person moves away. That is the only setback, and still nobody can lose.

| Normal player | now | easy | medium | hard |
|---|---|---|---|---|
| Real dilemmas a day, days 1-5 / 6-30 / 31-60 | 2.2 / 1.1 / 0.4 | 3.0 / 1.7 / 1.0 | 3.4 / 2.9 / 2.9 | 4.0 / 4.4 / 4.6 |
| Cannot pay, a day, days 31-60 | 0.0 | 0.0 | 0.1 | 0.7 |
| Day 30: gold / bread / wood / people | 88/271/75/469 | 104/207/52/307 | 81/86/31/296 | 64/13/25/274 |
| Day 60: gold / bread / wood / people | 128/526/153/1088 | 168/367/65/690 | 136/30/33/657 | 91/7/22/465 |
| Never leaves the hall: cannot pay a day, days 31-60 | 0.2 | 0.3 | 0.7 | 2.7 |

**How hard should it be?** Medium keeps about three real dilemmas of eight or nine decisions a day for the whole two months.
Hard is only fair to players who use the side places: without them, a third of the visitors cannot be paid.

What these options do not solve:
- A keen player still drowns in bread (1545 on day 60 in medium). That comes from the kitchen and the fishing, not from characters.
- Hard keeps bread near 0 from about day 22, and people look pale then. In medium it reaches 0 in 29% of the kingdoms, around day 56;
  without the side places it does in all of them, around day 32.
- With "can pay", the player must learn that he cannot pay. Say it only about what is missing. Never show what he would gain.
