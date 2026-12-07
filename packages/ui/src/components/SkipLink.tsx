import { Box } from '@mui/material';

/**
 * "Skip to main content" link (WCAG 2.4.1). Hidden until it receives keyboard focus,
 * which is the first Tab press on the page.
 */
export function SkipLink({ targetId = 'main' }: { targetId?: string }) {
  return (
    <Box
      component="a"
      href={`#${targetId}`}
      onClick={(e: React.MouseEvent) => {
        // Move focus explicitly: hash navigation alone doesn't move focus in every browser.
        e.preventDefault();
        document.getElementById(targetId)?.focus();
      }}
      sx={{
        position: 'fixed',
        top: 8,
        left: 8,
        zIndex: (t) => t.zIndex.tooltip + 1,
        px: 2,
        py: 1,
        borderRadius: 1,
        bgcolor: 'background.paper',
        color: 'text.primary',
        fontWeight: 600,
        boxShadow: 3,
        transform: 'translateY(-200%)',
        '&:focus': { transform: 'none' },
      }}
    >
      Skip to main content
    </Box>
  );
}
