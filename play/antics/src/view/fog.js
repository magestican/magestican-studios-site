


import * as THREE from 'three';
import { MODULE } from '../sim/home.js';
import { GLASS } from './layout.js';

const W = 512, H = 384, PX = W / MODULE.w, BEADS = 420; 
const COMES = 5, GOES = 0.9, DRY = 6; 
const hash = (n) => { const s = Math.sin(n * 127.1 + 9.2) * 43758.5453; return s - Math.floor(s); };


export const onSheet = (f, x, y) => ({ x: (x - f.x0) * PX, y: (f.y0 - y) * (H / MODULE.h) });

export class Fog {
  constructor(scene) { this.scene = scene; this.up = 0; }
  make() {
    const el = document.createElement('canvas'); el.width = W; el.height = H;
    this.g = el.getContext('2d'); this.map = new THREE.CanvasTexture(el); this.map.colorSpace = THREE.SRGBColorSpace; this.map.generateMipmaps = false; this.map.minFilter = THREE.LinearFilter;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(MODULE.w, MODULE.h), new THREE.MeshBasicMaterial({ map: this.map, transparent: true, depthWrite: false, toneMapped: false }));
    this.mesh.renderOrder = 6; this.scene.add(this.mesh);
  }
  
  breathe() {
    const { g } = this;
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(232,243,247,0.8)'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { 
      const x = hash(i) * W, y = hash(i + 0.3) * H, r = 50 + hash(i + 0.6) * 90, a = g.createRadialGradient(x, y, 0, x, y, r);
      a.addColorStop(0, i % 2 ? 'rgba(255,255,255,0.22)' : 'rgba(205,224,232,0.3)'); a.addColorStop(1, 'rgba(230,242,247,0)'); g.fillStyle = a; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (let i = 0; i < BEADS; i++) { const r = 0.5 + hash(i + 0.5) ** 4 * 1.3; g.fillStyle = 'rgba(255,255,255,0.32)'; g.beginPath(); g.arc(hash(i + 0.1) * W, hash(i + 0.7) * H, r, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'destination-out'; 
    for (const [x0, y0, x1, y1] of [[0, 0, 20, 0], [W, 0, W - 20, 0], [0, 0, 0, 20], [0, H, 0, H - 20]]) { const a = g.createLinearGradient(x0, y0, x1, y1); a.addColorStop(0, 'rgba(0,0,0,0.5)'); a.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = a; g.fillRect(0, 0, W, H); }
    this.done = 0; this.map.needsUpdate = true;
  }
  wipe(f) {
    const { g } = this;
    for (; this.done < f.strokes.length; this.done++) {
      const s = f.strokes[this.done], p = onSheet(f, s.x, s.y), r = s.r * PX, a = g.createRadialGradient(p.x, p.y, r * 0.72, p.x, p.y, r * 1.12);
      a.addColorStop(0, 'rgba(0,0,0,1)'); a.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = a; g.beginPath(); g.arc(p.x, p.y, r * 1.12, 0, 7); g.fill();
      this.map.needsUpdate = true;
    }
  }
  
  draw(c, dt, still, night, front) {
    const f = c.fog;
    if (!f && !this.up) { if (this.mesh) this.mesh.visible = false; return; }
    if (!this.mesh) this.make();
    if (f && f !== this.was) { this.was = f; this.up = 0; this.breathe(); this.mesh.position.set(f.x0 + MODULE.w / 2, f.y0 - MODULE.h / 2, GLASS + 0.3); }
    this.wipe(this.was);
    this.up = still ? (f ? 1 : 0) : Math.max(0, Math.min(1, this.up + (f ? dt / COMES : -dt / (this.was.helped ? GOES : DRY))));
    this.mesh.visible = front && this.up > 0; this.mesh.material.opacity = this.up;
    this.mesh.material.color.setRGB(1 - 0.55 * night, 1 - 0.48 * night, 1 - 0.3 * night);
  }
}
