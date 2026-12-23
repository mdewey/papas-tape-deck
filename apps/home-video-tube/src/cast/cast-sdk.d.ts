/* eslint-disable @typescript-eslint/no-unused-vars */
// Minimal type declarations for the Google Cast Web Sender SDK (CAF).
// Only the parts this app uses are declared. The SDK itself is loaded at
// runtime from gstatic.com by castStore.ts.
// Full reference: https://developers.google.com/cast/docs/reference/web_sender

declare namespace chrome.cast {
  enum AutoJoinPolicy {
    TAB_AND_ORIGIN_SCOPED = 'tab_and_origin_scoped',
    ORIGIN_SCOPED = 'origin_scoped',
    PAGE_SCOPED = 'page_scoped',
  }

  class Image {
    constructor(url: string);
    url: string;
  }
}

declare namespace chrome.cast.media {
  const DEFAULT_MEDIA_RECEIVER_APP_ID: string;

  enum StreamType {
    BUFFERED = 'BUFFERED',
    LIVE = 'LIVE',
    OTHER = 'OTHER',
  }

  enum PlayerState {
    IDLE = 'IDLE',
    PLAYING = 'PLAYING',
    PAUSED = 'PAUSED',
    BUFFERING = 'BUFFERING',
  }

  class MusicTrackMediaMetadata {
    title?: string;
    artist?: string;
    albumName?: string;
    images?: chrome.cast.Image[];
  }

  class MediaInfo {
    constructor(contentId: string, contentType: string);
    contentId: string;
    contentType: string;
    streamType: StreamType;
    duration?: number | null;
    metadata?: MusicTrackMediaMetadata | null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    customData?: any;
  }

  class LoadRequest {
    constructor(mediaInfo: MediaInfo);
    autoplay?: boolean;
    currentTime?: number;
  }
}

declare namespace cast.framework {
  enum CastContextEventType {
    CAST_STATE_CHANGED = 'caststatechanged',
    SESSION_STATE_CHANGED = 'sessionstatechanged',
  }

  enum CastState {
    NO_DEVICES_AVAILABLE = 'NO_DEVICES_AVAILABLE',
    NOT_CONNECTED = 'NOT_CONNECTED',
    CONNECTING = 'CONNECTING',
    CONNECTED = 'CONNECTED',
  }

  enum SessionState {
    NO_SESSION = 'NO_SESSION',
    SESSION_STARTING = 'SESSION_STARTING',
    SESSION_STARTED = 'SESSION_STARTED',
    SESSION_START_FAILED = 'SESSION_START_FAILED',
    SESSION_ENDING = 'SESSION_ENDING',
    SESSION_ENDED = 'SESSION_ENDED',
    SESSION_RESUMED = 'SESSION_RESUMED',
  }

  enum RemotePlayerEventType {
    ANY_CHANGE = 'anyChanged',
  }

  interface CastOptions {
    receiverApplicationId: string;
    autoJoinPolicy?: chrome.cast.AutoJoinPolicy;
  }

  interface CastStateEventData {
    castState: CastState;
  }

  interface SessionStateEventData {
    sessionState: SessionState;
  }

  interface CastDevice {
    friendlyName: string;
  }

  class CastSession {
    getCastDevice(): CastDevice;
    loadMedia(
      request: chrome.cast.media.LoadRequest
    ): Promise<string | undefined>;
  }

  class CastContext {
    static getInstance(): CastContext;
    setOptions(options: CastOptions): void;
    getCastState(): CastState;
    getCurrentSession(): CastSession | null;
    requestSession(): Promise<string | undefined>;
    endCurrentSession(stopCasting: boolean): void;
    addEventListener(
      type: CastContextEventType.CAST_STATE_CHANGED,
      handler: (event: CastStateEventData) => void
    ): void;
    addEventListener(
      type: CastContextEventType.SESSION_STATE_CHANGED,
      handler: (event: SessionStateEventData) => void
    ): void;
  }

  class RemotePlayer {
    isConnected: boolean;
    isMediaLoaded: boolean;
    isPaused: boolean;
    isMuted: boolean;
    canSeek: boolean;
    currentTime: number;
    duration: number;
    volumeLevel: number;
    playerState: chrome.cast.media.PlayerState | null;
    mediaInfo: chrome.cast.media.MediaInfo | null;
  }

  class RemotePlayerController {
    constructor(player: RemotePlayer);
    addEventListener(type: RemotePlayerEventType, handler: () => void): void;
    playOrPause(): void;
    stop(): void;
    seek(): void;
    muteOrUnmute(): void;
    setVolumeLevel(): void;
  }
}

interface Window {
  __onGCastApiAvailable?: (isAvailable: boolean) => void;
}

// <google-cast-launcher> is the SDK's ready-made Cast icon button.
declare namespace JSX {
  interface IntrinsicElements {
    'google-cast-launcher': React.DetailedHTMLProps<
      React.HTMLAttributes<HTMLElement>,
      HTMLElement
    >;
  }
}
