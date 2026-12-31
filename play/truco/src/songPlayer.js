






import { createLobbyMusic } from '../../../web-engine/audio/lobbyMusic.js';


export function createSongPlayer(options, create = createLobbyMusic) {
  let song = null;
  return {
    async play() {
      song ??= create(options);
      const mine = song;
      const playing = await mine.play();
      
      if (mine !== song) { mine.stop({ fade: 0.05 }); return false; }
      return playing;
    },
    stop(how) {
      const mine = song;
      song = null;
      mine?.stop(how);
    },
    state: () => song?.state() ?? null,
  };
}
