




import * as THREE from 'three';
import { createLiveBody } from './liveBody.js';


export const GUN_GRIP = Object.freeze([-0.05, 0, -0.078]);

export const MATE_LIVE = Object.freeze(new Set(['idle', 'walk', 'walkAim', 'sprint', 'aim']));

const ARMS_UP = 0.3;


export function createMateLive(bake, headMid) {
  const him = createLiveBody(bake, headMid);
  const grip = new THREE.Vector3(); let was = null;

  
  const inHand = (tool, m) => {
    tool.visible = m.aim > ARMS_UP && !him.letting;
    tool.rotation.set(0, 0.02 + 0.76 * (1 - m.aim), 0);
    tool.position.fromArray(m.hand).sub(grip.fromArray(GUN_GRIP).applyEuler(tool.rotation));
  };

  return {
    him,
    



    draw(dt, { x, z, yaw, clip, speed = 0, wound = 0 }, frame, tool) {
      const at = was || { x, z }; was = { x, z };
      if (!MATE_LIVE.has(clip)) {
        
        him.show(dt, frame, false);
        tool.visible = false;
        return null;
      }
      const dx = x - at.x; const dz = z - at.z;   
      const m = him.move(dt, {
        x, z, yaw, ground: Math.hypot(dx, dz), speed, moving: clip !== 'idle' && clip !== 'aim', running: clip === 'sprint',
        backing: clip !== 'sprint' && dz * Math.cos(yaw) - dx * Math.sin(yaw) < -1e-5,
        aim: clip === 'aim' || clip === 'walkAim' ? 1 : 0, look: 0, wound, wallLeft: null, shot: false, kick: 0,
      });
      inHand(tool, m);
      return m;
    },
    
    head(nape, live) {
      if (live) { nape.position.copy(him.head.at); nape.quaternion.copy(him.head.turn); }
      him.headAfter(nape);
    },
    
    gone() { was = null; him.cut(); },
  };
}
