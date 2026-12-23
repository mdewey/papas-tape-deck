import { useEffect, useSyncExternalStore } from 'react';
import {
  castTape,
  getSnapshot,
  playOrPause,
  requestSession,
  seekTo,
  setVolume,
  skip,
  startCast,
  stopCasting,
  subscribe,
  toggleMute,
} from './castStore';

export const castActions = {
  castTape,
  playOrPause,
  requestSession,
  seekTo,
  setVolume,
  skip,
  stopCasting,
  toggleMute,
};

/** Live Chromecast state plus the actions to control it. */
export function useCast() {
  useEffect(() => {
    startCast();
  }, []);
  const state = useSyncExternalStore(subscribe, getSnapshot);
  return { ...state, ...castActions };
}

/** Seconds → "m:ss" or "h:mm:ss". */
export function formatTime(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}
