



import * as THREE from 'three';

export const MOON_AT = [0.37, 0.79]; 


export function moonOf(picture) {
  const { repeat: r, offset: o } = picture;
  return r.x < 0.999 ? { at: MOON_AT, top: 0.85 } : { at: [MOON_AT[0], o.y + r.y * 0.875], top: Math.max(0.85, o.y + r.y * 0.935) };
}
export class NightRoom {
  constructor(scene, picture) {
    this.picture = picture;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: { map: { value: picture }, at: { value: picture.matrix }, night: { value: 0 }, red: { value: 0 }, moon: { value: new THREE.Vector2(...MOON_AT) }, day: { value: 1 }, cloth: { value: 0 }, wet: { value: 0 }, time: { value: 0 }, top: { value: 0.85 } },
      vertexShader: 'varying vec2 v; uniform mat3 at; void main() { v = (at * vec3(uv, 1.0)).xy; gl_Position = vec4(position.xy, 1.0, 1.0); }',
      fragmentShader: `uniform sampler2D map; uniform float night, red, day, top, cloth, wet, time; uniform vec2 moon; varying vec2 v;
        float box(vec2 a, vec2 b) { vec2 s = smoothstep(a - 0.016, a + 0.016, v) * (1.0 - smoothstep(b - 0.016, b + 0.016, v)); return s.x * s.y; }
        float star(vec2 p, float r) { vec2 q = (v - p) * vec2(4.0 / 3.0, 1.0); return 1.0 - smoothstep(-0.0008, 0.0008, length(q) - r * (0.72 + 0.28 * cos(5.0 * atan(q.x, q.y)))); }
        float rnd(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float drops(vec2 p, vec2 cell, float speed) { // one drop with its trail in each cell; every column runs at its own pace
          vec2 q = p / cell; float col = floor(q.x), pace = 0.6 + 0.8 * rnd(vec2(col, 3.0)); q.y += time * speed * pace + 7.0 * rnd(vec2(col, 1.0));
          vec2 f = fract(q); float r = rnd(vec2(col, floor(q.y))), x = abs(f.x - 0.3 - 0.4 * r);
          return step(0.25, r) * (smoothstep(0.16, 0.05, length(vec2(x, (f.y - 0.18) * cell.y / cell.x))) + 0.45 * smoothstep(0.09, 0.02, x) * smoothstep(0.12, 0.2, f.y) * (1.0 - smoothstep(0.2, 0.95, f.y)));
        }
        void main() {
          vec3 c = texture2D(map, v).rgb; float l = dot(c, vec3(0.3, 0.6, 0.1));
          float pane = box(vec2(0.13, 0.71), vec2(0.25, top)) + box(vec2(0.305, 0.71), vec2(0.425, top)) + 0.6 * (box(vec2(0.13, 0.5), vec2(0.25, 0.65)) + box(vec2(0.305, 0.5), vec2(0.425, 0.65))), d = length((v - moon) * vec2(4.0 / 3.0, 1.0));
          vec3 dark = l * vec3(0.035, 0.06, 0.17) + pane * vec3(0.06, 0.13, 0.32);
          dark = mix(dark, dark * vec3(0.7, 0.4, 0.4), red); // the walls only: the moon is out of doors
          vec3 light = c * day * mix(vec3(1.0), vec3(1.12, 0.72, 0.62), min(1.0, night * 3.0)); // the last of the sun is rosy, and not grey
          float up = smoothstep(0.55, 1.0, night);
          vec3 moonlight = vec3(0.8, 0.86, 0.9) * (1.0 - smoothstep(0.024, 0.034, d)) + vec3(0.05, 0.08, 0.16) * exp(-d * 16.0);
          vec3 room = mix(light, dark, night) + up * moonlight;
          if (wet > 0.0) { // the light of a rainy day, and water on every pane
            float g = dot(room, vec3(0.3, 0.6, 0.1)), glass = min(1.0, pane * 1.7); vec2 p = v * vec2(4.0 / 3.0, 1.0);
            room = mix(room, mix(room, vec3(g), 0.55) * vec3(0.78, 0.91, 1.08), wet);
            vec3 sky = mix(vec3(0.36, 0.50, 0.66), vec3(0.09, 0.16, 0.32), night) * (0.75 + 0.5 * min(g, 0.35)); // no moon through the clouds
            float run = min(1.0, drops(p, vec2(0.021, 0.10), 1.1) + 0.8 * drops(p + 0.37, vec2(0.013, 0.07), 1.9));
            room = mix(room, mix(sky, mix(vec3(0.93, 0.98, 1.0), vec3(0.45, 0.6, 0.85), night), run * 0.85), wet * glass);
          }
          if (cloth > 0.0) { // the blind (NIGHT-5): dark blue with a printed moon and stars, and round its edges a line of the day that is still out there
            float low = mix(top + 0.02, 0.485, cloth), hem = low + 0.007 * sin(v.x * 70.0), x = smoothstep(0.105, 0.109, v.x) * (1.0 - smoothstep(0.446, 0.450, v.x));
            float on = x * smoothstep(hem - 0.002, hem + 0.002, v.y) * (1.0 - smoothstep(top + 0.018, top + 0.022, v.y));
            float print = max((1.0 - smoothstep(0.030, 0.034, d)) * smoothstep(0.026, 0.030, length((v - moon - vec2(0.012, 0.01)) * vec2(4.0 / 3.0, 1.0))),
              max(max(star(vec2(0.15, top - 0.03), 0.013), star(vec2(0.215, top - 0.065), 0.016)), max(max(star(vec2(0.285, top - 0.025), 0.011), star(vec2(0.30, top - 0.085), 0.012)), max(star(vec2(0.145, top - 0.10), 0.010), star(vec2(0.42, top - 0.10), 0.011)))));
            vec3 blind = mix(vec3(0.045, 0.085, 0.27), vec3(0.95, 0.78, 0.36), print) * (0.88 + 0.12 * sin(v.x * 140.0)) * mix(day, 0.85, night);
            blind = mix(blind, blind * vec3(0.9, 0.4, 0.4), red);
            vec2 past = max(max(vec2(0.1075, hem) - v, v - vec2(0.448, top + 0.02)), 0.0); // the day comes round its edges
            float rod = smoothstep(0.092, 0.095, v.x) * (1.0 - smoothstep(0.460, 0.463, v.x)) * (1.0 - smoothstep(0.006, 0.008, abs(v.y - top - 0.022)));
            room = mix(room + vec3(1.0, 0.62, 0.22) * exp(-length(past) * 130.0) * 0.55 * night * smoothstep(0.6, 1.0, cloth), blind, on);
            room = mix(room, vec3(0.30, 0.13, 0.05) * mix(day, 0.6, night) * (1.3 - 60.0 * abs(v.y - top - 0.024)), rod * min(1.0, cloth * 8.0));
          }
          gl_FragColor = vec4(room, 1.0);
          #include <colorspace_fragment>
        }`,
      depthTest: false, depthWrite: false, toneMapped: false,
    }));
    this.mesh.renderOrder = -1; this.mesh.frustumCulled = false; this.mesh.visible = false; 
    scene.add(this.mesh);
  }
  
  set(night, red, day, cloth = 0, wet = 0) {
    const u = this.mesh.material.uniforms; u.night.value = night; u.red.value = red; u.day.value = day; u.cloth.value = cloth; u.wet.value = wet;
    const m = moonOf(this.picture); u.moon.value.set(...m.at); u.top.value = m.top;
    this.mesh.visible = night > 0 || cloth > 0 || wet > 0;
  }
}
