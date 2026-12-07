import type { ReactNode } from 'react';
import { AppBar, Toolbar } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import { brand, headerTheme } from '../app/theme';

interface BrandBarProps {
  children: ReactNode;
  position?: 'sticky' | 'static';
  dense?: boolean;
}

/**
 * Dark ARi header bar with the brand gradient along the bottom edge.
 * Children render with `headerTheme`, so MUI picks readable colours on the dark background.
 * Render menus/dialogs opened from the bar outside this component: they sit on white surfaces.
 */
export function BrandBar({ children, position = 'sticky', dense = false }: BrandBarProps) {
  return (
    <ThemeProvider theme={headerTheme}>
      <AppBar
        // 'relative' (not 'static') so the gradient strip below anchors to the bar.
        position={position === 'static' ? 'relative' : position}
        elevation={0}
        sx={{
          bgcolor: brand.ink,
          color: brand.inkText,
          backgroundImage: 'none',
          // Brand gradient strip (decorative).
          '&::after': {
            content: '""',
            position: 'absolute',
            inset: 'auto 0 0 0',
            height: 3,
            background: brand.gradient,
          },
          // The bright brand orange (6.38:1 on ink) reads better than primary as a focus ring here.
          '& :focus-visible': { outline: `2px solid ${brand.orange}`, outlineOffset: 2 },
        }}
      >
        <Toolbar variant={dense ? 'dense' : 'regular'} sx={{ gap: 1, minHeight: dense ? 56 : 64 }}>
          {children}
        </Toolbar>
      </AppBar>
    </ThemeProvider>
  );
}
