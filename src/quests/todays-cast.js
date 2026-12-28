// The small cast of today: these guests come to the king and nobody else, besides the tax collector and the angry villagers.
// Everybody else who was ever in the game stays known, so that older kingdoms can still be opened, but is not planned any more.
// Head line: "# id | name | group in the book of faces | rank | role | days until the next visit | when a yes pays"
// The ids are older than some of the names. They stay, because kingdoms and rankings are saved with them.
// Whoever sees a guest for the first time has to understand from the words alone who that is, what he wants, what the king gives, and
// roughly what for, and a ten-year-old has to understand it. One bubble is enough: 180 letters at most, that is four lines.
// A price of 50 gold or more is said exactly, and below it nobody says a number, only about how much it is. Whoever builds something
// needs wood, and he always says both numbers, "40 gold and 8 wood", also below 50. For bread there is never a number. See
// tools/balance/said-prices.js.
// Every other line is one visit: "words | thanks | sorry | what a yes changes / what a no changes | evening line". That last
// one is only there when a yes has a picture in the evening, see deals/outcome-pictures.js.
// The words can be several speech bubbles, one after the other, with " // " between them, see bubbles.js.
// g gold, b bread, w wood, p people, h happiness; without an h the happiness follows from the role, see realm-rules.js.
const TODAYS_CAST_TEXT = `
# granny-purl | Granny Turbo | village |  | funny | 4 | evening
I want to break a world record, dear: the longest scarf, knitted on one leg! I need a few coins for wool. If I win, you get the prize. Will you help me? | Start the clock! And hold my tea. | Then I practise at home. On one leg. | g-30
I want to break a world record, dear: fifty pancakes in one minute! I need a few coins for flour. If I win, you get the prize and a pancake. Will you help me? | Three, two, one... where are my glasses? | Then I come back later, dear. And faster! | g-30
I want to break a world record, dear: the fastest granny on a tea tray! I ride down the castle hill. I need a few coins for wheels. If I win, you get the prize. Yes? | If I scream, I am just happy! | Then I go without wheels. Very slowly. | g-30
I want to break a world record, dear: the longest nap on a chair! I need a few coins for a soft cushion. If I win, you get the prize. Will you help me? | Wake me when I am famous. | Then I sleep at home. Without a record. | g-30
I want to break a world record, dear: twelve cats on one granny! I need a few coins for fish, so that they come. If I win, you get the prize. Will you help me? | Twelve! Thirteen! Ow. Fourteen! | Then the cats sit on somebody else. | g-30
# paloma-daub | Coco Splatt | court | court | funny | 5 | now
I am a painter, Your Majesty. I threw paint at a wall, and now it is a picture! It costs 100 gold, with the wall. People will like it. Will you buy it? | You understand me! Nobody else does. Not even me. | Then I sell it to somebody else. With the wall. | g-100 h4
I am a painter, Your Majesty. My new picture is very big. I do not know which side is up! It costs 250 gold. The whole town will enjoy it. Do you want it? | Turn it around every Monday. It gets bored. | The picture is crying. No, wait. It is still wet. | g-250 h8
I am a painter, Your Majesty. People want to come in and laugh at your pictures. They will even pay you for it! May they come in? | They laughed for an hour. I am so proud! | Then nobody laughs today. That is sad. | g60
I am a painter, Your Majesty. I want to paint you from behind. That is your best side! It costs 80 gold. May I paint you? | Now do not turn around. For three days! | Then I paint the chair. It never moves. | g-80
I am a painter, Your Majesty. A rich lady wants to buy my old apron. She thinks it is a picture! You get half of the money. May I sell it? | She hung it on the wall. Upside down! | Then I clean my brushes with it again. | g90
# odo-bigpumpkin | Big Gourdon | village |  | trade | 4 | now
I grow giant vegetables, Your Majesty. This pumpkin feeds a whole street! But it follows me everywhere. Do you want it for a few coins? | Thank you! Now it will follow you. | Then we go home. The pumpkin is very slow. | g-30 b25 h3
I grow giant vegetables, Your Majesty. This carrot goes through a whole hill! It feeds many people and costs 60 gold. Shall I pull it out for you? | Here it is! Half of the hill came with it. | Then it stays in the hill. | g-60 b50 h3
I grow giant vegetables, Your Majesty. A cabbage rolled over my barn! I want to sell its leaves at your gate. You get half of the money. May I? | One leaf is enough for a family. Or for a tent. | Then I will live in it. It is big enough. | g75 b4
I grow giant vegetables, Your Majesty. But this carrot stayed small. Please do not laugh! It is good food for a few coins. Do you want it? | Thank you! Please tell nobody how small it is. | Then I plant it again. Maybe it will grow. | g-10 b7 h1
I grow giant vegetables, Your Majesty. This pumpkin has a door, and people live in it! For 60 gold they move to your town. Do you want them? | Please knock first. They are eating. | Then I move in. It is warm inside. | g-60 p2 h3
I grow giant vegetables, Your Majesty. My carrot won first prize at the fair! It is taller than the judge. Do you want half of the money? | The carrot and I are very proud! | Then the carrot gets your half. | g90
I grow giant vegetables, Your Majesty. But it did not rain, and this cabbage stayed small. It is still good food. Do you want it for a few coins? | It even fits into a pot. That is new for me! | Then I wait. Maybe it will still grow. | g-15 b10 h1
I grow giant vegetables, Your Majesty. My melon pushes the church, a little more every day! A strong fence costs 40 gold and 8 wood. Shall I build it? | Thank you! The priest says thank you, too. | Oh no! Now the melon will break the church wall. | g-40 w-8 / h-2
I grow giant vegetables, Your Majesty. My pot of pumpkin soup is as big as a pond! I want to sell it at your gate. We share the money. May I? | People are swimming in the soup! Is that allowed? | Then I eat it all myself. That will take weeks! | g75 b4
I grow giant vegetables, Your Majesty. But this pumpkin is my smallest. My wife thought it was a button! Do you want to eat it for a few coins? | Put it in your pocket. It likes that. | Then it stays at home. Next to the cups. | g-20 b14 h1
# a-quiet-stranger | Diogenes | village |  | villager | 3 | now
I live in a barrel, king, and I think a lot. I am looking for honest people. I only ask questions, and people laugh. It is free. May I look here? | I found two honest people and a dog. A good day. | That was an honest no. I like that. | h4
I live in a barrel, king, and I sleep well. You have a castle and sleep badly. It is free and funny: may I show your people how to sleep well? | First they laughed. Then they fell asleep. | Then I tell my barrel. It listens well. | h4
I live in a barrel, king. I saw a child drink from its hands, so I threw my cup away. Less is enough! May I teach your people that for free? | Now they have less. And they are happy. | Then keep your cups. But wash them yourself! | h4
I live in a barrel, king. I do not want your gold. I only want the sun, but you stand in front of it. People will smile. Will you step to the left? | Thank you. No king has ever given me more. | Then I wait. The sun moves, too. | h4
I live in a barrel, king. Wise men say: a person has two legs and no feathers. So this bald hen is a person! May I show it to your people for free? | Look, a person! They all laughed a lot. | Then there is soup today. Sorry, hen. | h4
I live in a barrel, king. I ask statues for money. They always say no. That is good practice, and people like to watch. May I sit by your statue? | The statue said no. Now we are friends. | You say no very well. Just like a statue. | h4
I live in a barrel, king, but my home is the whole world. So nobody is a stranger to me. May I tell that to the people at the market for free? | A child asked: where is the door of the world? Good question! | Then I just say that I come from a barrel. | h4
# midnight-mittens | Midnight Mittens | animals |  | funny | 4 | now
Mrow! (The black cat wants a new law: black cats bring GOOD luck. His paw is already on the paper. Do you say yes?) | Mrow! (He is happy and walks around you twice.) | (He walks under a ladder and looks at you.) | h2
Mrow? (The black cat wants to go hunting for you. It is free. He brings you gold, or only a mouse. May he go?) |  | (He sits down in front of the door. For hours.) | -
Mrrr. (The black cat knows a house with an open cupboard. He wants to take gold from there for you. Maybe he only finds a mouse. May he go?) |  | (He slowly washes one paw and looks at you.) | - / h1
Mrow! (The black cat sits on a chimney. He smells something in there. It is gold, or only a mouse. May he climb in?) |  | (He sits down on your papers. On all of them.) | -
Mrrr. (The black cat wants to guard the castle. Maybe he finds lost gold in the dark, maybe only a mouse. May he?) |  | (He guards your pillow instead. Now you cannot use it.) | -
Mrow? (The black cat hears a noise under the floor. It can be a treasure, or a mouse. May he go down and look?) |  | (He lies on the floor and listens very hard.) | -
# chancellor-quillby | Lord Redtape | court | court | villager | 4 | now
I look after your papers, Your Majesty. I even have a paper about papers! I need 20 gold and 4 wood for a shelf. Then we find everything. May I? | Sign here. And here. And here, too. | Then I write down your no. On three papers. | g-20 w-4 h2
I write your laws, Your Majesty. Here is a new one: puddles must stay on the left! The signs cost 40 gold and 5 wood. People will like them. Do you want this law? | Good! I will read it to the puddles. | Then the puddles stay where they want. | g-40 w-5 h3
I look after your laws, Your Majesty. I found an old one: people with a loud goose must pay the king! Shall I collect the money for you? | Everybody paid. Now the geese are angry! | Then the geese stay loud. And people are glad. | g70 / h1
I keep order here, Your Majesty. But nobody waits in line nicely! I need a few coins for a rope and a bell. Then all will stand in line. May I buy them? | Look, what a nice straight line! I am so happy. | Then they stand as they like. I cannot look! | g-30
I look after your stamps, Your Majesty. We have far too many! A man collects them and pays well. May I sell him a few? | He licked one. He is very happy. | Then I count them again. I like that! | g55
# griselda-the-witch | Brock Chain | special |  | trade | 4 | evening
Bro! King! I know a trick with gold. Give me ALL your gold. Tonight you have ten times more, or nothing. Are you in? | You are the best, bro! See you tonight! | Okay, bro. Then stay poor in your castle. | -
Bro, I buy things that do not exist yet. Give me ALL your gold. Tonight you have ten times more, or just a funny story. Are you in? | Great, bro! Now your gold flies to the moon! | You will be sorry, bro. Or maybe not. | -
Bro, I turn gold into more gold. I wrote a book about it. It has one page. Give me ALL your gold. Tonight you have ten times more, or nothing. Deal? | You did not even read my book. Thanks, bro! | It is okay, bro. I will ask somebody else. | -
# scarlet-the-pirate | Captain Forgetbeard | special |  | trade | 5 | evening
I am a pirate! I buried a big treasure under a tree. Or under a cow. Give me a handful of coins to dig. If I find it, half is yours. Shall I? | Arr! Which way is out? | No to what? What did I ask? | g-40
I am a pirate, and I forget everything. The knot in my beard says: find the treasure! Give me a few coins to search. If I find it, half is yours. Yes? | And this knot says: buy milk. | Then I tie a knot, so I remember to ask again. | g-40
I am a pirate, and I found the map to my treasure! It shows your garden. Give me a little gold, and I dig there. If I find it, half is yours. Yes? | There is a red X on the map! Oh. That is jam. | Who are you? Have we met? | g-40
I am a pirate. My parrot knows where my treasure is, but I lost the parrot! Give me some gold to look for both. Half of the treasure is yours. Yes? | Polly! Treasure! Where are you? | Then I wait until my parrot comes home. | g-40
# sir-cedric-clatterby | Sir Bastian Steele | court | noble | villager | 4 | now
I am a knight, Your Majesty! Two men are fighting over a cabbage at the market. Give me 60 gold, and I stop them. Shall I go? | The fight is over. The cabbage is safe. | Then they go on fighting. Poor cabbage. | g-60 h8
I am a knight, Your Majesty. Angry people are fighting at the bridge! Give me 80 gold, and I stop it. I already have my cape on. Shall I go? | Ha! Hold my other sword. | Then the fight goes on. People are getting hurt. | g-80 h8 / h-3
I am a knight, Your Majesty. In the inn, people are throwing chairs. Good chairs! For 100 gold I make them all sit down. Shall I go? | Tonight, everybody sits. | Then the chairs keep flying. Somebody gets hurt. | g-100 h8 / h-2
I am a knight, Your Majesty. I caught three robbers. They were robbing each other! I have their chest of gold. Do you want to keep it? | It is heavy. The robbers had to carry it. | Then I give it back. They will rob each other again. | g85
I am a knight, Your Majesty! There is a dragon at the pond. Or a big goose. Give me 70 gold, and I go and look. Shall I? | It was only a goose. It nearly beat me! | Then nobody should go to the pond. | g-70 h8
I am a knight, Your Majesty. I caught two men who stole trees from your forest! I have all the wood here. Do you want it back? | They carry it to your yard now. I watch them. | Then I give it to the poor. | w18
# count-valentin-plumeworth | Giga Chadwick | special |  | funny | 4 | now
I make people strong and beautiful, Your Majesty. I do not even need a shirt! For a small purse I train your town. New people will come and stay. Shall I start? | Day one: lift the horse. Day two: thank the horse. | All right. (He shows his muscles, but sadly.) | g-40 p3
I make people strong and beautiful, Your Majesty. Your chin is a four out of ten. For a small purse I make it a six! New people will come to see it. Shall I? | Chin up. Higher! Now you see the ceiling. Perfect. | Then your chin stays a four. | g-40 p3
I make people strong and beautiful, Your Majesty. I even sleep standing up! For a small purse I teach your town my tricks. New people will come to learn them. Shall I start? | Eat eleven eggs. Then say sorry to the hen. | Then stay on your chair. Kings are good at that. | g-40 p3
I am strong and beautiful, Your Majesty. Ladies pay to see me chop wood! I want to do it in your yard. You get the money and the wood. May I? | They all clap! I need more trees. | Then I chop at night. The owls will watch. | g55 w5
I am very strong, Your Majesty. I carried your bridge over the river! For a small purse I bring it back. Then new people can come. Do you want it back? | I carry it with one hand. I wave with the other. | Then it stays there. Now nobody can cross the river! | g-40 p3 / h-3
# florian-holdstill | Isabella Rose | court | noble | villager | 4 | now
I am the most beautiful woman in town, Your Majesty. I need honey for my hair. It costs a small purse. People love to look at me! Will you pay for it? | Do you feel the wind? That is my hair! | Then I wash my hair with water. How boring! | g-40 h2
I am the most beautiful woman in town, Your Majesty. Even the roses say so! I need rose water for my face. It costs 60 gold. People love to look at me. Will you pay for it? | Somebody saw me and fell over. Again! | I will tell the roses about this! | g-60 h2
I am the most beautiful woman in town, Your Majesty. My mirror broke when I looked into it! A new one costs 80 gold. Will you buy it for me? | It says that I am the most beautiful. Good mirror! | Then I look into the pond. The fish look back. | g-80 h2
I am the most beautiful woman in town, Your Majesty. I want a bath in milk. It costs 120 gold, more than the cow! Then I will ask you something big. Will you pay for it? | Thank you! Tomorrow I will ask you something. | Then I bathe in water. Like a duck! | g-120 h2 | The king paid for a whole bath of milk. The cow was not asked.
I am the most beautiful woman in town, Your Majesty. You were so kind to me and my hair. Now I love you! The people would like a queen. Will you marry me? | Yes? YES! Careful with my hair, darling! | (She cries one tear. She looks at it in the mirror.) | h10
# fungilina | Fungilina | special |  | funny | 5 | now
I pick strange mushrooms, dear. This one grew behind the moon! One bite, and the whole hall dances in colours until tonight. Will you eat it? | Tasty? Now look at all the colours! | Then I eat it. Oh, now you are purple! | h5
I pick strange mushrooms, dear. This one sang all night! One bite, and the walls wave at you until tonight. Will you eat it? | Say hello to the walls. They say hello to you. | Do not cry, little mushroom. The king is shy. | h5
Red mushrooms make you big, dear. Blue ones make you small. I forgot what this one does! The hall will look funny until tonight. Will you eat it? | Oh, now I remember! Hold on tight! | You are a careful king. And a bit boring. | h5
I pick strange mushrooms, dear. This one grows under the rainbow and tastes like all seven colours! The hall will dance until tonight. Will you eat it? | Did you taste the blue? Blue is the best. | Then I eat it. Oh! I can hear yellow. | h5
I pick strange mushrooms, dear. This one winked at me! One bite, and the walls wink at you until tonight. Will you eat it? | Wink back, dear. The walls like that. | Now it is sad. It is crying with one eye. | h5
I pick strange mushrooms, dear. My goat ate one, and now she thinks she is a cloud! The hall will swim in colours until tonight. Will you eat one? | You are not a cloud, dear. Not yet. | Then my goat gets it. She wants to rain. | h5
# doc-tremor | Doc Tremor | special |  | funny | 5 | now
I am a scientist, Your Majesty, and I mix funny drinks. One sip, and the walls go soft until tonight. It costs a few coins. Will you drink it? | Do not touch the walls. Or do. It is fun! | Then I drink it! (He sinks into the floor a little.) | g-15 h6
I am a scientist, Your Majesty. After my strong drink the whole hall shakes until tonight. The last king still shakes! It costs some gold. Will you drink it? | Here we go! Hold on to the throne! | Then I pour it into the river. The bridge will dance! | g-15 h6
I am a scientist, Your Majesty. My new drink tastes like lemon and earthquake! The hall shakes until tonight. It costs a handful of coins. Will you try it? | First the floor shakes. Then you taste the lemon. | Then the cook gets it. Today the soup will shake! | g-15 h6
I am a scientist, Your Majesty. The bubbles in my new drink are as big as hens! The hall shakes until tonight. It costs a few coins. Will you drink it? | Please do not burp. The roof is old. | Then I drink it. (He jumps home.) | g-15 h6
I am a scientist, Your Majesty. I mixed thunder with raspberries! One sip, and the hall shakes until tonight. It costs a few coins. Will you try it? | Do you hear that? That is the raspberry. | Then a cloud gets it. It knows the taste. | g-15 h6
I am a scientist, Your Majesty. My drink number nine works! Do not ask about the others. The hall shakes until tonight. It costs a few coins. Will you drink it? | Very good! You still have both ears. | Then I make number ten. Please step back. | g-15 h6
# chestnut | Chestnut | animals |  | villager | 4 | now
Neigh! (The horse wants to run a race on Sunday. The prize money is for you. She has never won, because the others are faster. May she run?) | (She came last. But there is a prize for that, too!) | (Then she runs around the well alone. She wins.) | g60
Neigh! (She has been a good horse for nine years. She would like some bread and an apple. Do you give them to her?) | Neeeigh! (She nods. Horses are very good at nodding.) | (She looks at you for a very long time.) | b-3
Neigh! (The horse will pull a cart to the market for you. You keep the money. She only wants some bread and a few apples. May she go?) | (She takes the long way, past the apple trees.) | (She sits down on the cart.) | g45 b-4
Neigh! (Trees have fallen on the forest road. The horse can pull a few home for you. She wants a little bread and an apple for it. May she go?) | (She also brought a small house. It was in the way.) | (The trees stay. A bird thanks you.) | w8 b-2
# bumbles | Bumbles | animals |  | funny | 4 | now
Bzzz! (This bumblebee is too round to fly, but nobody told him. He would like more flowers. They cost a few coins. Do you buy them?) | Bzzzzz! (He is so happy that he flies into the window.) | (He sits down on your nose and waits.) | g-15
Bzzz? (Somebody told the bumblebee that he cannot fly. Now he is sad. He brought you honey. Will you tell him that he can?) | BZZZ! (He flies into the wall, happily.) | (He walks home. It takes him all day.) | b5
Bzzz! (The bumblebee made so much honey that he fell in. People want to buy it, and you get gold, too. May he sell it at the gate?) | (Everybody wants the jar with him in it.) | (He eats it all. Now he is even rounder.) | g40 b3
Bzzz! (A big bee sits in the bumblebee's flower. Now he wants a flower pot of his own. It costs a few coins. Do you buy it?) | Bzzz! (He moves in at once. Only his bottom looks out.) | (He waits in front of the flower. He is very polite.) | g-15
Bzzz? (The bumblebee wants to learn how to land. He needs a soft pillow for that. It costs a few coins. Do you buy it?) | Bzzz! (He lands next to the pillow. But he is proud!) | (He lands on your crown. It is not soft.) | g-15
Bzzz! (Today is the bumblebee's birthday. He is one week old! He has honey cake for everybody. May he share it?) | Bzzzz! (Everybody sings for him. He sings the lowest.) | (He blows out the candle alone. He needs ten tries.) | b5
# bridget-again | Bridget Again | village |  | villager | 3 | evening
I am a bride, Your Majesty! I am getting married tonight, and the whole town may come. I need a little gold for the cake. Will you help me? | You must come! Sit on the left. The right is full of aunts. | Then there is no cake. My new husband will cry. | g-40 h4 | Bridget got married! The cake had seven floors. He fell asleep on the third.
My first husband ate too loudly, Your Majesty. Tonight I marry the baker, and the whole town may dance! I need 60 gold for my dress. Will you help me? | This time it is for ever! I am very sure. | Then I wear my old wedding dress. It knows the way. | g-60 h5 | Bridget married the baker! He threw bread at everybody, with love.
The baker loved his bread more than me, Your Majesty. Tonight I marry the fisherman, and the whole town may dance! I need 50 gold for flowers. Will you help me? | He smells of fish, and I smell of roses. It will be fine. | Then he brings me seaweed. That is nearly a flower. | g-50 h4 | Bridget married the fisherman! It rained. He was the only one who liked it.
My husband, the fisherman, went to buy milk and never came back. Tonight I marry his brother, and the whole town may dance! I need 70 gold for the music. Yes? | The band knows my song already. It plays it at all my weddings. | Then there is no music. We will sing ourselves. | g-70 h5 | Bridget married the brother of the fisherman! The band played her usual song.
I got divorced at breakfast, Your Majesty. It was a good breakfast. Tonight I marry again, and the whole town may dance! I need 80 gold for a carriage. Yes? | The horses know the way to the church. They go alone. | Then I walk to the church. My poor feet! | g-80 h6 | Bridget got married again! The priest only said: as always.
# sir-evenfall | Sir Evenfall | court | noble | trade | 3 | evening
I am a knight, Your Majesty. A dragon sleeps on two sacks of gold. Give me a few coins, and I fight it tonight. If I win, the gold is yours. If not, it eats me. Shall I go? | I am off! I take two swords and two sandwiches. | Then the dragon sleeps on. I go to bed, too. | g-40
I am a knight, Your Majesty, and I found a dragon with gold. I need 60 gold for a new horse. I fight it tonight. If I win, its gold is yours. Shall I go? | If I am late, eat my soup. Both bowls. | Then both of us sleep tonight. The dragon and I. | g-60
I am a knight, Your Majesty. A dragon ate another knight and sits on his gold. I need 80 gold for armour. I fight it tonight. If I win, the gold is yours. Shall I go? | The dragon ate one knight. It will not get a second one! | Then the dragon waits for another knight. It has time. | g-80
I am a knight. A dragon snores so loudly that two villages cannot sleep. Give me 50 gold, and I fight it tonight. If I win, its gold is yours. Shall I go? | I will be very quiet. Soon the dragon will be quiet, too. | Then they need pillows for their ears. Two each. | g-50
# sir-oddbright | Sir Oddbright | court | noble | trade | 3 | evening
Hurrah, I am a knight! I found a dragon on a big pile of gold. Give me a few coins, and I fight it tonight. If I win, the gold is yours. If not, it eats me. May I go? | Hurrah! Hurrah! Hurrah! That was for me. | Then I clean my helmet again. For the fifth time. | g-40
I am a knight, and I found a dragon with a chest full of gold! I need 60 gold for the trip. I fight it tonight. If I win, the chest is yours. If not, it eats me. May I go? | I will surprise the dragon! I sing all the way there. | The dragon will be sad. It made tea for me. | g-60
I am a knight! A dragon sleeps on a chest full of gold, behind seven locks. I need 80 gold for tools. I fight it tonight. If I win, the chest is yours. May I go? | Seven locks! Maybe one of them is open. | Then the dragon stays in there. Alone with its gold. | g-80
I am a knight! I know a dragon with a chest full of gold and only five teeth. Give me 50 gold, and I fight it tonight. If I win, the chest is yours. May I go? | Five teeth! I counted them from very far away. | Then it keeps its teeth. And the gold. | g-50
# telon-pusk | Telon Pusk | special |  | trade | 5 | now
I build data centers, Your Majesty: barns full of thinking boxes. They hum all night, and people hate that. I need 40 wood for it, but I pay you now and every evening. May I? | It hums. It will always hum. You get used to it. Or not. | Then I build it on the moon. Next year! | g100 w-40
I build data centers, Your Majesty: barns full of thinking boxes. This one drinks a whole lake, and that makes people angry. I need 50 wood, but I pay now and every evening. May I? | The small lake is empty now. We still have the big one. | One day you will be sorry. I have seen the future! | g150 w-50
I want to build a data center: a loud barn full of thinking boxes, as big as your town. Nobody can sleep then. I need 60 wood, but I pay very well, now and every evening. May I? | Do you know what the boxes think about? Cats! | Then I sell hats again. | g200 w-60
# dozy-dave | Dozy Dave | village |  | funny | 4 | now
I am the laziest man in town, Your Majesty. Today I nearly got up. Give me a few coins, and I stay in bed. That makes the others laugh. Yes? | Good night. What time is it? Never mind. | Then I sleep here on the floor. Good night. | g-20 h6
I am the laziest man in town. My bed has a hole. I fell through it and slept on. Give me a few coins for a new bed, and the whole town will laugh. Yes? | I will test the new bed. For a whole week. | Then I sleep in the hole. It is warm, too. | g-30 h6
I am the laziest man in town. Tomorrow I want to do nothing at all. Give me some gold for soft slippers, and the whole town will laugh. Yes? | I have started already. I am doing nothing right now. | Then I have to do something. But first I lie down. | g-40 h6
I am the laziest man in town. I want to run in the snail race, as a snail. I need a few coins for a shell, and the whole town will laugh. Yes? | I am in front! No, wait. It has not started yet. | Good. The shell looked heavy. | g-30 h6
I am the laziest man in town. My rooster wakes me every morning. Give me a few coins for a nightcap for him, and the whole town will laugh. Yes? | Now he sleeps until noon. I am so proud of him. | Then I put a pillow on my head. Or two. | g-30 h6
I am the laziest man in town. I want wheels on my bed, so I can go for a walk. They cost a few coins, and the whole town will laugh. Yes? | Push me, please! Not so fast, I am asleep. | Then the walk has to come to me. I can wait. | g-30 h6
# shady-sid | Shady Sid | special |  | trade | 5 | now
Psst! I am a trader, and you never saw me. I want to open a secret market at night. The people will not like it, but you get gold every evening. Deal? | You did not see me. I did not see you. Lovely. | What market? I said nothing. Good night. | h-8
Psst! I want to hold a secret market at night. I sell clocks, cheese and a clock made of cheese. People will be angry, but you get gold every evening. Deal? | Keep the cheese clock out of the sun. It melts. | Then I was never here. I am only a coat stand. | h-8
Psst! I want to hold a secret market at night. I sell a statue. Do not ask where it is from! People will be angry, but you get gold every evening. Deal? | The statue looks a bit like you. In the dark. | Then I put the statue back. Nearly in the same place. | h-8
# coughing-carl | Coughing Carl | village |  | trade | 6 | now
I am a bit ill, Your Majesty. I cough, and I have green spots. Others can catch it, and some may die. But I pay very well if you let me into the town. May I come in? | Thank you! Where is the well? I am so thirsty. | All right. Then I cough at the next castle. | g100 h-2 / h2
I am ill, Your Majesty, but it is much better! Only my left half is green now. I hope nobody catches it. I pay well for a bed in your town. May I come in? | Thank you! Now I shake hands with everybody. | Then I sleep outside. Even the frogs run away from me. | g100 h-2 / h2
I am ill, Your Majesty. My doctor looked at me and ran away. Maybe others will catch it. But I pay well, and I stay only one night. May I come in? | I brought cake for everybody. I only coughed on it once. | You are the ninth king who says no. | g100 h-2 / h2
# brother-gabriel | Brother Gabriel | village | church | villager | 3 | now
Peace, Your Majesty. I go from town to town and read to people from the Bible. It is free, and it makes them happy. May I read here? | (He reads. The hall goes quiet.) | Then I will read to you another day. Peace. | h5
I walked all night to come here, Your Majesty. I want to read your people a good line from the Bible. It is short and free. May I? | (He reads. Somebody takes off his hat.) | Then I read it to the road. It listens well. | h5
Two people are fighting at your gate, Your Majesty. I know a good line from the Bible for them. It is free. May I read it to everybody? | (He reads. Two people shake hands.) | Then I sit down between them. That helps, too. | h5
You look tired, Your Majesty. I know a good line from the Bible. It helps when you are tired, and it is free. May I read it to you? | (He reads slowly. Nobody coughs.) | Then have a good rest, Your Majesty. That helps, too. | h5
An old woman gave me bread today, Your Majesty. I read to her from the Bible, and she was happy. It is free. May I read to you, too? | (He reads. It smells a little of bread.) | Then I give you the bread. Peace. | h5
It gets dark early now, Your Majesty. I have no lamp, but I know a good line about light. It is from the Bible. May I read it to your people? | (He reads. The candles stand very still.) | Then I wait until the morning. It always comes. | h5
A child asked me what is worth more than gold. I found a good answer in the Bible, Your Majesty. May I read it to everybody? | (He reads. The child nods, as if she knew.) | Then the child will find the answer alone. Children can. | h5
Your people work hard, Your Majesty. I want to make them happy with a good line from the Bible. It is free. May I read it to them? | (He reads. The tired people smile.) | Then I help somebody carry a basket. Peace. | h5
I met a man who was angry with everybody. We talked all night. Then a line from the Bible helped him. May I read it to your people, Your Majesty? | (He reads. It ended well.) | Then I will tell you another day. Peace. | h5
I do not want anything from you, Your Majesty. I only read a good line from the Bible to your people, and then I walk on. May I? | (He reads. The door stays open for a while.) | Then I only walk on. God bless you. | h5
# grumbold | Grumbold | special |  | trade | 6 | now
I AM HUNGRY, SMALL KING. GIVE ME A SACK OF BREAD, OR I EAT SOME OF YOUR PEOPLE. DO I GET BREAD? | MMH. CRUSTY. I LIKE YOU. | THEN I EAT PEOPLE. THEY ARE CRUSTY, TOO. | b-15 / p-2 h-3
I AM HUNGRY, KING. I WANTED TO EAT YOUR GARDENER, BUT HE RAN AWAY. GIVE ME A CARTLOAD OF BREAD, OR I EAT PEOPLE. DO I GET BREAD? | GOOD. THE GARDENER SAYS THANK YOU. | THEN I EAT SOME OF YOUR PEOPLE. RIGHT NOW. | b-20 / p-2 h-3
TODAY I AM SIX HUNDRED YEARS OLD. I WANT A CARTLOAD OF BREAD WITH CANDLES, OR I EAT YOUR PEOPLE. DO I GET IT, KING? | NOBODY EVER BAKED FOR ME. NOW I MUST CRY. | THEN I EAT YOUR PEOPLE. THEY ARE MY CAKE. | b-25 / p-2 h-3
I AM HUNGRY, KING. I ATE A TREE. IT TASTED LIKE A TREE. GIVE ME A CARTLOAD OF BREAD, OR I EAT YOUR PEOPLE. DO I GET BREAD? | MMH. MUCH BETTER THAN TREE. | THEN I EAT PEOPLE. THEY DO NOT TASTE LIKE A TREE. | b-20 / p-2 h-3
# horrible-beast | The Horrible Beast | special |  | trade | 4 | now
ROAR! I am a real monster! Give me 150 gold, or I eat HALF of the village! Do you pay? (Hihi.) | ROAR! Thank you! I mean: ROAR! (Run, run, run!) | Roar? Oh. (He said no. What do we do now?) | g-150 / h3
ROAR! I am a DIFFERENT monster! Give me 200 gold, or I eat half of the village! Do you pay? (Stop pushing!) | ROAR! (We can buy a pony! Two ponies!) | Then I eat them... tomorrow! (I must be home by six.) | g-200 / h3
ROAR! I am the FATHER of all monsters! Give me 250 gold, or I eat the WHOLE village! Do you pay? (Ow, my foot!) | ROAR! (I told you! The deep voice works!) | Grr. (He knows. He looked at our shoes.) | g-250 / h3
# timber-tom | Timber Tom | village |  | villager | 4 | now
I cut trees, Your Majesty. Each log costs a little gold. You say how many you want. Shall we start? | The tree is falling! Sorry. I always say that. | Then the trees are happy. I am not. | g-2 w1 h1
I sell wood, Your Majesty, and my axe is sharp today. Each log costs a little gold. You say how many. Do you want some? | Done. The forest asked who sent me. I said you. | Then I cut my toenails. It is louder. | g-2 w1 h1
There is a big old tree in the market square, Your Majesty. I can cut it down, and you get all its wood. But people like to sit under it. Shall I? | Careful, it falls! Good. Nobody was under it. | Good. Then I sit down under it, too. | w25 h-4
The storm broke many trees, Your Majesty. They lie on the road, and nobody can pass. Give me some bread for my helpers, and I bring you the wood. Yes? | The road is free again, and your wood is at the gate. | Then everybody has to climb over the trees. | b-6 w22 h2
# crumbs | Crumbs | village |  | villager | 4 | now
I am the baker, Your Majesty, and my oven is hot! Each loaf costs a little gold. You say how many. Shall I bake? | Careful, hot! I say that to the bread, too. | Then I eat the dough. Again. | g-2 b1 h1
I am the baker, Your Majesty. I got up at three in the night! Each loaf costs a little gold. Do you want some? | Fresh! If it squeaks, that is the crust. I hope. | Then I go back to bed. It smells of bread there. | g-2 b1 h1
# doctor-pricey | Doctor Pricey | village |  | trade | 6 | now
I am a doctor, Your Majesty. I can make everybody in town healthy today. It costs 100 gold. Shall I start? | Say aah! Very good. Who is next? | Then stay healthy. All of you. Good luck. | g-100 h10
I am a doctor, Your Majesty. Your people are ill. I can hear them sneeze! For 120 gold I make them all healthy today. Shall I? | The next one, please! And the next bill! | Then your people stay ill. I can only leave you an apple. | g-120 h12 / h-2
# professor-oops | Rick | special |  | trade | 6 | now
I built something, Your Majesty. You would not understand it. 60 gold. Can we get this over with? | Do not touch it. Do not thank me, either. | Fine. I had already forgotten you. | g-60
The last one was perfect, Your Majesty. You held it wrong. 60 gold for a better one. Yes? | It works. Of course it works. Probably. | Then stay in the dark ages. It suits you. | g-60
# glitchy-glenn | Glitchy Glenn | village |  | trade | 6 | evening
G-good day, Your Majesty. Sometimes my head is over there, and people scream. But I pay well tonight. May I l-live here? | Thank y-y-you! I will be very n-normal. Mostly. | I under-under-understand. I walk out through the wall. | h0 / h2
I live in half a house, Your Majesty. The other half wants to m-move in, too. The neighbours may scream, but I pay well tonight. May it come? | I love my new half. I am in the k-kitchen. And in the roof. | Then I f-fall through the floor. It is quicker. | h0 / h2
# just-norman | Just Norman | village |  | funny | 5 | now
Nobody here is real, Your Majesty. Not even me. But I know a trick that makes gold from nothing. Then I tell everybody. Shall I do it? | Here is your gold! Now I tell everybody that they are not real. | You can only say yes or no. So I knew it. | g10 h-1 / h1
I looked at everybody in this hall, Your Majesty. Nobody is real! But I can make gold for you from nothing. People will not like it. Shall I? | See? Now I go and tell the baker that he is not real. | Fine. I walk to the right now. We all do. | g10 h-1 / h1
Seven people come to you every day, Your Majesty. Never eight. Nobody here is real! But I know a trick that makes gold from nothing. Shall I do it? | It worked! I told the people in the queue. Now they are sad. | Then I wait outside. There is no outside, by the way. | g10 h-1 / h1
Every day at noon the same cloud comes by, Your Majesty. Nobody here is real! But I can make gold from nothing. Then I tell everybody. Shall I? | Here is your gold! Now they all look at the cloud and are sad. | The cloud said that you would say no. | g10 h-1 / h1
I walked to the end of the world, Your Majesty. It is right behind this door! I can bring you gold from there, but people will not like that news. Shall I? | Here is the gold. I left the door open. Now it is windy. | Then I close the door. Please do not lean on it. | g10 h-1 / h1
I counted the squares on my nose, Your Majesty. It is only one! Somebody has drawn us! I can draw gold for you, but then I tell everybody. Shall I? | Here is the gold. It has corners, too. | Then only I know it. I, and my square. | g10 h-1 / h1
# the-dark-one | The Dark One | special |  | funny | 12 | now
嘘…… | 给你。 You were lucky, king. This gold is yours now. | 不对。 That was wrong. The gold stays in the dark. | g100 h0
# don-banana | Don Banana | special |  | trade | 6 | now
I am Don Banana, the boss of all bananas. A big box of bananas costs a few coins. Do not ask if I know them! Do you buy it? | A pleasure. Eat them before they get brown. | My lawyers will write to you. They are bananas, too. | g-40 b20 h2
I am Don Banana, Your Majesty. Two big boxes of bananas cost 60 gold. Everybody can eat, and nobody will talk about pears. Do you buy them? | Breakfast: banana. Dinner: banana. You get used to it. | Watch out when you stand up. There is a peel on the floor. | g-60 b30 h2
I am Don Banana, Your Majesty. Three big boxes of bananas cost 80 gold. Never ask what is in the third box! Do you buy them? | It was bananas. It is always bananas. | Then we go home. All of us bananas. | g-80 b45 h3
# adam-wondra | Adam Wondra | special |  | trade | 9 | now
I love climbing, Your Majesty. I want to build a bar with a climbing wall. It costs 150 gold and 50 wood, and then I pay you every evening. Yes? | We open tonight. Please climb first, and drink later. | Then I climb up your castle. That is free. | g-150 w-50 h0
I want to build my bar with the climbing wall again, Your Majesty. The new wall is even higher! It costs 150 gold and 50 wood, and then I pay you every evening. Yes? | The new wall is not quite straight. That is more fun! | Fine. Then people must climb trees. | g-150 w-50 h0
# barnaby-bugg | Gubert | special |  | trade | 9 | now
I have four thousand beetles, Your Majesty. A museum for them costs 80 gold and 30 wood. People will love it! But you pay for the beetles' food every evening. Yes? | We open at nine. Watch the floor. It moves. | Then they all come home with me again. All of them. | g-80 w-30 h0
Horst, my best beetle, misses the museum, Your Majesty. For 80 gold and 30 wood I build it again. You pay for the beetles' food every evening, and people will love it. Yes? | Horst says thank you. Did you hear the click? | I will tell him. Please do not look him in the eyes. | g-80 w-30 h0
# cole-digwell | Cole Digwell | special |  | trade | 9 | now
There is gold in the hill behind your castle, Your Majesty! A mine costs 150 gold and 60 wood, and then I bring you gold every evening. But a mine can fall in. Shall we dig? | Good! We go in tonight. I bring you gold every evening. | Then the gold stays in the hill, Your Majesty. | g-150 w-60 h0
There is still a lot of gold in the hill, Your Majesty! A new mine costs 150 gold and 60 wood, and then I bring you gold every evening. It can fall in, too. Shall we dig? | Good! We go in tonight, and we are careful. | Then we leave the gold where it is, Your Majesty. | g-150 w-60 h0
# zark-muckerberg | Zark Muckerberg | special |  | trade | 9 | now
I build a network, Your Majesty. Everybody can see what the others eat. Some will be jealous and sad, but I pay you every evening. May I? | Great. Now nobody talks to anybody any more. | I knew that you would say no. I read your diary. | h0 / h1
In my network people see big castles, Your Majesty. Then they look at their small huts and cry. But I pay you every evening. Shall I start it? | Perfect. Now they only look at my network. | No problem. I will ask again tomorrow. And tonight. | h0 / h1
# sven-sweatson | Sven Sweatson | special |  | trade | 9 | now
I am Sven, Your Majesty. I build saunas: hot rooms where people sit and sweat. It needs a lot of power, 100 gold and 40 wood. But then I pay you every evening. Yes? | Come in, but leave the crown outside. It gets hot. | Then I go home and sweat there. Alone. | g-100 w-40 h0
Your people are so stiff, Your Majesty! They come out of my sauna soft like butter. It needs a lot of power, 100 gold and 40 wood. Then I pay you every evening. Yes? | Good! Two hours in the heat, then a jump into the snow. | What a cold answer. I know a hot room against that. | g-100 w-40 h0
# baron-bubbles | Baron Bubbles | special |  | trade | 9 | now
I am Baron Bubbles. I want to build a big warm bath for the town. It needs a lot of power, 150 gold and 60 wood. Then it brings a few coins every evening. People will love it! Yes? | Everybody into the water! The duck goes first. | Then I stay dirty. That is your fault, Your Majesty. | g-150 w-60 h0
I smell of roses, Your Majesty. Your people do not. My warm bath for all needs a lot of power, 150 gold and 60 wood. Then it brings a few coins every evening. Shall I build it? | Tomorrow you will smell it. Or rather, you will not! | Then please open a window, Your Majesty. | g-150 w-60 h0
# lumber-jill | Lumber Jill | village |  | villager | 6 | now
I cut all this wood before breakfast, Your Majesty. The whole cart costs a few coins. Do you buy it? | Good. Watch your toes! | What a pity. It was very straight wood. | g-20 w15 h0
I gave this tree your name, Your Majesty. Then I cut it down. All its wood costs a few coins. Do you buy it? | He was a good tree. A bit loud. | Then the tree with your name stays in my garden. | g-20 w15 h0
I cut down a very old oak, Your Majesty. It was tired of everybody. All its wood costs a few coins. Do you buy it? | Do not put it near other oaks. They talk. | Then I make a chair of it. For me. | g-20 w15 h0
There is an old barn in my forest, Your Majesty. Nobody needs it any more. Give me a few coins, and I take it apart and bring you all the wood. Yes? | The barn is gone. Your wood is outside. | Then the barn stays, and the mice are happy. | g-25 w24 h0
My forest is too thick, Your Majesty. The small trees get no sun. I must cut some big ones, and then I have too much wood. Do you want it for a little gold? | Thank you! Now the small trees can grow. | Then I sell the wood to somebody else. | g-15 w14 h0
# queen-mimi-the-small | Queen Mimi the Small | village |  | funny | 5 | now
I am Queen Mimi. I rule our garden and two hens. I want to sit on your throne and wave! I need some bread to put under my feet. May I? | Oh, this is nice! Now bring me a pancake. | I will tell my hens about this. Both of them! | b-3
I am Queen Mimi. I rule our garden and two hens. My teddy wants to eat at your table. He needs a high chair for a few coins. Will you buy it? | He says thank you. He is shy. | He heard that. Now he is sad. | g-25
I am Queen Mimi. I rule our garden and two hens. My army needs hats. It is six snails, so the hats are small! Will you give me a few coins for them? | Thank you! Now they march. Very slowly. | Then my snails stay without hats. | g-10
I am Queen Mimi. I rule our garden and two hens. I want a wall around the garden. We can still wave to each other! Will you give me 6 wood? | You may visit me. Please bring cake! | Then I draw a wall. With a stick. | w-6
I am Queen Mimi. I rule our garden and two hens. One hen wants to be a knight! She needs a very small helmet for a few coins. Will you buy it? | Now she guards the egg. Even I may not see it. | She will remember that. Hens remember everything. | g-15
I am Queen Mimi. I rule our garden and two hens. I want to build a harbour at our puddle, for big ships! I need 5 wood. Will you give it to me? | The first ship is here! It is a leaf. | Then the ships stay out at sea. Poor leaf! | w-5
I am Queen Mimi. I rule our garden and two hens. Today I give a big dinner, and you may come! I still need some bread. Will you give me some? | Sit next to my teddy. He does not talk much. | Then there is only mud cake. I made it myself. | b-3
# sir-osbert-rustwick | Sir Osbert Rustwick | court | noble | funny | 6 | now
I am an old knight, and my knees squeak loudly. For a few coins I squeak at the angry people from your window. Maybe they calm down. Shall I? |  | Then I sit. That squeaks, too. | g-15
Somebody is always shouting outside, Your Majesty. I am the old knight with the squeaky knees. For some gold I squeak at them. Sometimes they stop. Shall I? |  | But I put on my best cloak for this! | g-15
I am an old knight. My squeaky knees once stopped a big fight about soup. For a small purse I squeak at the angry people outside. Maybe they go home. Shall I? |  | All right. My knees say thank you. | g-15
I am an old knight, and today my knees squeak a song! For a few coins I play it out of your window. Maybe the people stop shouting. Shall I? |  | Then I walk home. You will hear me. | g-15
I am an old knight. A mouse lives in my left knee, so now it squeaks twice! For a few coins we both squeak at the angry people. Maybe they calm down. Shall we? |  | The mouse is sad. My knee, too. | g-15
I am an old knight. The smith wanted to oil my knees, but I ran away. Slowly! For a few coins I squeak at the angry people. Maybe they go home. Shall I? |  | Then I go to the smith. He has a big can of oil. | g-15
# sir-pip-of-the-pot | Sir Pip of the Pot | village |  | villager | 5 | now
I am a brave knight, Your Majesty, and nearly seven! I need some bread for my adventure. If I find a treasure, you get half. May I have it? |  | Then I come back on Thursday. I will be bigger! | b-3
I am a brave knight, Your Majesty! A dragon is behind our house. It says meow. I need a few coins for a wooden sword. If it has a treasure, you get half. May I? |  | Then I will talk to it. I am brave! | g-10
I am a brave knight, Your Majesty! I need 5 wood for a big shield. Then I look for a treasure. If I find one, you get half. May I have it? |  | Then I only have my pot. It is a good pot! | w-5
# linus-hum | Linus Hum | special |  | villager | 5 | now
I keep bees, Your Majesty. They made too much honey! A big pot costs a few coins. It feeds your people. Do you want it? | Thank you! Careful, it is very sticky. | Then I will eat it myself. With a big spoon. | g-20 b14 h2
I keep bees, Your Majesty. They visited your roses and made their best honey! A big pot costs a small purse. It feeds your people. Do you want it? | The bees say thank you for the roses. | I will tell the bees. They will be a little sad. | g-30 b20 h3
I keep bees, Your Majesty. This honey is so thick that it stands without a pot! It costs a few coins and feeds your people. Do you want it? | Do not touch it. I got stuck to it! | Then I take it home again. It is heavy. | g-20 b14 h2
# nanette-slick | Nanette Slick | special |  | trade | 5 | now
I sell racing snails, Your Majesty! This is Thunder, the fastest of all. He costs a few coins. Do you buy him? | He likes you! He has just moved! Did you see it? | Tomorrow you will be sorry that you have no snail! | g-40
I sell racing snails, Your Majesty. This is Lightning. He costs 50 gold. Today he races against Thunder. If he wins, you win gold! Do you buy him? | The race has started! Tonight we know who is faster. | Then Thunder races alone. So he always wins. | g-50
I sell racing snails, Your Majesty. This is the Emperor, the best of all! He costs 60 gold, and he wins every race. Do you buy him? | Sold! I must go! Do not ask me where! | Nobody wants him. Look at his little face. | g-60
# osmund-threeroof | Osmund Threeroof | village |  | funny | 5 | now
I am the mayor of Nook, Your Majesty. We have only three houses. Let us be one country! We need a few coins for a flag. Everybody will cheer. Yes? | Now we are one country! I must tell the hen. | The hen said you would say no. She is never wrong. | g-20 h4
I am the mayor of Nook, Your Majesty. We have three houses and a hen. Let us be one country! May we have a few coins for a big feast for everybody? | All of Nook will come. We need four chairs. | What a pity. The hen has already signed with her foot. | g-25 h5
I am the mayor of Nook, Your Majesty. We have three houses, but we want to be the capital! The sign costs 20 gold and 3 wood. People will laugh. Yes? | The sign is bigger than the village. We are so proud! | The hen is very sad. Today she lays no egg. | g-20 w-3 h4
I am the mayor of Nook, the three houses next to you. Our border is a stick. For a few coins we take it away and have a party. Yes, Your Majesty? | The stick is gone! I can see your castle from here! | Then the stick stays. Please step over it. | g-15 h4
I am the mayor of Nook, Your Majesty. We have three houses and a big forest, but no bread. Give us some bread, and you get wood for it. Yes? | We eat, and you build. That is what friends do! | Then we ask somebody else. We still like you. | b-8 w16 h2
# old-nemo | Old Nemo | village |  | villager | 5 | now
I am a fisherman, Your Majesty. The fish jump into my boat by themselves! Will you buy a barrel of fish for a few coins? | Still fresh! That one winked at you. | Back into the sea, my friends! | g-10 b14
I am a fisherman, Your Majesty. Today a fish brought its whole family, even the uncle! Will you buy them all for a few coins? | The uncle talks a lot. Eat him first. | I will tell them that the king is shy. | g-15 b20
I am a fisherman. My boat is so full of fish that I have to swim! Give me 8 wood for a bigger boat, and you get the first fish. Yes? | The first fish are already on your table! | Then I keep swimming. The water is nice. | w-8 b14
I am a fisherman, Your Majesty. The sea brought a lot of wood to the beach! For a few coins I bring it to you in my boat. Do you want it? | It is still wet. Put it in the sun first. | Then I make a fire with it and fry my fish. | g-10 w12
# mawrice | Mawrice | special |  | trade | 8 | now
Hello, Your Majesty! I am a mountain. I want to take three of your people home. Why? Just because. If you say no, I howl all night and nobody can sleep. May I? | Thank you! I will be nice to them. Most of the time. | Then I howl all night. Nobody will sleep! | p-3 h0 / h-2
I am a mountain, Your Majesty, and I collect people. Please give me three more. If you say no, I howl all night and nobody can sleep. Do I get them? | You are very kind. I mean it. | Not even a small one? Then nobody sleeps tonight! | p-3 h0 / h-2
I am a lonely mountain, Your Majesty. Give me three of your people as friends. I am not even hungry! If you say no, I sigh so loudly that nobody can sleep. Yes? | We will have a very nice evening! | Then I sigh under your window all night. Nobody will sleep! | p-3 h0 / h-2
# ragnar-lothbrok | Ragnar Lothbrok | special |  | trade | 9 | now
I am a viking, king. I came to rob your village, but my back hurts. Give me 150 gold and I go home. If not, I attack and people die. Deal? | Good! I only burn one old broom. Then I go home. | Then I attack your village. Not everybody will survive. | g-150 h0 / p-2 h-3
I am a viking, king, and I was bored at sea. Give me 170 gold, or I attack your village and kill people. Do you pay? | Of all the kings I rob, you are the nicest! | Then I go to your village with my axe. People will die. | g-170 h0 / p-2 h-3
I am a viking, king. My ship needs a new dragon's head, and it is expensive! Give me 180 gold, or I attack and people die. Do you pay? | You are a good man. The dragon will look like you. | Then I come with the old head and my axe. People will die. | g-180 h0 / p-2 h-3
I am a viking, king. My mother says I must rob more. Give me 200 gold, and she is proud of me. If not, I attack and people die. Do you pay? | Thank you! I will tell her that you cried a lot. | Then my mother is sad. So I attack, and people will die. | g-200 h0 / p-2 h-3
# attila-the-hungry | Attila the Hungry | special |  | trade | 7 | now
I am Attila, king. My arrows are sharp, and my horse is hungry. Give me 150 gold, and we leave your village alone. If not, we attack and people die. Do you pay? | Good! We go home. Sorry, my horse left something on the floor. | Then I ride into your village and shoot. People will die. | g-150 h0 / p-3 h-3
I am Attila with the bow, king. My horse has eaten all the grass, and I am angry. Give me 160 gold, or I shoot at your people. Do you pay? | My horse says thank you. He does not do that often. | Then I shoot my arrows. Some of your people will die. | g-160 h0 / p-3 h-3
I am Attila, king. My grandfather took half of the world. I only want 180 gold. If I get it, nobody dies. Do you pay? | You are a clever king. Nobody gets hurt today. | Then I attack, like my grandfather. People will die. | g-180 h0 / p-3 h-3
I am Attila, king. I wanted to rest, but my horse wants to go on. Give me 200 gold, and we ride around your village. If not, we ride through it and people die. Do you pay? | Good. The horse finds your hills pretty. | Then we ride through it with our arrows. People will die. | g-200 h0 / p-3 h-3
# monky | Monky | village |  | villager | 5 | now
I calm angry people, Your Majesty. There is a big fight behind the bakery! For 60 gold I stop it with my stick. Then it is quiet for days. Shall I? | It is over. They are all sitting down now. | Then they keep fighting. People will get hurt. | g-60 h8 / h-2
I calm angry people, Your Majesty. Twelve men are fighting over one bucket! For 60 gold I stop them with my stick. Then it is quiet for days. Shall I? | Done. The bucket has said sorry. | All right. They will stop when they are tired. | g-60 h8
I calm angry people, Your Majesty. I hear shouting in the east! For 60 gold my stick and I make it quiet for days. Shall we go? | It is quiet again! And nobody was hurt. | My stick is sad now. It wanted to help. | g-60 h8
# al-liance | Al Liance | court | court | trade | 12 | now
I am Al Liance, Your Majesty. I have a friend in every country. Nobody knows why! Pay me 120 gold, and every few days I bring you one with an offer. Yes? | Great! My bag is already packed. It always is. | Then I will be friends with your neighbours. | g-120 h0
I have friends in many countries, Your Majesty, even in the snow. For 120 gold I send you one every few days. They want to buy or sell things. Shall I start? | Thank you! I shake both hands at once. That is faster. | My friends will be sad. I will tell them slowly. | g-120 h0
I know people in nine countries, Your Majesty. They all ask about you! For 120 gold I say nice things. Then every few days one comes with an offer. Yes? | I will say that you are tall. | Then I only say that there is a king here. | g-120 h0
# sir-rave-of-the-crab | Sir Rave of the Crab | animals |  | funny | 8 | evening
Clack! (This is Sir Rave, a crab who loves parties. He wants to give one for the whole town. It costs 200 gold. Do we dance?) | CLACK! (He is already dancing. Sideways.) | Clack. (He turns the music off. It was very quiet music.) | g-200 h12 | The whole town danced until morning. Everybody walks sideways now.
Clack clack! (Sir Rave the crab gives the best parties. The last one is still going on! For 200 gold the whole town can dance. Shall he start?) | Clack! (Everybody is invited. The hens, too.) | Clack... (He takes his shells and goes home.) | g-200 h12 | Even the hens danced. One of them was really good.
Clack! (Sir Rave the crab wants to give a very loud party for the whole town. It costs 200 gold. A few windows may break! Shall he start?) | CLACK CLACK! (The first window is broken. What a party!) | Clack. (He dances alone in the yard. It is a sad dance.) | g-200 h12 | The party was heard on the other side of the hills. They asked for more.
# kingsley-knockoff | Kingsley Knockoff | special |  | trade | 7 | evening
I look just like you, Your Majesty! For 80 gold I talk to the town for you, and you can rest. But I always say what I think of people! Shall I? | Very good! Now I am the king. Only for today. | Then I am only a man with a crown. Again. | g-80 h0 / h1
I look just like you, Your Majesty. For 80 gold I talk to the town, and all think it is you. I will tell them that their hats are ugly! Shall I? | I will be very honest. They will think it was you! | Then I take my crown and go home. | g-80 h0 / h1
I look just like you, Your Majesty. For 80 gold I give a speech, and everybody thinks it is you. I will talk about their funny faces! May I? | I did not write it down. I just say what I think! | The other king is sad now. | g-80 h0 / h1
# doctor-downside | Doctor Downside | special |  | trade | 10 | now
I am an inventor, and I float upside down. With my machine even hats and chairs float! It costs 150 gold, and a few coins every evening. Shall I switch it on? | Now hold on tight! But not to me. | Then stay down there. Or up there. I never know! | g-150 h0
I am an inventor, Your Majesty. My machine makes your chair float! Maybe people pay to see it. It costs 150 gold, and a few coins every evening. Do you want it? | It works! But I do not know what it is good for. | What a pity! Your chair wanted to fly. | g-150 h0
I am an inventor, Your Majesty. My new machine is so big that whole houses float! It costs 150 gold, and a few coins every evening. Shall I bring it? | Please do not look for the switch. There is none. | I would shake my head. But then I start to spin. | g-150 h0
# madame-dusa | Madame Dusa | special |  | trade | 8 | evening
I am Madame Dusa, Your Majesty. People I look at turn into gold for ever. Give me five of your people, and tonight you get the gold. Do you agree? | This way, please. Smile! You will stay like that for ever. | As you like. Then they all stay soft and warm. | p-5 h-2 / h1
I am Madame Dusa, the lady with the snakes. People I look at turn into gold for ever. Give me ten of your people, and tonight the gold is yours. May I? | Look at me, everybody. Not at the snakes. They are shy. | Then I look at a turnip. The turnip does not mind. | p-10 h-2 / h1
I am Madame Dusa. People I look at turn into gold. It does not hurt, but they never talk again. Give me fifteen people, and you get the gold tonight. Shall I? | The tall ones at the back, please. And nobody sneezes. | Then I close my eyes and go. Is there a step? Ow. | p-15 h-2 / h1
I am Madame Dusa. My doctor says my eyes are fine: they still turn people into gold. Give me twenty-five people, and tonight the gold is yours. Do you agree? | My eye doctor is gold now, too. He was very happy. | What a pity! And my eyes are so good today. | p-25 h-2 / h1
I am Madame Dusa. People I look at turn into gold for ever. Give me forty at once, that is better for my neck! You get the gold tonight. Do you agree? | Forty! I will stand on a hill to see them all. | Then my snakes and I go home. | p-40 h-2 / h1
`;

// Who is still the way he was, see stories.js and the files of the cast.
const UNCHANGED_GUESTS = ['goldie-the-wish-fish'];

// Who is not ready yet. They do not come to the king, and the page of the characters says that they will.
const COMING_SOON = new Set(['professor-oops']);

// Whoever leaves something to luck. It is seen in the evening, or isAtOnce: then the guest says it instead of his thanks.
// "share" is how often it goes well.
// onDays: no luck at all, but a quest that only goes well on 'even' or on 'odd' days of the kingdom; pays: so many times the price
// from: the first visit with luck, only: the one visit with luck, isLast: nobody comes again after he was lucky, times: so many times the gold that he took
// isDeadly: when it goes badly, he is dead, and later his brother comes, see BROTHERS; outcomes: what can happen when it never goes well
const LUCK = {
  'granny-purl': {
    share: 0.1, isLast: true,
    good: { change: { gold: 400 }, lines: ['WORLD RECORD! The prize is yours, dear. Now I rest!'] },
    bad: { change: { happiness: 1 }, lines: ['So close, dear! I came fourth. Only three get a prize.', 'I had to sneeze, dear, and then it was all over.'] },
  },
  'scarlet-the-pirate': {
    share: 0.1, isLast: true,
    good: { change: { gold: 500 }, lines: ['I found THE TREASURE! It was in the hole! Half of it is yours!'] },
    bad: { change: { happiness: 1 }, lines: ['No treasure. But I found my old boot!', 'I dug all day, and here is the treasure! No, wait. It is a boot.'] },
  },
  'griselda-the-witch': {
    share: 0.1, times: 10,
    good: { change: {}, lines: ['TEN TIMES MORE, BRO! I am surprised, too!'] },
    bad: { change: {}, lines: ['Sorry, bro. Your gold is gone. But we are friends now!', 'Bro, your gold is not gone. I just cannot find it.'] },
  },
  'sir-evenfall': {
    onDays: 'even', pays: 2.5, isDeadly: true,
    good: { change: {}, lines: ['The dragon is dead, Your Majesty! I counted the gold in twos.', 'I won! Here is all its gold. I always win on even days.'] },
    bad: { change: {}, lines: ['The dragon won, and the knight is dead. He only wins on even days.', 'Only his helmet and his bones are left, and your gold is gone.'] },
  },
  'sir-oddbright': {
    onDays: 'odd', pays: 2.5, isDeadly: true,
    good: { change: {}, lines: ['I WON! The dragon is dead, and all the gold is yours! Hurrah!', 'I won! I always win on odd days!'] },
    bad: { change: {}, lines: ['The dragon won and ate the knight. He only wins on odd days.', 'The dragon ate the knight. Only his helmet and his bones are left.'] },
  },
  // The old knight is not worth much, but now and then he really ends the unrest.
  'sir-osbert-rustwick': {
    share: 0.35, isAtOnce: true,
    good: { change: { happiness: 9 }, lines: ['(He squeaks out of the window.) They think an army is coming! They go home!', '(He squeaks out of the window.) They laugh! They forgot why they shouted!'] },
    bad: { change: { happiness: 1 }, lines: ['(He squeaks out of the window.) They did not hear me. They shout too loudly.', '(He squeaks out of the window.) Now they shout at me: oil your knees!'] },
  },
  'sir-pip-of-the-pot': {
    share: 0.4, isAtOnce: true,
    good: { change: { gold: 20, happiness: 1 }, lines: ['(He is back already.) I found a treasure under our stove! Here is your half!', '(He is back already.) The dragon gave up! Here is its gold. And a mouse.'] },
    bad: { change: { happiness: 1 }, lines: ['(He is back already.) I fought a bush, and I won! But it had no gold.', '(He is back already.) No treasure today. Mother says I must eat my soup.'] },
  },
  // Only the race of the second snail. The first and the third one are just snails.
  'nanette-slick': {
    share: 0.5, only: 1, pays: 2,
    good: { change: {}, lines: ['Lightning won! He is still tired.'] },
    bad: { change: {}, lines: ['Lightning stopped for a salad.'] },
  },
  // Whatever he says in the name of the king, it ends badly.
  'kingsley-knockoff': {
    outcomes: [
      { change: { happiness: -8 }, lines: ['I said their hats are ugly. They think it was you! They threw tomatoes.', 'I called the baker a potato. I meant it nicely. He threw an egg at me.'] },
    ],
  },
  'midnight-mittens': {
    share: 0.5, from: 1, isAtOnce: true,
    good: { change: { gold: 25 }, most: 60, lines: ['(He is back already. He puts a purse of gold on your knee. It is a little wet.)'] },
    bad: { change: { happiness: 1 }, lines: ['(He is back already. He puts a mouse on your knee. He is very proud.)'] },
  },
};

// Takes everything the king has, but not more than he can carry. Whoever has nothing gets a coin or two himself.
const TAKES_ALL = {
  guest: 'griselda-the-witch',
  most: 300,
  tooRich: { words: 'Wow, bro, you have SO much gold! I can only carry 300 gold. Tonight you have ten times more, or nothing. Are you in?' },
  poor: { words: 'Bro, you have no gold? A king needs gold! It just looks better. I give you a bit of mine, for free. Do you want it?', thanks: 'Now we are both businessmen, bro.', sorry: 'You are poor, but proud. I like that, bro.', change: { gold: 10 } },
};

// Long missions: with a yes they run until the king ends them, see missions.js. "everyEvening" has one entry for each visit.
// mostGold: the gold is another amount on every evening, from the one in "everyEvening" up to this one. isOpen: it never ends by
// itself; only an invention does.
const OPEN_END = 999; // evenings
const MISSIONS = {
  'telon-pusk': { title: 'Data center', evenings: OPEN_END, isOpen: true, everyEvening: [{ gold: 10, happiness: -3 }, { gold: 12, happiness: -3 }, { gold: 15, happiness: -3 }] },
  'shady-sid': { title: 'Night market', evenings: OPEN_END, isOpen: true, everyEvening: [{ gold: 25, happiness: -2 }, { gold: 30, happiness: -2 }, { gold: 35, happiness: -2 }] },
  'professor-oops': { title: 'An invention', evenings: 10, isInvention: true },
  'adam-wondra': { title: 'Boulder bar', evenings: OPEN_END, isOpen: true, everyEvening: [{ gold: 12, happiness: 1 }, { gold: 12, happiness: 1 }], mostGold: 18 },
  'barnaby-bugg': { title: 'Beetle museum', evenings: OPEN_END, isOpen: true, everyEvening: [{ gold: -10, happiness: 2 }, { gold: -10, happiness: 2 }] },
  'cole-digwell': { title: 'Gold mine', evenings: OPEN_END, isOpen: true, everyEvening: [{ gold: 20 }, { gold: 20 }], mostGold: 30 }, // it can fall in, see mine.js
  'zark-muckerberg': { title: 'Fakebook and Instaglum', evenings: OPEN_END, isOpen: true, everyEvening: [{ gold: 30, happiness: -3 }, { gold: 30, happiness: -3 }] },
  'sven-sweatson': { title: 'Sauna', evenings: OPEN_END, isOpen: true, everyEvening: [{ gold: 15, happiness: 3 }, { gold: 15, happiness: 3 }] },
  'baron-bubbles': { title: 'Town bath', evenings: OPEN_END, isOpen: true, everyEvening: [{ gold: 5, happiness: 6 }, { gold: 5, happiness: 6 }] },
  'al-liance': { title: 'Friends everywhere', evenings: OPEN_END, isOpen: true, everyEvening: [{}, {}, {}] }, // he only brings people, see envoys.js
  'doctor-downside': { title: 'Floating machine', evenings: OPEN_END, isOpen: true, everyEvening: [{ gold: -15 }, { gold: -15 }, { gold: -15 }] },
};

// What the owner of a mission says on every evening of it.
const EVENING_LINES_OF_MISSIONS = {
  'telon-pusk': [
    'The data center ran all day. It brings gold, but it drinks our water.',
    'Business was good today. But it is loud, and people sleep badly.',
    'Here is your gold. The people ask why their wells are so empty.',
    'It learns more every day. And every day it needs more power.',
  ],
  'shady-sid': [
    'Many people came to the market tonight. Here is your share.',
    'We sold almost everything tonight. Here is your gold.',
    'It was a quiet night, but a good one. This is your part.',
    'Tonight people came from other towns, too. Business is growing.',
  ],
  'adam-wondra': [
    'The wall was full today, and so was the bar. Here is your share.',
    'Many people climbed for the first time today. They will come back.',
    'First they climbed together, then they ate together. A good day!',
    'Somebody reached the top today, and the whole bar clapped.',
  ],
  'barnaby-bugg': [
    'Many children came to see the beetles today. Their food costs gold.',
    'The museum was full today. It does not bring gold, but it brings joy.',
    'People learned a lot about beetles today. They went home happy.',
    'We have a new beetle, and everybody wants to see it.',
  ],
  'cole-digwell': [
    'We dug all day, and we found gold. Here is your part.',
    'It was a good day in the mine. Everybody came out again.',
    'Today we went deeper into the hill. There is more gold there.',
    'The wood holds the roof well. Here is the gold of today.',
  ],
  'zark-muckerberg': [
    'Every house is in the network now. People talk less to each other.',
    'They were in the network all day. It brings gold, but no joy.',
    'People see how well others live, and then they feel worse.',
    'Business is good. But the streets were empty again today.',
  ],
  'sven-sweatson': [
    'The sauna was full tonight. Everybody went home warm and calm.',
    'They sat together and talked for a long time. That was good for them.',
    'Two neighbours came in angry. They went home as friends.',
    'After work everybody came to the sauna. Here is your share.',
  ],
  'baron-bubbles': [
    'The bath was full until late. The whole town is clean and happy.',
    'Whole families came today, and nobody wanted to go home.',
    'The people sat in the warm water and forgot their worries.',
    'Somebody began to sing in the bath, and everybody sang along.',
  ],
  'doctor-downside': [
    'The machine works, Your Majesty! But it needs new oil every day.',
    'More and more things are floating. That costs gold.',
    'Many people came to look at it. But so far it only costs gold.',
    'I am learning something new every day. The machine must go on.',
  ],
};
// What happens only once, in the evening after the yes. It has a card with a picture, see deals/pictures.js. "lines" has one for
// each visit, and so has "changes" when it is not always the same "change".
const EVENING_EVENTS = {
  'glitchy-glenn': {
    title: 'A house for Glenn', change: { gold: 150, happiness: -8 },
    lines: [
      'I moved in! Here is the r-rent. Everybody is screaming. That is n-normal.',
      'My neighbours saw my new half and ran away. Without shoes! Here is the r-rent.',
    ],
  },
  // The people have gone with the yes. All of them together bring more from visit to visit, but each of them less: 8 gold at first
  // and 5 at last, because the town grows. It is always less than Giga Chadwick takes for a new one.
  'madame-dusa': {
    title: 'People of gold', changes: [{ gold: 40 }, { gold: 75 }, { gold: 100 }, { gold: 150 }, { gold: 215 }],
    lines: [
      'All five are gold! The last one was just scratching his head.',
      'Ten people, and all of them gold! One still wanted to ask something.',
      'Gold from head to toe! One of them had an itch. Now he has it for ever.',
      'All of them are gold! One was still thinking about it. He still is.',
      'Forty, and all gold! One raised his hand to ask when it starts.',
    ],
  },
};
const EVENINGS_THAT_COUNT = 30; // of a mission without an end, for the most that it can cost
const MINE_GUEST = 'cole-digwell';
const MOST_REPAIRS = 300; // gold in so many evenings, see mine.js

// What he builds for the king. In the evening it turns out whether it is a good one ("share" says how often), and then it runs
// for some evenings like any other mission.
const INVENTIONS = {
  share: 0.6,
  good: [
    { title: 'Coin washer', everyEvening: { gold: 12 }, line: 'It washes coins, and more come out than go in. Do not ask. You would not follow.' },
    { title: 'Tickle engine', everyEvening: { happiness: 3 }, line: 'It tickles the whole town at once. They love it. I find it embarrassing.' },
  ],
  bad: [
    { title: 'Coin eater', everyEvening: { gold: -8 }, line: 'It eats coins. I built the mouth first. Even I make a mistake. Once.' },
    { title: 'Toast cannon', everyEvening: { bread: -3 }, line: 'It shoots our bread at the moon. The moon is not even hungry. Nor grateful.' },
    { title: 'Screaming clock', everyEvening: { happiness: -2 }, line: 'It tells the time. It screams it. All night. You wanted a clock.' },
  ],
};

// They sell as many pieces as the king wants: after a yes they ask for the number. The change of a visit is that of one piece. On the
// visits without a question they come with something else.
const MOST_LOGS = 999; // as many as the king can pay; the field has room for three digits
const SELLERS = {
  'timber-tom': { good: 'wood', price: 2, most: MOST_LOGS, asks: ['How many logs? The forest is big.', 'How many? The forest is listening.'] },
  // his new oven is for a town that would eat more than he can usually bake
  crumbs: { good: 'bread', price: 2, most: 30, inLargeTown: { above: 300, most: 100, ask: 'How many loaves? A hundred fit into my new oven.' }, asks: ['How many loaves? Thirty is all the oven can take.', 'How many? Say a number. I love numbers. They are round.'] },
};

// With them the king has a third button: he can flirt. It is a no with other words, one answer for each visit.
const FLIRTS = {
  'lumber-jill': {
    change: { happiness: 1 }, // the whole court has heard it
    replies: [
      'That is sweet, Your Majesty. But I only work with wood.',
      'I still only love wood, Your Majesty. You have no leaves.',
      'You are nice, Your Majesty. But you are not a tree. Sorry.',
      'That was nice, Your Majesty. My axe heard it, too.',
      'You make me smile, Your Majesty. But I must go back to my trees.',
    ],
  },
};

// What somebody carries, one name for each visit, when it is not always the same: Big Gourdon has only one harvest at a time.
// The look with such a thing is TODAYS_LOOKS["<guest id> <name>"]; without a name it is the usual look.
const CARRIES = {
  'odo-bigpumpkin': ['', 'carrot', 'cabbage', 'small-carrot', '', 'carrot', 'small-cabbage', 'melon', '', 'small-pumpkin'],
};

// What the right guesses of a riddle bring, see riddles.js: a part of the gold that the king has at that moment, from "least" to "most".
const GIFT_FOR_ANSWERS = { guest: RIDDLES.guest, share: 0.2, least: 100, most: 300 };

// Whoever gets nothing eats a part of the people, but never the last ones.
const EATERS = { grumbold: { share: ATTACK_RULES.share, least: 2 }, 'ragnar-lothbrok': { share: ATTACK_RULES.share, least: 2 }, 'attila-the-hungry': { share: ATTACK_RULES.share, least: 3 } };

// Nobody wants to see them too often: they never come before their time.
const GUESTS_WITH_PATIENCE = [...Object.keys(EATERS), 'mawrice', 'monky', 'kingsley-knockoff', 'madame-dusa'].filter((id) => id !== 'grumbold');

// He comes when the people are unhappy, before all the others. In good times he only comes now and then. After his work the angry
// villagers stay at home for some days.
const PEACEMAKER = { guest: 'monky', restInGoodTimes: 10, calmEvenings: 5 };

// Whoever brings an illness: in the evening so large a part of the people dies.
const ILLNESS = {
  'coughing-carl': { least: 0.2, most: 0.25, lines: ['I shook many hands. Now many people are dead. I am so sorry.', 'I drank from the well. Then the others did. Now many are dead.'] },
};

// Whose yes changes the whole picture for a while, see magic-view.js.
const MAGIC_OF_GUESTS = { fungilina: 'funky', 'doc-tremor': 'quake' };

// What somebody adds after his thanks, one thought for each visit: Diogenes his philosophy, Brother Gabriel a verse.
const WISDOM_OF_GUESTS = {
  'a-quiet-stranger': [
    'You did not ask what honest means. So you know it already.',
    'Many things bring many worries. Count your chairs tonight, king.',
    'You hold your things. But your things hold you, too. Think about it.',
    'The sun has no throne, and still everybody looks up at it.',
    'If a hen can be a person, a king can be anything. Even a good king.',
    'A no does not hurt. If you know that, you are free.',
    'Birds do not see borders. Maybe birds are cleverer than we are.',
  ],
  // verses of the New Testament, World English Bible (free to use)
  'brother-gabriel': [
    "Love is patient and is kind; love doesn't envy. Love doesn't brag, is not proud. (1 Corinthians 13:4)",
    "Blessed are the peacemakers, for they shall be called children of God. (Matthew 5:9)",
    "Ask, and it will be given you. Seek, and you will find. Knock, and it will be opened for you. (Matthew 7:7)",
    "Come to me, all you who labor and are heavily burdened, and I will give you rest. (Matthew 11:28)",
    "As you would like people to do to you, do exactly so to them. (Luke 6:31)",
    "The light shines in the darkness, and the darkness hasn't overcome it. (John 1:5)",
    "But now faith, hope, and love remain—these three. The greatest of these is love. (1 Corinthians 13:13)",
    "Rejoice in the Lord always! Again I will say, Rejoice! (Philippians 4:4)",
    "Don't be overcome by evil, but overcome evil with good. (Romans 12:21)",
    "There is no fear in love; but perfect love casts out fear. (1 John 4:18)",
  ],
};

// The queen: with the yes to this visit she stays, and this comes at the end of every day.
const WEDDING = { guest: 'florian-holdstill', visit: 4, everyEvening: { happiness: 1 }, line: 'The king is married! Everybody threw rice. The hens stayed until late.' };

// Dead is dead. The brother of a knight comes when the family has mourned, with the same look and the same name. This is what he
// says until the first yes, then he has the visits of the dead one.
const MOURNING_EVENINGS = 14; // so he comes about 15 days later
const BROTHERS = {
  'sir-evenfall': {
    words: 'A dragon ate my brother, Your Majesty. Now I am Sir Evenfall. Give me a few coins, and I fight the same dragon tonight. If I win, its gold is yours. Shall I go?',
    thanks: 'I look like my brother. The dragon will think it is dreaming.', sorry: 'Then I go home and tell the other brothers.',
    change: { gold: -40 }, changeIfRefused: {}, gift: '', effect: '',
  },
  'sir-oddbright': {
    words: 'A dragon ate my brother. Now I am Sir Oddbright! Give me a few coins, Your Majesty, and I fight the same dragon tonight. If I win, its gold is yours. May I go?',
    thanks: 'Same song, same horse, other brother! Hurrah!', sorry: 'Then I go home. We are seven brothers. It is loud there.',
    change: { gold: -40 }, changeIfRefused: {}, gift: '', effect: '',
  },
};
const BROTHER_NUMBERS = ['Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];

// "count" is how many brothers have died before him.
function nameOfBrother(name, count) {
  if (count === 0) return name;
  const number = BROTHER_NUMBERS[count - 1] ?? 'Last';
  return `${name} the ${number}`;
}

const CHANGE_LETTERS = { g: 'gold', b: 'bread', w: 'wood', p: 'people', h: 'happiness' };

function readCastChange(text) {
  const words = text.split(' ').filter((word) => word && word !== '-');
  const pairs = words.map((word) => [CHANGE_LETTERS[word[0]], Number(word.slice(1))]);
  return Object.fromEntries(pairs);
}

function readCastVisit(cells) {
  const [text, thanks, sorry, changes, eveningLine = ''] = cells;
  const { words, bubbles } = spokenWords(text);
  const [yesText, noText = ''] = changes.split('/');
  const change = readCastChange(yesText);
  const changeIfRefused = readCastChange(noText);
  const news = eveningLine ? { yes: eveningLine } : {};
  return { words, bubbles, thanks, sorry, change, changeIfRefused, news, gift: '', effect: '' };
}

// What a quest brings home: the price again, and more.
const questReward = ({ pays }, { change }) => ({ gold: Math.round(-change.gold * pays) });

// The most that luck can bring with a yes; the ranking has to know it.
function mostLuckOf(id, visit) {
  const luck = LUCK[id];
  if (!luck) return {};
  if (luck.outcomes) return {};
  if (luck.pays) return questReward({ pays: luck.pays * MOST_TOWN_FACTOR }, visit); // the prize grows with the price
  if (luck.times) return { gold: luck.times * TAKES_ALL.most };
  return { gold: luck.good.most ?? luck.good.change.gold ?? 0 };
}

// What a mission brings and costs on every evening of it.
function missionOf(id, index) {
  const { evenings, everyEvening, mostGold, isOpen = false } = MISSIONS[id];
  const mission = { evenings, everyEvening: everyEvening[index], isOpen };
  if (mostGold) mission.mostGold = mostGold;
  return mission;
}

const mostGoldOfInventions = () => {
  const { evenings } = MISSIONS['professor-oops'];
  const missions = INVENTIONS.good.map(({ everyEvening }) => goldOfMission({ evenings, everyEvening }));
  return Math.max(...missions);
};

const goldOfMission = ({ evenings, everyEvening }) => evenings * Math.max(0, everyEvening.gold ?? 0);

// The most gold that each deal without an end can bring in one evening, for the ranking: { 'shady-sid': 35 }
function goldOfDeals() {
  const open = Object.entries(MISSIONS).filter(([, { isOpen }]) => isOpen);
  const amounts = open.map(([id, { everyEvening, mostGold = 0 }]) => {
    const golds = everyEvening.map(({ gold = 0 }) => gold);
    return [id, Math.max(mostGold, ...golds)];
  });
  const paying = amounts.filter(([, gold]) => gold > 0);
  return Object.fromEntries(paying);
}

const mostPiecesInAnyTown = ({ most, inLargeTown }) => Math.max(most, inLargeTown?.most ?? 0);

// The most gold that a yes can cost all in all: the price and every evening of a mission. The ranking has to know it, because whoever has paid so much can be in debt, and then the tax collector pays the debt.
function mostPriceOf(id, visit) {
  const { gold = 0 } = visit.change;
  const atOnce = Math.max(0, -gold);
  if (id === TAKES_ALL.guest) return TAKES_ALL.most;
  if (visit.sells) return atOnce * mostPiecesInAnyTown(visit.sells);
  const outcomes = LUCK[id]?.outcomes ?? [];
  const worstOutcome = Math.max(0, ...outcomes.map(({ change }) => -(change.gold ?? 0)));
  if (!(id in MISSIONS)) return atOnce * MOST_TOWN_FACTOR + worstOutcome;
  const { isInvention, isOpen } = MISSIONS[id];
  const evenings = isOpen ? EVENINGS_THAT_COUNT : MISSIONS[id].evenings;
  const worstEvenings = isInvention ? INVENTIONS.bad.map(({ everyEvening }) => everyEvening) : [visit.mission.everyEvening];
  const perEvening = worstEvenings.map(({ gold: amount = 0 }) => amount);
  const mostPerEvening = Math.max(0, ...perEvening.map((amount) => -amount));
  const repairs = id === MINE_GUEST ? MOST_REPAIRS : 0;
  return atOnce + mostPerEvening * evenings + repairs;
}

// isLucky: the evening shows it. isLuckyAtOnce: the guest says it at once.
const luckNameOf = (id) => (LUCK[id].isAtOnce ? 'isLuckyAtOnce' : 'isLucky');

const hasLuckOnVisit = ({ from = 0, only }, index) => (only === undefined ? index >= from : index === only);

function addTodaysExtras(id, visit, index) {
  const isSelling = SELLERS[id]?.asks[index] !== undefined;
  if (isSelling) {
    const { asks, ...seller } = SELLERS[id];
    visit.sells = { ...seller, ask: asks[index] };
  }
  if (id in FLIRTS) visit.flirt = { reply: FLIRTS[id].replies[index], change: FLIRTS[id].change };
  if (id in CARRIES) visit.carries = CARRIES[id][index];
  if (id === RIDDLES.guest) { // until he stands before the king it is only one of his questions
    const [{ ask }] = RIDDLES.first;
    Object.assign(visit, spokenWords(ask), { givesShare: true });
  }
  if (id in EATERS) visit.eats = EATERS[id];
  if (id === PEACEMAKER.guest) visit.keepsCalm = true;
  if (MISSIONS[id]?.isInvention) Object.assign(visit, { isInvention: true, mostLuck: { gold: mostGoldOfInventions() } });
  else if (id in MISSIONS) {
    const mission = missionOf(id, index);
    visit.mission = mission; // what it brings in the evenings is no gain of the visit, see goldOfDeals()
  }
  if (id in EVENING_EVENTS) {
    const { changes, lines } = EVENING_EVENTS[id];
    const change = changes ? changes[index] : EVENING_EVENTS[id].change;
    Object.assign(visit, { event: { change, line: lines[index] }, mostLuck: { gold: change.gold } });
  }
  if (id in ILLNESS) visit.isIll = true;
  const isLuckyVisit = id in LUCK && hasLuckOnVisit(LUCK[id], index);
  if (isLuckyVisit) Object.assign(visit, { [luckNameOf(id)]: true, mostLuck: mostLuckOf(id, visit) });
  if (id in WISDOM_OF_GUESTS) visit.wisdom = WISDOM_OF_GUESTS[id][index];
  if (id === TAKES_ALL.guest) visit.takesAll = true;
  if (id in MAGIC_OF_GUESTS) visit.magic = MAGIC_OF_GUESTS[id];
  if (id === WEDDING.guest && index === WEDDING.visit) Object.assign(visit, { isWedding: true, news: { yes: WEDDING.line } });
  visit.mostPrice = mostPriceOf(id, visit);
  return visit;
}

function addBrothers(cast) {
  Object.entries(BROTHERS).forEach(([id, visit]) => {
    addTodaysExtras(id, visit, 0);
    cast.get(id).brother = visit;
  });
}

function readTodaysCast() {
  const cast = new Map();
  let guest = null;
  TODAYS_CAST_TEXT.trim().split('\n').forEach((line) => {
    const cells = line.replace(/^# /, '').split('|').map((cell) => cell.trim());
    if (line.startsWith('# ')) {
      const [id, name, group, rank, role, days, timing] = cells;
      guest = { id, name, group, rank: rank || undefined, role, days: Number(days), timing, visits: [] };
      cast.set(id, guest);
      return;
    }
    const visit = readCastVisit(cells);
    const visitWithExtras = addTodaysExtras(guest.id, visit, guest.visits.length);
    guest.visits.push(visitWithExtras);
  });
  addBrothers(cast);
  return cast;
}

const TODAYS_CAST = readTodaysCast();
const COMES_TO_COURT = new Set([...TODAYS_CAST.keys(), ...UNCHANGED_GUESTS].filter((id) => !COMING_SOON.has(id)));

// The tables of the other files say the same about them.
TODAYS_CAST.forEach(({ id, role, timing }) => {
  GUEST_ROLES[id] = role;
  GUEST_TIMINGS[id] = { timing };
  delete LASTING_SIZES[id];
});

// ---- luck and the rest of what their answers do
function pickLine(lines) {
  const index = Math.floor(Math.random() * lines.length);
  return lines[index];
}

function goodLuckChange(luck, request) {
  const { times, pays, good } = luck;
  if (pays) return questReward(luck, request);
  if (times) return { gold: -request.change.gold * times };
  const { change, most } = good;
  if (!most) return change;
  const steps = (most - change.gold) / 5;
  const extra = Math.floor(Math.random() * (steps + 1)) * 5;
  return { gold: change.gold + extra };
}

function goesWell({ share, onDays }, day) {
  if (!onDays) return Math.random() < share;
  const isEvenDay = day % 2 === 0;
  return isEvenDay === (onDays === 'even');
}

// What luck brings after a yes on this day, or null: { change, line, isGood, isLast, isDead, outcome }. "outcome" is 'good', 'bad'
// or the place in the list of "outcomes", from 0. The card of the evening finds its picture with it, see deals/outcome-pictures.js.
function drawLuck(request, day) {
  const luck = LUCK[request.id];
  const isLuckyRequest = Boolean(request.isLucky || request.isLuckyAtOnce);
  if (!luck || !isLuckyRequest) return null;
  if (luck.outcomes) {
    const chosen = pickLine(luck.outcomes);
    const { change, lines } = chosen;
    const outcome = luck.outcomes.indexOf(chosen);
    return { change, line: pickLine(lines), isGood: false, isLast: false, outcome };
  }
  const isGood = goesWell(luck, day);
  const outcome = isGood ? 'good' : 'bad';
  const side = luck[outcome];
  const change = isGood ? goodLuckChange(luck, request) : side.change;
  const isLast = isGood && Boolean(luck.isLast);
  const isDead = !isGood && Boolean(luck.isDeadly);
  return { change, line: pickLine(side.lines), isGood, isLast, isDead, outcome };
}

// Somebody whose luck is seen at once: his thanks tell it, and "luckChange" comes with the yes.
function withLuckAtOnce(request, day) {
  const { isLuckyAtOnce, ...known } = request;
  const { change, line } = drawLuck(request, day);
  return { ...known, thanks: line, luckChange: change };
}

// The share of the people who will die this evening is decided with the yes.
function illnessOf(id) {
  const { least, most, lines } = ILLNESS[id];
  const illShare = least + Math.random() * (most - least);
  return { left: {}, evenings: 1, illShare, line: pickLine(lines), outcome: 'ill' };
}

// What the yes to an inventor starts. Nobody knows it before the evening.
function inventionOf(id) {
  const { share, good, bad } = INVENTIONS;
  const isGood = Math.random() < share;
  const { title, everyEvening, line } = pickLine(isGood ? good : bad);
  const { evenings } = MISSIONS[id];
  return { ...effectOfMission({ evenings, everyEvening }), title, line, isSecret: true };
}

// The angry villagers stay at home while this runs.
const calmOf = () => ({ left: {}, evenings: PEACEMAKER.calmEvenings, cost: {}, keepsCalm: true });

// Nobody comes from this family while it mourns.
const mourningOf = () => ({ left: {}, evenings: MOURNING_EVENINGS, cost: {}, isMourning: true });

// ---- as many as the king wants
function mostPiecesOf({ sells: { price, most } }, { gold }) {
  const canPay = Math.floor((gold - STOCK_LIMITS.gold) / price);
  return Math.max(0, Math.min(most, canPay));
}

function withPieces(request, count) {
  const { good, price } = request.sells;
  const change = { ...request.change, gold: -price * count, [good]: count };
  return { ...request, change };
}

// The king has flirted instead of an answer.
function withFlirt(request) {
  const { reply, change } = request.flirt;
  return { ...request, sorry: reply, changeIfRefused: change, isFlirt: true };
}

// Whether a yes to this request brings a good load of bread or of wood, for a king who has less than nothing.
function bringsHelp({ change = {}, sells }, good) {
  if (sells) return sells.good === good;
  const amount = change[good] ?? 0;
  return amount >= HELP_RULES.least;
}

// How sad the others are when somebody has been killed or eaten: more in a larger town.
function sadnessOfAttack({ happiness }, people) {
  const step = ATTACK_RULES.sadness.find(({ above }) => people > above);
  return step ? -step.happiness : happiness;
}

// How many somebody eats depends on how many there are now.
function hungryRequest(request, { people }) {
  const { share, least } = request.eats;
  const wanted = Math.max(least, Math.floor(people * share));
  const mayGo = Math.max(0, people - UNREST_RULES.peopleWhoStay);
  const eaten = Math.min(wanted, mayGo);
  const { people: usually, ...others } = request.changeIfRefused;
  const sad = { ...others, happiness: sadnessOfAttack(others, people) };
  const changeIfRefused = eaten > 0 ? { ...sad, people: -eaten } : sad;
  return { ...request, changeIfRefused };
}

// How much he gives depends on what the king has in this moment.
function giftForAnswers(request, { gold }) {
  const { share, least, most } = GIFT_FOR_ANSWERS;
  const part = Math.round(gold * share);
  const gift = Math.min(most, Math.max(least, part)); // also for a king with debts
  return { ...request, change: { ...request.change, gold: gift } };
}

// He asks for what the king has in this moment.
function requestForAll(request, { gold }) {
  const { most, tooRich, poor } = TAKES_ALL;
  const visits = TODAYS_CAST.get(TAKES_ALL.guest).visits;
  const usual = visits.find(({ thanks }) => thanks === request.thanks) ?? visits[0];
  const askedOfPoor = spokenWords(poor.words);
  if (gold <= 0) return { ...request, ...poor, ...askedOfPoor, isLucky: false };
  const { words, bubbles } = gold > most ? spokenWords(tooRich.words) : usual;
  return { ...request, words, bubbles, change: { gold: -Math.min(gold, most) } };
}
