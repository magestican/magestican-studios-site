







export function resumeDepth({ mode, won, depthIndex }) {
  if (won || mode !== 'dive') return null;
  return depthIndex > 0 ? depthIndex : null;
}
