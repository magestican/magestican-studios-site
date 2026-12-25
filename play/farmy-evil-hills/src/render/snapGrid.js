












import * as THREE from 'three';

export const SNAP_LONG = 640;
export const SNAP_SHORT = 480;

class SharedGrid extends THREE.Vector2 { clone() { return this; } }
export const SNAP_GRID = new SharedGrid(SNAP_LONG, SNAP_SHORT);


export function turnSnapGrid(aspect) {
  if (aspect < 1) SNAP_GRID.set(SNAP_SHORT, SNAP_LONG); else SNAP_GRID.set(SNAP_LONG, SNAP_SHORT);
}
