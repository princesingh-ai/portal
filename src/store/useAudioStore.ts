import AudioRecorderPlayer from 'react-native-audio-recorder-player';
import {create} from 'zustand';

const player = new AudioRecorderPlayer();
let listenerAttached = false;

type AudioState = {
  /** Bubble id currently playing; only one voice note plays at a time. */
  playingId: string | null;
  positionMs: number;
  durationMs: number;
  play: (id: string, url: string) => Promise<void>;
  stop: () => Promise<void>;
};

export const useAudioStore = create<AudioState>((set, get) => ({
  playingId: null,
  positionMs: 0,
  durationMs: 0,

  play: async (id, url) => {
    await player.stopPlayer().catch(() => {});
    set({playingId: id, positionMs: 0, durationMs: 0});

    if (!listenerAttached) {
      listenerAttached = true;
      player.addPlayBackListener(event => {
        if (!get().playingId) {
          return;
        }
        if (event.duration > 0 && event.currentPosition >= event.duration) {
          player.stopPlayer().catch(() => {});
          set({playingId: null, positionMs: 0, durationMs: 0});
          return;
        }
        set({
          positionMs: event.currentPosition,
          durationMs: event.duration,
        });
      });
    }

    await player.startPlayer(url);
  },

  stop: async () => {
    await player.stopPlayer().catch(() => {});
    set({playingId: null, positionMs: 0, durationMs: 0});
  },
}));
