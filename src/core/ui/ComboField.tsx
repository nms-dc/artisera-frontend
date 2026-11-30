'use client';

import * as React from 'react';
import Autocomplete from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';
import { FieldLabel } from './common';

type Props = {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  /** Called only when an option is picked from the list (not while typing). */
  onPick?: (value: string) => void;
  onBlur?: () => void;
  /** Other names of an option that should find it too (for example "Bangalore" finds Bengaluru). */
  aliasesOf?: (option: string) => string[];
  /** Allow a value that is not in the list. */
  freeSolo?: boolean;
  required?: boolean;
  error?: boolean;
  helperText?: string;
  name?: string;
  placeholder?: string;
};

const MAX_OPTIONS = 50;

/** Type-ahead dropdown: names starting with the typed text come first, then names that contain it. */
export function ComboField({ label, value, options, onChange, onPick, onBlur, aliasesOf, freeSolo, required, error, helperText, name, placeholder }: Props) {
  const list = !freeSolo && value && !options.includes(value) ? [value, ...options] : options;
  const filter = (opts: readonly string[], { inputValue }: { inputValue: string }) => {
    const q = inputValue.trim().toLowerCase();
    if (!q) return opts.slice(0, MAX_OPTIONS);
    const names = (o: string) => [o, ...(aliasesOf?.(o) ?? [])].map((n) => n.toLowerCase());
    const hits = opts.filter((o) => names(o).some((n) => n.includes(q)));
    const starts = (o: string) => names(o).some((n) => n.startsWith(q));
    return [...hits.filter(starts), ...hits.filter((o) => !starts(o))].slice(0, MAX_OPTIONS);
  };

  return (
    <FieldLabel label={label} required={required}>
      <Autocomplete
        freeSolo={freeSolo}
        autoHighlight
        options={list as string[]}
        filterOptions={filter}
        noOptionsText="No match"
        {...(freeSolo ? { inputValue: value, onInputChange: (_e: React.SyntheticEvent, v: string) => onChange(v) } : { value: value || null })}
        onChange={(_e, v) => {
          if (v === null) {
            if (!freeSolo) onChange('');
            return;
          }
          if (!freeSolo) onChange(v);
          onPick?.(v);
        }}
        onBlur={onBlur}
        renderInput={(params) => <TextField {...params} name={name} placeholder={placeholder} error={error} helperText={helperText} />}
      />
    </FieldLabel>
  );
}