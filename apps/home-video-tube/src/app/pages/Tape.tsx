import axios from 'axios';
import { useCallback, useEffect, useState, useRef } from 'react';
import { useParams } from "react-router-dom";
import { useAppSelector } from "../../hooks/redux";
import LaunchIcon from '@mui/icons-material/Launch';
import Paper from '@mui/material/Paper';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Forward10Icon from '@mui/icons-material/Forward10';
import Forward30Icon from '@mui/icons-material/Forward30';
import Replay10Icon from '@mui/icons-material/Replay10';
import Replay30Icon from '@mui/icons-material/Replay30';
import CastIcon from '@mui/icons-material/Cast';

import AddDisplayTags from '../components/AddDisplayTags';
import CastControls from '../components/CastControls';
import { castActions, useCast } from '../../cast/useCast';

import AudioPlayer from 'react-h5-audio-player';
import 'react-h5-audio-player/lib/styles.css';


const Video = () => {
  const { id } = useParams();
  const [audioUrl, setAudioUrl] = useState<string>();
  const videoElement = useRef<HTMLVideoElement>(null);
  const audioPlayerRef = useRef<AudioPlayer>(null);
  const cast = useCast();
  const castingThisTape = cast.connected && cast.tapeId === id;

  const handleTimeStampClick = (timeStamp: string) => {
    const time = timeStamp.split(":");
    const seconds = parseInt(time[0]) * 60 * 60
      + parseInt(time[1]) * 60
      + parseInt(time[2]);
    if (videoElement && videoElement.current) {
      videoElement.current.currentTime = Number(seconds);
      videoElement.current.play();
    }
  };

  const localAudio = () => audioPlayerRef.current?.audio?.current ?? null;

  // Skip buttons and keyboard shortcuts control the TV while casting this
  // tape, and the browser player otherwise.
  const skipBy = useCallback((seconds: number) => {
    if (castingThisTape) {
      castActions.skip(seconds);
      return;
    }
    const audio = localAudio();
    if (audio) audio.currentTime += seconds;
  }, [castingThisTape]);

  const togglePlay = useCallback(() => {
    if (castingThisTape) {
      castActions.playOrPause();
      return;
    }
    const audio = localAudio();
    if (!audio) return;
    if (audio.paused) audio.play().catch(() => undefined);
    else audio.pause();
  }, [castingThisTape]);

  const imageUrl =
    `${process.env["NX_METADATA_API_URL"]}api/v2/Tapes/${id}/image`;
  const tapeMetaData = useAppSelector(state =>
    state.allTapes.find(m => m.id === id));

  const fetchAudioUrl = useCallback(async (): Promise<string> => {
    const resp = await axios
      .get(`${process.env["NX_METADATA_API_URL"]}api/v2/Tapes/${id}/audio`);
    return resp.data.audioUrl;
  }, [id]);

  useEffect(() => {
    // // call API to get movie stream URL
    fetchAudioUrl().then(setAudioUrl);
  }, [fetchAudioUrl]);

  // ---- Chromecast ----

  const castThisTape = useCallback(async () => {
    if (!tapeMetaData || !id) return;
    const audio = localAudio();
    const startTime = audio?.currentTime ?? 0;
    audio?.pause();
    // Get a fresh link so it doesn't expire partway through on the TV.
    const freshUrl = await fetchAudioUrl();
    await castActions.castTape({
      tapeId: id,
      title: tapeMetaData.title,
      audioUrl: freshUrl,
      imageUrl,
      startTime,
    });
  }, [tapeMetaData, id, fetchAudioUrl, imageUrl]);

  // When the user connects to a TV from this page, send this tape to it,
  // starting where the browser player was. Reconnects after a page reload
  // don't count, so a tape already playing on the TV isn't interrupted.
  const seenSessionStarts = useRef(cast.sessionStartCount);
  useEffect(() => {
    if (cast.sessionStartCount === seenSessionStarts.current) return;
    seenSessionStarts.current = cast.sessionStartCount;
    castThisTape();
  }, [cast.sessionStartCount, castThisTape]);

  // Never play in the browser and on the TV at the same time.
  useEffect(() => {
    if (castingThisTape) localAudio()?.pause();
  }, [castingThisTape]);

  // When casting stops, the browser player picks up where the TV left off.
  const lastCastTime = useRef<number | null>(null);
  const pendingSeek = useRef<number | null>(null);
  useEffect(() => {
    if (castingThisTape && cast.currentTime > 0) {
      lastCastTime.current = cast.currentTime;
    }
  }, [castingThisTape, cast.currentTime]);
  useEffect(() => {
    if (cast.connected || lastCastTime.current === null) return;
    pendingSeek.current = lastCastTime.current;
    lastCastTime.current = null;
    const audio = localAudio();
    if (audio) audio.currentTime = pendingSeek.current;
    // The old link may have expired during a long listen.
    fetchAudioUrl().then(setAudioUrl);
  }, [cast.connected, fetchAudioUrl]);

  const applyPendingSeek = () => {
    const audio = localAudio();
    if (audio && pendingSeek.current !== null) {
      audio.currentTime = pendingSeek.current;
      pendingSeek.current = null;
    }
  };

  // ---- Keyboard shortcuts ----
  // Space: play/pause. Left/Right: 10 seconds. Shift+Left/Right: 30 seconds.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      // Leave keys alone while typing, on sliders, or in the audio player
      // (it has its own shortcuts).
      if (target?.closest([
        'input', 'textarea', 'select', '[contenteditable="true"]',
        '[role="slider"]', '.rhap_container',
      ].join(', '))) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === ' ') {
        // A focused button already reacts to Space; don't double up.
        if (target?.closest('button, [role="button"], a')) return;
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        skipBy(e.shiftKey ? -30 : -10);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        skipBy(e.shiftKey ? 30 : 10);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlay, skipBy]);

  if (!tapeMetaData) {
    return <div>Loading...</div>;
  }
  return (
    <div className='video-page'>

      <Paper className="video-details"
        sx={{
          margin: '1rem',
          padding: '2rem',
          width: '100%',
        }}
        elevation={5}
      >
        <h1>{tapeMetaData.title} <a target="_blank"
          href={audioUrl} rel="noreferrer"><LaunchIcon /></a></h1>
        <section className='video-container'>

          {castingThisTape && <CastControls />}

          {!castingThisTape && cast.available && cast.devicesAvailable && (
            <Button
              className="play-on-tv"
              variant="contained"
              color="secondary"
              startIcon={<CastIcon />}
              disabled={cast.connecting}
              onClick={cast.connected ? castThisTape : cast.requestSession}
              sx={{ mb: 2 }}
            >
              {cast.connecting
                ? 'Connecting…'
                : cast.connected
                  ? `Play on ${cast.deviceName}`
                  : 'Play on TV'}
            </Button>
          )}

          {audioUrl ?
            <section
              className="audio"
              // Kept mounted while casting so the position can be handed back.
              style={{ display: castingThisTape ? 'none' : undefined }}
            >
              <AudioPlayer
                ref={audioPlayerRef}
                src={audioUrl}
                onLoadedMetaData={applyPendingSeek}
                showJumpControls={false}
                customVolumeControls={[]}
                customAdditionalControls={[
                  <IconButton
                    key="skip-back-30"
                    onClick={() => skipBy(-30)}
                    aria-label="skip back 30 seconds">
                    <Replay30Icon />
                  </IconButton>,
                  <IconButton
                    key="skip-back"
                    onClick={() => skipBy(-10)}
                    aria-label="skip back 10 seconds">
                    <Replay10Icon />
                  </IconButton>,
                  <IconButton
                    key="skip-forward"
                    onClick={() => skipBy(10)}
                    aria-label="skip forward 10 seconds">
                    <Forward10Icon />
                  </IconButton>,
                  <IconButton
                    key="skip-forward-30"
                    onClick={() => skipBy(30)}
                    aria-label="skip forward 30 seconds">
                    <Forward30Icon />
                  </IconButton>
                ]} />
            </section>
            :
            <>loading tape deck</>}
          <Typography variant="caption" className="shortcut-hint" component="p">
            Shortcuts: Space play/pause · ←/→ 10s · Shift+←/→ 30s
          </Typography>
        </section>
        <AddDisplayTags id={tapeMetaData.id} tags={tapeMetaData.tags} />
      </Paper>
      <Paper className="tape-image"
        sx={{
          margin: '1rem',
          marginTop: '0',
          padding: '2rem',
          width: '100%',
          height: '100%',
          backgroundImage: `url(${imageUrl})`,
          backgroundSize: 'contain',
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'center',
        }}
        elevation={5}
      >
      </Paper>
    </div >
  );
};

export default Video;
