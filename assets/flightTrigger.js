




export const RISE = 1.6; 
export const LAND = 0.45;
export const FAR = 0.9; 

export function flickTrigger() {
  let armed = false;
  let run = 0;
  return {
    touch() { armed = true; },
    risen() { armed = false; run = 0; },
    
    step(dy, v, height) {
      
      if (v < LAND || dy * run < 0) run = 0;
      run += dy;
      return armed && v > RISE && Math.abs(run) > FAR * height;
    },
  };
}
