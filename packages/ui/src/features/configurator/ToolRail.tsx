import type { ReactNode } from 'react';
import { Stack, ToggleButton, Tooltip } from '@mui/material';
import NearMeIcon from '@mui/icons-material/NearMe';
import TimelineIcon from '@mui/icons-material/Timeline';
import DoorFrontIcon from '@mui/icons-material/DoorFront';
import { useEditor, type Tool } from './editor-store';

const TOOLS: { tool: Tool; label: string; shortcut: string; icon: ReactNode }[] = [
  { tool: 'select', label: 'Select', shortcut: 'V', icon: <NearMeIcon /> },
  { tool: 'partition', label: 'Draw partition', shortcut: 'P', icon: <TimelineIcon /> },
  { tool: 'door', label: 'Insert door', shortcut: 'D', icon: <DoorFrontIcon /> },
];

export function ToolRail() {
  const tool = useEditor((s) => s.tool);
  const setTool = useEditor((s) => s.setTool);

  // Standalone ToggleButtons (not a ToggleButtonGroup): the group can't see children wrapped in Tooltip.
  return (
    <Stack
      role="toolbar"
      aria-label="Drawing tools"
      aria-orientation="vertical"
      spacing={1}
      sx={{ p: 1, borderRight: 1, borderColor: 'divider', bgcolor: 'background.paper' }}
    >
      {TOOLS.map((t) => (
        <Tooltip key={t.tool} title={`${t.label} (${t.shortcut})`} placement="right">
          <ToggleButton
            value={t.tool}
            size="small"
            aria-label={t.label}
            aria-keyshortcuts={t.shortcut}
            sx={{ width: 44, height: 44, borderColor: 'divider' }}
            selected={tool === t.tool}
            onChange={() => setTool(t.tool)}
          >
            {t.icon}
          </ToggleButton>
        </Tooltip>
      ))}
    </Stack>
  );
}
