








const L = (who, text) => ({ who, text });
const N = (text) => ({ text });

export const SCENES = [
  {
    title: 'Prologue',
    lines: [
      N('The sun is sliding down behind the roofs of Candlemere.'),
      L('Pell', "It's getting smaller. Is it supposed to get smaller?"),
      L('Juno', 'Nobody in Candlemere has seen a sunset in forty years. Not one person.'),
      N('The last red edge sinks. A single spark drops off it, falls across the sky and vanishes into a chimney.'),
      L('Ivy', 'Something fell! Did you see it? Something fell off the sun!'),
      L('Juno', 'That spark fell off the sun. Can the sun rise without it?'),
      L('Maud', "No. The sun can't rise without its ember. So the ember has to climb back."),
      L('Maud', "Don't let it stop. If it sits still, it goes cold. The higher it bounces, the hotter it gets."),
      L('Ivy', "Go on, then. Up you go. We'll be right under you."),
    ],
  },
  {
    title: 'Bell Shafts',
    lines: [
      N('The ember pops out of a chimney top, glowing orange now. Below, the dark is filling the streets like water.'),
      L('Tam', 'The Dusk is coming up. It used to come down. Now it\'s coming up.'),
      L('Pell', "Can we stop saying things like that? It's already very dark."),
      L('Ivy', "Someone's ringing the bells. One after another, all the way up."),
      L('Vesper', "Follow the bells, little light. I'll ring the bells to show you the way."),
      L('Vesper', 'I kept the sun in a box for forty years. I can ring a few bells for it.'),
    ],
  },
  {
    title: 'The Falling Spire',
    lines: [
      N('The ember is yellow now, almost too bright to look at. Above it, the cracked Sun Spire groans.'),
      L('Tam', "The Spire's moving. That's not wind. The whole top is coming down."),
      L('Pell', "Right on the ember? Tonight? That's very bad timing."),
      L('Maud', 'Then it climbs the falling bits. Up is up.'),
      L('Ivy', "Keep going! Bounce on the big pieces! Don't look down!"),
    ],
  },
  {
    title: 'Summit',
    lines: [
      N('The ember bursts out of the top of the falling Spire, white-hot, and shoots into the cloud over the city.'),
      L('Pell', "It's white. The higher it bounced, the hotter it got. Red, then orange, then yellow, and now white."),
      L('Juno', 'Higher. Come on. Higher.'),
    ],
  },
];

export const ENDING = {
  title: 'Dawn',
  lines: [
    N('The cloud splits open around the ember. Above it, the edge of the sky turns gold.'),
    N('Dawn. The sun climbs up over the hills and lights every roof in Candlemere. The ember is part of it now.'),
    L('Ivy', 'It broke through the cloud. The sun came up at dawn, just like it should.'),
    L('Pell', "Do we have to do this every night? Because I'd like some warning."),
    L('Maud', "The sun's learned the way now. It'll remember."),
    L('Juno', "Maud? Your lamp's empty again."),
    L('Maud', "Good. It's where it's meant to be."),
  ],
};


export const sceneFor = (st) => (st.screen === 'dawn' ? ENDING : SCENES[st.climb] ?? null);
