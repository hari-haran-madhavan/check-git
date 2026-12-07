import { useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Breadcrumbs,
  Button,
  Card,
  CardActionArea,
  CardActions,
  CardContent,
  Chip,
  IconButton,
  Link,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import EditIcon from '@mui/icons-material/Edit';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DeleteIcon from '@mui/icons-material/Delete';
import ArchitectureIcon from '@mui/icons-material/Architecture';
import type { DesignSummary } from '@configurator/shared';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { PageHeader } from '../../components/PageHeader';
import { TextPromptDialog } from '../../components/TextPromptDialog';
import { formatDateTime } from '../../lib/format';
import { useProject } from './api';
import {
  useCreateDesign,
  useDeleteDesign,
  useDesigns,
  useDuplicateDesign,
  useRenameDesign,
} from '../designs/api';

type Dialog =
  | { kind: 'create' }
  | { kind: 'rename'; design: DesignSummary }
  | { kind: 'delete'; design: DesignSummary }
  | null;

export function ProjectDetailPage() {
  const { projectId = '' } = useParams();
  const navigate = useNavigate();
  const project = useProject(projectId);
  const designs = useDesigns(projectId);
  const createDesign = useCreateDesign(projectId);
  const renameDesign = useRenameDesign();
  const duplicateDesign = useDuplicateDesign();
  const deleteDesign = useDeleteDesign();

  const [menu, setMenu] = useState<{ anchor: HTMLElement; design: DesignSummary } | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [dialogKey, setDialogKey] = useState(0);

  const openDialog = (next: Dialog) => {
    setMenu(null);
    createDesign.reset();
    renameDesign.reset();
    deleteDesign.reset();
    setDialogKey((k) => k + 1);
    setDialog(next);
  };
  const closeDialog = () => setDialog(null);
  const openDesign = (id: string) => navigate(`/designs/${id}`);

  if (project.error) {
    return (
      <Stack spacing={2}>
        <Alert severity="error">Could not load project: {project.error.message}</Alert>
        <Button component={RouterLink} to="/projects" sx={{ alignSelf: 'start' }}>
          Back to projects
        </Button>
      </Stack>
    );
  }

  return (
    <Stack spacing={3}>
      <Breadcrumbs aria-label="Breadcrumb">
        <Link component={RouterLink} to="/projects" underline="hover" color="text.secondary">
          Projects
        </Link>
        <Typography color="text.primary" aria-current="page" sx={{ fontWeight: 500 }}>
          {project.data?.name ?? '…'}
        </Typography>
      </Breadcrumbs>

      {project.data ? (
        <PageHeader
          title={project.data.name}
          badge={project.data.status === 'archived' && <Chip label="Archived" size="small" />}
          subtitle={[project.data.client, project.data.location].filter(Boolean).join(' · ') || 'No client details'}
          actions={
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => openDialog({ kind: 'create' })}>
              New design
            </Button>
          }
        />
      ) : (
        <Skeleton width={320} height={56} aria-label="Loading project" />
      )}

      {designs.error && <Alert severity="error">Could not load designs: {designs.error.message}</Alert>}
      {duplicateDesign.error && <Alert severity="error">Duplicate failed: {duplicateDesign.error.message}</Alert>}

      <Box
        component="section"
        aria-label="Designs"
        sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}
      >
        {designs.isPending &&
          Array.from({ length: 3 }, (_, i) => <Skeleton key={i} variant="rounded" height={240} sx={{ borderRadius: 3 }} />)}

        {designs.data?.map((design) => (
          <Card
            key={design.id}
            sx={{
              transition: 'border-color 150ms, box-shadow 150ms',
              '&:hover, &:focus-within': { borderColor: 'primary.main', boxShadow: '0 4px 16px rgba(20,20,20,0.08)' },
            }}
          >
            <CardActionArea onClick={() => openDesign(design.id)}>
              <DesignThumbnail />
              <CardContent>
                <Typography fontWeight={600} noWrap title={design.name}>
                  {design.name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {design.partitionCount} partitions · {design.doorCount} doors
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Updated {formatDateTime(design.updatedAt)}
                </Typography>
              </CardContent>
            </CardActionArea>
            <CardActions sx={{ justifyContent: 'space-between' }}>
              <Button size="small" onClick={() => openDesign(design.id)}>
                Open in configurator
              </Button>
              <IconButton
                size="small"
                aria-label={`Actions for ${design.name}`}
                onClick={(e) => setMenu({ anchor: e.currentTarget, design })}
              >
                <MoreVertIcon fontSize="small" />
              </IconButton>
            </CardActions>
          </Card>
        ))}
      </Box>

      {designs.data?.length === 0 && (
        <Box
          sx={{
            textAlign: 'center',
            py: 8,
            px: 2,
            border: 1,
            borderStyle: 'dashed',
            borderColor: '#8A8A8A',
            borderRadius: 3,
            bgcolor: 'background.paper',
          }}
        >
          <ArchitectureIcon aria-hidden sx={{ fontSize: 48, color: 'primary.main', mb: 1 }} />
          <Typography sx={{ fontWeight: 600 }}>No designs in this project yet</Typography>
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            Create a design to start drawing partitions and doors.
          </Typography>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={() => openDialog({ kind: 'create' })}>
            Create the first design
          </Button>
        </Box>
      )}

      <Menu anchorEl={menu?.anchor} open={Boolean(menu)} onClose={() => setMenu(null)}>
        {menu && [
          <MenuItem key="rename" onClick={() => openDialog({ kind: 'rename', design: menu.design })}>
            <ListItemIcon><EditIcon fontSize="small" /></ListItemIcon>
            <ListItemText>Rename</ListItemText>
          </MenuItem>,
          <MenuItem
            key="duplicate"
            disabled={duplicateDesign.isPending}
            onClick={() => {
              setMenu(null);
              duplicateDesign.mutate(menu.design.id);
            }}
          >
            <ListItemIcon><ContentCopyIcon fontSize="small" /></ListItemIcon>
            <ListItemText>Duplicate</ListItemText>
          </MenuItem>,
          <MenuItem key="delete" onClick={() => openDialog({ kind: 'delete', design: menu.design })} sx={{ color: 'error.main' }}>
            <ListItemIcon><DeleteIcon fontSize="small" color="error" /></ListItemIcon>
            <ListItemText>Delete</ListItemText>
          </MenuItem>,
        ]}
      </Menu>

      {dialog?.kind === 'create' && (
        <TextPromptDialog
          key={dialogKey}
          open
          title="New design"
          label="Design name"
          submitLabel="Create and open"
          busy={createDesign.isPending}
          error={createDesign.error?.message ?? null}
          onClose={closeDialog}
          onSubmit={(name) => createDesign.mutate({ name }, { onSuccess: (d) => openDesign(d.id) })}
        />
      )}

      {dialog?.kind === 'rename' && (
        <TextPromptDialog
          key={dialogKey}
          open
          title="Rename design"
          label="Design name"
          initialValue={dialog.design.name}
          busy={renameDesign.isPending}
          error={renameDesign.error?.message ?? null}
          onClose={closeDialog}
          onSubmit={(name) => renameDesign.mutate({ id: dialog.design.id, name }, { onSuccess: closeDialog })}
        />
      )}

      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          open
          destructive
          title="Delete design?"
          message={
            <>
              <strong>{dialog.design.name}</strong> will be permanently deleted.
            </>
          }
          confirmLabel="Delete"
          busy={deleteDesign.isPending}
          error={deleteDesign.error?.message ?? null}
          onClose={closeDialog}
          onConfirm={() =>
            deleteDesign.mutate({ id: dialog.design.id, projectId }, { onSuccess: closeDialog })
          }
        />
      )}
    </Stack>
  );
}

/**
 * Decorative design-card thumbnail: a plan grid with a neutral icon. Deliberately not a plan
 * sketch, which would look like a real preview of the design. TODO: render the design's
 * actual layout once the list API returns a preview.
 */
function DesignThumbnail() {
  return (
    <Box
      aria-hidden
      sx={{
        height: 128,
        display: 'grid',
        placeItems: 'center',
        bgcolor: '#FFF6F0',
        backgroundImage:
          'linear-gradient(rgba(191,74,11,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(191,74,11,0.08) 1px, transparent 1px)',
        backgroundSize: '16px 16px',
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Box
        sx={{
          width: 56,
          height: 56,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          bgcolor: 'background.paper',
          border: 1,
          borderColor: 'rgba(191,74,11,0.25)',
        }}
      >
        <ArchitectureIcon sx={{ fontSize: 30, color: 'primary.main' }} />
      </Box>
    </Box>
  );
}
