




export function friendGone({ watching, hosting, gone, seats, peers, me }) {
  if (watching || !hosting || !gone || !seats?.includes(me)) return false;
  return gone !== me && seats.includes(gone) && !peers.includes(gone);
}


export const wonByLeaving = (game, mySeat) => (game.over ? game : { ...game, over: true, loser: 1 - mySeat, reason: 'left' });


export const greeting = (match) => (match?.log?.length ? 'friendBack' : 'joined');
