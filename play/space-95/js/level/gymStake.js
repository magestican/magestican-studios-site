







import { levelBuilder } from './dsl.js';

export function buildStakeGym() {
  const L = levelBuilder({ id: 97, name: 'Stake gym', height: 30, pitCost: 'none' });
  L.wall(0, 80, 0, 2).wall(0, 1, 2, 30).wall(79, 80, 2, 30);
  L.spawnAt(3, 2);
  L.wall(8, 10, 2, 8);
  L.wall(20, 22, 2, 11);
  L.ledge(31, 35, 7);
  L.putAt('pillbug', 44, 2);
  L.putAt('aphid', 49, 2);
  L.putAt('pillbug', 54, 2, { stompProof: true });
  L.wall(62, 64, 2, 8).slick(62, 64, 2, 8);
  L.putAt('finish', 76, 2, { name: 'gym end' });
  return L.build();
}
