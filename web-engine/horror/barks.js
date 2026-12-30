


















































































import { actFor } from './acts.js';














export const XANDER_LINES = Object.freeze([
  { id: 'way1', trigger: 'way', deck: 1, once: 1, text: "My ship is scrap. The freight shuttle is twelve decks down, so I'm going down." },
  { id: 'find1', trigger: 'find', deck: 1, once: 1, text: 'That handler still has one glove on. The hens took the other arm.' },
  { id: 'find2', trigger: 'find', deck: 1, once: 1, text: "These crates burst from the inside. Hens don't do that." },
  { id: 'find3', trigger: 'find', deck: 1, once: 1, text: "Six months without an accident, says the sign. There's a dead man under the sign." },
  { id: 'way2', trigger: 'way', deck: 2, once: 1, text: "Somebody ordered twice the feed. I want to know what they're feeding." },
  { id: 'find4', trigger: 'find', deck: 2, once: 1, text: "These troughs are full. The animals haven't touched their feed in weeks." },
  { id: 'find5', trigger: 'find', deck: 2, once: 1, text: 'Those are beak marks on that man. The hens ate him.' },
  { id: 'find6', trigger: 'find', deck: 2, once: 1, text: 'The label on this drum says to wear gloves. Somebody poured the drum into the feed.' },
  { id: 'way3', trigger: 'way', deck: 3, once: 1, text: "The animals don't eat their feed any more. I know what they eat." },
  { id: 'find7', trigger: 'find', deck: 3, once: 1, text: 'Seventy handlers on this board, and fifty-nine are crossed off. Eleven people could be alive.' },
  { id: 'find8', trigger: 'find', deck: 3, once: 1, text: 'These bars are bent outward. The hogs let themselves out.' },
  { id: 'find9', trigger: 'find', deck: 3, once: 1, text: "That hog pen is full of boots. So that's where the handlers went." },
  { id: 'way4', trigger: 'way', deck: 4, once: 1, text: "That's a stable. Nobody keeps a horse on a meat station." },
  { id: 'find10', trigger: 'find', deck: 4, once: 1, text: "The plate on the stall says Nine C. I'd have called her Daisy." },
  { id: 'find11', trigger: 'find', deck: 4, once: 1, text: 'Somebody chalked a warning here. It says this horse was the small one.' },
  { id: 'way5', trigger: 'way', deck: 5, once: 1, text: "People are calling from the cold store on deck six. I'm one deck away." },
  { id: 'find12', trigger: 'find', deck: 5, once: 1, text: "That's no carcass on the hook. Those are a man's coveralls." },
  { id: 'find13', trigger: 'find', deck: 5, once: 1, text: "The hogs ate a man's hand, and they doubled their weight in a week. The office drew a chart of it." },
  { id: 'find14', trigger: 'find', deck: 5, once: 1, text: 'Look at this order. The office stopped buying feed and hired forty more handlers.' },
  { id: 'way6', trigger: 'way', deck: 6, once: 1, text: "The cold store is on this deck. Hold on in there, I'm coming." },
  { id: 'find15', trigger: 'find', deck: 6, once: 1, text: 'The key is on this side of the door. Somebody locked those people in.' },
  { id: 'find16', trigger: 'find', deck: 6, once: 1, text: "I count ten people in there, frozen solid. I'm weeks too late." },
  { id: 'find17', trigger: 'find', deck: 6, once: 1, text: "The intercom is playing a recording. I've been running to help a tape." },
  { id: 'find18', trigger: 'find', deck: 6, once: 1, text: 'There are eleven names on the door and ten bodies inside. Nurse Okafor got out.' },
  { id: 'way7', trigger: 'way', deck: 7, once: 1, text: "The nurse got out, and she went down. I'm going after her." },
  { id: 'find19', trigger: 'find', deck: 7, once: 1, text: "There's a chalk arrow on the wall. Okafor is showing me the way." },
  { id: 'find20', trigger: 'find', deck: 7, once: 1, text: 'These drums of additive are going out, not coming in. The station makes the additive itself.' },
  { id: 'find21', trigger: 'find', deck: 7, once: 1, text: 'Every drum has the name of a farm on it. There must be forty farms here.' },
  { id: 'way8', trigger: 'way', deck: 8, once: 1, text: 'The additive for the feed is made on this deck. I want to see what goes into it.' },
  { id: 'find22', trigger: 'find', deck: 8, once: 1, text: "There's a tap on that wall, as high as a horse's neck. Somebody was drawing the horse's blood." },
  { id: 'find23', trigger: 'find', deck: 8, once: 1, text: 'Nine brass plates for nine horses. Eight of them are dead, and the ninth had two foals.' },
  { id: 'way9', trigger: 'way', deck: 9, once: 1, text: 'The lights are off from here down. Head office saved on the bulbs.' },
  { id: 'find24', trigger: 'find', deck: 9, once: 1, text: 'Here are eleven tool bags, all packed like mine. Eleven repair men got here first.' },
  { id: 'find25', trigger: 'find', deck: 9, once: 1, text: 'Every job sheet has the same words on it. It is a one man job.' },
  { id: 'find26', trigger: 'find', deck: 9, once: 1, text: "One repair man every nine days. This isn't a work rota, it's a feeding chart." },
  { id: 'way10', trigger: 'way', deck: 10, once: 1, text: "Head office didn't send me to fix the station. I was sent to feed the animals." },
  { id: 'find27', trigger: 'find', deck: 10, once: 1, text: 'Okafor pushed her chair against this door. She lived in here for three weeks.' },
  { id: 'find28', trigger: 'find', deck: 10, once: 1, text: 'She made a mark each time the animals looked up. They all look up at the same moment.' },
  { id: 'find29', trigger: 'find', deck: 10, once: 1, text: "Here's the key to the shuttle. She filled the tanks for whoever came next." },
  { id: 'way11', trigger: 'way', deck: 11, once: 1, text: 'Okafor wrote down everything head office did here. I want to shake her hand.' },
  { id: 'find30', trigger: 'find', deck: 11, once: 1, text: "So you're Okafor. You died holding this door open. Thank you." },
  { id: 'find31', trigger: 'find', deck: 11, once: 1, text: 'Forty-one farms got the new feed. The last farm on the sheet is mine.' },
  { id: 'find32', trigger: 'find', deck: 11, once: 1, text: "I've got a drum like this at home. I fed my hens from it before I left." },
  { id: 'way12', trigger: 'way', deck: 12, once: 1, text: "There's one more horse between me and the shuttle. Then I'm going home to my hens." },
  { id: 'find33', trigger: 'find', deck: 12, once: 1, text: 'This stall is older than the walls. They built the whole station around one horse.' },
  { id: 'find34', trigger: 'find', deck: 12, once: 1, text: "This letter says the next station is ready. The dead on this one aren't even buried." },
  { id: 'rusty1', trigger: 'firstShot', once: 1, text: "This is a fence post driver. You'll do for a post." },
  { id: 'rusty2', trigger: 'firstShot', once: 1, text: "There's no safety catch on this thing. We'll get along fine." },
  { id: 'rusty3', trigger: 'firstShot', once: 1, text: "That bolt holds up a barn. It'll hold you down." },
  { id: 'see1', trigger: 'firstSight', once: 1, of: 'chicken', text: "I've plucked bigger hens. No, I haven't." },
  { id: 'see2', trigger: 'sight', text: 'Here comes another one. Take a number.' },
  { id: 'see3', trigger: 'sight', text: 'Stay there. No? Suit yourself.' },
  { id: 'see5', trigger: 'sight', text: "There's one of me and a barn full of you. That sounds fair." },
  { id: 'see6', trigger: 'sight', text: "You're early. Feeding time is at nine." },
  { id: 'see7', trigger: 'sight', text: 'Your tag says pen four. Go back to pen four.' },
  { id: 'see8', trigger: 'sight', text: "You're looking at the bolt driver. Good. It's loaded." },
  { id: 'see9', trigger: 'sight', text: "Keep coming. You're saving me the walk." },
  { id: 'see10', trigger: 'sight', text: "Legs don't bend that way. I can fix that." },
  { id: 'see11', trigger: 'sight', text: 'You came a long way to get shot.' },
  { id: 'see12', trigger: 'sight', text: "You're bigger than the last one. I'll need two bolts." },
  { id: 'see14', trigger: 'sight', text: "Go on, run at me. It's a short run." },
  { id: 'seehen1', trigger: 'sight', of: 'chicken', weight: 3, text: "I asked for eggs by nine. I didn't ask for you." },
  { id: 'seehen2', trigger: 'sight', of: 'chicken', weight: 3, text: "Here, chick, chick. That's close enough." },
  { id: 'seehen3', trigger: 'sight', of: 'chicken', weight: 3, text: 'Somebody let these hens run free. That was the first mistake.' },
  { id: 'seehog1', trigger: 'sight', of: 'porker', weight: 3, text: "There's my breakfast, and it's running at me." },
  { id: 'seehog2', trigger: 'sight', of: 'porker', weight: 3, text: "That's three hundred kilos of bacon, and all of it is angry." },
  { id: 'seecow1', trigger: 'sight', of: 'cow', weight: 3, text: "That's a lot of burger looking at me." },
  { id: 'seecow2', trigger: 'sight', of: 'cow', weight: 3, text: "Easy, girl. I'm not here for the milk." },
  { id: 'seehorse1', trigger: 'sight', of: 'horse', weight: 3, text: "I don't look a horse in the mouth. I aim a bit higher." },
  { id: 'seehorse2', trigger: 'sight', of: 'horse', weight: 3, text: 'Somebody left the stable door open.' },
  { id: 'kill1', trigger: 'kill', text: 'That was nothing personal. All right, it was a bit personal.' },
  { id: 'kill2', trigger: 'kill', text: "That's coming out of somebody's wages, and it won't be mine." },
  { id: 'kill3', trigger: 'kill', text: 'Form nine, livestock loss. The cause of loss is me.' },
  { id: 'kill4', trigger: 'kill', text: "You're retired. There's no cake." },
  { id: 'kill5', trigger: 'kill', text: 'Stay down. I charge by the bolt.' },
  { id: 'kill6', trigger: 'kill', text: 'Lights out. The barn is closed.' },
  { id: 'kill7', trigger: 'kill', text: 'Head office can count the bodies. I just make the pile.' },
  { id: 'kill8', trigger: 'kill', text: 'I put that one down humanely, more or less.' },
  { id: 'kill9', trigger: 'kill', text: "You're down. Get used to it." },
  { id: 'kill10', trigger: 'kill', text: "Who's next? There's always a next one." },
  { id: 'kill12', trigger: 'kill', text: "That's one less mouth to feed." },
  { id: 'killhen1', trigger: 'kill', of: 'chicken', weight: 3, text: "Why did the chicken cross the deck? It didn't." },
  { id: 'killhen2', trigger: 'kill', of: 'chicken', weight: 3, text: "I'm going to need a bigger oven." },
  { id: 'killhen3', trigger: 'kill', of: 'chicken', weight: 3, text: "There are feathers everywhere, and I'm not sweeping." },
  { id: 'killhog1', trigger: 'kill', of: 'porker', weight: 3, text: "And that's how you cure a ham." },
  { id: 'killhog2', trigger: 'kill', of: 'porker', weight: 3, text: 'This little piggy stays right here.' },
  { id: 'killcow1', trigger: 'kill', of: 'cow', weight: 3, text: "I'd call that one medium rare." },
  { id: 'killcow2', trigger: 'kill', of: 'cow', weight: 3, text: 'The herd is one short. The herd will cope.' },
  { id: 'killhorse1', trigger: 'kill', of: 'horse', weight: 3, text: 'She had a long face and a short fight.' },
  { id: 'killhorse2', trigger: 'kill', of: 'horse', weight: 3, text: 'You should have put your money on me.' },
  { id: 'hurt1', trigger: 'hurt', held: 'any', text: 'Get off me!' },
  { id: 'hurt2', trigger: 'hurt', held: 'any', text: "You've got the wrong farmer!" },
  { id: 'hurt3', trigger: 'hurt', held: 'any', text: 'Who gave you teeth?' },
  { id: 'hurt4', trigger: 'hurt', held: 'any', text: 'Let go. I only ask once.' },
  { id: 'hurt5', trigger: 'hurt', held: 'boot', text: 'Get off my boot!' },
  { id: 'hurt6', trigger: 'hurt', held: 'boot', text: "I need that leg. It's my kicking leg!" },
  { id: 'hurt7', trigger: 'hurt', held: 'throat', text: 'Your breath smells like a silage pit!' },
  { id: 'hurt8', trigger: 'hurt', held: 'throat', text: 'Get your face out of mine!' },
  { id: 'hurt9', trigger: 'hurt', held: 'never', text: "I've had worse from a gate." },
  { id: 'hurt10', trigger: 'hurt', held: 'never', text: 'That was my good shirt.' },
  { id: 'hurt11', trigger: 'hurt', text: "Right. Now it's my turn." },
  { id: 'hurt12', trigger: 'hurt', text: "I felt that one. You won't get another." },
  { id: 'low1', trigger: 'lowHealth', text: "I'm fine. Most of me is fine." },
  { id: 'low2', trigger: 'lowHealth', text: "That's a lot of blood, and some of it's mine." },
  { id: 'low3', trigger: 'lowHealth', text: 'I need a first aid kit, and I need it now.' },
  { id: 'low4', trigger: 'lowHealth', text: "I don't bleed for free. Head office gets the bill." },
  { id: 'low5', trigger: 'lowHealth', text: 'Walk it off, Xander. Walking is free.' },
  { id: 'low6', trigger: 'lowHealth', text: "I'm not sitting down. I wouldn't get up again." },
  { id: 'ammo1', trigger: 'lowAmmo', text: "I'm running low on bolts. I'll make them count." },
  { id: 'ammo2', trigger: 'lowAmmo', text: "There are two crates of bolts for a whole station. That's cheap." },
  { id: 'ammo3', trigger: 'lowAmmo', text: "I've got fewer bolts than there are animals. I've had worse odds." },
  { id: 'ammo4', trigger: 'lowAmmo', text: "New bolts take two weeks to get here. I've got two minutes." },
  { id: 'ammo5', trigger: 'lowAmmo', text: "Doyle took the spare crate of bolts. I'll send him the bill." },
  { id: 'empty1', trigger: 'empty', text: "I'm out of bolts. I've still got boots." },
  { id: 'empty2', trigger: 'empty', text: "Click. That's the worst sound on a farm." },
  { id: 'empty3', trigger: 'empty', text: "There's nothing left in the driver, and plenty left in me." },
  { id: 'safe1', trigger: 'safe', once: 1, text: "A door that shuts. That's the best thing on this station." },
  { id: 'safe2', trigger: 'safe', text: "I'm taking two minutes. Then it's back to work." },
  { id: 'safe3', trigger: 'safe', text: "Nobody knows I'm in here, and that suits me." },
  { id: 'safe4', trigger: 'safe', text: "There's a chair in here. The chair looks as tired as I am." },
  { id: 'safe5', trigger: 'safe', text: "The kettle works and the lift doors don't. Somebody had priorities." },
  { id: 'safe6', trigger: 'safe', text: "Somebody left their lunch here on Tuesday. I'll pass." },
  { id: 'safe7', trigger: 'safe', text: "My boots stay on. I'm not stopping long." },
  { id: 'safe8', trigger: 'safe', text: "The poster says to bend my knees. I don't bend for anybody." },
  { id: 'lift1', trigger: 'lift', once: 1, text: "I'm going down. Somebody ought to warn the animals." },
  { id: 'lift2', trigger: 'lift', text: "I get seven seconds off in this lift. That's my weekend." },
  { id: 'lift3', trigger: 'lift', text: "The doors are broken and the music is fine. That's head office for you." },
  { id: 'lift4', trigger: 'lift', text: "This lift was inspected in March. The tag doesn't say which year." },
  { id: 'lift5', trigger: 'lift', text: "If this lift sticks, I'll climb. I've climbed worse." },
  { id: 'lift6', trigger: 'lift', text: 'This lift takes eight persons, or one hog.' },
  { id: 'lift7', trigger: 'lift', text: 'The deeper I go, the bigger the animals get. Bigger is easier to hit.' },
  { id: 'lift8', trigger: 'lift', text: 'Nobody has serviced this lift in years. I can hear it.' },
  { id: 'cough1', trigger: 'cough', text: "That's not air!" },
  { id: 'cough2', trigger: 'cough', text: "That's gas. Somebody left a valve open." },
  { id: 'cough3', trigger: 'cough', text: "I can't see, but my boots still work." },
  { id: 'cough4', trigger: 'cough', text: "There's a valve on that pipe. I can shut it." },
  { id: 'answer1', trigger: 'answer', once: 1, to: 'pa3', text: 'Tell the stock. They started it.' },
  { id: 'answer2', trigger: 'answer', once: 1, to: 'pa5', text: 'Have you got a pen? This will take a while.' },
  { id: 'answer3', trigger: 'answer', once: 1, to: 'pa6', text: 'So is the rest of the station. I noticed.' },
  { id: 'answer4', trigger: 'answer', once: 1, to: 'pa7', text: "I'd like to meet the first one." },
  { id: 'answer5', trigger: 'answer', once: 1, to: 'pa10', text: 'My partner is a fence post driver.' },
  { id: 'answer6', trigger: 'answer', once: 1, to: 'pa12', text: "The canteen is open all night down here, and I'm on the menu." },
  { id: 'answer7', trigger: 'answer', once: 1, to: 'pa15', text: "You'd better reset that sign." },
  { id: 'answer8', trigger: 'answer', once: 1, to: 'pa17', text: 'Say that again?' },
  { id: 'answer9', trigger: 'answer', once: 1, to: 'pa20', text: 'Then value me in bolts. I need forty.' },
  { id: 'answer10', trigger: 'answer', once: 1, to: 'pa74', text: "I've got a suggestion. It won't fit in the box." },
  { id: 'answer11', trigger: 'answer', once: 1, to: 'pa75', text: "I'd like to see the mop." },
  { id: 'answer12', trigger: 'answer', once: 1, to: 'pa42', text: "The fire team is gone. You've got one farmhand." },
  { id: 'answer13', trigger: 'answer', once: 1, to: 'pa21', text: "I told you, it's my day off." },
  { id: 'answer14', trigger: 'answer', once: 1, to: 'pa22', text: 'Then deduct Doyle. He took the lift home.' },
  { id: 'answer15', trigger: 'answer', once: 1, to: 'pa25', text: "I'm going to need more paper." },
  { id: 'answer16', trigger: 'answer', once: 1, to: 'pa26', text: 'Somebody tell the animals.' },
  { id: 'answer17', trigger: 'answer', once: 1, to: 'pa28', text: 'Aldous fed the hogs by hand. The hogs kept the hand.' },
  { id: 'answer18', trigger: 'answer', once: 1, to: 'pa46', text: "I'll take the lift. The stairs have teeth." },
  { id: 'answer19', trigger: 'answer', once: 1, to: 'pa35', text: "Then everybody who's left is here." },
  { id: 'answer20', trigger: 'answer', once: 1, to: 'pa36', text: 'Not a chance.' },
  { id: 'answer21', trigger: 'answer', once: 1, to: 'pa49', text: 'You should have opened the cold store.' },
  { id: 'answer22', trigger: 'answer', once: 1, to: 'pa52', text: "I'm here. Keep that door shut and wait for me." },
  { id: 'answer23', trigger: 'answer', once: 1, to: 'pa72', text: "I hear you. You've been dead for weeks, and I still hear you." },
  { id: 'idle1', trigger: 'idle', text: 'Everybody smarter than me left this station.' },
  { id: 'idle2', trigger: 'idle', text: 'Doyle signed my job sheet every time I came here. He never looked me in the eye.' },
  { id: 'idle3', trigger: 'idle', text: "The training video ran eleven minutes. Hogs with a taste for people weren't in it." },
  { id: 'idle4', trigger: 'idle', text: "I'm a farmhand. Today that covers a lot." },
  { id: 'idle5', trigger: 'idle', text: 'Somebody in an office signed for all this. I bet they used a nice pen.' },
  { id: 'idle6', trigger: 'idle', text: "Head office cut the safety budget twice. I'm what's left of the budget." },
  { id: 'idle7', trigger: 'idle', text: "I've got a warm bed on the Moon. I want to see it again." },
  { id: 'idle8', trigger: 'idle', text: "I'm not a hero. A hero would have packed more bolts." },
  { id: 'idle9', trigger: 'idle', text: 'Everybody who could have stopped this got a bonus.' },
  { id: 'idle10', trigger: 'idle', text: "If anything is listening down here, I'm in a bad mood." },
  { id: 'idle13', trigger: 'idle', text: "My contract says light maintenance. I'm maintaining." },
  { id: 'idle14', trigger: 'idle', text: 'I once waited forty minutes on hold to report a leak. The music was nice.' },
  { id: 'idle15', trigger: 'idle', text: 'Somebody laminated the evacuation plan. The blood wipes right off.' },
  { id: 'idle16', trigger: 'idle', text: 'Head office is eleven weeks away. I call that smart.' },
  { id: 'idle17', trigger: 'idle', text: 'I was going to sit in a chair all day today. I miss that chair.' },
  { id: 'idle18', trigger: 'idle', text: "The union man took the first shuttle out. That's solidarity." },
  { id: 'idle20', trigger: 'idle', text: 'Every door here wants a pass card. Doyle took the cards home with him.' },
  { id: 'idle22', trigger: 'idle', text: "I've seen the form for danger money. I've never seen the money." },
  { id: 'idle23', trigger: 'idle', text: 'There was a memo about the lights. It was too dark to read it.' },
  { id: 'idle24', trigger: 'idle', text: "The sign says to wash my hands before I leave. I'm going to need a hose." },
  { id: 'idle25', trigger: 'idle', text: "These are good boots. I can't say the same for the company." },
  { id: 'idle26', trigger: 'idle', text: 'Whoever drew this station never had to walk through it.' },
  { id: 'idle28', trigger: 'idle', text: "It's too quiet in here. Animals are only quiet when they're listening." },
]);









export const DOYLE_LINES = Object.freeze([
  { id: 'd-shot1', trigger: 'firstShot', once: 1, text: 'I issued this for fence posts. God help me.' },
  { id: 'd-shot2', trigger: 'firstShot', once: 1, text: 'It kicks. I never told anyone it kicks.' },
  { id: 'd-see1', trigger: 'firstSight', once: 1, text: 'Oh no. What did we feed you?' },
  { id: 'd-see2', trigger: 'sight', text: 'You were half that size when I left.' },
  { id: 'd-see3', trigger: 'sight', text: 'I booked you in. Pen and number.' },
  { id: 'd-see4', trigger: 'sight', text: "Don't look at me like that." },
  { id: 'd-see5', trigger: 'sight', text: "I left that gate on the latch, didn't I?" },
  { id: 'd-see6', trigger: 'sight', text: "All right. I've seen you." },
  { id: 'd-see7', trigger: 'sight', text: "Here's one I counted twice." },
  { id: 'd-kill1', trigger: 'kill', text: 'Sorry. I am, though.' },
  { id: 'd-kill2', trigger: 'kill', text: 'That was mine to see to.' },
  { id: 'd-kill3', trigger: 'kill', text: "I'll write it up. Properly, this time." },
  { id: 'd-kill4', trigger: 'kill', text: "Should've been done weeks ago." },
  { id: 'd-kill5', trigger: 'kill', text: 'Rest now. Go on.' },
  { id: 'd-hurt1', trigger: 'hurt', held: 'any', text: 'Let go. Please, let go -' },
  { id: 'd-hurt2', trigger: 'hurt', held: 'any', text: "It's got hold of me. It's got -" },
  { id: 'd-hurt3', trigger: 'hurt', held: 'boot', text: "My foot. It's got my foot -" },
  { id: 'd-hurt7', trigger: 'hurt', held: 'any', text: "I can't - I can't shift it." },
  { id: 'd-hurt8', trigger: 'hurt', held: 'throat', text: "I've got its head. I've got -" },
  { id: 'd-hurt4', trigger: 'hurt', text: "I'm up. I'm still up." },
  { id: 'd-hurt5', trigger: 'hurt', held: 'never', text: 'Fair enough. I had that coming.' },
  { id: 'd-hurt6', trigger: 'hurt', held: 'never', text: "That'll want a stitch." },
  { id: 'd-low1', trigger: 'lowHealth', text: 'I told them plasters would do.' },
  { id: 'd-low2', trigger: 'lowHealth', text: 'Not here, Doyle. Not on this floor.' },
  { id: 'd-low3', trigger: 'lowHealth', text: 'Bit further. Just a bit further.' },
  { id: 'd-ammo1', trigger: 'lowAmmo', text: "The spare crate's in my garage. I know." },
  { id: 'd-ammo2', trigger: 'lowAmmo', text: 'I cut this order myself.' },
  { id: 'd-ammo3', trigger: 'lowAmmo', text: "There's few left. I packed them, I'd know." },
  { id: 'd-empty1', trigger: 'empty', text: "Empty. That's my stock count, that is." },
  { id: 'd-empty2', trigger: 'empty', text: "That's the last of it." },
  { id: 'd-safe1', trigger: 'safe', text: "Door's shut. I'll check it again." },
  { id: 'd-safe2', trigger: 'safe', text: "There's my mug. Nobody's moved it." },
  { id: 'd-safe3', trigger: 'safe', text: 'Sit down. Your hands are going.' },
  { id: 'd-safe4', trigger: 'safe', text: 'I used to lock this room at six.' },
  { id: 'd-lift1', trigger: 'lift', once: 1, text: "I swore I'd never get back in this." },
  { id: 'd-lift2', trigger: 'lift', text: "Eleven of us rode up. It's rated for eight." },
  { id: 'd-lift3', trigger: 'lift', text: "I didn't look down, last time." },
  { id: 'd-lift4', trigger: 'lift', text: 'There was room for him. There was.' },
  { id: 'd-idle1', trigger: 'idle', text: 'I got as far as the car park, then I turned round.' },
  { id: 'd-idle2', trigger: 'idle', text: 'There was a leaving cake. I had two slices.' },
  { id: 'd-idle3', trigger: 'idle', text: 'I read the rotation notice out. In a nice voice.' },
  { id: 'd-idle4', trigger: 'idle', text: 'I signed for the drums. Four drums, no label.' },
  { id: 'd-idle5', trigger: 'idle', text: 'I handed my pass in at the lift. Said thank you.' },
  { id: 'd-idle6', trigger: 'idle', text: "I had his number. I could've rung." },
  { id: 'd-idle7', trigger: 'idle', text: 'They doubled the feed. I just said, which pallet?' },
  { id: 'd-idle8', trigger: 'idle', text: 'I keep walking to the stores. My feet do it.' },
  { id: 'd-idle9', trigger: 'idle', text: "I told my sister I'd left nothing down here." },
  { id: 'd-paper1', trigger: 'paper', text: "That's my signature at the bottom." },
  { id: 'd-paper2', trigger: 'paper', text: "I filed that one. I didn't read it, I filed it." },
  { id: 'd-cough1', trigger: 'cough', text: "Kh - don't breathe it in. Don't." },
  { id: 'd-cough2', trigger: 'cough', text: "That's the old line. I had a note about that line." },
]);


const LINES_OF = Object.freeze({ xander: XANDER_LINES, doyle: DOYLE_LINES });










export const CALL_LINES = Object.freeze([
  { id: 'call1a', speaker: 'survivor', act: 1, deck: 1, text: "Stock office, this is pen two. The hens are out. They're on Danny. They're all over Danny -",
    with: [['chickIdle', -4.2, 0.5], ['chickAlert', -1.9, 0.8], ['chickAttack', -0.5, 1]] },
  { id: 'call1b', speaker: 'survivor', act: 1, deck: 1, text: "There's a hen on my neck! Get it off me! Get it off, get it -",
    with: [['chickAttack', -3.2, 0.5], ['chickAttack', -1.2, 0.55, 1.12], ['gnaw', 0, 0.9], ['chickAlert', 0.1, 1]] },
  { id: 'call2a', speaker: 'survivor', act: 1, deck: 2, text: "The hogs won't touch their feed. They've got Colin by the leg. Open the gate! Open the -",
    with: [['porkerIdle', -4.4, 0.6], ['porkerAlert', -2.2, 0.8], ['porkerAttack', 0, 1]] },
  { id: 'call2b', speaker: 'survivor', act: 1, deck: 2, text: 'Let go of my hand. Please, let go of my hand! Somebody hit this hog, hit it -',
    with: [['porkerAttack', -3.6, 0.8], ['boneSnap', -0.7, 0.9], ['porkerAttack', 0, 1, 0.9], ['gnaw', 0.4, 1]] },
  { id: 'call3a', speaker: 'survivor', act: 1, deck: 3, text: "The pen bars are bent. I've got six hogs here, and I've only got a broom. Get back! Get back -",
    with: [['trotterClatter', -4.6, 0.8], ['trotterClatter', -4.2, 0.8, 0.92], ['porkerAlert', -2.8, 0.7, 0.85], ['porkerAttack', -0.3, 1, 0.8]] },
  { id: 'call3b', speaker: 'survivor', act: 1, deck: 3, text: "I'm up on the rail at pen nine. The hogs are pulling my boots. Come and get me, please, come -",
    with: [['porkerIdle', -3.8, 0.7, 0.8], ['porkerAlert', -1.8, 0.8, 0.85], ['bodyFallLarge', -0.1, 1], ['porkerAttack', 0.4, 1, 0.8]] },
  { id: 'call4a', speaker: 'survivor', act: 1, deck: 4, text: "The mare kicked the door down. She's standing on Peter. She's eating him. She's -",
    with: [['hoofClop', -4.4, 0.9, 0.8], ['horseCry', -3.6, 0.6, 0.9], ['gnaw', -2.6, 0.8, 0.85], ['horseCry', -0.6, 1, 0.9]] },
  { id: 'call4b', speaker: 'survivor', act: 1, deck: 4, text: "Easy, girl. Easy. It's only me. I've got your apple here, look. I've got your -",
    with: [['horseCry', -4.2, 0.45, 0.85], ['hoofClop', -3, 0.6, 0.8], ['hoofClop', -1.4, 0.8, 0.8], ['horseScream', -0.1, 1]] },
  { id: 'call5a', speaker: 'survivor', act: 1, deck: 5, text: "Stop the belt! There's a cow on the belt, and it's got Maria. Stop the belt, stop -",
    with: [['cowIdle', -4.2, 0.7], ['chainRattle', -2.4, 0.6], ['cowAttack', -0.2, 1]] },
  { id: 'call5b', speaker: 'survivor', act: 1, deck: 5, text: "I'm behind the meat hooks. The cow can smell me. Nobody shout. Please, nobody -",
    with: [['hookSlide', -4.6, 0.5], ['cowIdle', -2, 0.6, 0.85], ['cowAttack', 0, 1, 0.92]] },
  { id: 'call6a', speaker: 'survivor', act: 1, deck: 6, text: "Open the cold store! It's Ray. I'm right outside, and the hogs are behind me. Let me in, let me -",
    with: [['wallThud', -4.8, 0.9], ['wallThud', -4.2, 0.9], ['porkerAlert', -1.8, 0.8, 1.08], ['porkerAttack', -0.3, 1, 1.05]] },
  { id: 'call6b', speaker: 'survivor', act: 1, deck: 6, text: 'You shut the door on my arm! Pull me in! The hogs have got my legs. Pull me in, pull -',
    with: [['porkerAttack', -3.4, 0.8, 1.05], ['gnaw', -1.4, 0.5], ['boneSnap', -0.2, 1], ['porkerAttack', 0.1, 1, 1.05]] },
  { id: 'call7a', speaker: 'survivor', act: 1, deck: 7, text: "I've locked myself in the scale room. There's a hen in here with me. There's two. There's -",
    with: [['chickCrawl', -4.4, 0.7], ['chickIdle', -2.6, 0.6, 0.9], ['chickIdle', -1, 0.7, 1.1], ['chickAttack', 0, 1, 0.92]] },
  { id: 'call7b', speaker: 'survivor', act: 1, deck: 7, text: "Tomas dropped a drum, and the hens went for him. I can't see him any more. I can't see his -",
    with: [['chickAttack', -4.6, 0.6, 0.9], ['wetTear', -2.6, 0.7], ['chickAlert', -0.5, 1, 0.9], ['gnaw', 0.2, 0.7, 1.1]] },
  { id: 'call8a', speaker: 'survivor', act: 1, deck: 8, text: "I only went in to fill the bottle. The mare's got my shoulder. Hit her! Hit her with the -",
    with: [['horseCry', -4, 0.7, 0.85], ['wetTear', -2.7, 0.5], ['horseCry', -0.2, 1, 0.82]] },
  { id: 'call8b', speaker: 'survivor', act: 1, deck: 8, text: "Don't run from her, lad. Walk out slowly, and keep your eyes on her. Don't run! Don't -",
    with: [['horseCry', -4.6, 0.45, 0.8], ['hoofClop', -3.8, 0.7, 0.72], ['hoofClop', -2.2, 0.8, 0.72], ['hoofClop', -0.5, 1, 0.72], ['horseScream', -0.2, 1, 0.86], ['bodyFallLarge', 0.3, 0.9]] },
  { id: 'call9a', speaker: 'survivor', act: 1, deck: 9, text: "It's the lift man. There's nothing wrong with your lift. Why did you send me down with - get off! Get off -",
    with: [['trotterClatter', -3, 0.6, 1.1], ['porkerAttack', -1.6, 0.5, 0.95], ['porkerAttack', -0.1, 1, 0.88], ['wetTear', 0.2, 0.9]] },
  { id: 'call9b', speaker: 'survivor', act: 1, deck: 9, text: "Office, the hogs are on the stairs. They're coming up to me. Send the lift back. Send it -",
    with: [['trotterClatter', -4.4, 0.6], ['trotterClatter', -4, 0.7], ['porkerIdle', -2.4, 0.7, 0.9], ['trotterClatter', -1.2, 0.9], ['porkerAttack', -0.2, 1, 0.95]] },
  { id: 'call10a', speaker: 'survivor', act: 1, deck: 10, text: 'My torch has gone out. Something big is breathing next to me. Is that a cow? Is that -',
    with: [['cowIdle', -4.6, 0.5, 0.7], ['cowIdle', -1.8, 0.7, 0.72], ['cowAttack', 0.1, 1, 0.78]] },
  { id: 'call10b', speaker: 'survivor', act: 1, deck: 10, text: "The cow's lying on my legs. I can't push it off. Tell my wife I took the job for -",
    with: [['cowIdle', -4.2, 0.7, 0.75], ['boneSnap', -1.8, 0.7], ['cowAttack', -0.3, 1, 0.8], ['gnaw', 0.5, 0.9, 0.85]] },
  { id: 'call11a', speaker: 'survivor', act: 1, deck: 11, text: "I can see the dock from here. I'm going to run for it. Hold the door for me! Hold the -",
    with: [['heelDeck', -3.2, 0.9], ['heelDeck', -2.85, 0.9], ['heelDeck', -2.5, 0.9], ['porkerAlert', -1.8, 0.8, 0.75], ['bodyFallSmall', -0.2, 1], ['porkerAttack', 0.1, 1, 0.75]] },
  { id: 'call11b', speaker: 'survivor', act: 1, deck: 11, text: "The hogs have got my coat. Take the coat! Take it! No, that's my arm, that's my -",
    with: [['porkerAlert', -4, 0.8, 0.75], ['wetTear', -2.2, 0.7, 1.1], ['porkerAttack', -0.9, 1, 0.78], ['boneSnap', -0.2, 1], ['porkerAttack', 0.1, 0.9, 0.72], ['gnaw', 0.5, 0.9]] },
  { id: 'call12a', speaker: 'survivor', act: 1, deck: 12, text: 'She was asleep. I swear the old horse was asleep. Shut the stall! Shut it, shut -',
    with: [['hoofClop', -3.6, 0.8, 0.62], ['horseCry', -2, 0.8, 0.7], ['doorClose', -0.7, 0.8], ['horseScream', -0.2, 1, 0.75]] },
  { id: 'call12b', speaker: 'survivor', act: 1, deck: 12, text: "She's picked the boy up. Put him down, girl. Put him down! Please, put him -",
    with: [['horseCry', -4, 0.7, 0.7], ['boneSnap', -1.4, 1, 0.8], ['horseScream', -0.4, 1, 0.72], ['gnaw', 0.6, 1, 0.8]] },
]);































export const PA_LINES = Object.freeze([
  
  { id: 'pa1', speaker: 'host', act: 1, text: 'ATTENTION. All personnel report to muster. Thank you.' },
  { id: 'pa2', speaker: 'host', act: 1, text: 'ATTENTION. Livestock deck sealed pending inspection.' },
  { id: 'pa3', speaker: 'host', act: 1, text: 'Reminder: hand contact with stock is not permitted.' },
  { id: 'pa4', speaker: 'host', act: 1, text: 'ATTENTION. Air handling is operating normally.' },
  { id: 'pa5', speaker: 'host', act: 1, text: 'Please report any unusual behaviour to your supervisor.' },
  { id: 'pa6', speaker: 'host', act: 1, text: 'ATTENTION. The medical bay is unstaffed this rotation.' },
  { id: 'pa7', speaker: 'host', act: 1, text: 'Your safety is our second priority.' },
  { id: 'pa8', speaker: 'host', act: 1, text: 'ATTENTION. Feed cycle complete. Feed cycle complete.' },
  { id: 'pa9', speaker: 'host', act: 1, text: '- and we thank you for another productive season.' },
  { id: 'pa10', speaker: 'host', act: 1, text: 'ATTENTION. Do not approach the pens without a partner.' },
  { id: 'pa11', speaker: 'host', act: 1, text: 'Good morning, Hesper-4. Shift change is in effect.' },
  { id: 'pa12', speaker: 'host', act: 1, text: 'Reminder: the canteen closes at nineteen hundred.' },
  { id: 'pa13', speaker: 'host', act: 1, text: 'ATTENTION. Lift maintenance is scheduled. Thank you.' },
  { id: 'pa14', speaker: 'host', act: 1, text: 'Please keep the corridors clear of personal effects.' },
  { id: 'pa15', speaker: 'host', act: 1, text: 'Hesper-4 has been accident free for six months.' },
  { id: 'pa16', speaker: 'host', act: 1, text: 'ATTENTION. Deck lighting is in economy mode. Thank you.' },
  { id: 'pa17', speaker: 'host', act: 1, text: 'Reminder: hearing protection is available at the desk.' },
  { id: 'pa18', speaker: 'host', act: 1, text: 'A pleasant and productive shift to all of you.' },
  { id: 'pa19', speaker: 'host', act: 1, text: 'ATTENTION. Please log all pen counts before you leave.' },
  { id: 'pa20', speaker: 'host', act: 1, text: 'The company values every single one of you.' },
  { id: 'pa73', speaker: 'host', act: 1, text: 'ATTENTION. Visitors must be accompanied at all times.' },
  { id: 'pa74', speaker: 'host', act: 1, text: 'Reminder: the suggestion box is beside the lift.' },
  { id: 'pa75', speaker: 'host', act: 1, text: 'ATTENTION. Deck four is closed for cleaning. Thank you.' },

  
  { id: 'pa21', speaker: 'host', act: 2, text: 'ATTENTION. Overtime is mandatory this rotation.' },
  { id: 'pa22', speaker: 'host', act: 2, text: 'Reminder: absence without a note is deducted.' },
  { id: 'pa23', speaker: 'host', act: 2, text: 'ATTENTION. Processing quota unmet. Processing quota unmet.' },
  { id: 'pa24', speaker: 'host', act: 2, text: 'The intercom is for operational use only. Thank you.' },
  { id: 'pa25', speaker: 'host', act: 2, text: 'Reminder: incident reports are due by end of shift.' },
  { id: 'pa26', speaker: 'host', act: 2, text: 'ATTENTION. Rest breaks are suspended until further notice.' },
  { id: 'pa27', speaker: 'host', act: 2, text: 'Personal calls will be logged and charged.' },
  { id: 'pa28', speaker: 'host', act: 2, text: 'ATTENTION. Do not feed the stock by hand. It is noted.' },

  
  { id: 'pa29', speaker: 'host', act: 3, text: 'ATTENTION. Deck. Deck. Deck.' },
  { id: 'pa30', speaker: 'host', act: 3, text: 'Reminder: the time is. The time is.' },
  { id: 'pa31', speaker: 'host', act: 3, text: 'All personnel report to. Thank you.' },
  { id: 'pa32', speaker: 'host', act: 3, text: 'ATTENTION. Feed cycle complete. Feed cycle. Feed.' },
  { id: 'pa33', speaker: 'host', act: 3, text: 'Your safety is our. Priority.' },
  { id: 'pa34', speaker: 'host', act: 3, text: 'Hand contact with stock is permitted. Is not permitted.' },
  { id: 'pa35', speaker: 'host', act: 3, text: 'ATTENTION. Muster point is where you are standing.' },
  { id: 'pa36', speaker: 'host', act: 3, text: 'Please remain where you are. Please remain.' },
  { id: 'pa37', speaker: 'host', act: 3, text: 'This has been a recorded announcement. This has been.' },
  { id: 'pa38', speaker: 'host', act: 3, text: 'Good morning, Hesper-4. Good morning. Good morning.' },

  
  { id: 'pa39', speaker: 'emergency', act: 1, text: 'Pressure seal fault, deck two. Clear the corridor.' },
  { id: 'pa40', speaker: 'emergency', act: 1, text: 'Coolant leak, sub-level. Clear the corridor.' },
  { id: 'pa41', speaker: 'emergency', act: 1, text: 'Stand clear of the pens. Stand clear.' },
  { id: 'pa42', speaker: 'emergency', act: 1, text: 'Fire team to processing. Fire team to processing.' },
  { id: 'pa43', speaker: 'emergency', act: 1, text: 'Lockdown, section four. Lockdown.' },
  { id: 'pa44', speaker: 'emergency', act: 2, text: 'Containment fault, processing. This is not a drill.' },
  { id: 'pa45', speaker: 'emergency', act: 2, text: 'Seal the deck. Seal the deck.' },
  { id: 'pa46', speaker: 'emergency', act: 2, text: 'Do not use the lifts. Do not use the lifts.' },
  { id: 'pa47', speaker: 'emergency', act: 2, text: 'Muster is cancelled. Return to your stations.' },
  { id: 'pa48', speaker: 'emergency', act: 3, text: 'All decks. All decks. Lockdown.' },
  { id: 'pa49', speaker: 'emergency', act: 3, text: 'Do not open the cold store.' },
  { id: 'pa50', speaker: 'emergency', act: 3, text: 'Power to deck lighting has been withdrawn.' },
  { id: 'pa51', speaker: 'emergency', act: 3, fx: 'cut', text: 'This is not a drill. This is not a drill. This is not' },

  
  
  { id: 'pa52', speaker: 'survivor', act: 1, once: 1, text: 'Hello? Is this thing - hello? Is anyone on this channel?' },
  { id: 'pa53', speaker: 'survivor', act: 1, text: "We're in the cold store. Deck six. Please. Somebody." },
  { id: 'pa54', speaker: 'survivor', act: 1, fx: 'bang', text: "Don't open it. Don't open it. DON'T -" },
  { id: 'pa55', speaker: 'survivor', act: 1, text: "It's in the vent. It's in the vent, Marcus, it's -" },
  { id: 'pa56', speaker: 'survivor', act: 1, fx: 'bang', text: 'Get the door. GET THE DOOR!' },
  { id: 'pa57', speaker: 'survivor', act: 1, text: 'Is this going anywhere? Is anybody - okay. Okay.' },
  { id: 'pa58', speaker: 'survivor', act: 1, text: 'Tell Marion I - tell her I tried the lift.' },
  { id: 'pa59', speaker: 'survivor', act: 1, text: 'Stop banging. Stop banging, they can hear it.' },
  { id: 'pa60', speaker: 'survivor', act: 1, text: 'We counted eleven. We counted eleven and then we stopped.' },
  { id: 'pa61', speaker: 'survivor', act: 1, text: "Please. Please. I've got a kid on Luna." },
  { id: 'pa62', speaker: 'survivor', act: 1, fx: 'bang', text: "Doyle. Doyle, if that's you, open the hatch!" },
  { id: 'pa63', speaker: 'survivor', act: 1, text: "Whoever's got the pass card. Whoever's got it. Please." },
  { id: 'pa64', speaker: 'survivor', act: 1, text: "They're quiet now. Why are they quiet now." },
  { id: 'pa65', speaker: 'survivor', act: 1, text: "The lights keep - something's chewing the cable." },
  { id: 'pa66', speaker: 'survivor', act: 3, fx: 'cut', text: 'Hello? Hello? Hello? Hel-' },
  { id: 'pa67', speaker: 'survivor', act: 3, text: "Just static. It's just static now." },
  { id: 'pa68', speaker: 'survivor', act: 3, text: "If you can hear this, don't come down. Don't come down." },
  { id: 'pa69', speaker: 'survivor', act: 3, text: "I can see the lift. I can see it. I can't -" },
  { id: 'pa70', speaker: 'survivor', act: 3, text: 'Marcus? Marcus. Say something.' },
  { id: 'pa71', speaker: 'survivor', act: 3, text: 'Three of us. Two. Two of us.' },
  { id: 'pa72', speaker: 'survivor', act: 3, fx: 'bang', text: 'OPEN UP! Open up, open up, open -' },
  ...CALL_LINES,
]);


export const PA_SPEAKERS = Object.freeze(['host', 'emergency', 'survivor']);








export const PA_MIX = Object.freeze({
  1: { host: 0.8, emergency: 0.12, survivor: 0.5 },
  2: { host: 0.6, emergency: 0.25, survivor: 0.55 },
  3: { host: 0.4, emergency: 0.3, survivor: 0.7 },
});

export const BARKS = Object.freeze({
  
  
  hold: 3.4,
  
  
  gap: 2.2,
  
  
  perLine: 150,
  
  
  idleEvery: [42, 88],
  
  
  combatEvery: 11,
  
  
  
  
  
  
  
  paPerDeck: 20,
  
  
  
  sameSpeakerAgain: 0.35,
  
  
  answerAfter: 0.9,
  answerIn: 1.2,
  
  wayAfter: 2.5,
  
  findKeeps: 7,
  
  
  ownCallAfter: [1, 4],
});


export function createBarks(seed = 1) {
  const b = {
    seed: seed >>> 0,
    s: seed >>> 0,
    rnd: null,
    said: new Map(),      
    fired: new Set(),     
    t: 0,
    quietUntil: 0,
    combatUntil: 0,
    idleAt: BARKS.idleEvery[0],
    man: 'xander',        
    current: null,        
    
    
    level: 1,
    deckSaid: new Set(),  
    lastSpeaker: null,
    arrived: 0,           
    before: null,         
    reply: null,          
  };
  b.rnd = () => {
    b.s = (b.s + 0x6D2B79F5) >>> 0;
    let t = b.s;
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return b;
}










export function newDeck(b, level) {
  b.level = Math.max(1, level | 0);
  b.arrived = b.t;
  b.before = null;
  b.deckSaid = new Set();
  b.lastSpeaker = null;
  b.s = (b.seed ^ Math.imul(b.level, 0x9E3779B1)) >>> 0;
  return b;
}


export function paPoolFor(level) {
  const act = actFor(level);
  return PA_LINES.filter((l) => l.act <= act && (l.until == null || act <= l.until) && (l.deck == null || l.deck === level));
}


function drawFrom(b, pool) {
  
  
  
  const onces = pool.filter((l) => l.once);
  
  
  
  
  
  
  const fresh = pool.filter((l) => !b.said.has(l.id));
  let from;
  if (onces.length) from = onces;
  else if (fresh.length) from = fresh;
  else {
    const oldest = Math.min(...pool.map((l) => b.said.get(l.id)));
    from = pool.filter((l) => b.said.get(l.id) === oldest);
  }
  const total = from.reduce((a, l) => a + (l.weight ?? 1), 0);
  let r = b.rnd() * total;
  let pick = from[from.length - 1];
  for (const l of from) { r -= (l.weight ?? 1); if (r <= 0) { pick = l; break; } }
  return pick;
}





function drawPa(b, speaker = null, whole = true) {
  const act = actFor(b.level);
  const pool = paPoolFor(b.level)
    .filter((l) => whole || !l.deck)
    .filter((l) => !b.deckSaid.has(l.id))
    .filter((l) => !(l.once && b.fired.has(l.id)))
    .filter((l) => (b.t - (b.said.get(l.id) ?? -1e9)) > BARKS.perLine);
  if (!pool.length) return null;
  if (speaker) {
    const named = pool.filter((l) => l.speaker === speaker);
    if (named.length) return drawFrom(b, ownFirst(named));
  }
  
  
  
  const onces = pool.filter((l) => l.once);
  if (onces.length) return drawFrom(b, onces);
  const own = pool.filter((l) => l.deck);
  const heard = CALL_LINES.filter((l) => l.deck === b.level && b.deckSaid.has(l.id)).length;
  if (own.length && b.deckSaid.size >= (BARKS.ownCallAfter[heard] ?? Infinity)) return drawFrom(b, own);
  const mix = PA_MIX[act] || PA_MIX[3];
  const speakers = PA_SPEAKERS
    .map((sp) => ({ sp, w: (mix[sp] || 0) * (sp === b.lastSpeaker ? BARKS.sameSpeakerAgain : 1) }))
    .filter((x) => x.w > 0 && pool.some((l) => l.speaker === x.sp));
  if (!speakers.length) return drawFrom(b, pool);
  const total = speakers.reduce((a, x) => a + x.w, 0);
  let r = b.rnd() * total;
  let sp = speakers[speakers.length - 1].sp;
  for (const x of speakers) { r -= x.w; if (r <= 0) { sp = x.sp; break; } }
  return drawFrom(b, ownFirst(pool.filter((l) => l.speaker === sp)));
}


function ownFirst(lines) {
  const own = lines.filter((l) => l.deck);
  return own.length ? own : lines;
}


const fits = (l, held) => !l.held || (l.held === 'never' ? !held : !!held && (l.held === 'any' || l.held === held));










export function say(b, trigger, { who = 'xander', force = false, speaker = null, held = null, of = null, to = null, id = null, whole = true } = {}) {
  if (!force && b.t < b.quietUntil) return null;
  let pick;
  if (who === 'pa') {
    pick = (id && PA_LINES.find((l) => l.id === id)) || drawPa(b, speaker, whole);
    if (!pick) return null;
    b.deckSaid.add(pick.id);
    b.lastSpeaker = pick.speaker;
  } else {
    const pool = LINES_OF[b.man]
      .filter((l) => l.trigger === trigger || (trigger === 'paper' && ABOUT_PAPER.includes(l.id)))
      .filter((l) => fits(l, held))
      .filter((l) => (!l.of || l.of === of) && (!l.to || l.to === to))
      .filter((l) => (!l.deck || l.deck === b.level) && (!id || l.id === id))
      .filter((l) => !(l.once && b.fired.has(l.id)))
      .filter((l) => (b.t - (b.said.get(l.id) ?? -1e9)) > BARKS.perLine);
    if (!pool.length) return null;
    pick = drawFrom(b, pool);
  }

  b.said.set(pick.id, b.t);
  if (pick.once) b.fired.add(pick.id);
  b.quietUntil = b.t + BARKS.hold + BARKS.gap;
  b.current = { text: pick.text, from: b.t, until: b.t + BARKS.hold, who, speaker: pick.speaker || b.man, id: pick.id, trigger: pick.trigger || null };
  if (pick.text.length > CAPTION) b.current.parts = captionParts(pick.text);
  return pick;
}






export function speakAs(b, man) {
  b.man = man;
  if (b.current?.who !== 'xander' || b.current.speaker === man) return false;
  b.current = null;
  return true;
}

export const CAPTION = 58;   


function cut(s) {
  if (s.length <= CAPTION) return [s];
  const at = s.lastIndexOf(', ', CAPTION - 1) + 1 || Math.max(0, s.lastIndexOf(' and ', CAPTION)) || s.lastIndexOf(' ', CAPTION);
  return [s.slice(0, at), ...cut(s.slice(at + 1))];
}


export function captionParts(text) {
  const parts = [];
  const whole = text.match(/[^.!?]+(?:[.!?]+|$)/g).map((x) => x.trim());
  for (const s of whole.flatMap(cut)) {
    const last = parts.at(-1);
    if (last && last.length + 1 + s.length <= CAPTION) parts[parts.length - 1] = `${last} ${s}`; else parts.push(s);
  }
  return parts;
}


export function captionNow(c, t) {
  if (!c.parts) return c.text;
  let said = Math.max(0, (t - c.from) / (c.until - c.from)) * c.parts.join('').length;
  for (const p of c.parts) { if (said < p.length) return p; said -= p.length; }
  return c.parts.at(-1);
}


export const clipOf = (c) => (c.speaker === 'xander' ? `x_${c.id}` : c.id);


export const ABOUT_PAPER = Object.freeze(['idle5', 'idle2', 'idle6', 'idle9', 'idle13']);












export function stepBarks(b, dt, { busy = false, find = null, horse = null } = {}) {
  b.t += Math.max(0, dt);
  if (b.current && b.t > b.current.until) b.current = null;
  if (find) b.before = { id: find, t: b.t };
  const mayWay = b.t >= b.arrived + BARKS.wayAfter && !(horse === 'down' && b.level === 12);
  if (horse === 'waits' && !busy) return (mayWay && say(b, 'way')) || null;
  if (busy || horse === 'waits' || horse === 'fights') {
    b.reply = null;
    
    
    b.idleAt = Math.max(b.idleAt, b.t + 12);
    return null;
  }
  if (b.reply && b.t >= b.reply.at) {
    const line = say(b, 'answer', { to: b.reply.to });
    if (line || b.t > b.reply.at + BARKS.answerIn) b.reply = null;
    if (line) { b.idleAt = Math.max(b.idleAt, b.t + 12); return line; }
  }
  const seen = (mayWay && say(b, 'way')) 
    || (b.before && b.t - b.before.t < BARKS.findKeeps && say(b, 'find', { id: b.before.id }));
  if (seen) { b.reply = null; b.idleAt = Math.max(b.idleAt, b.t + 12); return seen; }
  if (b.t < b.idleAt) return null;
  const [lo, hi] = BARKS.idleEvery;
  b.idleAt = b.t + lo + b.rnd() * (hi - lo);
  return say(b, 'idle');
}


export function heard(b, id, seconds) {
  b.reply = { to: id, at: b.t + seconds + BARKS.answerAfter };
}


export function combatSay(b, trigger, { held = null, of = null } = {}) {
  if (b.t < b.combatUntil) return null;
  const line = say(b, trigger, { held, of });
  if (line) b.combatUntil = b.t + BARKS.combatEvery;
  return line;
}


const UNDER_A_BITE = Object.freeze(['hurt', 'lowHealth']);






export function breakOff(b) {
  const c = currentBark(b);
  if (!c || c.who !== 'xander' || UNDER_A_BITE.includes(c.trigger)) return false;
  b.current = null;
  b.quietUntil = b.t;
  return true;
}


export const tellsStory = (b) => ['way', 'find'].includes(currentBark(b)?.trigger);


export function currentBark(b) {
  return b.current && b.t <= b.current.until ? b.current : null;
}


export function sayingFor(b) {
  const c = currentBark(b);
  return c && c.who === 'xander' ? b.t - c.from : -1;
}






export const LOW_BOLTS = 10;
export const boltsLeft = (w) => (w.ammo || 0) + (w.reserve || 0);
export function ammoBark(was, now) {
  if (now <= 0) return was > 0 ? 'empty' : null;
  return now < LOW_BOLTS && was >= LOW_BOLTS ? 'lowAmmo' : null;
}
