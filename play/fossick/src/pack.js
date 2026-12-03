



export const perCube = (array, size) => ({ array, size, out: new Float32Array(array.length), needsUpdate: true });

export class Packer {
  constructor(n) { this.n = n; this.list = new Int32Array(n); this.count = 0; }

  
  
  pack(matrices, out, values) {
    const { n, list } = this;
    let k = 0, other = false;
    for (let i = 0, m = 0; i < n; i++, m += 16) {
      if (!(matrices[m] || matrices[m + 1] || matrices[m + 2])) continue;
      if (list[k] !== i) { list[k] = i; other = true; }
      for (let e = 0, t = k * 16; e < 16; e++) out[t + e] = matrices[m + e];
      k++;
    }
    if (k !== this.count) { this.count = k; other = true; }
    const fresh = [];
    for (const v of values) {
      if (!other && !v.needsUpdate) continue;
      const { array, size } = v;
      for (let j = 0, t = 0; j < k; j++) for (let e = 0, s = list[j] * size; e < size; e++) v.out[t++] = array[s + e];
      v.needsUpdate = false;
      fresh.push(v);
    }
    return fresh;
  }
}
