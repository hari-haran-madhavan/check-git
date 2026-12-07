import type { ReactNode } from 'react';
import { Box, Stack, Typography } from '@mui/material';

interface PageHeaderProps {
  title: ReactNode;
  /** Shown beside the title, e.g. a status chip. */
  badge?: ReactNode;
  subtitle?: ReactNode;
  /** Primary page actions, right-aligned (wraps below the title on small screens). */
  actions?: ReactNode;
}

/** Page title block. Renders the page's single <h1>. */
export function PageHeader({ title, badge, subtitle, actions }: PageHeaderProps) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      alignItems={{ xs: 'stretch', sm: 'flex-end' }}
      justifyContent="space-between"
    >
      <Box sx={{ minWidth: 0 }}>
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ flexWrap: 'wrap', rowGap: 1 }}>
          <Typography
            component="h1"
            variant="h4"
            sx={{ fontWeight: 600, letterSpacing: '-0.01em', overflowWrap: 'anywhere' }}
          >
            {title}
          </Typography>
          {badge}
        </Stack>
        {subtitle && (
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      {actions && (
        <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
          {actions}
        </Stack>
      )}
    </Stack>
  );
}
