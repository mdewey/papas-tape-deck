import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Slider from '@mui/material/Slider';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import CastConnectedIcon from '@mui/icons-material/CastConnected';
import Forward10Icon from '@mui/icons-material/Forward10';
import Forward30Icon from '@mui/icons-material/Forward30';
import PauseIcon from '@mui/icons-material/Pause';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import Replay10Icon from '@mui/icons-material/Replay10';
import Replay30Icon from '@mui/icons-material/Replay30';
import StopCircleIcon from '@mui/icons-material/StopCircle';
import VolumeOffIcon from '@mui/icons-material/VolumeOff';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import { formatTime, useCast } from '../../cast/useCast';

/** Remote control shown on the tape page while the tape plays on the TV. */
export default function CastControls() {
  const c = useCast();

  // While dragging the progress bar, show the drag position instead of the
  // TV's position, and only seek when the user lets go.
  const [dragTime, setDragTime] = useState<number | null>(null);
  const shownTime = dragTime ?? c.currentTime;

  // Volume slider follows the TV but stays smooth while being dragged.
  const [dragVolume, setDragVolume] = useState<number | null>(null);
  const shownVolume = dragVolume ?? c.volume;
  useEffect(() => setDragVolume(null), [c.volume]);

  return (
    <Box className="cast-controls">
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
        <CastConnectedIcon color="secondary" />
        <Typography variant="subtitle1">
          Playing on <strong>{c.deviceName}</strong>
        </Typography>
      </Stack>

      {c.isBuffering && <LinearProgress color="secondary" sx={{ mb: 1 }} />}

      <Slider
        aria-label="Position on TV"
        min={0}
        max={c.duration || 1}
        value={Math.min(shownTime, c.duration || shownTime)}
        disabled={!c.canSeek}
        onChange={(_, v) => setDragTime(v as number)}
        onChangeCommitted={(_, v) => {
          c.seekTo(v as number);
          setDragTime(null);
        }}
        valueLabelDisplay="auto"
        valueLabelFormat={formatTime}
      />
      <Stack direction="row" justifyContent="space-between">
        <Typography variant="caption">{formatTime(shownTime)}</Typography>
        <Typography variant="caption">
          -{formatTime((c.duration || 0) - shownTime)}
        </Typography>
      </Stack>

      <Stack direction="row" justifyContent="center" alignItems="center">
        <Tooltip title="Back 30 seconds">
          <IconButton onClick={() => c.skip(-30)} aria-label="back 30 seconds">
            <Replay30Icon />
          </IconButton>
        </Tooltip>
        <Tooltip title="Back 10 seconds">
          <IconButton onClick={() => c.skip(-10)} aria-label="back 10 seconds">
            <Replay10Icon />
          </IconButton>
        </Tooltip>
        <IconButton
          onClick={c.playOrPause}
          aria-label={c.isPaused ? 'play on TV' : 'pause TV'}
          color="primary"
          sx={{ mx: 1 }}
        >
          {c.isPaused ? (
            <PlayArrowIcon sx={{ fontSize: 48 }} />
          ) : (
            <PauseIcon sx={{ fontSize: 48 }} />
          )}
        </IconButton>
        <Tooltip title="Forward 10 seconds">
          <IconButton
            onClick={() => c.skip(10)}
            aria-label="forward 10 seconds"
          >
            <Forward10Icon />
          </IconButton>
        </Tooltip>
        <Tooltip title="Forward 30 seconds">
          <IconButton
            onClick={() => c.skip(30)}
            aria-label="forward 30 seconds"
          >
            <Forward30Icon />
          </IconButton>
        </Tooltip>
      </Stack>

      <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 1 }}>
        <IconButton
          onClick={c.toggleMute}
          aria-label={c.isMuted ? 'unmute TV' : 'mute TV'}
        >
          {c.isMuted ? <VolumeOffIcon /> : <VolumeUpIcon />}
        </IconButton>
        <Slider
          aria-label="TV volume"
          min={0}
          max={1}
          step={0.05}
          value={shownVolume}
          onChange={(_, v) => setDragVolume(v as number)}
          onChangeCommitted={(_, v) => c.setVolume(v as number)}
          sx={{ maxWidth: 200 }}
        />
        <Box sx={{ flexGrow: 1 }} />
        <Button
          variant="outlined"
          startIcon={<StopCircleIcon />}
          onClick={c.stopCasting}
        >
          Stop casting
        </Button>
      </Stack>
    </Box>
  );
}
