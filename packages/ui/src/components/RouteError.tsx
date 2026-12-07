import { isRouteErrorResponse, Link as RouterLink, useRouteError } from 'react-router-dom';
import { Box, Button, Typography } from '@mui/material';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { brand } from '../app/theme';

export function RouteError() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'Unexpected error';

  return (
    <Box component="main" sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', bgcolor: 'background.default', p: 2 }}>
      <Box
        role="alert"
        sx={{
          maxWidth: 520,
          width: '100%',
          bgcolor: 'background.paper',
          border: 1,
          borderColor: 'divider',
          borderRadius: 3,
          p: { xs: 3, sm: 5 },
          position: 'relative',
          overflow: 'hidden',
          '&::before': { content: '""', position: 'absolute', inset: '0 0 auto 0', height: 4, background: brand.gradient },
        }}
      >
        <ErrorOutlineIcon aria-hidden sx={{ fontSize: 40, color: 'error.main', mb: 1 }} />
        <Typography component="h1" variant="h5" sx={{ fontWeight: 600 }}>
          Something went wrong
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1, mb: 3, overflowWrap: 'anywhere' }}>
          {message}
        </Typography>
        <Button component={RouterLink} to="/projects" variant="contained">
          Back to projects
        </Button>
      </Box>
    </Box>
  );
}
