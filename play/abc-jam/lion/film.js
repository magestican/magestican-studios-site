

export const KINDS = Object.freeze([
  'video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1.4D0028,mp4a.40.2', 'video/mp4',
  'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm',
]);

export function pickKind(Recorder) {
  if (typeof Recorder !== 'function' || !Recorder.isTypeSupported) return null;
  return KINDS.find((k) => Recorder.isTypeSupported(k)) ?? null;
}

export function canFilm(win = globalThis) {
  return Boolean(pickKind(win.MediaRecorder) && win.HTMLCanvasElement?.prototype.captureStream);
}


export const insideApp = (ua) => /MicroMessenger|xhs|discover\/|bili|Weibo|QQ\/|aweme|baiduboxapp/i.test(ua);

export const fileName = (chars, kind) => `lion-${chars.join('')}.${kind.includes('mp4') ? 'mp4' : 'webm'}`;


export function record(canvas, sound, kind) {
  const stream = canvas.captureStream(30);
  for (const track of sound.getAudioTracks()) stream.addTrack(track);
  const rec = new MediaRecorder(stream, { mimeType: kind, videoBitsPerSecond: 5_000_000, audioBitsPerSecond: 160_000 });
  const parts = [];
  rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
  const ended = new Promise((resolve, reject) => {
    rec.onstop = () => resolve(new Blob(parts, { type: kind.split(';')[0] }));
    rec.onerror = (e) => reject(e.error ?? new Error('the recorder stopped'));
  });
  ended.catch(() => {});
  let rolls = false;
  rec.onstart = () => { rolls = true; };
  rec.start(500);
  const close = () => { if (rec.state !== 'inactive') rec.stop(); stream.getVideoTracks().forEach((t) => t.stop()); };
  return { stop() { close(); return ended; }, cancel: close, rolls: () => rolls };
}

const FRAME = 33;






export async function rolling(canvas, sound, kind, { hold, alive, patience = 6000 }) {
  for (const film of [false, true]) {
    const take = record(canvas, sound, kind);
    const began = performance.now();
    while (alive() && !take.rolls() && performance.now() - began < patience) {
      hold();
      await new Promise((done) => { setTimeout(done, FRAME); });
    }
    if (film && alive()) return take;
    take.cancel();
    if (!alive()) return null;
  }
  return null;
}
