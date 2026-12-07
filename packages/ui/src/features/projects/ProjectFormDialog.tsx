import { useRef, useState, type FormEvent } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
} from '@mui/material';
import type { ProjectInput } from '@configurator/shared';

interface ProjectFormDialogProps {
  open: boolean;
  title: string;
  initial?: ProjectInput;
  submitLabel: string;
  busy: boolean;
  error: string | null;
  onSubmit: (input: ProjectInput) => void;
  onClose: () => void;
}

const EMPTY: ProjectInput = { name: '', client: '', location: '' };

/** Mount with a `key` so fields reset each time it opens. */
export function ProjectFormDialog({
  open,
  title,
  initial = EMPTY,
  submitLabel,
  busy,
  error,
  onSubmit,
  onClose,
}: ProjectFormDialogProps) {
  const [form, setForm] = useState<ProjectInput>(initial);
  const [nameError, setNameError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const name = form.name.trim();

  const field = (key: keyof ProjectInput) => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => {
      setForm((f) => ({ ...f, [key]: e.target.value }));
      if (key === 'name') setNameError(null);
    },
  });

  // Submit stays enabled (a disabled button can't say why); validate here and focus the problem field.
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!name) {
      setNameError('Enter a project name.');
      nameRef.current?.focus();
      return;
    }
    onSubmit({ name, client: form.client.trim(), location: form.location.trim() });
  };

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSubmit} noValidate aria-busy={busy}>
        <DialogTitle>{title}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <TextField
              id="project-name"
              label="Project name"
              required
              autoFocus
              fullWidth
              inputRef={nameRef}
              error={Boolean(nameError)}
              helperText={nameError}
              slotProps={{ htmlInput: { maxLength: 120 } }}
              {...field('name')}
            />
            <TextField id="project-client" label="Client" fullWidth slotProps={{ htmlInput: { maxLength: 120 } }} {...field('client')} />
            <TextField id="project-location" label="Location" fullWidth slotProps={{ htmlInput: { maxLength: 120 } }} {...field('location')} />
            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={busy}>
            {busy ? 'Saving…' : submitLabel}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
