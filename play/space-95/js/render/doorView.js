



import * as THREE from 'three';
import { DOOR } from '../sim/doors.js';

const GLOW = 0xff9a2e;
const ARROW = 0xfff1c9;
const ARROW_Y = 2.3; 


export function createDoorView(scene, level) {
  if (!level.doors) return null;
  const map = glowTexture();
  const items = level.doors.map((d) => {
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, 2.6),
      new THREE.MeshBasicMaterial({ color: GLOW, map, transparent: true, opacity: 0.85, depthWrite: false }),
    );
    glow.position.set(d.x, d.y + 1.2, -0.3);
    const tri = new THREE.Shape();
    tri.moveTo(-0.22, 0);
    tri.lineTo(0.22, 0);
    tri.lineTo(0, 0.28);
    tri.closePath();
    const arrow = new THREE.Mesh(new THREE.ShapeGeometry(tri), new THREE.MeshBasicMaterial({ color: ARROW, depthWrite: false }));
    arrow.position.set(d.x, d.y + ARROW_Y, 0.6);
    arrow.visible = false;
    scene.add(glow, arrow);
    return { d, glow, arrow };
  });
  return {
    
    update(p, time, still) {
      const swell = still ? 0 : Math.sin(time * Math.PI);
      for (const { d, glow, arrow } of items) {
         (glow.material).opacity = 0.8 + 0.15 * swell;
        arrow.visible = !p.door && p.grounded && Math.abs(p.x - d.x) <= DOOR.HALF_W && Math.abs(p.y - d.y) < 1;
        arrow.position.y = d.y + ARROW_Y + (still ? 0 : 0.08 * swell);
      }
    },
  };
}


function glowTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 96;
  const g =  (c.getContext('2d'));
  const r = g.createRadialGradient(32, 70, 2, 32, 62, 40);
  r.addColorStop(0, 'rgba(255,255,255,0.95)');
  r.addColorStop(0.45, 'rgba(255,255,255,0.45)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 96);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
