import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import logoDark from '../../assets/brand/ari-logo-dark.png';
import logoLight from '../../assets/brand/ari-logo-light.png';
import { brand } from '../../app/theme';
import { useLogin } from './api';
import { useSession } from './session-store';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FieldErrors {
  email?: string;
  password?: string;
}

function validate(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {};
  if (email.trim() === '') errors.email = 'Enter your email address.';
  else if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Enter an email address like name@company.com.';
  if (password === '') errors.password = 'Enter your password.';
  return errors;
}

export function LoginPage() {
  const token = useSession((s) => s.token);
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/projects';
  const login = useLogin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  // Once the session is set (including after a successful login) leave this page.
  if (token) return <Navigate to={from} replace />;

  // The submit button stays enabled: a disabled button can't explain itself. Instead we
  // validate on submit, show inline errors and move focus to the first field that needs fixing.
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (login.isPending) return;
    const next = validate(email, password);
    setErrors(next);
    if (next.email) return emailRef.current?.focus();
    if (next.password) return passwordRef.current?.focus();
    login.mutate({ email: email.trim(), password });
  };

  const trackCapsLock = (e: KeyboardEvent) => setCapsLockOn(e.getModifierState('CapsLock'));

  const passwordHelp = errors.password ?? (capsLockOn ? 'Caps Lock is on.' : undefined);

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: 'minmax(360px, 5fr) 7fr' },
        bgcolor: 'background.default',
      }}
    >
      <BrandPanel />

      <Box
        component="main"
        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', px: { xs: 2.5, sm: 4 }, py: 6 }}
      >
        <Box sx={{ width: '100%', maxWidth: 420 }}>
          {/* Small screens hide the brand panel, so show the logo above the form instead. */}
          <Box
            component="img"
            src={logoDark}
            alt="ARi — 25 years of excellence"
            sx={{ display: { xs: 'block', md: 'none' }, height: 48, width: 'auto', mb: 4 }}
          />

          <Box
            sx={{
              bgcolor: 'background.paper',
              border: 1,
              borderColor: 'divider',
              borderRadius: 3,
              p: { xs: 3, sm: 5 },
              position: 'relative',
              overflow: 'hidden',
              // Brand gradient strip: decorative, carries no text.
              '&::before': {
                content: '""',
                position: 'absolute',
                inset: '0 0 auto 0',
                height: 4,
                background: brand.gradient,
              },
            }}
          >
            <Typography component="h1" variant="h4" sx={{ fontWeight: 600, letterSpacing: '-0.01em' }}>
              Sign in
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1, mb: 4 }}>
              Enter your email and password to continue.
            </Typography>

            <Stack
              component="form"
              spacing={2.5}
              onSubmit={handleSubmit}
              noValidate
              aria-label="Sign in"
              aria-busy={login.isPending}
            >
              <TextField
                id="login-email"
                label="Email"
                type="email"
                autoComplete="username"
                autoFocus
                required
                fullWidth
                inputRef={emailRef}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((x) => ({ ...x, email: undefined }));
                }}
                error={Boolean(errors.email)}
                helperText={errors.email}
                slotProps={{ htmlInput: { inputMode: 'email', spellCheck: false } }}
              />
              <TextField
                id="login-password"
                label="Password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                fullWidth
                inputRef={passwordRef}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((x) => ({ ...x, password: undefined }));
                }}
                onKeyDown={trackCapsLock}
                onKeyUp={trackCapsLock}
                onBlur={() => setCapsLockOn(false)}
                error={Boolean(errors.password)}
                helperText={passwordHelp}
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          aria-controls="login-password"
                          onClick={() => setShowPassword((v) => !v)}
                          edge="end"
                        >
                          {showPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                  formHelperText: { role: capsLockOn && !errors.password ? 'status' : undefined },
                }}
              />

              {login.error && (
                <Alert severity="error" variant="outlined">
                  {login.error.message}
                </Alert>
              )}

              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                startIcon={login.isPending ? <CircularProgress size={18} color="inherit" aria-hidden /> : undefined}
                sx={{ py: 1.5, fontSize: '1rem' }}
              >
                {login.isPending ? 'Signing in…' : 'Sign in'}
              </Button>
            </Stack>

            {import.meta.env.VITE_API_MOCK === 'true' && (
              <Box
                sx={{
                  mt: 4,
                  p: 2,
                  borderRadius: 2,
                  bgcolor: 'background.default',
                  border: 1,
                  borderColor: 'divider',
                }}
              >
                <Typography variant="body2" color="text.secondary">
                  Development mock — sign in with
                </Typography>
                <Typography variant="body2" sx={{ mt: 0.5, fontWeight: 500, wordBreak: 'break-all' }}>
                  designer@example.com / password
                </Typography>
              </Box>
            )}
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

/** Dark brand panel shown beside the form on medium screens and up. */
function BrandPanel() {
  return (
    <Box
      component="aside"
      aria-label="About this application"
      sx={{
        display: { xs: 'none', md: 'flex' },
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
        overflow: 'hidden',
        bgcolor: brand.ink,
        color: brand.inkText,
        px: { md: 6, lg: 8 },
        py: 6,
      }}
    >
      <PlanArtwork />

      <Box component="img" src={logoLight} alt="ARi" sx={{ position: 'relative', height: 64, width: 'auto', alignSelf: 'flex-start' }} />

      <Box sx={{ position: 'relative', maxWidth: 460 }}>
        <Box sx={{ width: 56, height: 4, borderRadius: 2, background: brand.gradient, mb: 3 }} aria-hidden />
        <Typography component="p" variant="h3" sx={{ fontWeight: 600, lineHeight: 1.2, letterSpacing: '-0.02em' }}>
          Digital Design{' '}
          <Box component="span" sx={{ color: brand.orange }}>
            Partition
          </Box>
        </Typography>
        <Typography sx={{ mt: 2, color: brand.inkTextMuted, fontSize: '1.0625rem', lineHeight: 1.7 }}>
          Just Draw and get BOM.
        </Typography>
      </Box>

      <Typography variant="body2" sx={{ position: 'relative', color: brand.inkTextMuted }}>
        © {new Date().getFullYear()} ARi
      </Typography>
    </Box>
  );
}

/** Decorative floor-plan sketch: a faint grid with a few glass partition runs and a door swing. */
function PlanArtwork() {
  return (
    <Box
      component="svg"
      aria-hidden
      focusable="false"
      viewBox="0 0 600 800"
      preserveAspectRatio="xMidYMid slice"
      sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
    >
      <defs>
        <pattern id="login-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" fill="none" stroke="#FFFFFF" strokeOpacity="0.05" strokeWidth="1" />
        </pattern>
        <linearGradient id="login-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={brand.ink} stopOpacity="0.2" />
          <stop offset="0.55" stopColor={brand.ink} stopOpacity="0.75" />
          <stop offset="1" stopColor={brand.ink} stopOpacity="1" />
        </linearGradient>
      </defs>
      <rect width="600" height="800" fill="url(#login-grid)" />
      <g fill="none" strokeLinecap="round">
        {/* Glass partition runs (thin double lines like glazing in plan view). */}
        <path d="M120 120H520V400" stroke={brand.orange} strokeOpacity="0.55" strokeWidth="3" />
        <path d="M120 132H508V400" stroke={brand.orange} strokeOpacity="0.25" strokeWidth="1.5" />
        <path d="M120 120V320" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="3" />
        <path d="M280 120V300H420" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="3" />
        {/* Door opening and swing arc. */}
        <path d="M420 300H480" stroke={brand.orange} strokeOpacity="0.7" strokeWidth="3" />
        <path d="M420 300A60 60 0 0 1 480 240" stroke={brand.orange} strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="4 6" />
      </g>
      <rect width="600" height="800" fill="url(#login-fade)" />
    </Box>
  );
}
