// One shared Chromecast connection for the whole app.
// Components read it with the useCast() hook (see useCast.ts).

const SDK_URL =
  'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1';

// The SDK only works in Chrome / Edge. Other browsers may never call back,
// so give up after this long and hide the Cast UI.
const SDK_TIMEOUT_MS = 10000;

export interface CastSnapshot {
  /** SDK loaded and usable in this browser. */
  available: boolean;
  /** At least one Cast device found on the network. */
  devicesAvailable: boolean;
  connecting: boolean;
  connected: boolean;
  deviceName: string | null;
  /** Bumps each time the user starts a brand-new session (not a resume). */
  sessionStartCount: number;
  isMediaLoaded: boolean;
  isPaused: boolean;
  isBuffering: boolean;
  isMuted: boolean;
  canSeek: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  /** Id of the tape playing on the TV, if it was sent by this app. */
  tapeId: string | null;
  title: string | null;
}

export interface CastTapeRequest {
  tapeId: string;
  title: string;
  audioUrl: string;
  imageUrl?: string;
  startTime?: number;
}

const initialSnapshot: CastSnapshot = {
  available: false,
  devicesAvailable: false,
  connecting: false,
  connected: false,
  deviceName: null,
  sessionStartCount: 0,
  isMediaLoaded: false,
  isPaused: true,
  isBuffering: false,
  isMuted: false,
  canSeek: false,
  currentTime: 0,
  duration: 0,
  volume: 1,
  tapeId: null,
  title: null,
};

let snapshot: CastSnapshot = initialSnapshot;
const listeners = new Set<() => void>();
let player: cast.framework.RemotePlayer | null = null;
let controller: cast.framework.RemotePlayerController | null = null;
let started = false;

function update(patch: Partial<CastSnapshot>) {
  snapshot = { ...snapshot, ...patch };
  listeners.forEach(l => l());
}

function receiverAppId(): string {
  // Set NX_CAST_RECEIVER_APP_ID to use a custom TV page later (Option B).
  return (
    process.env['NX_CAST_RECEIVER_APP_ID'] ||
    chrome.cast.media.DEFAULT_MEDIA_RECEIVER_APP_ID
  );
}

function readPlayer() {
  if (!player) return;
  const info = player.mediaInfo;
  update({
    isMediaLoaded: player.isMediaLoaded,
    isPaused: player.isPaused,
    isBuffering: player.playerState === chrome.cast.media.PlayerState.BUFFERING,
    isMuted: player.isMuted,
    canSeek: player.canSeek,
    currentTime: player.currentTime || 0,
    duration: player.duration || info?.duration || 0,
    volume: player.volumeLevel ?? 1,
    tapeId: info?.customData?.tapeId ?? null,
    title: info?.metadata?.title ?? null,
  });
}

function readCastState(state: cast.framework.CastState) {
  const C = cast.framework.CastState;
  const context = cast.framework.CastContext.getInstance();
  const connected = state === C.CONNECTED;
  update({
    devicesAvailable: state !== C.NO_DEVICES_AVAILABLE,
    connecting: state === C.CONNECTING,
    connected,
    deviceName: connected
      ? context.getCurrentSession()?.getCastDevice().friendlyName ?? 'TV'
      : null,
  });
}

function setUp() {
  const context = cast.framework.CastContext.getInstance();
  context.setOptions({
    receiverApplicationId: receiverAppId(),
    // Reconnect automatically after a page reload.
    autoJoinPolicy: chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED,
  });

  player = new cast.framework.RemotePlayer();
  controller = new cast.framework.RemotePlayerController(player);
  controller.addEventListener(
    cast.framework.RemotePlayerEventType.ANY_CHANGE,
    readPlayer
  );

  context.addEventListener(
    cast.framework.CastContextEventType.CAST_STATE_CHANGED,
    e => readCastState(e.castState)
  );
  context.addEventListener(
    cast.framework.CastContextEventType.SESSION_STATE_CHANGED,
    e => {
      if (e.sessionState === cast.framework.SessionState.SESSION_STARTED) {
        update({ sessionStartCount: snapshot.sessionStartCount + 1 });
      }
    }
  );

  update({ available: true });
  readCastState(context.getCastState());
  readPlayer();
}

/** Loads the Cast SDK once. Safe to call many times. */
export function startCast() {
  if (started || typeof window === 'undefined') return;
  started = true;

  const timeout = window.setTimeout(() => {
    window.__onGCastApiAvailable = undefined;
  }, SDK_TIMEOUT_MS);

  window.__onGCastApiAvailable = isAvailable => {
    window.clearTimeout(timeout);
    if (isAvailable) setUp();
  };

  const script = document.createElement('script');
  script.src = SDK_URL;
  script.async = true;
  document.head.appendChild(script);
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSnapshot() {
  return snapshot;
}

function guessContentType(url: string) {
  const ext = url.split('?')[0].split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'm4a':
    case 'mp4':
    case 'aac':
      return 'audio/mp4';
    case 'wav':
      return 'audio/wav';
    case 'ogg':
      return 'audio/ogg';
    case 'flac':
      return 'audio/flac';
    default:
      return 'audio/mpeg';
  }
}

// ---- actions ----

export async function requestSession() {
  try {
    await cast.framework.CastContext.getInstance().requestSession();
  } catch {
    // User closed the device picker. Nothing to do.
  }
}

export async function castTape(req: CastTapeRequest) {
  const session = cast.framework.CastContext.getInstance().getCurrentSession();
  if (!session) return;

  const mediaInfo = new chrome.cast.media.MediaInfo(
    req.audioUrl,
    guessContentType(req.audioUrl)
  );
  mediaInfo.streamType = chrome.cast.media.StreamType.BUFFERED;

  const metadata = new chrome.cast.media.MusicTrackMediaMetadata();
  metadata.title = req.title;
  metadata.artist = "Papa's Tape Deck";
  if (req.imageUrl) metadata.images = [new chrome.cast.Image(req.imageUrl)];
  mediaInfo.metadata = metadata;
  mediaInfo.customData = { tapeId: req.tapeId };

  const request = new chrome.cast.media.LoadRequest(mediaInfo);
  request.autoplay = true;
  request.currentTime = Math.max(0, req.startTime ?? 0);

  try {
    await session.loadMedia(request);
  } catch (err) {
    console.error('Cast: could not load tape on the TV', err);
  }
}

export function playOrPause() {
  controller?.playOrPause();
}

export function seekTo(seconds: number) {
  if (!player || !controller) return;
  const max = player.duration || Number.MAX_SAFE_INTEGER;
  player.currentTime = Math.min(Math.max(0, seconds), max);
  controller.seek();
}

export function skip(deltaSeconds: number) {
  if (!player) return;
  seekTo(player.currentTime + deltaSeconds);
}

export function toggleMute() {
  controller?.muteOrUnmute();
}

export function setVolume(level: number) {
  if (!player || !controller) return;
  player.volumeLevel = Math.min(Math.max(0, level), 1);
  controller.setVolumeLevel();
}

export function stopCasting() {
  cast.framework.CastContext.getInstance().endCurrentSession(true);
}
