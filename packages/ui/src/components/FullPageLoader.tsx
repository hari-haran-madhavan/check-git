import { Box, CircularProgress, Typography } from '@mui/material';

export function FullPageLoader({ label = 'Loading…' }: { label?: string }) {
  return (
    <Box
      role="status"
      sx={{ height: '100vh', display: 'grid', placeItems: 'center', alignContent: 'center', gap: 2, bgcolor: 'background.default' }}
    >
      <CircularProgress aria-hidden />
      <Typography color="text.secondary">{label}</Typography>
    </Box>
  );
}
