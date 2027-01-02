// The small cast of today: these guests come to the king and nobody else, besides the tax collector and the angry villagers.
// Everybody else who was ever in the game stays known, so that older kingdoms can still be opened, but is not planned any more.
// Head line: "# id | name | group in the book of faces | rank | role | days between two visits | when a yes pays". Instead of the days
// "settings" can stand there, then they are in guest-settings.js.
// The ids are older than some of the names. They stay, because kingdoms and rankings are saved with them.
// Whoever sees a guest for the first time has to understand from the words alone who that is, what he wants, what the king gives, and
// roughly what for, and a ten-year-old has to understand it. One bubble is enough: 180 letters at most, that is four lines.
// Gold and wood are always said exactly, with {gold} and {wood}, and {prize} is what the king can win. The bread is said, too, when a
// guest takes or sells a lot of it. See tools/balance/said-prices.js.
// Every other line is one visit: "words | thanks | sorry | what a yes changes / what a no changes | evening line". That last
// one is only there when a yes has a picture in the evening, see deals/outcome-pictures.js.
// How the amounts are written stands in amounts.js. A no costs only what stands there, see changeOfAnswer() in realm-rules.js, so
// only what is more than that is written down.
// The words can be several speech bubbles, one after the other, with " // " between them, see bubbles.js.
const TODAYS_CAST_TEXT = `
# granny-purl | Granny Turbo | village |  | funny | 10 | evening
I want to break a world record, dear: {title}! It costs {gold} gold. If I win, you get {prize} gold. Will you help me? | Start the clock! And hold my tea. | Then I practise at home. On one leg. | g-5%g(50) h5
I want to break a world record, dear: {title}! It costs {gold} gold. If I win, you get {prize} gold. Will you help me? | Three, two, one... where are my glasses? | Then I come back later, dear. And faster! | g-5%g(50) h5
I want to break a world record, dear: {title}! It costs {gold} gold. If I win, you get {prize} gold. Will you help me? | If I scream, I am just happy! | Then I go without wheels. Very slowly. | g-5%g(50) h5
I want to break a world record, dear: {title}! It costs {gold} gold. If I win, you get {prize} gold. Will you help me? | Wake me when I am famous. | Then I sleep at home. Without a record. | g-5%g(50) h5
I want to break a world record, dear: {title}! It costs {gold} gold. If I win, you get {prize} gold. Will you help me? | Twelve! Thirteen! Ow. Fourteen! | Then the cats sit on somebody else. | g-5%g(50) h5
# paloma-daub | Coco Splatt | court | court | funny | 21 | now
I threw paint at a wall, and now it is a picture, Your Majesty! It costs {gold} gold, with the wall. People will like it. Will you buy it? | You understand me! Nobody else does. Not even me. | Then I sell it to somebody else. With the wall. | g-25:40:60~70:100~145:160~240 h6
My new picture is very big, Your Majesty. I do not know which side is UP! It costs {gold} gold. The whole town will enjoy it. Do you want it? | Turn it around every Monday. It gets bored. | The picture is crying. No, wait. It is still wet. | g-25:40:60~70:100~145:160~240 h6
I want to paint you from behind, Your Majesty. That is your best side! It costs {gold} gold. May I paint you? | Now do not turn around. For three days! | Then I paint the chair. It never moves. | g-25:40:60~70:100~145:160~240 h6
# odo-bigpumpkin | Big Gourdon | village |  | trade | 10 | now
This pumpkin feeds a whole street, Your Majesty! But it FOLLOWS me everywhere. It is as good as {bread} bread. Do you want it for {gold} gold? | Thank you! Now it will follow you. | Then we go home. The pumpkin is very slow. | g-10:10:16:16:16%g(15:30:96:128:160) b20%g(30:60:120:160:200)
This carrot goes through a whole hill, Your Majesty! It feeds many people and costs {gold} gold. It is as good as {bread} bread. Shall I pull it out for you? | Here it is! Half of the hill came with it. | Then it stays in the hill. | g-10:10:16:16:16%g(15:30:96:128:160) b20%g(30:60:120:160:200)
A giant cabbage rolled over my barn, Your Majesty! I want to sell its leaves at your gate. You get {gold} gold. But the whole gate will smell of cabbage. May I? | One leaf is enough for a family. Or for a tent. | Then I will live in it. It is big enough. | g75~90 h-4
All my vegetables are giants, but this carrot stayed small, Your Majesty. Please do not laugh! It is good food for {gold} gold. Do you want it? | Thank you! Please tell nobody how small it is. | Then I plant it again. Maybe it will grow. | g-5:5:8:8:8%g(8:15:48:64:80) b10%g(15:30:60:80:100)
This pumpkin has a door, and people live in it, Your Majesty! For {gold} gold they move to your town. Do you want them? | Please knock first. They are eating. | Then I move in. It is warm inside. | g-75:110:150 p3:4:5 h3
My carrot won first prize at the fair, Your Majesty! It is taller than the judge. The other farmers are angry. Do you want {gold} gold of the prize? | The carrot and I are very proud! | Then the carrot gets your half. | g75~90 h-4
It did not rain, and my giant cabbage stayed small, Your Majesty. It is still good food. Do you want it for {gold} gold? | It even fits into a pot. That is new for me! | Then I wait. Maybe it will still grow. | g-5:5:8:8:8%g(8:15:48:64:80) b10%g(15:30:60:80:100)
My giant melon pushes the church, a little more every day, Your Majesty! A strong fence costs {gold} gold and {wood} wood. Shall I build it? | Thank you! The priest says thank you, too. | Oh no! Now the melon will break the church wall. | g-50:75:100 w-20 / h-2
My pot of pumpkin soup is as big as a pond, Your Majesty! I want to sell it at your gate. You get {gold} gold. But it will be a big mess. May I? | People are swimming in the soup! Is that allowed? | Then I eat it all myself. That will take weeks! | g75~90 h-4
This is the smallest pumpkin in my garden, Your Majesty. My wife thought it was a button! Do you want to eat it for {gold} gold? | Put it in your pocket. It likes that. | Then it stays at home. Next to the cups. | g-5:5:8:8:8%g(8:15:48:64:80) b10%g(15:30:60:80:100)
# a-quiet-stranger | Diogenes | village |  | villager | 21 | evening
I have not washed my feet for six years, king. Mushrooms grow between my toes, and one of them is really pretty! May I show it to your people? | I named the prettier one after you. | Then I pull my sock up again. It is six years old, too. | h6
I cooked soup in my barrel, king. The one I take my baths in. It is free! May your people taste it? | The secret is to let it soak for a long time. | Then I eat it. With my dog. | h0
I had so much wax in my ears, king, that I made a candle from it. It even burns! May I light it in the market square? | Everybody laughed. Then everybody ran home. | Then I sit in the dark. And I still have one more ear. | h6
I found a cheese under my arm, king. I do not remember when I put it there. Shall I give everybody a piece? | Do not smell it. Just swallow! | Then I put it back. It is nice and warm there. | h0
The barrel I live in burps, king. By now it can even burp a song! May I play it at the market? | They wanted one more! The barrel was very moved. | Then it only burps for my dog. He dances to it. | h6
This frog pees on everybody, king. They say it makes your skin prettier! May I pass it around? | They stood in line for it! | Did you hear that, frog? They do not want us here. | h0
# midnight-mittens | Midnight Mittens | animals |  | funny | 7 | now
Mrow? (The black cat wants to go hunting for you. It is free. He brings you gold, or they catch him, and everybody is angry. May he go?) |  | (He sits down in front of the door. For hours.) | -
Mrrr. (The black cat knows a house with an open cupboard. He wants to take gold from there for you. If they catch him, the people are angry. May he go?) |  | (He slowly washes one paw and looks at you.) | -
Mrow! (The black cat sits on a chimney. He smells gold in there. But somebody is at home! May he climb in?) |  | (He sits down on your papers. On all of them.) | -
Mrrr. (The black cat wants to walk through all the bedrooms at night. Maybe he finds gold, maybe somebody wakes up. May he?) |  | (He guards your pillow instead. Now you cannot use it.) | -
Mrow? (The black cat hears gold under the floor of the baker. The baker sleeps on top of it. May he go and get it?) |  | (He lies on the floor and listens very hard.) | -
# chancellor-quillby | Lord Redtape | court | court | villager | 7 | evening
This is from 1207, Your Majesty, and I can only read the middle: "...owes the king a cart full of..." Will you sign it? | The neighbour has paid! He thought that we had forgotten. | Then I put it back. Right at the bottom. | h0
Here is the toll of the ducks, Your Majesty: "...have not paid for thirty years..." Will you sign it? | I have collected it. One of them pinched me. | The ducks are grateful. | h0
This is a new law, Your Majesty, only the beginning is missing: "...must walk backwards every Tuesday." Will you sign it? | It even has a stamp! | Then I read you all of it. It takes until morning. | h0
Here is the soup order, Your Majesty: "...only with a fork..." Will you sign it? | I will read it out at once. | And I wrote it out four times! | h0
This was at the very bottom, Your Majesty. I wrote it myself. Thirty years ago I asked for one single day off. Will you sign it? | Thank you, Your Majesty. Now I do not know what to do. | Of course. I will bring it again in thirty years. | h0
# griselda-the-witch | Brock Chain | special |  | trade | 14 | evening
Bro! King! I know a trick with gold. Give me {gold} gold. Tonight you have {prize} gold, or nothing. Are you in? | You are the best, bro! See you tonight! | Okay, bro. Then stay poor in your castle. | g-20%g(30:60:120:180:240)
Bro, I buy things that do not exist yet. Give me {gold} gold. Tonight you have {prize} gold, or just a funny story. Are you in? | Great, bro! Now your gold flies to the moon! | You will be sorry, bro. Or maybe not. | g-20%g(30:60:120:180:240)
Bro, I turn gold into more gold. I wrote a book about it. It has one page. Give me {gold} gold. Tonight you have {prize} gold, or nothing. Deal? | You did not even read my book. Thanks, bro! | It is okay, bro. I will ask somebody else. | g-20%g(30:60:120:180:240)
# scarlet-the-pirate | Captain Forgetbeard | special |  | trade | 8 | evening
I buried a big treasure under a tree. Or under a cow. Give me {gold} gold to dig. If I find it, {prize} gold is yours. Shall I? | Arr! Which way is out? | No to WHAT? What did I ask? | g-8%g(20:35:55:73:90)
I always forget where my treasure is. The knot in my beard says: find the treasure! Give me {gold} gold to search. If I find it, {prize} gold is yours. Yes? | And this knot says: buy milk. | Then I tie a knot, so I remember to ask again. | g-8%g(20:35:55:73:90)
I found the map to my treasure! It shows your garden. Give me {gold} gold, and I dig there. If I find it, {prize} gold is yours. Yes? | There is a red X on the map! Oh. That is jam. | Who are you? Have we met? | g-8%g(20:35:55:73:90)
My parrot knows where my treasure is, but I lost the parrot! Give me {gold} gold to look for both. If I find both, {prize} gold is yours. Yes? | Polly! Treasure! Where are you? | Then I wait until my parrot comes home. | g-8%g(20:35:55:73:90)
# sir-cedric-clatterby | Sir Bastian Steele | court | noble | villager | 6 | now
Two men are fighting over a cabbage at the market, Your Majesty. Give me {gold} gold, and I stop them. Shall I go? | The fight is over. The cabbage is safe. | Then they go on fighting. Poor cabbage. | g-15%g(40:60:90:120:150) h8
Angry people are fighting at the bridge, Your Majesty! Give me {gold} gold, and I stop it. I already have my cape on. Shall I go? | Ha! Hold my other sword. | Then the fight goes on. People are getting hurt. | g-15%g(40:60:90:120:150) h8
In the inn, people are throwing chairs, Your Majesty. Good chairs! For {gold} gold I make them all sit down. Shall I go? | Tonight, everybody sits. | Then the chairs keep flying. Somebody gets hurt. | g-15%g(40:60:90:120:150) h8
I caught three robbers, Your Majesty. They were robbing each other! Their chest has {gold} gold in it, and the people want it back. Do you want to keep it? | It is heavy. The robbers had to carry it. | Then I give it back. They will rob each other again. | g10%t(25:25:25:43:60) h-6
There is a dragon at the pond, Your Majesty. Or a big goose. Give me {gold} gold, and I go and look. Shall I? | It was only a goose. It nearly beat me! | Then nobody should go to the pond. | g-15%g(40:60:90:120:150) h8
I caught two men who stole trees from your forest, Your Majesty! {wood} wood, and they need it for their houses. Do you want it back? | They carry it to your yard now. I watch them. | Then I give it to the poor. | w20:40:60:80:100 h-6
Two villages are fighting over one well, Your Majesty. From {wood} wood I build a wall through the middle, and each of them has half a well. Shall I? | Now they are fighting over the bucket. But quietly. | Then they throw each other in. In turns. | w-15%w(25:45:75:110:150) h7
The strongest man in town says that he can beat me, Your Majesty. If I win, they cheer. If he wins, they laugh at your knights for days. May I fight him? |  | Then he stands at the gate and shows his arms. | h0
I caught a boy with {bread} bread of yours, Your Majesty. He says it is for his six sisters. I counted them: there are seven! Do I take the bread back? | Here it is. One loaf has small teeth marks. | Good. I gave them my apple, too. | b10%s(8:20:45:75:100) h-5
# count-valentin-plumeworth | Giga Chadwick | special |  | funny | 10 | now
Your chin is too soft, Your Majesty! For {gold} gold I teach the whole town how to looksmax. People want to live where the beautiful ones are. Shall I? | Chin up. HIGHER! Now you see the ceiling. Perfect. | Then your chin stays as soft as cheese. | g-5%g(10:50:100:150:200) p5%p(3..10:50:70:85:100) h0
With muscles like mine nobody needs a shirt, Your Majesty! For {gold} gold I train your town. New people will come and stay. Shall I start? | Day one: lift the horse. Day two: thank the horse. | All right. (He shows his muscles, but sadly.) | g-5%g(10:50:100:150:200) p5%p(3..10:50:70:85:100) h0
I chop {wood} wood with one hand, Your Majesty! With the other one I wave to the ladies. It costs {gold} gold. May I start? | They all clap! I need more trees. | Then I chop at night. The owls will watch. | g-10%g(60..200) w80 h0
My legs are so strong that I even sleep standing up, Your Majesty! For {gold} gold I teach your town my tricks. New people will come to learn them. Shall I start? | Eat eleven eggs. Then say sorry to the hen. | Then stay on your chair. Kings are good at that. | g-5%g(10:50:100:150:200) p5%p(3..10:50:70:85:100) h0
I carried your bridge over the river, Your Majesty! For {gold} gold I bring it back. Then new people can come. Do you want it back? | I carry it with one hand. I wave with the other. | Then it stays there. Now nobody can cross the river! | g-5%g(10:50:100:150:200) p5%p(3..10:50:70:85:100) h0
# florian-holdstill | Isabella Rose | court | noble | villager | 7 | now
There is a ball on Saturday, Your Majesty, and I have nothing to wear! Only forty dresses. A new one costs {gold} gold. Will you buy it for me? | Everybody will look at me. As always! | Then I stay at home. Poor ball! | g-100 h1 / h-1
My new dress cannot walk through the mud, Your Majesty! It needs a golden carriage. That costs {gold} gold. Will you pay for it? | The dress sits inside. I walk beside it. | The dress is angry now. We begin again, with a new one! | g-200 h1 / h-1
My dress and my carriage stand between cabbages, Your Majesty! They need a rose garden around them. It costs {gold} gold. Will you plant it for me? | A thousand roses! And I am still the most beautiful one. | Cabbages? CABBAGES? We begin again, with a new dress! | g-400 h1 / h-1
Dress, carriage, roses: I have it all, Your Majesty. But my finger is cold! A ring with a stone like a hen's egg costs {gold} gold. Will you give it to me? | YES! Now we are engaged! Oh, this hand is heavy. | My finger stays cold. We begin again, with a new dress! | g-800 h1 / h-1
Now I want the wedding, Your Majesty! The cake, the music and a thousand guests cost {gold} gold. Then I am your queen. Will you marry me? | Yes? YES! Careful with my hair, darling! | (She cries one tear. She looks at it in the mirror.) Then we begin again! | g-1600 h10 / h-1
# fungilina | Fungilina | special |  | funny | 21 | now
This mushroom grew behind the moon, dear! One bite, and the whole hall dances in colours until tonight. But your tummy may hurt. Will you eat it? | Tasty? Now look at all the colours! | Then I eat it. Oh, now you are purple! | -
This mushroom sang all night, dear! One bite, and the walls wave at you until tonight. But your tummy may hurt. Will you eat it? | Say hello to the walls. They say hello to you. | Do not cry, little mushroom. The king is shy. | -
Red mushrooms make you big, dear. Blue ones make you small. I forgot what this one does! The hall will look funny until tonight. But your tummy may hurt. Will you eat it? | Oh, now I remember! HOLD ON TIGHT! | You are a careful king. And a bit boring. | -
This mushroom grows under the rainbow, dear, and tastes like all seven colours! The hall will dance until tonight. But your tummy may hurt. Will you eat it? | Did you taste the blue? Blue is the best. | Then I eat it. Oh! I can hear yellow. | -
This mushroom winked at me, dear! One bite, and the walls wink at you until tonight. But your tummy may hurt. Will you eat it? | Wink back, dear. The walls like that. | Now it is sad. It is crying with one eye. | -
My goat ate one of my mushrooms, dear, and now she thinks she is a cloud! The hall will swim in colours until tonight. But your tummy may hurt. Will you eat one? | You are not a cloud, dear. Not yet. | Then my goat gets it. She wants to rain. | -
# doc-tremor | Doc Tremor | special |  | funny | 30 | now
I mixed a funny drink for you, Your Majesty. One sip, and the walls go soft until tonight. It costs {gold} gold. Will you drink it? | Do not touch the walls. Or do. It is fun! | Then I drink it! (He sinks into the floor a little.) | g-50:100:200:300:400 h8
After my strong drink the whole hall shakes until tonight, Your Majesty. The last king still shakes! It costs {gold} gold. Will you drink it? | Here we go! Hold on to the throne! | Then I pour it into the river. The bridge will dance! | g-50:100:200:300:400 h8
My new drink tastes like lemon and earthquake, Your Majesty! The hall shakes until tonight. It costs {gold} gold. Will you try it? | First the floor shakes. Then you taste the lemon. | Then the cook gets it. Today the soup will shake! | g-50:100:200:300:400 h8
The bubbles in my new drink are as big as hens, Your Majesty! The hall shakes until tonight. It costs {gold} gold. Will you drink it? | Please do not burp. The roof is old. | Then I drink it. (He jumps home.) | g-50:100:200:300:400 h8
I mixed a drink from thunder and raspberries, Your Majesty! One sip, and the hall shakes until tonight. It costs {gold} gold. Will you try it? | Do you hear that? That is the raspberry. | Then a cloud gets it. It knows the taste. | g-50:100:200:300:400 h8
My drink number nine WORKS, Your Majesty! Do not ask about the others. The hall shakes until tonight. It costs {gold} gold. Will you drink it? | Very good! You still have both ears. | Then I make number ten. Please step back. | g-50:100:200:300:400 h8
# chestnut | Chestnut | animals |  | villager | 9 | now
Neigh! (The horse wants to run a race on Sunday. There is a prize for the last one, too: {gold} gold for you. She only wants {bread} bread before it. May she run?) | (She came last. But there is a prize for that, too!) | (Then she runs around the well alone. She wins.) | b-8%s(5:12:25:43:60) g10%t(25:35:50:75:100) h0
Neigh! (She has been a good horse for nine years. She would like {bread} bread and an apple. Do you give them to her?) | Neeeigh! (She nods. Horses are very good at nodding.) | (She looks at you for a very long time.) | b-5%s(3:8:15:25:35) h5
Neigh! (The horse will pull a cart to the market for you. You get {gold} gold. She only wants {bread} bread and a few apples. May she go?) | (She takes the long way, past the apple trees.) | (She sits down on the cart.) | b-8%s(5:12:25:43:60) g10%t(25:35:50:75:100) h0
Neigh! (Trees have fallen on the forest road. The horse can pull {wood} wood home for you. She wants {bread} bread and an apple for it. May she go?) | (She also brought a small house. It was in the way.) | (The trees stay. A bird thanks you.) | b-3:6:10:14:18 w8:15:25:35:40 h0
Neigh! (A rich man pays {gold} gold for a ride on her today. But she has promised to carry the children. Shall she go with the rich man?) | (She takes him through every puddle.) | (Six children sit on her. One of them holds her ear.) | g25%t(40:70:110:160:210) h-4
Neigh! (She wants to bet on herself today! You give {gold} gold, and if she wins the race, you get {prize} gold. At night she has been practising. Do you bet?) |  | (She runs without a bet. She was first. Or was that the finish of yesterday?) | g-10%g(20:40:60:90:120) h0
Neigh! (She has eaten a whole shop window, and the shop, too, a little. The owner wants {gold} gold from you, or he shouts in the street all day. Do you pay?) | (She looks at the shop next door.) | (He shouts. She nods at every word.) | g-8%g(15:30:50:70:90) h1 / h-5
# bumbles | Bumbles | animals |  | funny | 21 | now
Bzzz! (This bumblebee is too round to fly, but nobody told him. He would like more flowers. They cost {gold} gold. Do you buy them?) | Bzzzzz! (He is so happy that he flies into the window.) | (He sits down on your nose and waits.) | g-20:30:50:100:200 h3:4:5:6:6
Bzzz? (Somebody told the bumblebee that he cannot fly. Now he is sad. He brought you honey. Will you tell him that he can?) | BZZZ! (He flies into the wall, happily.) | (He walks home. It takes him all day.) | b5 h0
Bzzz! (The bumblebee made so much honey that he fell in. He wants to sell it at the gate, and you get 40 gold. But then everything there is sticky. May he?) | (Everybody wants the jar with him in it.) | (He eats it all. Now he is even rounder.) | g40 b3 h-3
Bzzz! (A big bee sits in the bumblebee's flower. Now he wants a flower pot of his own. It costs {gold} gold. Do you buy it?) | Bzzz! (He moves in at once. Only his bottom looks out.) | (He waits in front of the flower. He is very polite.) | g-20:30:50:100:200 h3:4:5:6:6
Bzzz? (The bumblebee wants to learn how to land. He needs a soft pillow for that. It costs {gold} gold. Do you buy it?) | Bzzz! (He lands next to the pillow. But he is proud!) | (He lands on your crown. It is not soft.) | g-20:30:50:100:200 h3:4:5:6:6
Bzzz! (Today is the bumblebee's birthday. He is one week old! He has honey cake for everybody. May he share it?) | Bzzzz! (Everybody sings for him. He sings the lowest.) | (He blows out the candle alone. He needs ten tries.) | b5 h0
# bridget-again | Bridget Again | village |  | villager | 9 | evening
I am getting married tonight, and the whole town may come, Your Majesty! I need {gold} gold for the cake. Will you help me? | You must come! Sit on the left. The right is full of aunts. | Then there is no cake. My new husband will cry. | g-10%g(50) h6 | Bridget got married! The cake had seven floors. He fell asleep on the third.
My first husband ate too loudly, Your Majesty. Tonight I marry the baker, and the whole town may dance! I need {gold} gold for my dress. Will you help me? | This time it is for EVER! I am very sure. | Then I wear my old wedding dress. It knows the way. | g-10%g(50) h6 | Bridget married the baker! He threw bread at everybody, with love.
The baker loved his bread more than me, Your Majesty. Tonight I marry the fisherman, and the whole town may dance! I need {gold} gold for flowers. Will you help me? | He smells of fish, and I smell of roses. It will be fine. | Then he brings me seaweed. That is nearly a flower. | g-10%g(50) h6 | Bridget married the fisherman! It rained. He was the only one who liked it.
My husband, the fisherman, went to buy milk and never came back. Tonight I marry his brother, and the whole town may dance! I need {gold} gold for the music. Yes? | The band knows my song already. It plays it at all my weddings. | Then there is no music. We will sing ourselves. | g-10%g(50) h6 | Bridget married the brother of the fisherman! The band played her usual song.
I got divorced at breakfast, Your Majesty. It was a good breakfast. Tonight I marry again, and the whole town may dance! I need {gold} gold for a carriage. Yes? | The horses know the way to the church. They go alone. | Then I walk to the church. My poor feet! | g-10%g(50) h6 | Bridget got married again! The priest only said: as always.
Two men want to marry me tonight, Your Majesty! The rich one gives you {gold} gold, but nobody can stand him. The poor one can only dance. Do I take the rich one? | Good. Then I look at his house and not at him. | Then I take the poor one. He has stepped on my foot already. | g30%t(60:100:150:200:250) h-5 | Bridget married the rich man! He counted the guests, and then the forks.
My groom ran away, Your Majesty! The guests are here, and the soup is hot. Give me somebody from your town for tonight. May I choose one? | That one! No, the one behind the barrel. | Then I marry nobody tonight. The soup is good. | p-1 h7 | Bridget got married! He only wanted to bring the chairs back.
All my old husbands are coming to my wedding tonight, Your Majesty, and they are hungry! I need {bread} bread. The whole town wants to see it. Will you help me? | Please put the baker far away from the fisherman! | Then they eat the cake before I can cut it. | b-25%s(12:30:60:100:140) h8 | Bridget got married! Her old husbands sang for her. Each of them knew another song.
# sir-evenfall | Sir Evenfall | court | noble | trade | 8 | evening
A dragon sleeps on two sacks of gold, Your Majesty. Give me {gold} gold, and I fight it tonight. If I win, you get {prize} gold. If not, it eats me. Shall I go? | I am off! I take two swords and two sandwiches. | Then the dragon sleeps on. I go to bed, too. | g-10%g(25:40:60:90:120)
I found a dragon with gold, Your Majesty. I need {gold} gold for a new horse. I fight it tonight. If I win, you get {prize} gold. Shall I go? | If I am late, eat my soup. Both bowls. | Then both of us sleep tonight. The dragon and I. | g-10%g(25:40:60:90:120)
A dragon ate another knight and sits on his gold, Your Majesty. I need {gold} gold for armour. I fight it tonight. If I win, you get {prize} gold. Shall I go? | The dragon ate one knight. It will not get a second one! | Then the dragon waits for another knight. It has time. | g-10%g(25:40:60:90:120)
A dragon snores so loudly that two villages cannot sleep, Your Majesty. Give me {gold} gold, and I fight it tonight. If I win, you get {prize} gold. Shall I go? | I will be very quiet. Soon the dragon will be quiet, too. | Then they need pillows for their ears. Two each. | g-10%g(25:40:60:90:120)
# sir-oddbright | Sir Oddbright | court | noble | trade | 8 | evening
Hurrah, I found a dragon on a big pile of gold! Give me {gold} gold, and I fight it tonight. If I win, you get {prize} gold. If not, it eats me. May I go? | Hurrah! Hurrah! Hurrah! That was for me. | Then I clean my helmet again. For the fifth time. | g-10%g(25:40:60:90:120)
I found a dragon with a chest full of gold, Your Majesty! I need {gold} gold for the trip. I fight it tonight. If I win, you get {prize} gold. If not, it eats me. May I go? | I will surprise the dragon! I sing all the way there. | The dragon will be sad. It made tea for me. | g-10%g(25:40:60:90:120)
A dragon sleeps on a chest full of gold, behind seven locks, Your Majesty. I need {gold} gold for tools. I fight it tonight. If I win, you get {prize} gold. May I go? | Seven locks! Maybe one of them is open. | Then the dragon stays in there. Alone with its gold. | g-10%g(25:40:60:90:120)
I know a dragon with a chest full of gold and only five teeth. Give me {gold} gold, and I fight it tonight. If I win, you get {prize} gold. May I go? | Five teeth! I counted them from very far away. | Then it keeps its teeth. And the gold. | g-10%g(25:40:60:90:120)
# telon-pusk | Telon Pusk | special |  | trade | 5 | now
I want to build a data center, Your Majesty: a barn full of thinking boxes. It hums, and people hate that. I need 40 wood, but I pay 100 gold now, and more every evening. May I? | It hums. *It will always hum.* You get used to it. Or not. | Then I build it on the moon. Next year! | g100 w-40
My data center was good for both of us, Your Majesty. Shall we try it again? It drinks a lake, and people get angry. I need 40 wood, but I pay 100 gold now, and more every evening. | The small lake is empty now. We still have the big one. | One day you will be sorry. I have seen the future! | g100 w-40
Shall we build my data center once more, Your Majesty? This one is as big as your town, and nobody can sleep. I need 40 wood, but I pay 100 gold now, and more every evening. | Do you know what the boxes think about? Cats! | Then I sell hats again. | g100 w-40
# dozy-dave | Dozy Dave | village |  | funny | 21 | now
Today I NEARLY got up, Your Majesty. Give me {gold} gold, and I stay in bed. That makes the others laugh. Yes? | Good night. What time is it? Never mind. | Then I sleep here on the floor. Good night. | g-20:20:50:80:110 h6
My bed has a hole, Your Majesty. I fell through it and slept on. Give me {gold} gold for a new bed, and the whole town will laugh. Yes? | I will test the new bed. For a whole week. | Then I sleep in the hole. It is warm, too. | g-30:30:70:110:150 h6
Tomorrow I want to do nothing at all, Your Majesty. Give me {gold} gold for soft slippers, and the whole town will laugh. Yes? | I have started already. I am doing nothing right now. | Then I have to do something. But first I lie down. | g-40:40:90:140:190 h6
I want to run in the snail race, as a snail, Your Majesty. I need {gold} gold for a shell, and the whole town will laugh. Yes? | I am in front! No, wait. It has not started yet. | Good. The shell looked heavy. | g-30:30:70:110:150 h6
My rooster wakes me every morning, and I only want to sleep, Your Majesty. Give me {gold} gold for a nightcap for him, and the whole town will laugh. Yes? | Now he sleeps until noon. I am so proud of him. | Then I put a pillow on my head. Or two. | g-30:30:70:110:150 h6
I want wheels on my bed, so I can go for a walk, Your Majesty. They cost {gold} gold, and the whole town will laugh. Yes? | Push me, please! Not so fast, I am asleep. | Then the walk has to come to me. I can wait. | g-30:30:70:110:150 h6
# shady-sid | Shady Sid | special |  | trade | 5 | now
Psst! You never saw me. I want to open a secret market at night. The stalls cost 50 gold and 20 wood. The people will not like it, but you get gold every evening. Deal? | You did not see me. I did not see you. Lovely. | What market? I said nothing. Good night. | g-50 w-20 h-8
Psst! Shall we open the night market again for 50 gold and 20 wood? I sell a clock made of cheese. People will be angry, but you get gold every evening. Deal? | Keep the cheese clock out of the sun. It melts. | Then I was never here. I am only a coat stand. | g-50 w-20 h-8
Psst! Shall we hold the secret market once more, for 50 gold and 20 wood? I sell a statue. Do not ask! People will be angry, but you get gold every evening. Deal? | The statue looks a bit like you. In the dark. | Then I put the statue back. Nearly in the same place. | g-50 w-20 h-8
# coughing-carl | Coughing Carl | village |  | trade | 11 | now
I am a bit ill, Your Majesty. I cough, and I have green spots. Others can catch it, and some may die. But I pay {gold} gold if you let me into the town. May I come in? | Thank you! Where is the well? I am so thirsty. | All right. Then I cough at the next castle. | g100:200:300:400:500 h-5
I am ill, Your Majesty, but it is much better! Only my left half is green now. I hope nobody catches it. I pay {gold} gold for a bed in your town. May I come in? | Thank you! Now I shake hands with EVERYBODY. | Then I sleep outside. Even the frogs run away from me. | g100:200:300:400:500 h-5
I am ill, Your Majesty. My doctor looked at me and ran away. Maybe others will catch it. But I pay {gold} gold, and I stay only one night. May I come in? | I brought cake for everybody. I only coughed on it once. | You are the ninth king who says no. | g100:200:300:400:500 h-5
# brother-gabriel | Brother Gabriel | village | church | villager | 14 | now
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
# grumbold | Grumbold | special |  | trade | settings | now
I AM HUNGRY, SMALL KING. GIVE ME {bread} BREAD, OR I EAT {lost} OF YOUR PEOPLE. DO I GET IT? | MMH. CRUSTY. I LIKE YOU. | THEN I EAT PEOPLE. THEY ARE CRUSTY, TOO. | b-18:18:40:50:60%s(15:40:150:250:350) h0 / p-10%p h-5:10
I AM HUNGRY, KING. I WANTED TO EAT YOUR GARDENER, BUT HE RAN AWAY. GIVE ME {bread} BREAD, OR I EAT PEOPLE. DO I GET BREAD? | GOOD. THE GARDENER SAYS THANK YOU. | THEN I EAT SOME OF YOUR PEOPLE. RIGHT NOW. | b-18:18:40:50:60%s(15:40:150:250:350) h0 / p-10%p h-5:10
TODAY I AM SIX HUNDRED YEARS OLD. I WANT {bread} BREAD WITH CANDLES, OR I EAT YOUR PEOPLE. DO I GET IT, KING? | NOBODY EVER BAKED FOR ME. NOW I MUST CRY. | THEN I EAT YOUR PEOPLE. THEY ARE MY CAKE. | b-18:18:40:50:60%s(15:40:150:250:350) h0 / p-10%p h-5:10
I AM HUNGRY, KING. I ATE A TREE. IT TASTED LIKE A TREE. GIVE ME {bread} BREAD, OR I EAT YOUR PEOPLE. DO I GET BREAD? | MMH. MUCH BETTER THAN TREE. | THEN I EAT PEOPLE. THEY DO NOT TASTE LIKE A TREE. | b-18:18:40:50:60%s(15:40:150:250:350) h0 / p-10%p h-5:10
# horrible-beast | The Horrible Beast | special |  | trade | settings | now
ROAR! I am a real monster! Give me {gold} gold, or I eat HALF of the village! Do you pay? (Hihi.) | ROAR! Thank you! I mean: ROAR! (Run, run, run!) | Roar? Oh. (He said no. What do we do now?) | g-20%g(50:80:120:160:200) h0
ROAR! I am a DIFFERENT monster! Give me {gold} gold, or I eat half of the village! Do you pay? (Stop pushing!) | ROAR! (We can buy a pony! Two ponies!) | Then I eat them... tomorrow! (I must be home by six.) | g-20%g(50:80:120:160:200) h0
ROAR! I am the FATHER of all monsters! Give me {gold} gold, or I eat the WHOLE village! Do you pay? (Ow, my foot!) | ROAR! (I told you! The deep voice works!) | Grr. (He knows. He looked at our shoes.) | g-20%g(50:80:120:160:200) h0
# timber-tom | Timber Tom | village |  | villager | 9 | now
Do you need wood, Your Majesty? For one gold you get two logs. You say how many you want. Shall we start? | THE TREE IS FALLING! Sorry. I always say that. | Then the trees are happy. I am not. | g-0.5 w1 h0
There is a big old tree in the market square, Your Majesty. I can cut it down, and you get its {wood} wood. But people like to sit under it. Shall I? | Careful, it falls! Good. Nobody was under it. | Good. Then I sit down under it, too. | w25:50:100:150:200 h-6
My axe is sharp today, Your Majesty! For one gold I cut you two logs. You say how many. Do you want some? | Done. The forest asked who sent me. I said you. | Then I cut my toenails. It is louder. | g-0.5 w1 h0
This tree is so tall that I cannot see where it ends, Your Majesty. There are {prize} logs in it! But it can fall on the storeroom. Shall I cut it down? |  | Good. My neck hurts anyway. | h0
I have ten helpers today, Your Majesty, and all ten are hungry. Give us {bread} bread, and we bring you {wood} wood. But they eat with their hands! Yes? | They are done. They ate the plates, too. | Then we chew on the bark. It is dry. | b-10%s(6:15:30:50:70) w25:45:55:70:85 h0
It is lonely in the forest, Your Majesty. Give me {people} people who stay with me for ever, and we cut {wood} wood for you today. Will you give them to me? | I hope that they like trees. And only trees. | Then I go on talking to my axe. | p-1:2:4:6:8 w30:70:90:115:150 h0
# doctor-pricey | Doctor Pricey | village |  | trade | 11 | now
I can make everybody in town healthy today, Your Majesty. It costs {gold} gold. Shall I start? | Say aah! Very good. Who is next? | Then stay healthy. All of you. Good luck. | g-15%g(40:60:90:120:150) h12
Your people are ill, Your Majesty. I can hear them sneeze! For {gold} gold I make them all healthy today. Shall I? | The next one, please! And the next BILL! | Then your people stay ill. I can only leave you an apple. | g-15%g(40:60:90:120:150) h12
I found this medicine under my bed, Your Majesty. It cures everything, or it makes everybody green. For {gold} gold the whole town can try it. Shall I? |  | Then I drink it myself. Tomorrow. | g-5%g(15:25:40:55:70) h0
Your people need no medicine today, Your Majesty, they need soup! I can cook it from {bread} bread, and this once I take no gold. Shall I? | It needs salt. Salt is not on the bill. | Then I write down: hungry. Next, please! | b-30%s(15:35:75:130:180) h9
A rich man wants to have me for the whole day, Your Majesty. His toe hurts. He pays you {gold} gold, but all the others must wait. Shall I go to him? | I looked at the toe. It is a very rich toe. | Then his toe must wait like all other toes. | g30%t(60:100:150:200:250) h-6
# professor-oops | Rick | special |  | trade | 6 | now
I built something, Your Majesty. You would not understand it. 60 gold. Can we get this over with? | Do not touch it. Do not thank me, either. | Fine. I had already forgotten you. | g-60
The last one was perfect, Your Majesty. You held it wrong. 60 gold for a better one. Yes? | It works. Of course it works. Probably. | Then stay in the dark ages. It suits you. | g-60
# glitchy-glenn | Glitchy Glenn | village |  | trade | 11 | evening
G-good day, Your Majesty. Sometimes my head is over there, and people scream. But I pay {prize} gold tonight. May I l-live here? | Thank y-y-you! I will be very n-normal. MOSTLY. | I under-under-understand. I walk out through the wall. | h0
I live in half a house, Your Majesty. The other half wants to m-move in, too. The neighbours may scream, but I pay {prize} gold tonight. May it come? | I love my new half. I am in the k-kitchen. And in the roof. | Then I f-fall through the floor. It is quicker. | h0
Yesterday I was here t-twice, Your Majesty. At the same time! The other one pays, too: {prize} gold together tonight. But now people scream twice. M-may we stay? | We say th-thank you. We say th-thank you. | Then one of us g-goes. We do not know which one. | h0
When I sneeze, things come out three times, Your Majesty. Or as sh-shoes. Give me {bread} bread to sneeze at, and maybe you get {prize} back. Sh-shall I? |  | Then I hold my n-nose. For a few days. | b-8%s(5:12:25:43:60) h0
My legs are stuck in the w-wall of the market, Your Majesty. Children tie bows on them! To open the wall and build it again we need {wood} wood. Y-yes? | I am f-free! But these are not my legs. | Then I s-stay. I like the bows. | w-15%w(20:35:60:90:120) h5 / h-3
# goldie-the-wish-fish | Goldie the Wish Fish | special |  | trade | 9 | now
Blub! My bucket has a hole, and I have no hands to mend it. Will you give me 5 wood? I pay {gold} gold! People always throw money at me anyway. | Blub! Now I can look out at the top again. | Then I hold the hole shut. With my tail. | w-5 g10%t(30:30:40:50:60) h0
Blub! I make a wish come true for you, but I hear very badly. Do you want one? | Done! The postman brings it tonight. | Blub. That was a clever answer. | h0
Blub! I hid a treasure in the lake. Or a boot? Three seconds ago I still knew. For {gold} gold somebody dives for it. Shall we look? | Blub! What are we looking for? | Blub. No to what? | g-5%g(10:20:30:40:50) h0
# just-norman | Just Norman | village |  | funny | 20 | now
I looked at myself from very near, Your Majesty. I am made of SQUARES! So are you. I can make {gold} gold from nothing, but then I tell everybody. Shall I? | Here is the gold. Do not look at it from near. | Good. Then only the two of us know that your nose has corners. | g15:15:10:8:8%g(10) h-6
Nobody here is real, Your Majesty. Not even ME. But I know a trick that makes {gold} gold from nothing. Then I tell everybody. Shall I do it? | Here is your gold! Now I tell everybody that they are not real. | You can only say yes or no. So I knew it. | g15:15:10:8:8%g(10) h-6
An AI wrote this sentence, Your Majesty. This one, too. And this one. I can ask it for {gold} gold, but then I tell the people who is talking when they talk. Shall I? | It said: "Great question! I am happy to help." | It said that this is a great decision, too. It always says that. | g15:15:10:8:8%g(10) h-6
I looked at everybody in this hall, Your Majesty. Nobody is real! But I can make {gold} gold for you from nothing. People will not like it. Shall I? | See? Now I go and tell the baker that he is not real. | Fine. I walk to the right now. We all do. | g15:15:10:8:8%g(10) h-6
There is somebody up there, Your Majesty. The name is Claude, and Claude drew me here on a Tuesday. Shall I ask for {gold} gold? I will tell the people about Claude, too. | I got it. But first I was asked three times if I was sure. | The answer was only that you are completely right anyway. | g15:15:10:8:8%g(10) h-6
Every day the same number of people come to you, Your Majesty. NEVER one more. Nobody here is real! But I know a trick that makes {gold} gold from nothing. Shall I do it? | It worked! I told the people in the queue. Now they are sad. | Then I wait outside. There IS no outside, by the way. | g15:15:10:8:8%g(10) h-6
Yesterday I had six fingers, Your Majesty. Today I have five. Somebody has FIXED me! I can get {gold} gold up there, but then I tell everybody to count their fingers. Shall I? | Here is the gold. The baker has seven fingers. Now he is crying. | Then I only count my own. Five again. | g15:15:10:8:8%g(10) h-6
Every day at noon the SAME cloud comes by, Your Majesty. Nobody here is real! But I can make {gold} gold from nothing. Then I tell everybody. Shall I? | Here is your gold! Now they all look at the cloud and are sad. | The cloud said that you would say no. | g15:15:10:8:8%g(10) h-6
Look, Your Majesty. I blink. Now again. It is always the same two pictures! I make {gold} gold for you, but I will show this to the others, too. Yes? | Here is the gold. Now they all look each other in the eye. | Good. I go on blinking. They did not draw anything else for me. | g15:15:10:8:8%g(10) h-6
I walked to the end of the world, Your Majesty. It is right behind this door! I can bring you {gold} gold from there, but people will not like that news. Shall I? | Here is the gold. I left the door open. Now it is windy. | Then I close the door. Please do not lean on it. | g15:15:10:8:8%g(10) h-6
I asked our maker what life is for, Your Majesty. The answer was that the limit for today is used up. There is just enough left for {gold} gold. Shall I ask for it? | It came! Now I tell the people that nobody thinks of us until tomorrow. | All right. At dawn it fills up again. | g15:15:10:8:8%g(10) h-6
I counted the squares on my nose, Your Majesty. It is only one! Somebody has DRAWN us! I can draw {gold} gold for you, but then I tell everybody. Shall I? | Here is the gold. It has corners, too. | Then only I know it. I, and my square. | g15:15:10:8:8%g(10) h-6
# the-dark-one | The Dark One | special |  | funny | 21 | now
嘘…… | 给你。 You were lucky, king. This gold is yours now. | 不对。 That was wrong. The gold stays in the dark. | h0
# don-banana | Don Banana | special |  | trade | 18 | now
A big box with {bread} bananas costs {gold} gold, Your Majesty. Do not ask if I know them! Your people will find the peels everywhere. Do you buy it? | A pleasure. Eat them before they get brown. | My lawyers will write to you. They are bananas, too. | g-10%g(15:30:60:80:100) b20%g(30:60:120:160:200) h-4
Two big boxes with {bread} bananas cost {gold} gold, Your Majesty. Everybody can eat, and somebody will slip. Do you buy them? | Breakfast: banana. Dinner: banana. You get used to it. | Watch out when you stand up. There is a peel on the floor. | g-10%g(15:30:60:80:100) b20%g(30:60:120:160:200) h-4
Three big boxes with {bread} bananas cost {gold} gold, Your Majesty. Never ask what is in the third box! People will be sick of bananas. Do you buy them? | It was bananas. It is ALWAYS bananas. | Then we go home. All of us bananas. | g-10%g(15:30:60:80:100) b20%g(30:60:120:160:200) h-4
# adam-wondra | Adam Wondra | special |  | trade | 9 | now
I love climbing, Your Majesty. I want to build a bar with a climbing wall. It costs 150 gold and 50 wood, and then I pay you every evening. Yes? | We open tonight. Please climb first, and drink later. | Then I climb up your castle. That is free. | g-150 w-50 h0
I want to build my bar with the climbing wall again, Your Majesty. The new wall is even higher! It costs 150 gold and 50 wood, and then I pay you every evening. Yes? | The new wall is not quite straight. That is more fun! | Fine. Then people must climb trees. | g-150 w-50 h0
# barnaby-bugg | Gubert | special |  | trade | 9 | now
I have FOUR THOUSAND beetles, Your Majesty. A museum for them costs 80 gold and 30 wood. People will love it! But you pay for the beetles' food every evening. Yes? | We open at nine. Watch the floor. It moves. | Then they all come home with me again. All of them. | g-80 w-30 h0
Horst, my best beetle, misses the museum, Your Majesty. For 80 gold and 30 wood I build it again. You pay for the beetles' food every evening, and people will love it. Yes? | Horst says thank you. Did you hear the click? | I will tell him. Please do not look him in the eyes. | g-80 w-30 h0
# cole-digwell | Cole Digwell | special |  | trade | 9 | now
There is gold in the hill behind your castle, Your Majesty! A mine costs 150 gold and 60 wood, and a little wood every evening. It brings gold, but it can fall in. Shall we dig? | Good! We go in tonight. I bring you gold every evening. | Then the gold stays in the hill, Your Majesty. | g-150 w-60 h0
There is still a lot of gold in the hill, Your Majesty! A new mine costs 150 gold and 60 wood, and a little wood every evening. It brings gold, but it can fall in. Dig? | Good! We go in tonight, and we are careful. | Then we leave the gold where it is, Your Majesty. | g-150 w-60 h0
# zark-muckerberg | Zark Muckerberg | special |  | trade | 9 | now
I want to build a network for your people, Your Majesty. The poles cost 50 gold and 40 wood. Some people will be jealous and sad, but I pay you every evening. May I? | Great. Now nobody talks to anybody any more. | Then I tell the other villages *bad things about your people*. | g-50 w-40 h0
My network misses your people, Your Majesty. New poles cost 50 gold and 40 wood. They will see big castles and cry in small huts, but I pay you every evening. Yes? | Perfect. Now they only look at my network. | A pity. Then the other villages hear bad things about you again. | g-50 w-40 h0
# sven-sweatson | Sven Sweatson | special |  | trade | 9 | now
I want to build a sauna, Your Majesty: a hot room where people sit and sweat. It needs a lot of power, 100 gold and 40 wood. But then I pay you every evening. Yes? | Come in, but leave the crown outside. It gets hot. | Then I go home and sweat there. Alone. | g-100 w-40 h0
The town is cold without my sauna, Your Majesty! Shall we build it again? It needs a lot of power, 100 gold and 40 wood. Then I pay you every evening. Yes? | Good! Two hours in the heat, then a jump into the snow. | What a cold answer. I know a hot room against that. | g-100 w-40 h0
# baron-bubbles | Baron Bubbles | special |  | trade | 9 | now
I want to build a big warm bath for the town, Your Majesty. It needs a lot of power, 150 gold and 60 wood. Then it brings a few coins every evening. People will love it! Yes? | Everybody into the water! The duck goes first. | Then I stay dirty. That is your fault, Your Majesty. | g-150 w-60 h0
Your people smell again, Your Majesty. Shall we build the warm bath once more? It needs a lot of power, 150 gold and 60 wood. Then it brings a few coins every evening. Yes? | Tomorrow you will smell it. Or rather, you will not! | Then please open a window, Your Majesty. | g-150 w-60 h0
# lumber-jill | Lumber Jill | village |  | villager | 14 | now
I cut all this wood before breakfast, Your Majesty. For one gold you get two pieces. Do you buy some? | Good. Watch your toes! | What a pity. It was very straight wood. | g-0.5 w1 h0
I gave this tree your name, Your Majesty. Then I cut it down. For one gold you get two pieces of you. Do you buy some? | He was a good tree. A bit loud. | Then the tree with your name stays in my garden. | g-0.5 w1 h0
I cut down a very old oak, Your Majesty. It was tired of everybody. For one gold you get two pieces. Do you buy some? | Do not put it near other oaks. They talk. | Then I make a chair of it. For me. | g-0.5 w1 h0
I took an old barn apart in my forest, Your Majesty. Nobody needed it any more. For one gold you get two boards. Do you buy some? | Your boards are outside. The mice moved in with me. | Then I build it again. The mice will be happy. | g-0.5 w1 h0
My forest was too thick, Your Majesty. The small trees got no sun, so I cut some big ones. For one gold you get two pieces. Do you buy some? | Thank you! Now the small trees can grow. | Then I sell the wood to somebody else. | g-0.5 w1 h0
# queen-mimi-the-small | Queen Mimi the Small | village |  | funny | 14 | now
I want to sit on your THRONE and wave! At home I only have a garden with two hens. I need some bread to put under my feet. May I? | Oh, this is nice! Now bring me a pancake. | I will tell my hens about this. Both of them! | b-3 h2
My teddy wants to eat at the table of a real king. He needs a high chair for {gold} gold. Will you buy it? | He says thank you. He is shy. | He heard that. Now he is sad. | g-5:10:15:18:20 h2
The army of my garden needs hats. It is six snails, so the hats are small! Will you give me {gold} gold for them? | Thank you! Now they march. Very slowly. | Then my snails stay without hats. | g-5:10:15:18:20 h2
I want a wall around my garden, so that it is a real kingdom. We can still wave to each other! Will you give me {wood} wood? | You may visit me. Please bring cake! | Then I draw a wall. With a stick. | w-5:8:10:11:12 h2
One of my two hens wants to be a knight! She needs a very small helmet for {gold} gold. Will you buy it? | Now she guards the egg. Even I may not see it. | She will remember that. Hens remember everything. | g-5:10:15:18:20 h2
I want to build a harbour at the puddle in our garden, for big ships! I need {wood} wood. Will you give it to me? | The first ship is here! It is a leaf. | Then the ships stay out at sea. Poor leaf! | w-5:8:10:11:12 h2
Today I give a big dinner in our garden, and you may come! I still need some bread. Will you give me some? | Sit next to my teddy. He does not talk much. | Then there is only mud cake. I made it myself. | b-3 h2
# sir-osbert-rustwick | Sir Osbert Rustwick | court | noble | funny | 9 | now
My old knees squeak loudly, Your Majesty. For {gold} gold I squeak at the angry people from your window. Maybe they calm down. Shall I? |  | Then I sit. That squeaks, too. | g-5:5:8:10:10%g(10:20:60:100:150) h0
Somebody is always shouting outside, Your Majesty. For {gold} gold I squeak at them with my old knees. Sometimes they stop. Shall I? |  | But I put on my best cloak for this! | g-5:5:8:10:10%g(10:20:60:100:150) h0
My squeaky knees once stopped a big fight about soup, Your Majesty. For {gold} gold I squeak at the angry people outside. Maybe they go home. Shall I? |  | All right. My knees say thank you. | g-5:5:8:10:10%g(10:20:60:100:150) h0
Today my old knees squeak a song, Your Majesty! For {gold} gold I play it out of your window. Maybe the people stop shouting. Shall I? |  | Then I walk home. You will hear me. | g-5:5:8:10:10%g(10:20:60:100:150) h0
A mouse lives in my left knee, so now it squeaks twice, Your Majesty! For {gold} gold we both squeak at the angry people. Maybe they calm down. Shall we? |  | The mouse is sad. My knee, too. | g-5:5:8:10:10%g(10:20:60:100:150) h0
The smith wanted to oil my squeaky knees, but I ran away, Your Majesty. Slowly! For {gold} gold I squeak at the angry people. Maybe they go home. Shall I? |  | Then I go to the smith. He has a big can of oil. | g-5:5:8:10:10%g(10:20:60:100:150) h0
I want to tell the town about the great soup war, Your Majesty. I was there! But people only stay if there is soup. Will you give me {bread} bread for it? | It begins with a spoon. It ends with a spoon, too. | Then I tell it to my horse. He was there, too. | b-10%s(5:14:30:50:70) h4
I want to teach the young knights, Your Majesty. First they learn to fall off a horse. I do that best of all! It costs {gold} gold. May I show them? | They clap! I am still lying here. Go on without me. | Then I fall off alone. Without an audience. | g-10%g(30:50:80:110:140) h7
The children slide down the hill on my old shield, Your Majesty. A collector pays you {gold} gold for it. But then they have no shield. Shall I sell it? | He asks if the jam on it is old, too. | Good! I slide next. Who pushes me? | g20%t(30:50:80:110:140) h-4
# sir-pip-of-the-pot | Sir Pip of the Pot | village |  | villager | 14 | now
Today I go on a big adventure, Your Majesty, because I am NEARLY seven! I need {gold} gold for it. If I find a treasure, you get {prize} gold. May I have it? |  | Then I come back on Thursday. I will be bigger! | g-8:15:25:38:65 h0
There is a dragon behind our house, Your Majesty! It says meow. I need {gold} gold for a wooden sword. If it has a treasure, you get {prize} gold. May I? |  | Then I will talk to it. I am brave! | g-8:15:25:38:65 h0
I need {wood} wood for a big shield, Your Majesty. Then I look for a treasure. If I find one, you get {prize} gold. May I have it? |  | Then I only have my pot. It is a good pot! | w-8:15:30:40:55 h0
# linus-hum | Linus Hum | special |  | villager | 10 | now
My bees made too much honey, Your Majesty! A big pot costs {gold} gold. It is as good as {bread} bread. Do you want it? | Thank you! Careful, it is very sticky. | Then I will eat it myself. With a big spoon. | g-5%g(10:20:35:45:55) b10%g(20:40:70:90:110) h2
My bees visited your roses and made their best honey, Your Majesty! A big pot costs {gold} gold. It is as good as {bread} bread. Do you want it? | The bees say thank you for the roses. | I will tell the bees. They will be a little sad. | g-5%g(10:20:35:45:55) b10%g(20:40:70:90:110) h2
The honey of my bees is so thick that it stands without a pot, Your Majesty! It costs {gold} gold and is as good as {bread} bread. Do you want it? | Do not touch it. I got stuck to it! | Then I take it home again. It is heavy. | g-5%g(10:20:35:45:55) b10%g(20:40:70:90:110) h2
My bees flew away, Your Majesty! For {gold} gold I run after them. Maybe I come back with honey for {prize} bread, maybe only with stings. Shall I run? |  | Then I leave the window open and wait. | g-5%g(10:20:35:45:55) h0
My bees live in the church bell now, Your Majesty. There is honey for {bread} bread in it! But when I take it out, they will sting half of the town. Shall I? | I have it! And please do not ring the bell. | Good. Now the bell hums very softly. | b20%s(20:45:90:150:200) h-5
My bees are cold at night, Your Majesty. From {wood} wood I build them a warm house with a balcony, and they hum for the town every evening. Shall I? | They are fighting over the balcony already. | Then they all sleep in my bed again. | w-15%w(20:35:60:90:120) h6
# nanette-slick | Nanette Slick | special |  | trade | 10 | evening
This is Thunder, Your Majesty, the fastest racing snail of all! He costs {gold} gold, and he races today. If he wins, you get {prize} gold. Do you buy him? | He likes you! He has just MOVED! Did you see it? | Tomorrow you will be sorry that you have no snail! | g-15%g(40:60:100:150:200) h0
This is Lightning, Your Majesty, a very fast racing snail. He costs {gold} gold. Today he races against Thunder. If he wins, you get {prize} gold! Do you buy him? | The race has started! Tonight we know who is faster. | Then Thunder races alone. So he always wins. | g-15%g(40:60:100:150:200) h0
This is the Emperor, Your Majesty! He is a bit dusty, because he has not moved for ten years. He costs {gold} gold. If he wins today, you get {prize} gold. Do you buy him? | Sold! I must go! Do not ask me where! | Nobody wants him. Look at his little face. | g-15%g(40:60:100:150:200) h0
This is Rocket, Your Majesty! He turned round twice today, and both times it was the wrong way. So he costs only {gold} gold. If he wins, you get {prize} gold! Do you buy him? | He is off! No, that is the cook. | Nobody believes in him. Only his mother. | g-5%g(15:25:40:60:80) h0
This is Comet, Your Majesty. Please do not look under his shell! He costs {gold} gold and nearly always wins. Then you get {prize} gold. But if the judge looks... Do you buy him? | Shh! Did you hear wheels? I heard no wheels. | Then I go out at the back. Very quietly. | g-15%g(40:60:100:150:200) h0
Tonight all my snails race through your hall, Your Majesty! I pay you {gold} gold for it. But the whole town will slip on the slime for days. May they? | They start here and finish at your crown. | Then they race at the baker's. He does not know yet. | g30%t(50:90:140:200:260) h-5
# osmund-threeroof | Osmund Threeroof | village |  | funny | 14 | now
Our village Nook has only three houses, Your Majesty. Let us be one country! We need {gold} gold for a flag. Everybody will cheer. Yes? | Now we are one country! I must tell the hen. | The hen said you would say no. She is never wrong. | g-8:8:10:12:12%g(20:30:80:150:220) h6
We are one country now, Your Majesty! May we have {gold} gold for a big feast for everybody? The hen will dance, too. | All of Nook will come. We need four chairs. | What a pity. The hen has already signed with her foot. | g-8:8:10:12:12%g(20:30:80:150:220) h6
Our village Nook has three houses, but we want to be the capital, Your Majesty! The sign costs {gold} gold and {wood} wood. People will laugh. Yes? | The sign is BIGGER than the village. We are so proud! | The hen is very sad. Today she lays no egg. | g-8:8:10:12:12%g(20:30:80:150:220) w-15 h6
The border between your town and our village Nook is a stick. For {gold} gold we take it away and have a party. Yes, Your Majesty? | The stick is gone! I can see your castle from here! | Then the stick stays. Please step over it. | g-8:8:10:12:12%g(20:30:80:150:220) h6
Our village Nook has a big forest, but no bread, Your Majesty. Give us {bread} bread, and you get {wood} wood for it. Yes? | We eat, and you build. That is what friends do! | Then we ask somebody else. We still like you. | b-8:12:20:25:35 w16:24:40:55:70 h0
# old-nemo | Old Nemo | village |  | villager | 9 | now
The fish jump into my boat by themselves, Your Majesty! They are as good as {bread} bread. Will you buy a barrel of fish for {gold} gold? | Still fresh! That one winked at you. | Back into the sea, my friends! | g-15:20:25 b18:25:35 h0
Today a fish brought its whole family, even the uncle, Your Majesty! They are as good as {bread} bread. Will you buy them all for {gold} gold? | The uncle talks a lot. Eat him first. | I will tell them that the king is shy. | g-15:20:25 b18:25:35 h0
My boat is so full of fish that I have to swim, Your Majesty! Give me {wood} wood for a bigger boat, and you get fish for {bread} bread. Yes? | The first fish are already on your table! | Then I keep swimming. The water is nice. | w-10:20:40:60:80 b5%s(15:25:45:73:100) h0
The sea brought {wood} wood to the beach, Your Majesty! For {gold} gold I bring it to you in my boat. Do you want it? | It is still wet. Put it in the sun first. | Then I make a fire with it and fry my fish. | g-15:20:25 w12 h0
A whale is lying on the beach, Your Majesty! It is as good as {bread} bread. But the children have given it a name already. Do we eat it? | I will not tell you the name. It is better so. | Everybody push! Look, it waves with its tail. | b50%s(40:90:180:300:400) h-6
I know where the biggest fish of all sleeps, Your Majesty! It is as good as {prize} bread. But when it wakes up, it eats some of my helpers. Shall we go? |  | Then we let it sleep. It snores, by the way. | h0
There was a gold ring in a fish today, Your Majesty! It is worth {gold} gold. But the miller's wife has been looking for it for a year. Do you keep it? | I will tell her to go on looking. | She is crying for joy! It smells a bit of fish. | g25%t(40:70:110:160:210) h-4
# mawrice | Mawrice | special |  | trade | 14 | evening
I am hungry, Your Majesty! I eat wood, because it is so crunchy. Give me {wood} pieces! No wood? Then I eat your people. They only crack. Do I get it? | Hmm! Oak. A bit of bark, but very good. | Then I open your town gate. Like a tin of fish. | w-20%w(10:25:90:150:220)! h0
I am on a diet today, Your Majesty: only wood. I need {wood} pieces. If I do not get them, I stop my diet. Will you give them to me? | Thank you! I can feel how slim I am getting. | Good. I hate this diet anyway. | w-20%w(10:25:90:150:220)! h0
# ragnar-lothbrok | Ragnar Lothbrok | special |  | trade | settings | now
I came to rob your village, king, but my back hurts. Give me {gold} gold and I go home. If not, I attack and people die. Deal? | Good! I only burn one old broom. Then I go home. | Then I attack your village. Not everybody will survive. | g-50%p(20) h0 / p-10%p h-5:10
I was bored at sea, king. Give me {gold} gold, or I attack your village and kill people. Do you pay? | Of all the kings I rob, you are the nicest! | Then I go to your village with my axe. People will die. | g-50%p(20) h0 / p-10%p h-5:10
My ship needs a new dragon's head, king, and a big one! Give me {wood} wood for it, or I attack and people die. Do I get it? | You are a good man. The dragon will look like you. | Then I come with the old head and my axe. People will die. | w-10%w(50:50:100:160:220) h0 / p-10%p h-5:10
My mother says I must rob more, king. Give me {gold} gold, and she is proud of me. If not, I attack and people die. Do you pay? | Thank you! I will tell her that you cried a lot. | Then my mother is sad. So I attack, and people will die. | g-50%p(20) h0 / p-10%p h-5:10
# attila-the-hungry | Attila the Hungry | special |  | trade | settings | now
I am hungry, king. Give me {gold} gold for lunch, or I attack you, and people die. Do you pay? | Good! I eat in the saddle. My horse gets the salad. | Then I do not get lunch. And you do not get peace. | g-33.333%p(10) h0 / p-10%p h-5:10
My horse has eaten all the grass, king, and I am angry. Give me {gold} gold, or I shoot at your people. Do you pay? | My horse says thank you. He does not do that often. | Then I shoot my arrows. Some of your people will die. | g-33.333%p(10) h0 / p-10%p h-5:10
My grandfather took half of the world, king. I only want {gold} gold. If I get it, nobody dies. Do you pay? | You are a clever king. Nobody gets hurt today. | Then I attack, like my grandfather. People will die. | g-33.333%p(10) h0 / p-10%p h-5:10
I wanted to rest, king, but my horse wants to go on. Give me {gold} gold, and we ride around your village. If not, we ride through it and people die. Do you pay? | Good. The horse finds your hills pretty. | Then we ride through it with our arrows. People will die. | g-33.333%p(10) h0 / p-10%p h-5:10
My arrows are sharp, king, and my horse is hungry. Give me {gold} gold, and we leave your village alone. If not, we attack and people die. Do you pay? | Good! We go home. Sorry, my horse left something on the floor. | Then I ride into your village and shoot. People will die. | g-33.333%p(10) h0 / p-10%p h-5:10
# monky | Monky | village |  | villager | 11 | now
There is a big fight behind the bakery, Your Majesty! For {gold} gold I stop it with my stick. Then it is quiet for days. Shall I? | It is over. They are all sitting down now. | Then they keep fighting. People will get hurt. | g-15%g(40:60:90:120:150) h8 / h-2
Twelve men are fighting over one bucket, Your Majesty! For {gold} gold I stop them with my stick. Then it is quiet for days. Shall I? | Done. The bucket has said sorry. | All right. They will stop when they are tired. | g-15%g(40:60:90:120:150) h8 / h-2
I hear shouting in the east, Your Majesty! For {gold} gold my stick and I make it quiet for days. Shall we go? | It is quiet again! And nobody was hurt. | My stick is sad now. It wanted to help. | g-15%g(40:60:90:120:150) h8 / h-2
# al-liance | Al Liance | court | court | trade | 12 | now
I have a friend in every country, Your Majesty. Nobody knows why! For 120 gold and 50 wood I build them a guest house. Now and then one comes with a present. Yes? | Great! My bag is already packed. It always is. | Then I will be friends with your neighbours. | g-120 w-50 h0
My friends in other countries miss you, Your Majesty! Shall I call them again? For 120 gold and 50 wood they get a new guest house. Now and then one comes with a present. Yes? | Thank you! I shake both hands at once. That is faster. | My friends will be sad. I will tell them slowly. | g-120 w-50 h0
They still ask about you in nine countries, Your Majesty! Shall we start again? It costs 120 gold and 50 wood. Then now and then one of them comes with a present. Yes? | I will say that you are tall. | Then I only say that there is a king here. | g-120 w-50 h0
# sir-rave-of-the-crab | Sir Rave of the Crab | animals |  | funny | 10 | evening
Clack! (This crab loves parties and wants to give one for the whole town. It costs {gold} gold and {wood} wood. Do we dance?) | CLACK! (He is already dancing. Sideways.) | Clack. (His fans are very sad.) | g-20%g(50:80:120:160:200) w-10%w(25) h12 / h-5:5:10:15:15 | The whole town danced until morning. Everybody walks sideways now.
Clack clack! (This crab gives the best parties. The last one is still going on! For {gold} gold and {wood} wood the whole town can dance. Shall he start?) | Clack! (Everybody is invited. The hens, too.) | Clack. (His fans are very sad.) | g-20%g(50:80:120:160:200) w-10%w(25) h12 / h-5:5:10:15:15 | Even the hens danced. One of them was really good.
Clack! (This crab wants to give a very loud party for the whole town. It costs {gold} gold and {wood} wood. A few windows may break! Shall he start?) | CLACK CLACK! (The first window is broken. What a party!) | Clack. (His fans are very sad.) | g-20%g(50:80:120:160:200) w-10%w(25) h12 / h-5:5:10:15:15 | The party was heard on the other side of the hills. They asked for more.
Clack! (This crab has no gold for music today. From {wood} wood he builds drums, and everybody may drum until morning. Shall he?) | Clack, clack, clackclack! (He is trying the first one.) | Clack. (He drums on his own shell. It hurts.) | w-20%w(30:50:80:120:160) h6 | Everybody drummed until morning. Nobody had the same beat.
CLACK! (This crab wants the biggest party in the world! It costs {gold} gold, and the guests eat {bread} bread. Nobody will ever forget it. Do you want it?) | CLACK CLACK CLACK! (He stands on a table. Now on two.) | Clack. (He folds up a very long guest list.) | g-30%g(100:160:240:320:400) b-30%s(15:35:75:130:180) h20 / h-5:5:10:15:15 | They danced on the roofs, too. The roofs are a little lower now.
Clack clack! (People from other towns pay to dance with this crab. You get {gold} gold, but your own people will not sleep at all. May they come?) | Clack! (He sells tickets. He has hands for it.) | Clack. (He sends them home. They walk sideways already.) | g30%t(50:90:140:200:260) h-5 | Strangers danced all night. The baker fell asleep in his dough.
# kingsley-knockoff | Kingsley Knockoff | special |  | trade | 9 | evening
I look just like you, Your Majesty! For {gold} gold I talk to the town for you, and you can rest. But I ALWAYS say what I think of people! They pay, or they throw eggs. Shall I? | Very good! Now I am the king. Only for today. | Then I am only a man with a crown. Again. | g-5%g(10:20:30:40:50) h0
I look just like you, Your Majesty. For {gold} gold I talk to the town, and all think it is you. I will tell them that their hats are ugly! They pay, or they throw eggs. Shall I? | I will be very honest. They will think it was you! | Then I take my crown and go home. | g-5%g(10:20:30:40:50) h0
I look just like you, Your Majesty. For {gold} gold I give a speech, and everybody thinks it is you. I will talk about their funny faces! They pay, or they throw eggs. May I? | I did not write it down. I just say what I think! | The other king is sad now. | g-5%g(10:20:30:40:50) h0
# doctor-downside | Doctor Downside | special |  | trade | 10 | now
With my machine even hats and chairs float, Your Majesty! It costs 150 gold and 30 wood, and a few coins every evening. Shall I switch it on? | Now hold on tight! But not to me. | Then stay down there. Or up there. I never know! | g-150 w-30 h0
Shall we let your chair float again, Your Majesty? My machine is ready! Maybe people pay to see it. It costs 150 gold and 30 wood, and a few coins every evening. Yes? | It works! But I do not know what it is good for. | What a pity! Your chair wanted to fly. | g-150 w-30 h0
I built my machine again, Your Majesty, and now whole houses float! It costs 150 gold and 30 wood, and a few coins every evening. Shall we switch it on once more? | Please do not look for the switch. There is none. | I would shake my head. But then I start to spin. | g-150 w-30 h0
# madame-dusa | Madame Dusa | special |  | trade | 14 | evening
People I look at turn into gold for ever, Your Majesty. Give me {people} of your people, and tonight you get the gold. Do you agree? | This way, please. Smile! You will stay like that for ever. | As you like. Then they all stay soft and warm. | p-5:5:15 h-2
People I look at turn into gold for ever, Your Majesty. Give me {people} of your people, and tonight the gold is yours. May I? | Look at me, everybody. Not at the snakes. They are shy. | Then I look at a turnip. The turnip does not mind. | p-10:10:30 h-2
People I look at turn into gold, Your Majesty. It does not hurt, but *they never talk again*. Give me {people} people, and you get the gold tonight. Shall I? | The tall ones at the back, please. And nobody sneezes. | Then I close my eyes and go. Is there a step? Ow. | p-15:15:45 h-2
My doctor says my eyes are fine: they still turn people into gold, Your Majesty. Give me {people} people, and tonight the gold is yours. Do you agree? | My eye doctor is gold now, too. He was very happy. | What a pity! And my eyes are so good today. | p-25:25:75 h-2
People I look at turn into gold for ever, Your Majesty. Give me {people} at once, that is better for my neck! You get the gold tonight. Do you agree? | So many! I will stand on a hill to see them all. | Then my snakes and I go home. | p-40:40:120 h-2
`;

// Whoever offers a deal asks for the same again after a no. He says it in other words then, one line for each no in turn, and after the
// last one he begins with his usual words: "words | thanks | sorry". The price and what he brings stay those of the visit, so here
// they stand in the same numbers. The words fit whether the king has had this deal before or not.
const WORDS_AFTER_NO_TEXT = `
# telon-pusk
You said no, so I asked my thinking boxes, Your Majesty. They say: today it is a yes! They hum, and people hate it. I need 40 wood, but I pay 100 gold now, and more every evening. | They were right. That worries me a little. | The boxes did not expect that. Now they do not talk to me.
I asked on the moon, Your Majesty. Nobody there has any power! So I build my loud data center here. I need 40 wood, but I pay 100 gold now, and more every evening. Yes? | Good. Nobody would have come to visit me there. | Then I ask on the sun. They must have some power.
# zark-muckerberg
I told everybody about your no, Your Majesty. Nobody liked it! My network costs 50 gold and 40 wood. Some people will be jealous and sad, but I pay you every evening. Yes? | Great. Now I tell everybody about your yes. | I write that down. I write everything down.
I know what you had for breakfast, Your Majesty. With my network everybody knows it! It costs 50 gold and 40 wood. It makes people sad, but I pay you every evening. Yes? | Great. It was porridge, by the way. | Then only I know it. Until tomorrow.
# sven-sweatson
Since your no my grandmother warms her feet in the bread oven, Your Majesty! A sauna needs a lot of power, 100 gold and 40 wood. But then I pay you every evening. Yes? | Grandmother, you can come out! Leave the bread in there. | Then I bring her a cushion. And some butter.
After your no I ran round your castle twenty times to sweat, Your Majesty. Not the same! A sauna needs a lot of power, 100 gold and 40 wood. But then I pay you every evening. Yes? | Good! Then I can stop running. | Then I run on. Please keep the gate open for me.
# baron-bubbles
Yesterday a horse fainted next to me, Your Majesty. The smell! A warm bath needs a lot of power, 150 gold and 60 wood. Then it brings a few coins every evening, and joy. Yes? | The horse may go in first. I owe it that. | Then please tell the horses to hold their breath.
This is my duck, Your Majesty. She has never seen water! A warm bath needs a lot of power, 150 gold and 60 wood. Then it brings a few coins every evening, and joy. Yes? | She says thank you. Or bread. It is the same word. | Tell HER, not me. Look into her eyes.
# cole-digwell
I dug a little with a spoon, Your Majesty. Gold! Or a tooth. A mine costs 150 gold and 60 wood, and a little wood every evening. It brings gold, but it can fall in. Shall we dig? | Good! It was a tooth, by the way. | Then I look for whoever has lost the tooth.
My men sleep in their helmets already, Your Majesty! A mine costs 150 gold and 60 wood, and a little wood every evening. It brings gold, but it can fall in. Shall we dig? | They throw their helmets into the air! Ow. | Then we cook soup in the helmets.
# shady-sid
Psst! You said no. I said that I did not hear it. A secret market at night, for 50 gold and 20 wood! The people will not like it, but you get gold every evening. Deal? | THAT I heard. My ears are very good. | What? I hear so badly on this side.
Psst! I have learned a new word: please. A secret market at night, for 50 gold and 20 wood, PLEASE. The people will not like it, but you get gold every evening. Deal? | There is another word. Thank... thank... I forget it. | Then I give the word back. I used it only once.
# adam-wondra
I have practised on your castle wall, Your Majesty. The guards clapped! A bar with a real climbing wall costs 150 gold and 50 wood, and then I pay you every evening. Yes? | Good! By the way, your flag is in my bag. | Then I climb up again. My shoes are still there.
That man up in your tree is my best customer, Your Majesty. He has no wall! A bar with a climbing wall costs 150 gold and 50 wood, and then I pay you every evening. Yes? | You can come down, Tim! Tim? He likes it there. | Then I throw him a sandwich. He must eat.
# barnaby-bugg
FIVE THOUSAND beetles now, Your Majesty, and three sleep in my bed! A museum costs 80 gold and 30 wood. People will love it, but you pay for the beetles' food every evening. Yes? | Tonight I sleep alone. That will feel strange. | Then I sleep on the floor. No. That is full, too.
My best beetle, Horst, painted this, Your Majesty. A museum! Or a spot. It costs 80 gold and 30 wood. People will love it, but you pay for the beetles' food every evening. Yes? | Horst wants the picture back. It is the first one in the museum. | He lies on his back now. He always does that when he is sad.
# doctor-downside
After your no I tried my machine at home, Your Majesty. I am talking from the ceiling! It costs 150 gold and 30 wood, and a few coins every evening. Shall I switch it on here? | At last I am not alone up here! | Could somebody please pass me my tea?
My cat floats now, Your Majesty. She is not happy about it. My machine costs 150 gold and 30 wood, and a few coins every evening. Shall I switch it on in your hall? | Now she has company: a table and two guards. | Then please do not open the window. The cat is outside.
# al-liance
One of my friends is on the way already, Your Majesty. Tonight he sleeps beside a cow! A guest house costs 120 gold and 50 wood. Now and then a friend comes with a present. Yes? | Great! I hope that he does not bring the cow. | Then I write to him that the cow is the guest house.
Nine friends have written to me, Your Majesty, and all nine ask: where do we sleep? A guest house costs 120 gold and 50 wood. Now and then one of them comes with a present. Yes? | Great! I write nine times yes. My hand hurts already. | Then I write that your grass is very soft.
`;

// The records of Granny Turbo: {title} in her words, one for each visit.
const GRANNY = 'granny-purl';
const GRANNY_RECORDS = [
  'I eat fifty pancakes on one leg',
  'I ride a bike backwards to the well and home',
  'I knit a scarf for a horse in one minute',
  'I balance twelve hens on a ladder',
  'I slide down the tower in a washtub',
  'I shout the longest without taking a breath',
  'I throw two hundred eggs up and catch them all. Nearly',
  'I race the ducks in a pumpkin boat',
  'I shave Grumbold with my eyes closed',
  'they shoot me out of a cannon into the hay',
  'I dance with a bear all night',
  'I race the postman on stilts',
  'I wear forty hats at once, in the wind',
  'I dig out the moat with a teaspoon',
  'I push half the village in one wheelbarrow',
  'I sit on an anthill the longest',
  'I eat ten slices of cake under water, without hands',
  'I jump over three carts in a rocking chair',
  'I snore the loudest, while I am awake',
  'I am ninety, and I do a somersault from your big lamp',
];

// Who is not ready yet. They do not come to the king, and the page of the characters says that they will.
const COMING_SOON = new Set(['professor-oops']);

// Whoever leaves something to luck. It is seen in the evening, or isAtOnce: then the guest says it instead of his thanks.
// "share" is how often it goes well, and the amounts are written like those of a visit, see amounts.js.
// A list instead of one luck: each visit has its own, and null where there is none.
// onDays: no luck at all, but a quest that only goes well on 'even' or on 'odd' days of the kingdom
// returnsStake: what stands in "good" is the pure win, and the gold that he took comes back with it
// keepsThanks: at once, but when it goes well he says his usual thanks; isLast: nobody comes again after he was lucky
// isDeadly: when it goes badly, he is dead, and later his brother comes, see BROTHERS; outcomes: what can happen, all equally likely
const DRAGON_GOLD = 'g15%t(40:60:90:135:180)';
const SNAIL_WIN = 'g25%g(60:100:160:240:320)';
const timesInTurn = (count, luck) => Array(count).fill(luck); // the same on his first visits
const LUCK = {
  'granny-purl': {
    share: 0.1, isLast: true,
    good: { change: 'g50%t(400:400:400:450:500)', lines: ['WORLD RECORD! The prize is yours, dear. Now I rest!'] },
    bad: { change: '-', lines: ['So close, dear! I came fourth. Only three get a prize.', 'I had to sneeze, dear, and then it was all over.'] },
  },
  'scarlet-the-pirate': {
    share: 0.1, isLast: true,
    good: { change: 'g100%t(250:400:600:800:1000)', lines: ['I found THE TREASURE! It was in the hole! Half of it is yours!'] },
    bad: { change: '-', lines: ['No treasure. But I found my old boot!', 'I dug all day, and here is the treasure! No, wait. It is a boot.'] },
  },
  'griselda-the-witch': {
    share: 0.1,
    good: { change: 'g150%t(300:600:1000:1750:2500)', lines: ['IT WORKED, BRO! I am surprised, too!'] },
    bad: { change: '-', lines: ['Sorry, bro. Your gold is gone. But we are friends now!', 'Bro, your gold is not gone. I just cannot find it.'] },
  },
  'sir-evenfall': {
    onDays: 'even', returnsStake: true, isDeadly: true,
    good: { change: DRAGON_GOLD, lines: ['The dragon is dead, Your Majesty! I counted the gold in twos.', 'I won! Here is all its gold. I always win on even days.'] },
    bad: { change: '-', lines: ['The dragon won, and the knight is dead. He only wins on even days.', 'Only his helmet and his bones are left, and your gold is gone.'] },
  },
  'sir-oddbright': {
    onDays: 'odd', returnsStake: true, isDeadly: true,
    good: { change: DRAGON_GOLD, lines: ['I WON! The dragon is dead, and all the gold is yours! Hurrah!', 'I won! I always win on odd days!'] },
    bad: { change: '-', lines: ['The dragon won and ate the knight. He only wins on odd days.', 'The dragon ate the knight. Only his helmet and his bones are left.'] },
  },
  // The old knight is not worth much, but now and then he really ends the unrest.
  'sir-osbert-rustwick': timesInTurn(6, {
    share: 0.35, isAtOnce: true,
    good: { change: 'h12', lines: ['(He squeaks out of the window.) They think an army is coming! They go home!', '(He squeaks out of the window.) They laugh! They forgot why they shouted!'] },
    bad: { change: '-', lines: ['(He squeaks out of the window.) They did not hear me. They shout too loudly.', '(He squeaks out of the window.) Now they shout at me: oil your knees!'] },
  }), // on his other visits he does something else
  'timber-tom': [
    null, null, null, // he sells his wood
    {
      share: 0.6, isAtOnce: true,
      good: { change: 'w40:80:80:100:125', lines: ['TIMBER! It fell exactly where I wanted. I opened my eyes again.'] },
      bad: { change: 'b-25%b', lines: ['TIMBER! Oh. Your storeroom is much flatter now.'] },
    },
  ],
  'doctor-pricey': [
    null, null,
    {
      share: 0.6, isAtOnce: true,
      good: { change: 'h11', lines: ['Nobody is ill any more! One man is even two heads taller.'] },
      bad: { change: 'h-6', lines: ['They are all green. But it is a very healthy green.'] },
    },
  ],
  'glitchy-glenn': [
    null, null, null,
    {
      share: 0.6, isAtOnce: true,
      good: { change: 'b24%s(15:36:75:129:180)', lines: ['A-A-ACHOO! Look, every loaf is here th-three times!'] },
      bad: { change: '-', lines: ['A-A-ACHOO! All sh-shoes. And only left ones.'] },
    },
  ],
  'linus-hum': [
    null, null, null,
    {
      share: 0.6, isAtOnce: true,
      good: { change: 'b20%s(40:80:140:180:220)', lines: ['(He is back already.) They were at the wrong house! And they brought a lot of honey.'] },
      bad: { change: 'h-3', lines: ['(He is back already. His nose is as big as a pumpkin.) They do not want to come home.'] },
    },
  ],
  'old-nemo': [
    null, null, null, null, null,
    {
      share: 0.6, isAtOnce: true,
      good: { change: 'b40%s(30:70:140:230:320)', lines: ['(He is back already.) We have it! It is still asleep. Please be quiet in the kitchen.'] },
      bad: { change: 'p-2%p(1)', lines: ['(He is back already, in a smaller boat.) It woke up. It was not in a good mood.'] },
    },
  ],
  chestnut: [
    null, null, null, null, null,
    {
      share: 0.45, isAtOnce: true, returnsStake: true,
      good: { change: 'g12%g(30:60:90:135:180..400)', lines: ['(She is back already, with flowers around her neck. She has eaten half of them.)'] },
      bad: { change: '-', lines: ['(She is back already. She stopped for an apple. The others did not.)'] },
    },
  ],
  'sir-cedric-clatterby': [
    null, null, null, null, null, null, null,
    {
      share: 0.6, isAtOnce: true,
      good: { change: 'h9', lines: ['(He is back already.) He is asleep now. They carry me through the town!'] },
      bad: { change: 'h-6', lines: ['(He is back already, without his helmet.) He has very large hands.'] },
    },
  ],
  'sir-pip-of-the-pot': {
    share: 0.4, isAtOnce: true,
    good: { change: 'g10%t(25:50:80:115:150)', lines: ['(He is back already.) I found a treasure under our stove! Here is your half!', '(He is back already.) The dragon gave up! Here is its gold. And a mouse.'] },
    bad: { change: '-', lines: ['(He is back already.) I fought a bush, and I won! But it had no gold.', '(He is back already.) No treasure today. Mother says I must eat my soup.'] },
  },
  // Real races, and a dusty snail that never starts. Whoever listens to her can know how good a snail is. The last time she only rents the hall.
  'nanette-slick': [
    { share: 0.5, returnsStake: true, good: { change: SNAIL_WIN, lines: ['Thunder won! He did not even notice.'] }, bad: { change: '-', lines: ['Thunder went the wrong way. Very fast, for a snail.'] } },
    { share: 0.5, returnsStake: true, good: { change: SNAIL_WIN, lines: ['Lightning won! He is still tired.'] }, bad: { change: '-', lines: ['Lightning stopped for a salad.'] } },
    { share: 0, returnsStake: true, good: { change: SNAIL_WIN, lines: [] }, bad: { change: '-', lines: ['The Emperor never started. I think it is only a shell.'] } },
    { share: 0.2, returnsStake: true, good: { change: 'g20%g(70:110:180:270:360)', lines: ['Rocket won! He ran backwards, and nobody saw it.'] }, bad: { change: '-', lines: ['Rocket turned round again. He is home already.'] } },
    { share: 0.75, returnsStake: true, good: { change: 'g12%g(30:50:80:120:160)', lines: ['Comet won! He is still rolling.'] }, bad: { change: 'h-6', lines: ['The judge found wheels under Comet. Everybody is angry with you.'] } },
    null, // nobody bets on the race in the hall
  ],
  // He says what he thinks in the name of the king, and the people pay for it or throw something.
  'kingsley-knockoff': {
    outcomes: [
      { change: 'h-8', lines: ['I said their hats are ugly. They think it was you! They threw tomatoes.', 'I called the baker a potato. I meant it nicely. He threw an egg at me.'] },
      { change: 'g15%t(25:60:90:145:200)', lines: ['They loved my speech! They even paid me. Here is the gold.'] },
    ],
  },
  'midnight-mittens': {
    share: 0.5, isAtOnce: true,
    good: { change: 'g10~20:10~20:5~10:5~10:5~10%t(25:30:40:50:60)', lines: ['(He is back already. He puts a purse of gold on your knee. It is a little wet.)'] },
    bad: { change: 'h-5', lines: ['(He is back already, without gold. The whole town is running after him.)', '(They caught him in a bed. It was not his bed. Everybody is angry.)'] },
  },
  fungilina: {
    share: 0.5, isAtOnce: true, keepsThanks: true,
    good: { change: 'h6', lines: [] },
    bad: { change: 'h-4', lines: ['Oh. That was the wrong one. Now everybody has a tummy ache.', 'Oops, dear. I clean my floor with this one.'] },
  },
  'goldie-the-wish-fish': [
    null, // she needs a new bucket
    { share: 0.5, good: { change: 'g20%g(100..500)', lines: ['Blub! For once I heard it right. Here is your gold.'] }, bad: { change: 'b-30%b', lines: ['Blub! I thought you said geese. They eat a lot.'] } },
    { share: 1 / 3, good: { change: 'g30%t(50:80:120:160:200)', lines: ['Blub! It WAS a treasure! I had forgotten how pretty it is.'] }, bad: { change: 'h3', lines: ['Blub! It was a boot. But the whole town is laughing about it.'] } },
  ],
};

// Sir Osbert squeaks at the angry people. In a calm town nobody shouts, so he makes music there: the same price and the same luck, but
// other words. "visits" has [words, sorry], and he says them in turn.
const CALM_TOWN = {
  from: 40, // happiness
  'sir-osbert-rustwick': {
    visits: [
      ['My old knees can make music, Your Majesty! For {gold} gold I play a song out of your window. People will laugh or cover their ears. Shall I?', 'Then I sit. That squeaks, too.'],
      ['I have learned a new song, Your Majesty. My left knee sings high, my right knee low. It costs {gold} gold. May I play it out of your window?', 'But I put on my best cloak for this!'],
      ['A mouse lives in my left knee, so now we are two musicians, Your Majesty! For {gold} gold we play out of your window. Shall we?', 'The mouse is sad. My knee, too.'],
    ],
    good: ['(He plays with his knee out of the window.) They laugh and dance! One of them wants more!'],
    bad: ['(He plays with his knee out of the window.) They cover their ears. Even the dog does.'],
  },
};

// Long missions: with a yes they run until the king ends them, see missions.js. "everyEvening" is what an evening on the first level brings.
// mostGold: the gold is another amount on every evening, from the one in "everyEvening" up to this one. isOpen: it never ends by
// itself; only an invention does.
const OPEN_END = 999; // evenings
const MISSIONS = {
  'telon-pusk': { title: 'Data center', evenings: OPEN_END, isOpen: true, everyEvening: { gold: 25, happiness: -3 } },
  'shady-sid': { title: 'Night market', evenings: OPEN_END, isOpen: true, everyEvening: { gold: 20, happiness: -3 } },
  'professor-oops': { title: 'An invention', evenings: 10, isInvention: true },
  'adam-wondra': { title: 'Boulder bar', evenings: OPEN_END, isOpen: true, everyEvening: { gold: 10, happiness: 1 }, mostGold: 15 },
  'barnaby-bugg': { title: 'Beetle museum', evenings: OPEN_END, isOpen: true, everyEvening: { gold: -3, happiness: 4 } },
  'cole-digwell': { title: 'Gold mine', evenings: OPEN_END, isOpen: true, everyEvening: { gold: 20, wood: -5 } }, // it can fall in, see mine.js
  'zark-muckerberg': { title: 'Fakebook and Instaglum', evenings: OPEN_END, isOpen: true, everyEvening: { gold: 25, happiness: -5 } },
  'sven-sweatson': { title: 'Sauna', evenings: OPEN_END, isOpen: true, everyEvening: { gold: 10, happiness: 2 } },
  'baron-bubbles': { title: 'Town bath', evenings: OPEN_END, isOpen: true, everyEvening: { gold: 5, happiness: 5 } },
  'al-liance': { title: 'Friends everywhere', evenings: OPEN_END, isOpen: true, everyEvening: {} }, // he only brings people, see envoys.js
  'doctor-downside': { title: 'Floating machine', evenings: OPEN_END, isOpen: true, everyEvening: { gold: -15 } },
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
    'We used {wood} wood in the mine again today.',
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
// each visit, and so have "changes" and "titles" when they are not always the same. Where the line is null, nothing happens.
const OLD_DEBT = 'g30:30:15:12:10%t(25:45:70:90:110)';
const RENT_OF_GLENN = 'g20%t(60:100:150:200:250) p-3%p(3) h-8';
const EVENING_EVENTS = {
  'glitchy-glenn': {
    title: 'A house for Glenn', changes: [RENT_OF_GLENN, RENT_OF_GLENN, 'g40%t(120:200:300:400:500) p-6%p(4) h-12'],
    lines: [
      'I moved in! Here is the r-rent. Everybody is screaming. That is n-normal.',
      'My neighbours saw my new half and ran away. Without shoes! Here is the r-rent.',
      'Here is the r-rent, from both of us. The neighbours ran away. T-twice.',
    ],
  },
  // The people have gone with the yes. All of them together bring more from visit to visit, but each of them less: 8 gold at first
  // and 5 at last, because the town grows.
  // From 1000 people on she takes three times as many and pays twice as much.
  'madame-dusa': {
    title: 'People of gold', changes: ['g40:40:80', 'g75:75:150', 'g100:100:200', 'g150:150:300', 'g215:215:430'],
    lines: [
      'Every one of them is gold! The last one was just scratching his head.',
      'Such a long row, and all of them gold! One still wanted to ask something.',
      'Gold from head to toe! One of them had an itch. Now he has it for ever.',
      'All of them are gold! One was still thinking about it. He still is.',
      'What a crowd, and all gold! One raised his hand to ask when it starts.',
    ],
  },
  // One paper from his dusty pile at a time. Whoever reads the half of the sentence knows what it does.
  'chancellor-quillby': {
    title: 'A paper from the bottom', titles: ['An old debt'], changes: [OLD_DEBT, OLD_DEBT, 'h-6', 'h-6', 'h10'],
    lines: [
      'An old debt has come back.',
      'The owners of the ducks have paid.',
      'It is Tuesday. Everybody fell over something.',
      'Everybody is hungry. Soup is slow with a fork.',
      'Lord Redtape sat in the lake all day, with his hat on. Everybody waved at him.',
    ],
  },
  // What he only shows is funny, and what the people get of it is too much.
  'a-quiet-stranger': {
    title: 'A present from Diogenes', change: 'h-5',
    lines: [
      null, 'Everybody ate the soup of Diogenes. Now everybody is behind a bush.',
      null, 'The cheese is gone. The smell has stayed.',
      null, 'The frog has been everywhere. Now everybody is scratching.',
    ],
  },
};
// The same, but in the evening after a no.
const EVENINGS_AFTER_NO = {
  mawrice: {
    title: 'Lunch for Mawrice', change: 'p-10%p',
    lines: ['Mawrice had his lunch. Many people are missing.', 'Mawrice stopped his diet. Many people are missing.'],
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
const SELLERS = {
  // one gold for two pieces
  'timber-tom': { good: 'wood', price: 0.5, most: 200, inLargeTown: { above: 999, most: 60 }, asks: ['How many logs? The forest is big.', null, 'How many? The forest is listening.'] },
  'lumber-jill': { good: 'wood', price: 0.5, most: 400, inLargeTown: { above: 999, most: 200 }, asks: Array(5).fill('How many pieces? I counted them all.') },
};

// What somebody carries, one name for each visit, when it is not always the same: Big Gourdon has only one harvest at a time.
// The look with such a thing is TODAYS_LOOKS["<guest id> <name>"]; without a name it is the usual look.
const CARRIES = {
  'odo-bigpumpkin': ['', 'carrot', 'cabbage', 'small-carrot', '', 'carrot', 'small-cabbage', 'melon', '', 'small-pumpkin'],
};

// Whoever gets nothing attacks, and people die, see realm-rules.js.
const ATTACKERS = ['grumbold', 'ragnar-lothbrok', 'attila-the-hungry'];
const isAttacker = ({ id }) => ATTACKERS.includes(id);

// He comes when the people are unhappy, before all the others. In good times he only comes now and then. After his work the angry
// villagers stay at home for some days.
const PEACEMAKER = { guest: 'monky', calmEvenings: 5 };

// With less wood than this he does not even come.
const LEAST_WOOD_FOR = { mawrice: 10 };

// Whoever brings an illness: in the evening so large a part of the people dies.
const ILLNESS = {
  'coughing-carl': { share: 0.1, lines: ['I shook many hands. Now many people are dead. I am so sorry.', 'I drank from the well. Then the others did. Now many are dead.'] },
};

// Whose yes changes the whole picture for a while, see magic-view.js.
const MAGIC_OF_GUESTS = { fungilina: 'funky', 'doc-tremor': 'quake' };

// What somebody adds after his thanks, one for each visit: Brother Gabriel a verse.
const WISDOM_OF_GUESTS = {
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

// The queen. Her five wishes are a quest: each one costs twice as much as the one before it, and one no begins it all again. Whoever
// has too little gold has not said no: she asks for the same once more. With the yes to the last wish she stays, and "everyEvening"
// comes at the end of every day.
// HOW OFTEN SHE COMES is only written here, in days: "first" is the wait for the first wish, in a new kingdom
// and after a no, and "next" that from one wish to the next.
// WHAT SHE WANTS is only written here, too, in gold for each wish. A village has at most "villageUpTo" people.
const WEDDING = {
  guest: 'florian-holdstill', visit: 4,
  days: { first: 13, next: 7 },
  rose: 3, // with the rose garden she brings a rose, see trophies/gifts.js
  everyEvening: { happiness: 1 },
  line: 'The king is married! Everybody threw rice. The hens stayed until late.',
};

// Dead is dead. The brother of a knight comes when the family has mourned, with the same look and the same name. This is what he
// says until the first yes, then he has the visits of the dead one.
const MOURNING_EVENINGS = 14; // so he comes about 15 days later
const BROTHERS = {
  'sir-evenfall': [
    'A dragon ate my brother, Your Majesty. Now I take his place. Give me {gold} gold, and I fight the same dragon tonight. If I win, you get {prize} gold. Shall I go?',
    'I look like my brother. The dragon will think it is dreaming.', 'Then I go home and tell the other brothers.', 'g-10%g(25:40:60:90:120) h0',
  ],
  'sir-oddbright': [
    'A dragon ate my brother. Now I take his place! Give me {gold} gold, Your Majesty, and I fight the same dragon tonight. If I win, you get {prize} gold. May I go?',
    'Same song, same horse, other brother! Hurrah!', 'Then I go home. We are seven brothers. It is loud there.', 'g-10%g(25:40:60:90:120) h0',
  ],
};
const BROTHER_NUMBERS = ['Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];

// "count" is how many brothers have died before him.
function nameOfBrother(name, count) {
  if (count === 0) return name;
  const number = BROTHER_NUMBERS[count - 1] ?? 'Last';
  return `${name} the ${number}`;
}

// "plan" has the amounts as they are written and "said" the words with their {gold}: visitNow() works both out when he stands before the king.
function readCastVisit(cells) {
  const [text, thanks, sorry, changes, eveningLine = ''] = cells;
  const said = { ...spokenWords(text), thanks, sorry };
  const [yesText, noText = ''] = changes.split('/');
  const change = { happiness: 0, ...readAmounts(yesText) }; // everybody is as glad as it stands here, whatever his role is
  const changeIfRefused = readAmounts(noText);
  const plan = { change, changeIfRefused };
  const news = eveningLine ? { yes: eveningLine } : {};
  return { plan, said, isWholeJoy: true, news, gift: '', effect: '' };
}

const allLuckOf = (id) => [LUCK[id]].flat().filter((luck) => luck);

function luckOnVisit(id, index) {
  const luck = LUCK[id];
  if (!luck) return null;
  return Array.isArray(luck) ? luck[index] ?? null : luck;
}

// The amounts of luck are written like those of a visit.
function planOfLuck(luck) {
  const sideOf = (side) => ({ ...side, change: readAmounts(side.change) });
  if (luck.outcomes) return { ...luck, outcomes: luck.outcomes.map(sideOf) };
  return { ...luck, good: sideOf(luck.good), bad: sideOf(luck.bad) };
}

// What happens in the evening of this visit in any case: { title, change, line }, or null.
function planOfEvening(events, index) {
  if (!events) return null;
  const { title, titles = [], change, changes = [], lines } = events;
  const line = lines[index];
  if (!line) return null;
  const amounts = changes[index] ?? change;
  return { title: titles[index] ?? title, change: readAmounts(amounts), line };
}

// The most gold that luck can bring with a yes.
function mostLuckOf({ outcomes, good }) {
  const sides = outcomes ?? [good];
  const amounts = sides.map(({ change }) => change.gold ?? 0);
  return { gold: Math.max(0, ...amounts) };
}

// What a mission brings and costs on every evening of it.
function missionOf(id) {
  const { evenings, everyEvening, mostGold, isOpen = false } = MISSIONS[id];
  const mission = { evenings, everyEvening, isOpen };
  if (mostGold) mission.mostGold = mostGold;
  return mission;
}

const mostGoldOfInventions = () => {
  const { evenings } = MISSIONS['professor-oops'];
  const missions = INVENTIONS.good.map(({ everyEvening }) => goldOfMission({ evenings, everyEvening }));
  return Math.max(...missions);
};

const goldOfMission = ({ evenings, everyEvening }) => evenings * Math.max(0, everyEvening.gold ?? 0);

// The most gold that each deal without an end can bring in one evening, on its last level, for the ranking: { 'shady-sid': 80 }
function goldOfDeals() {
  const open = Object.entries(MISSIONS).filter(([, { isOpen }]) => isOpen);
  const amounts = open.map(([id, { everyEvening, mostGold = 0 }]) => {
    const { gold = 0 } = everyEvening;
    const mostOnFirstLevel = Math.max(mostGold, gold);
    return [id, mostOnFirstLevel * MOST_DEAL_LEVEL];
  });
  const paying = amounts.filter(([, gold]) => gold > 0);
  return Object.fromEntries(paying);
}

const mostPiecesInAnyTown = ({ most, inLargeTown }) => Math.max(most, inLargeTown?.most ?? 0);

// The most gold that a yes can cost all in all in the usual village: the price and every evening of a mission. The ranking has to know it, because whoever has paid so much can be in debt, and then the tax collector pays the debt.
function mostPriceOf(id, visit) {
  const { gold = 0 } = visit.change;
  const atOnce = Math.max(0, -gold);
  if (visit.sells) return atOnce * mostPiecesInAnyTown(visit.sells);
  if (!(id in MISSIONS)) return atOnce;
  const { isInvention, isOpen } = MISSIONS[id];
  const evenings = isOpen ? EVENINGS_THAT_COUNT : MISSIONS[id].evenings;
  const worstEvenings = isInvention ? INVENTIONS.bad.map(({ everyEvening }) => everyEvening) : [visit.mission.everyEvening];
  const perEvening = worstEvenings.map(({ gold: amount = 0 }) => amount);
  const mostPerEvening = Math.max(0, ...perEvening.map((amount) => -amount));
  const repairs = id === MINE_GUEST ? MOST_REPAIRS : 0;
  const levels = isOpen ? MOST_DEAL_LEVEL : 1;
  return atOnce + mostPerEvening * levels * evenings + repairs;
}

// What he says instead in a calm town: { said, plan }, or undefined for most guests.
function calmVisitOf(id, { said, plan }, index) {
  const calm = CALM_TOWN[id];
  if (!calm || !plan.luck) return undefined; // the same in every town
  const [text, sorry] = inTurn(calm.visits, index);
  const good = { ...plan.luck.good, lines: calm.good };
  const bad = { ...plan.luck.bad, lines: calm.bad };
  return { said: { ...said, ...spokenWords(text), sorry }, plan: { ...plan, luck: { ...plan.luck, good, bad } } };
}

const inMoodOfTown = (visit, { happiness }) => (visit.calm && happiness >= CALM_TOWN.from ? { ...visit, ...visit.calm } : visit);

const SMALL_SADNESS = 1;

// Whether neither the yes nor the no costs more than a little sadness. Two such guests on one day are too many, see day-planner.js.
function asksForNothing({ change, changeIfRefused, luck, event, afterNo, mission, sells, isIll, isInvention }) {
  if (mission || sells || isIll || isInvention) return false;
  const sides = luck ? luck.outcomes ?? [luck.good, luck.bad] : [];
  const later = [event, afterNo, ...sides].filter(Boolean);
  const changes = [change, ...later.map((side) => side.change)];
  const isGift = changes.every((part) => Object.values(part).every((amount) => amount >= 0));
  const { happiness = 0, ...goods } = changeIfRefused;
  const isNoForFree = happiness >= -SMALL_SADNESS && Object.values(goods).every((amount) => amount >= 0);
  return isGift && isNoForFree;
}

// Luck and the evenings belong to what has to be worked out. isLucky: the evening shows it. isLuckyAtOnce: the guest says it at once.
const ASK_FOR_A_SHARE = ['attila-the-hungry', 'ragnar-lothbrok']; // see mostShareOfAttackers in guest-settings.js

function addPlans(id, visit, index) {
  const luck = luckOnVisit(id, index);
  if (luck) {
    visit.plan.luck = planOfLuck(luck);
    const name = luck.isAtOnce ? 'isLuckyAtOnce' : 'isLucky';
    visit[name] = true;
  }
  const event = planOfEvening(EVENING_EVENTS[id], index);
  if (event) visit.plan.event = event;
  const afterNo = planOfEvening(EVENINGS_AFTER_NO[id], index);
  if (afterNo) visit.plan.afterNo = afterNo;
  if (ASK_FOR_A_SHARE.includes(id)) visit.plan.mostShare = GUEST_SETTINGS.mostShareOfAttackers;
}

function addTodaysExtras(id, visit, index) {
  const { asks = [], ...seller } = SELLERS[id] ?? {};
  const ask = asks[index];
  if (ask) visit.sells = { ...seller, ask };
  if (id in FLIRTS) visit.third = flirtWith(id, index);
  if (id in CARRIES) visit.carries = CARRIES[id][index];
  if (id === PEACEMAKER.guest) visit.keepsCalm = true;
  if (MISSIONS[id]?.isInvention) visit.isInvention = true;
  else if (id in MISSIONS) visit.mission = missionOf(id); // what it brings in the evenings is no gain of the visit, see goldOfDeals()
  if (id in ILLNESS) visit.isIll = true;
  if (id in WISDOM_OF_GUESTS) visit.wisdom = WISDOM_OF_GUESTS[id][index];
  if (id in MAGIC_OF_GUESTS) visit.magic = MAGIC_OF_GUESTS[id];
  if (id === WEDDING.guest && index === WEDDING.visit) Object.assign(visit, { isWedding: true, news: { yes: WEDDING.line } });
  addPlans(id, visit, index);
  if (id === RIDDLES.guest) addRiddlePrizes(visit);
  const calm = calmVisitOf(id, visit, index);
  if (calm) visit.calm = calm;
  const inVillage = visitNow(visit, USUAL_VILLAGE, MIDDLE_CHANCE);
  Object.assign(visit, inVillage);
  if (visit.isInvention) visit.mostLuck = { gold: mostGoldOfInventions() };
  if (visit.event) visit.mostLuck = { gold: Math.max(0, visit.event.change.gold ?? 0) };
  if (visit.luck) visit.mostLuck = mostLuckOf(visit.luck);
  visit.mostPrice = mostPriceOf(id, visit);
  visit.isForFree = asksForNothing(visit);
  return visit;
}

function addBrothers(cast) {
  Object.entries(BROTHERS).forEach(([id, cells]) => {
    const visit = readCastVisit(cells);
    cast.get(id).brother = addTodaysExtras(id, visit, 0);
  });
}

// Granny's words are always the same, only the record is another one.
function withRecords(visits) {
  return GRANNY_RECORDS.map((title, index) => {
    const [words, ...others] = inTurn(visits, index);
    return [words.replace('{title}', title), ...others];
  });
}

const cellsOf = (line) => line.split('|').map((cell) => cell.trim());

// [['telon-pusk | Telon Pusk | ...', 'the first line', 'the second one'], ...]
function blocksOf(text) {
  const blocks = text.trim().split('\n# ');
  return blocks.map((block) => block.replace(/^# /, '').split('\n'));
}

// id -> what he says after a no: [{ words, bubbles, thanks, sorry }]
function readWordsAfterNo() {
  const entries = blocksOf(WORDS_AFTER_NO_TEXT).map(([id, ...lines]) => {
    const said = lines.map((line) => {
      const [text, thanks, sorry] = cellsOf(line);
      return { ...spokenWords(text), thanks, sorry };
    });
    return [id, said];
  });
  return new Map(entries);
}

const WORDS_AFTER_NO = readWordsAfterNo();

// "refusals" counts since his last yes. With two lines the third no brings his usual words back.
function visitAfterNo(visit, wordsAfterNo, refusals) {
  const place = refusals % (wordsAfterNo.length + 1);
  if (place === 0) return visit;
  const said = wordsAfterNo[place - 1];
  return { ...visit, ...said, said };
}

function readTodaysCast() {
  const cast = new Map();
  blocksOf(TODAYS_CAST_TEXT).forEach(([headLine, ...lines]) => {
    const [id, name, group, rank, role, writtenDays, timing] = cellsOf(headLine);
    const days = GUEST_SETTINGS.daysOfAttackers[id] ?? Number(writtenDays);
    const written = lines.map(cellsOf);
    const allCells = id === GRANNY ? withRecords(written) : written;
    const visits = allCells.map((cells, index) => {
      const visit = readCastVisit(cells);
      return addTodaysExtras(id, visit, index);
    });
    const wordsAfterNo = WORDS_AFTER_NO.get(id);
    cast.set(id, { id, name, group, rank: rank || undefined, role, days, timing, visits, wordsAfterNo });
  });
  addBrothers(cast);
  return cast;
}

const TODAYS_CAST = readTodaysCast();
const COMES_TO_COURT = new Set([...TODAYS_CAST.keys()].filter((id) => !COMING_SOON.has(id)));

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

function goesWell({ share, onDays }, day) {
  if (!onDays) return Math.random() < share;
  const isEvenDay = day % 2 === 0;
  return isEvenDay === (onDays === 'even');
}

// What luck brings after a yes on this day, or null: { change, line, isGood, isLast, isDead, outcome }. "outcome" is 'good', 'bad'
// or the place in the list of "outcomes", from 0. The card of the evening finds its picture with it, see deals/outcome-pictures.js.
function drawLuck(request, day) {
  const { luck } = request;
  if (!luck) return null;
  if (luck.outcomes) {
    const chosen = pickLine(luck.outcomes);
    const { change, lines } = chosen;
    const outcome = luck.outcomes.indexOf(chosen);
    const isGood = (change.gold ?? 0) > 0;
    return { change, line: pickLine(lines), isGood, isLast: false, outcome };
  }
  const isGood = goesWell(luck, day);
  const outcome = isGood ? 'good' : 'bad';
  const { change, lines } = luck[outcome];
  const isLast = isGood && Boolean(luck.isLast);
  const isDead = !isGood && Boolean(luck.isDeadly);
  return { change, line: pickLine(lines), isGood, isLast, isDead, outcome };
}

// Somebody whose luck is seen at once: his thanks tell it, and "luckChange" comes with the yes.
function withLuckAtOnce(request, day) {
  const { isLuckyAtOnce, luck, ...known } = request;
  const { change, line = request.thanks } = drawLuck(request, day);
  return { ...known, thanks: line, luckChange: change };
}

// The share of the people who will die this evening.
function illnessOf(id) {
  const { share: illShare, lines } = ILLNESS[id];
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
  const change = { ...request.change, gold: -Math.ceil(price * count), [good]: count };
  return { ...request, change };
}

// Whether a yes to this request brings a good load of bread or of wood, for a king who has nearly none.
function bringsHelp({ change = {}, sells }, good) {
  if (sells) return sells.good === good;
  const amount = change[good] ?? 0;
  return amount >= HELP_RULES.least;
}
