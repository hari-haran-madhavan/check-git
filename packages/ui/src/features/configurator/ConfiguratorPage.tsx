import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  Snackbar,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import UndoIcon from '@mui/icons-material/Undo';
import RedoIcon from '@mui/icons-material/Redo';
import SaveIcon from '@mui/icons-material/Save';
import { removeDoor, removePartition } from '@configurator/shared';
import logoLight from '../../assets/brand/ari-logo-light.png';
import { BrandBar } from '../../components/BrandBar';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { FullPageLoader } from '../../components/FullPageLoader';
import { useDesign, useSaveDesignDocument } from '../designs/api';
import { useProject } from '../projects/api';
import { selectIsDirty, useEditor, type Tool } from './editor-store';
import { PlanCanvas } from './PlanCanvas';
import { PropertyPanel } from './PropertyPanel';
import { ToolRail } from './ToolRail';

const TOOL_KEYS: Record<string, Tool> = { v: 'select', p: 'partition', d: 'door' };

function isTypingTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
}

export default function ConfiguratorPage() {
  const { designId = '' } = useParams();
  const navigate = useNavigate();
  // TanStack Query: server data. `design.data` is undefined until the fetch succeeds.
  const design = useDesign(designId);
  // A "dependent query": useProject has `enabled: Boolean(id)`, so it waits until the
  // design has loaded and we know its projectId.
  const project = useProject(design.data?.projectId);
  const save = useSaveDesignDocument(designId);

  // Zustand: one subscription per value. Each selector returns a primitive (string/boolean),
  // so this component re-renders only when one of these specific values changes, not on every edit.
  const loadedId = useEditor((s) => s.designId);
  const dirty = useEditor(selectIsDirty);
  const canUndo = useEditor((s) => s.past.length > 0);
  const canRedo = useEditor((s) => s.future.length > 0);
  const notice = useEditor((s) => s.notice);
  const [confirmLeave, setConfirmLeave] = useState(false);

  // Copy the server document into the editor store once per design. After a save,
  // setQueryData updates `design.data` again; the designId check stops that from
  // overwriting the user's working copy.
  useEffect(() => {
    const data = design.data;
    if (data && useEditor.getState().designId !== data.id) useEditor.getState().load(data.id, data.document);
  }, [design.data]);

  // Cleanup on unmount: empty the editor so the next design starts fresh.
  useEffect(() => () => useEditor.getState().reset(), []);

  // `mutate` is a stable function (same reference every render), so it is safe in useCallback deps.
  // The mutation result object itself is new on every render, so we destructure it.
  const { mutate: saveDocument, isPending: saving } = save;
  const handleSave = useCallback(() => {
    const editor = useEditor.getState();
    if (!selectIsDirty(editor) || saving) return;
    const doc = editor.doc;
    saveDocument(doc, {
      // Mark exactly what was sent as saved; edits made during the request stay dirty.
      onSuccess: () => useEditor.getState().markSaved(doc),
      onError: (err) => useEditor.getState().notify(`Save failed: ${err.message}`),
    });
  }, [saveDocument, saving]);

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      // getState() inside the handler always reads the LATEST state. A value captured from a
      // useEditor() subscription would be stale here, because this listener is only re-registered
      // when handleSave changes.
      const editor = useEditor.getState();
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      const nextTool = TOOL_KEYS[key];

      if (mod && key === 's') {
        e.preventDefault();
        handleSave();
      } else if (mod && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) editor.redo();
        else editor.undo();
      } else if (mod && key === 'y') {
        e.preventDefault();
        editor.redo();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        const sel = editor.selection;
        if (!sel) return;
        editor.commit(sel.kind === 'partition' ? removePartition(editor.doc, sel.id) : removeDoor(editor.doc, sel.id));
        editor.select(null);
      } else if (e.key === 'Escape') {
        editor.select(null);
      } else if (!mod && !e.altKey && nextTool) {
        editor.setTool(nextTool);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleSave]);

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const backPath = design.data ? `/projects/${design.data.projectId}` : '/projects';
  const goBack = () => (dirty ? setConfirmLeave(true) : navigate(backPath));

  if (design.error) {
    return (
      <Box sx={{ maxWidth: 560, mx: 'auto', mt: 10, px: 2 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          Could not open design: {design.error.message}
        </Alert>
        <Button component={RouterLink} to="/projects" variant="outlined">
          Back to projects
        </Button>
      </Box>
    );
  }

  if (!design.data || loadedId !== designId) return <FullPageLoader label="Opening design…" />;

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <BrandBar position="static" dense>
        <Tooltip title="Back to project">
          <IconButton edge="start" color="inherit" aria-label="Back to project" onClick={goBack}>
            <ArrowBackIcon />
          </IconButton>
        </Tooltip>
        <Box component="img" src={logoLight} alt="ARi" sx={{ height: 26, width: 'auto', display: { xs: 'none', md: 'block' } }} />
        <Divider orientation="vertical" flexItem sx={{ my: 1.5, mx: 0.5, display: { xs: 'none', md: 'block' } }} />
        <Stack sx={{ minWidth: 0 }}>
          <Typography component="h1" variant="subtitle1" fontWeight={600} noWrap title={design.data.name}>
            {design.data.name}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap>
            {project.data?.name ?? ' '}
          </Typography>
        </Stack>
        {/* Live save state for screen readers and sighted users alike. */}
        <Box role="status" sx={{ display: 'flex', alignItems: 'center', ml: 1 }}>
          {dirty ? (
            <Chip size="small" label="Unsaved changes" color="warning" variant="outlined" />
          ) : (
            <Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
              All changes saved
            </Typography>
          )}
        </Box>
        <Box sx={{ flexGrow: 1 }} />
        <Tooltip title="Undo (Ctrl+Z)">
          <span>
            <IconButton color="inherit" aria-label="Undo" disabled={!canUndo} onClick={() => useEditor.getState().undo()}>
              <UndoIcon />
            </IconButton>
          </span>
        </Tooltip>
        <Tooltip title="Redo (Ctrl+Y)">
          <span>
            <IconButton color="inherit" aria-label="Redo" disabled={!canRedo} onClick={() => useEditor.getState().redo()}>
              <RedoIcon />
            </IconButton>
          </span>
        </Tooltip>
        <Divider orientation="vertical" flexItem sx={{ mx: 1, my: 1.5 }} />
        <Button variant="contained" startIcon={<SaveIcon />} disabled={!dirty || saving} onClick={handleSave}>
          {saving ? 'Saving…' : 'Save'}
        </Button>
      </BrandBar>

      <Box component="main" sx={{ flex: 1, display: 'flex', minHeight: 0 }}>
        <ToolRail />
        <PlanCanvas />
        <PropertyPanel />
      </Box>

      <Snackbar
        open={Boolean(notice)}
        autoHideDuration={5000}
        onClose={() => useEditor.getState().clearNotice()}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="warning" variant="filled" onClose={() => useEditor.getState().clearNotice()}>
          {notice}
        </Alert>
      </Snackbar>

      <ConfirmDialog
        open={confirmLeave}
        destructive
        title="Discard unsaved changes?"
        message="You have unsaved changes to this design. Leaving now will discard them."
        confirmLabel="Discard and leave"
        onClose={() => setConfirmLeave(false)}
        onConfirm={() => navigate(backPath)}
      />
    </Box>
  );
}
