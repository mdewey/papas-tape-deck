import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import TvIcon from '@mui/icons-material/Tv';
import { Link, useLocation } from 'react-router-dom';
import CastButton from './CastButton';
import { useCast } from '../../cast/useCast';

const routes = [{ text: "Home", path: "/" }];


export default function NavBar() {
  const { connected, tapeId, title } = useCast();
  const location = useLocation();
  const tapePath = tapeId ? `/tape/${tapeId}` : null;
  // "Now on TV" shortcut back to the tape, when you've browsed elsewhere.
  const showNowPlaying =
    connected && tapePath && location.pathname !== tapePath;

  return (
    <Box sx={{ flexGrow: 1 }}>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Papa's Tape Deck
          </Typography>
          {showNowPlaying && (
            <Chip
              icon={<TvIcon />}
              label={`On TV: ${title ?? 'tape'}`}
              component={Link}
              to={tapePath ?? '/'}
              clickable
              color="secondary"
              sx={{ mr: 1, maxWidth: 260 }}
            />
          )}
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            {routes.map((item, i) => {
              return (
                <Button
                  key={i}
                  sx={{ color: '#fff' }}
                  href={item.path}
                >
                  {item.text}
                </Button>
              );
            })}
            <CastButton />
          </Box>
        </Toolbar>
      </AppBar>
    </Box>
  );
}
