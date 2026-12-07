import { createTheme } from '@mui/material/styles';

/**
 * ARi brand tokens, taken from arigs.com (Poppins, --ariorange #F47221, #FE4A2A→#F38621 gradient)
 * and the ARi logo (black + orange).
 *
 * Accessibility (WCAG 2.2 AA): #F47221 is only 2.89:1 against white, so it must not carry
 * white text or be used as text on light backgrounds. Interactive/text uses go through
 * `primary.main` (#BF4A0B, 5.0:1 both ways with white). The bright brand orange is for
 * decoration and for use on dark surfaces (6.38:1 on #141414).
 */
export const brand = {
  orange: '#F47221',
  gradient: 'linear-gradient(90deg, #FE4A2A 0%, #F38621 100%)',
  ink: '#141414',
  inkText: '#FFFFFF',
  inkTextMuted: '#B3B3B3', // 8.79:1 on ink
} as const;

const primary = { main: '#BF4A0B', light: brand.orange, dark: '#9A3A08', contrastText: '#FFFFFF' };

const typography = {
  fontFamily: '"Poppins", "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  h1: { fontWeight: 600 },
  h2: { fontWeight: 600 },
  h3: { fontWeight: 600 },
  h4: { fontWeight: 600 },
  h5: { fontWeight: 600 },
  h6: { fontWeight: 600 },
  button: { textTransform: 'none' as const, fontWeight: 600 },
};

/**
 * Dark theme for the brand header bars (app header, configurator top bar). Wrapping a header in
 * this theme makes MUI pick readable colours for icons, disabled states, dividers and chips on
 * the dark background. Keep menus/dialogs opened from the header outside it (they sit on white).
 */
export const headerTheme = createTheme({
  palette: {
    mode: 'dark',
    primary,
    text: { primary: brand.inkText, secondary: brand.inkTextMuted },
    background: { default: brand.ink, paper: brand.ink },
    divider: 'rgba(255, 255, 255, 0.18)',
  },
  shape: { borderRadius: 8 },
  typography,
  components: {
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiPaper: { defaultProps: { elevation: 0 } },
  },
});

export const theme = createTheme({
  palette: {
    primary,
    secondary: { main: '#1A1A1A', contrastText: '#FFFFFF' },
    text: { primary: '#1A1A1A', secondary: '#5F5F5F' }, // 17:1 and 6.39:1 on white
    background: { default: '#F7F7F7', paper: '#FFFFFF' },
    divider: '#E0E0E0',
  },
  shape: { borderRadius: 8 },
  typography,
  components: {
    MuiInputBase: {
      styleOverrides: {
        // Default placeholder is ~2.5:1; #6B6B6B is 5.33:1 on white.
        input: { '&::placeholder': { color: '#6B6B6B', opacity: 1 } },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: { fontWeight: 600, fontSize: '0.8125rem', color: '#5F5F5F', backgroundColor: '#FAFAFA' },
      },
    },
    MuiCard: { defaultProps: { variant: 'outlined' }, styleOverrides: { root: { borderRadius: 12 } } },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 12 } } },
    MuiToggleButton: {
      styleOverrides: {
        // Make the active tool obvious: the default selected tint is ~1.1:1 against white.
        root: {
          '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: primary.main, color: '#FFFFFF' },
        },
      },
    },
    MuiCssBaseline: {
      styleOverrides: {
        // A visible keyboard focus ring everywhere (WCAG 2.4.7 / 2.4.11); mouse clicks don't show it.
        ':focus-visible': { outline: '2px solid #BF4A0B', outlineOffset: 2 },
        '@media (prefers-reduced-motion: reduce)': {
          '*, *::before, *::after': { animationDuration: '0.01ms !important', transitionDuration: '0.01ms !important' },
        },
      },
    },
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiPaper: { defaultProps: { elevation: 0 } },
    MuiOutlinedInput: {
      styleOverrides: {
        // MUI's default border (rgba(0,0,0,.23)) is ~1.6:1; WCAG 1.4.11 needs 3:1 for input boundaries.
        notchedOutline: { borderColor: '#8A8A8A' },
      },
    },
  },
});
