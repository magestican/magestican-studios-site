






const twenty = s => s.split(' ').flatMap(k => { const card = k.replace('*', ''); return [{ card, gold: k !== card }, { card, gold: false }]; });

export const GUESTS = {
  nuno: { own: ['wolf', 'pawn', 'bell'], slack: .2, likes: { fight: 3, unit: .9, hand: .7 },
    deck: twenty('wolf pawn bell stag jelly knight moth bolt queen weaver') },
  hermes: { own: ['weaver', 'thread', 'ferry'], sign: 'ferry', slack: .05, likes: { fight: -9, shrine: 1.3 },
    deck: twenty('weaver thread ferry wolf jelly knight moth stag queen pawn') },
  dice: { own: ['rose', 'moth', 'bolt'], slack: .3, likes: { spend: 1.2, gold: 3, hand: .4 },
    deck: twenty('rose* moth* bolt* jelly bell pawn giant queen knight wolf') },
  pupil: { own: ['bolt', 'root', 'sphinx'], slack: .08, likes: { wait: 6, hand: 1.2 },
    deck: twenty('bolt* root sphinx* thread stag knight moth queen ferry jelly') },
  rampsinitos: { own: ['giant', 'stag', 'basilisk'], slack: .12, likes: { stay: 5, fight: -2, shrine: 1.5 },
    deck: twenty('giant* stag* basilisk root knight sphinx weaver jelly bell moth') },
  fernando: { own: ['knight', 'jelly', 'queen'], slack: .09, likes: { unit: .75, gems: 1.2, shrine: 1.3 },
    deck: twenty('knight* jelly* queen* moth pawn basilisk wolf ferry stag bolt') },
};

export const SEATS = ['nuno', 'hermes', null, 'dice', 'pupil', null, 'rampsinitos', 'fernando', null];
