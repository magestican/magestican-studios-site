






const HOME = new URL('../vendor/mediapipe/', import.meta.url);
const EVERY_MS = 45; 





export async function openFace(video, { onScores, onFace }) {
  const failed = (stage) => (e) => { throw Object.assign(new Error(`${stage}: ${e?.message ?? e}`), { stage }); };
  
  const camera = Promise.resolve()
    .then(() => navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } }))
    .catch(failed('camera'));
  const reader = import('../vendor/mediapipe/vision_bundle.mjs')
    .then(({ FaceLandmarker }) => FaceLandmarker.createFromOptions(
      { wasmLoaderPath: new URL('vision_wasm_internal.js', HOME).href, wasmBinaryPath: new URL('vision_wasm_internal.wasm', HOME).href },
      { baseOptions: { modelAssetPath: new URL('face_landmarker.task', HOME).href, delegate: 'CPU' }, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true },
    ))
    .catch(failed('reader'));
  reader.catch(() => {}); 
  const stream = await camera;
  const letGo = () => { for (const t of stream.getTracks()) t.stop(); video.srcObject = null; };
  let marker;
  try {
    video.srcObject = stream;
    await video.play();
    marker = await reader;
  } catch (e) { letGo(); throw e; }

  let running = true;
  let last = 0;
  let there = null;
  const look = () => {
    if (!running) return;
    requestAnimationFrame(look);
    const ms = performance.now();
    if (ms - last < EVERY_MS || video.readyState < 2 || document.hidden) return;
    last = ms;
    const shapes = marker.detectForVideo(video, ms).faceBlendshapes?.[0]?.categories;
    if (Boolean(shapes) !== there) onFace(there = Boolean(shapes));
    if (!shapes) return;
    onScores(ms, Object.fromEntries(shapes.map((c) => [c.categoryName, c.score])));
  };
  requestAnimationFrame(look);
  return { stop() { running = false; letGo(); marker.close(); } };
}
