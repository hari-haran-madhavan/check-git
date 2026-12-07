import { useRef, useState, type FormEvent } from 'react';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from '@mui/material';

interface TextPromptDialogProps {
  open: boolean;
  title: string;
  label: string;
  initialValue?: string;
  submitLabel?: string;
  busy?: boolean;
  error?: string | null;
  onSubmit: (value: string) => void;
  onClose: () => void;
}

/** Single-field dialog (e.g. new/rename design). Mount with a `key` to reset between uses. */
export function TextPromptDialog({
  open,
  title,
  label,
  initialValue = '',
  submitLabel = 'Save',
  busy = false,
  error,
  onSubmit,
  onClose,
}: TextPromptDialogProps) {
  const [value, setValue] = useState(initialValue);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const trimmed = value.trim();

  // Submit stays enabled (a disabled button can't say why); validate here and focus the field.
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!trimmed) {
      setFieldError(`Enter a ${label.toLowerCase()}.`);
      inputRef.current?.focus();
      return;
    }
    onSubmit(trimmed);
  };

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} maxWidth="xs" fullWidth>
      <form onSubmit={handleSubmit} noValidate aria-busy={busy}>
        <DialogTitle>{title}</DialogTitle>
        <DialogContent>
          <TextField
            id="text-prompt-field"
            autoFocus
            required
            fullWidth
            margin="dense"
            label={label}
            value={value}
            inputRef={inputRef}
            onChange={(e) => {
              setValue(e.target.value);
              setFieldError(null);
            }}
            error={Boolean(fieldError)}
            helperText={fieldError}
            slotProps={{ htmlInput: { maxLength: 120 } }}
          />
          {error && (
            <Alert severity="error" sx={{ mt: 1 }}>
              {error}
            </Alert>
          )}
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
