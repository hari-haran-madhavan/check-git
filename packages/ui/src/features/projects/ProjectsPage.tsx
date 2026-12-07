import { useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Link,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Skeleton,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import EditIcon from '@mui/icons-material/Edit';
import ArchiveIcon from '@mui/icons-material/Archive';
import UnarchiveIcon from '@mui/icons-material/Unarchive';
import DeleteIcon from '@mui/icons-material/Delete';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import type { Project } from '@configurator/shared';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { PageHeader } from '../../components/PageHeader';
import { visuallyHidden } from '../../lib/a11y';
import { formatDateTime } from '../../lib/format';
import { useCreateProject, useDeleteProject, useProjects, useUpdateProject } from './api';
import { ProjectFormDialog } from './ProjectFormDialog';

type Dialog = { kind: 'create' } | { kind: 'edit'; project: Project } | { kind: 'delete'; project: Project } | null;

export function ProjectsPage() {
  const navigate = useNavigate();
  const projects = useProjects();
  const createProject = useCreateProject();
  const updateProject = useUpdateProject();
  const deleteProject = useDeleteProject();

  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [menu, setMenu] = useState<{ anchor: HTMLElement; project: Project } | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [dialogKey, setDialogKey] = useState(0);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (projects.data ?? [])
      .filter((p) => showArchived || p.status !== 'archived')
      .filter((p) => !q || [p.name, p.client, p.location].some((v) => v.toLowerCase().includes(q)));
  }, [projects.data, search, showArchived]);

  const openDialog = (next: Dialog) => {
    setMenu(null);
    // mutation.reset() clears the previous attempt's error, so a new dialog doesn't open showing an old error.
    createProject.reset();
    updateProject.reset();
    deleteProject.reset();
    setDialogKey((k) => k + 1);
    setDialog(next);
  };
  const closeDialog = () => setDialog(null);

  const toggleArchive = (project: Project) => {
    setMenu(null);
    updateProject.mutate({
      id: project.id,
      patch: { status: project.status === 'archived' ? 'active' : 'archived' },
    });
  };

  return (
    <Stack spacing={3}>
      <PageHeader
        title="Projects"
        subtitle="Each project holds one or more partition designs."
        actions={
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => openDialog({ kind: 'create' })}>
            New project
          </Button>
        }
      />

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 1, sm: 3 }} alignItems={{ xs: 'stretch', sm: 'center' }}>
        <TextField
          size="small"
          type="search"
          placeholder="Search by name, client or location"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ width: { xs: '100%', sm: 360 }, bgcolor: 'background.paper' }}
          slotProps={{
            htmlInput: { 'aria-label': 'Search projects' },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
        <FormControlLabel
          control={<Switch checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />}
          label="Show archived"
        />
        {/* Announces the result count to screen readers as the filters change. */}
        <Typography variant="body2" color="text.secondary" role="status" sx={{ ml: { sm: 'auto !important' } }}>
          {projects.data ? `${visible.length} of ${projects.data.length} projects` : ''}
        </Typography>
      </Stack>

      {projects.error && <Alert severity="error">Could not load projects: {projects.error.message}</Alert>}
      {updateProject.error && !dialog && <Alert severity="error">{updateProject.error.message}</Alert>}

      <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3 }}>
        <Table aria-label="Projects" sx={{ minWidth: 640 }}>
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Client</TableCell>
              <TableCell>Location</TableCell>
              <TableCell align="right">Designs</TableCell>
              <TableCell>Updated</TableCell>
              <TableCell width={56}>
                <Box component="span" sx={visuallyHidden}>
                  Actions
                </Box>
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {projects.isPending &&
              Array.from({ length: 3 }, (_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={6}>
                    <Skeleton />
                  </TableCell>
                </TableRow>
              ))}

            {!projects.isPending && visible.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                  {projects.data?.length ? 'No projects match your filters.' : 'No projects yet. Create your first one.'}
                </TableCell>
              </TableRow>
            )}

            {visible.map((project) => (
              <TableRow
                key={project.id}
                hover
                sx={{ cursor: 'pointer' }}
                onClick={() => navigate(`/projects/${project.id}`)}
              >
                <TableCell>
                  <Stack direction="row" spacing={1} alignItems="center">
                    {/* A real link so keyboard and screen-reader users can open the project;
                        the row's onClick is a mouse convenience only. */}
                    <Link
                      component={RouterLink}
                      to={`/projects/${project.id}`}
                      onClick={(e) => e.stopPropagation()}
                      underline="hover"
                      color="text.primary"
                      sx={{ fontWeight: 600 }}
                    >
                      {project.name}
                    </Link>
                    {project.status === 'archived' && <Chip size="small" label="Archived" />}
                  </Stack>
                </TableCell>
                <TableCell>{project.client || '—'}</TableCell>
                <TableCell>{project.location || '—'}</TableCell>
                <TableCell align="right">{project.designCount}</TableCell>
                <TableCell>{formatDateTime(project.updatedAt)}</TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <IconButton
                    aria-label={`Actions for ${project.name}`}
                    onClick={(e) => setMenu({ anchor: e.currentTarget, project })}
                  >
                    <MoreVertIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Menu anchorEl={menu?.anchor} open={Boolean(menu)} onClose={() => setMenu(null)}>
        {menu && [
          <MenuItem key="open" onClick={() => navigate(`/projects/${menu.project.id}`)}>
            <ListItemIcon><FolderOpenIcon fontSize="small" /></ListItemIcon>
            <ListItemText>Open</ListItemText>
          </MenuItem>,
          <MenuItem key="edit" onClick={() => openDialog({ kind: 'edit', project: menu.project })}>
            <ListItemIcon><EditIcon fontSize="small" /></ListItemIcon>
            <ListItemText>Edit details</ListItemText>
          </MenuItem>,
          <MenuItem key="archive" onClick={() => toggleArchive(menu.project)}>
            <ListItemIcon>
              {menu.project.status === 'archived' ? <UnarchiveIcon fontSize="small" /> : <ArchiveIcon fontSize="small" />}
            </ListItemIcon>
            <ListItemText>{menu.project.status === 'archived' ? 'Restore' : 'Archive'}</ListItemText>
          </MenuItem>,
          <MenuItem key="delete" onClick={() => openDialog({ kind: 'delete', project: menu.project })} sx={{ color: 'error.main' }}>
            <ListItemIcon><DeleteIcon fontSize="small" color="error" /></ListItemIcon>
            <ListItemText>Delete</ListItemText>
          </MenuItem>,
        ]}
      </Menu>

      {dialog?.kind === 'create' && (
        <ProjectFormDialog
          key={dialogKey}
          open
          title="New project"
          submitLabel="Create"
          busy={createProject.isPending}
          error={createProject.error?.message ?? null}
          onClose={closeDialog}
          // mutate(variables, { onSuccess }): this onSuccess runs only for this call, after the
          // hook-level onSuccess in api.ts. Use it for UI reactions like navigating or closing a dialog.
          onSubmit={(input) =>
            createProject.mutate(input, { onSuccess: (p) => navigate(`/projects/${p.id}`) })
          }
        />
      )}

      {dialog?.kind === 'edit' && (
        <ProjectFormDialog
          key={dialogKey}
          open
          title="Edit project"
          submitLabel="Save"
          initial={{ name: dialog.project.name, client: dialog.project.client, location: dialog.project.location }}
          busy={updateProject.isPending}
          error={updateProject.error?.message ?? null}
          onClose={closeDialog}
          onSubmit={(patch) => updateProject.mutate({ id: dialog.project.id, patch }, { onSuccess: closeDialog })}
        />
      )}

      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          open
          destructive
          title="Delete project?"
          message={
            <>
              <strong>{dialog.project.name}</strong> and its {dialog.project.designCount} design(s) will be
              permanently deleted.
            </>
          }
          confirmLabel="Delete"
          busy={deleteProject.isPending}
          error={deleteProject.error?.message ?? null}
          onClose={closeDialog}
          onConfirm={() => deleteProject.mutate(dialog.project.id, { onSuccess: closeDialog })}
        />
      )}
    </Stack>
  );
}
