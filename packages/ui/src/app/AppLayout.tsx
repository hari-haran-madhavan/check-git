import { useState } from 'react';
import { Link as RouterLink, Outlet } from 'react-router-dom';
import { Avatar, Box, Button, Container, Divider, ListItemIcon, Menu, MenuItem, Typography } from '@mui/material';
import LogoutIcon from '@mui/icons-material/Logout';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import logoLight from '../assets/brand/ari-logo-light.png';
import { BrandBar } from '../components/BrandBar';
import { SkipLink } from '../components/SkipLink';
import { useSession } from '../features/auth/session-store';
import { useLogout } from '../features/auth/api';

const initials = (name = ''): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

export function AppLayout() {
  const user = useSession((s) => s.user);
  const logout = useLogout();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const menuOpen = Boolean(anchor);

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <SkipLink />
      <BrandBar>
        <Box
          component={RouterLink}
          to="/projects"
          aria-label="Digital Design Partition — projects home"
          sx={{ display: 'flex', alignItems: 'center', gap: 2, color: 'inherit', textDecoration: 'none', borderRadius: 1, mr: 'auto', minWidth: 0 }}
        >
          <Box component="img" src={logoLight} alt="" sx={{ height: 34, width: 'auto', display: 'block' }} />
          <Divider orientation="vertical" flexItem sx={{ my: 1.5, display: { xs: 'none', sm: 'block' } }} />
          <Typography noWrap sx={{ fontWeight: 600, fontSize: '1rem', display: { xs: 'none', sm: 'block' } }}>
            Digital Design Partition
          </Typography>
        </Box>

        <Button
          color="inherit"
          id="user-menu-button"
          // The visible name is hidden on small screens, so name the button explicitly.
          aria-label={`Account menu for ${user?.name ?? 'current user'}`}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-controls={menuOpen ? 'user-menu' : undefined}
          onClick={(e) => setAnchor(e.currentTarget)}
          endIcon={<KeyboardArrowDownIcon />}
          sx={{ pl: 0.75, borderRadius: 999 }}
        >
          <Avatar
            aria-hidden
            sx={{ width: 32, height: 32, mr: 1, fontSize: '0.8125rem', fontWeight: 600, bgcolor: 'primary.main', color: 'primary.contrastText' }}
          >
            {initials(user?.name)}
          </Avatar>
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
            {user?.name}
          </Box>
        </Button>
      </BrandBar>

      {/* Outside BrandBar: the menu is a white surface and must use the light theme. */}
      <Menu
        id="user-menu"
        anchorEl={anchor}
        open={menuOpen}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        MenuListProps={{ 'aria-labelledby': 'user-menu-button' }}
        slotProps={{ paper: { sx: { minWidth: 240, mt: 1 } } }}
      >
        {/* Plain text, not a disabled item: disabled items are faded to ~2:1 contrast. */}
        <Box sx={{ px: 2, py: 1 }}>
          <Typography sx={{ fontWeight: 600 }}>{user?.name}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
            {user?.email}
          </Typography>
        </Box>
        <Divider />
        <MenuItem onClick={logout}>
          <ListItemIcon>
            <LogoutIcon fontSize="small" />
          </ListItemIcon>
          Sign out
        </MenuItem>
      </Menu>

      <Box component="main" id="main" tabIndex={-1} sx={{ outline: 'none' }}>
        <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
          <Outlet />
        </Container>
      </Box>
    </Box>
  );
}
