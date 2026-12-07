import { useEffect, useState } from 'react';
import { InputAdornment, TextField } from '@mui/material';

interface NumberFieldProps {
  label: string;
  value: number;
  /** Called on blur/Enter with a valid, changed value. One commit = one undo step. */
  onCommit: (value: number) => void;
  min?: number;
  unit?: string;
}

export function NumberField({ label, value, onCommit, min = Number.NEGATIVE_INFINITY, unit = 'mm' }: NumberFieldProps) {
  const display = String(Math.round(value));
  const [text, setText] = useState(display);
  useEffect(() => setText(display), [display]);

  const commit = () => {
    const n = Number(text);
    if (text.trim() !== '' && Number.isFinite(n) && n >= min && n !== Math.round(value)) onCommit(n);
    // Revert to the stored value; if the commit succeeded, the new value flows back via props.
    setText(display);
  };

  return (
    <TextField
      size="small"
      fullWidth
      label={label}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
        if (e.key === 'Escape') setText(display);
      }}
      slotProps={{
        input: { endAdornment: <InputAdornment position="end">{unit}</InputAdornment> },
        htmlInput: { inputMode: 'decimal' },
      }}
    />
  );
}
