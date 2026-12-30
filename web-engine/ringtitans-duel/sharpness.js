
const LONG = .2;        
const LONG_RUN = 3;     
                        
const FLOOR = .8, STEP = .82, BUDGET = .023, PATIENCE = 1.5;

export function makeSharpness(scale) {
  let slow = 0, late = 0, run = 0;
  const lower = () => { slow = late = run = 0; if (scale <= FLOOR) return false; scale = Math.max(FLOOR, scale * STEP); return true; };
  return {
    get scale() { return scale; },
    get slow() { return slow; },
    
    frame(raw) {
      if (raw >= LONG) return ++run >= LONG_RUN && lower();
      run = 0; slow = (slow || .016) * .97 + raw * .03;
      return slow > BUDGET && (late += raw) > PATIENCE && lower();
    },
  };
}
