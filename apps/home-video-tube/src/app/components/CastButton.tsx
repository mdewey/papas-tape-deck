import Box from '@mui/material/Box';
import Tooltip from '@mui/material/Tooltip';
import { useCast } from '../../cast/useCast';

/**
 * Google's standard Cast icon. Hidden when the browser can't cast
 * (Safari, Firefox) or no Chromecast is on the network.
 */
export default function CastButton() {
  const { available, devicesAvailable, connected, deviceName } = useCast();
  if (!available || !devicesAvailable) return null;

  return (
    <Tooltip title={connected ? `Casting to ${deviceName}` : 'Cast to TV'}>
      <Box
        className="cast-button"
        sx={{ width: 28, height: 28, ml: 1, cursor: 'pointer' }}
      >
        <google-cast-launcher />
      </Box>
    </Tooltip>
  );
}
