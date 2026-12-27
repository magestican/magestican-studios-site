
import { leafYaw } from './layout.js';
import { heightAt } from './leafBites.js';

const BROWN = [1.05, 0.46, 0.5]; 
export function wearOf(k) {
  return { color: BROWN.map((v) => 1 + (v - 1) * k), wide: 1 - 0.38 * k, high: 1 - 0.22 * k, lean: 0.8 * k };
}

export function wornSpot(l) {
  const { high, lean } = wearOf(1), half = (heightAt(l.kind, 1) * high) / 2, side = Math.sin(lean) * half, yaw = leafYaw(l);
  return { x: l.x - side * Math.cos(yaw), y: Math.cos(lean) * half, z: l.y + side * Math.sin(yaw), size: half * 1.25 };
}
