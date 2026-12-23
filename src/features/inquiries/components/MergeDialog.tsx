'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useSnackbar } from 'notistack';
import { tokens } from '@/core/theme/palette';
import { errorMessage } from '@/core/api/errors';
import { fieldLabel, show } from '@/features/customers/history';
import { useGetMergePreviewQuery, useKeepSeparateMutation, useMergeCustomerMutation } from '../mergeApi';
import { canMerge, choiceError, differs, initialChoices, mergedValues, type Choice, type Choices, type MergeField } from '../merge';

function FieldRow({ row, choice, onChange }: { row: MergeField; choice: Choice | undefined; onChange: (c: Choice) => void }) {
  const conflict = differs(row);
  const error = conflict ? choiceError(row.field, choice) : null;
  const pick = (source: Choice['source']) =>
    onChange({ source, value: source === 'existing' ? (row.existing ?? '') : source === 'incoming' ? (row.incoming ?? '') : (choice?.value ?? row.incoming ?? '') });

  return (
    <Box sx={{ border: `1px solid ${conflict ? '#F59E0B' : tokens.border}`, bgcolor: conflict ? '#FFFBF0' : undefined, borderRadius: 2, p: 1.5 }}>
      <Typography sx={{ fontSize: 13, fontWeight: 700, color: tokens.ink }}>{fieldLabel(row.field)}</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1, my: 0.5 }}>
        <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
          Existing: <b>{show(row.existing)}</b>
        </Typography>
        <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
          New: <b>{show(row.incoming)}</b>
        </Typography>
      </Box>
      {conflict && (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ sm: 'center' }}>
          <ToggleButtonGroup size="small" exclusive value={choice?.source ?? null} onChange={(_e, v: Choice['source'] | null) => v && pick(v)} aria-label={`${fieldLabel(row.field)} value`}>
            <ToggleButton value="existing">Keep existing</ToggleButton>
            <ToggleButton value="incoming">Accept new</ToggleButton>
            <ToggleButton value="edit">Edit</ToggleButton>
          </ToggleButtonGroup>
          {choice?.source === 'edit' && (
            <TextField size="small" fullWidth value={choice.value} error={Boolean(error)} helperText={error} onChange={(e) => onChange({ source: 'edit', value: e.target.value })} />
          )}
        </Stack>
      )}
    </Box>
  );
}

export default function MergeDialog({ inquiryId, inquiryCode, onClose }: { inquiryId: string; inquiryCode: string; onClose: () => void }) {
  const { enqueueSnackbar } = useSnackbar();
  const { data, isFetching, error } = useGetMergePreviewQuery(inquiryId, { refetchOnMountOrArgChange: true });
  const [merge, { isLoading: merging }] = useMergeCustomerMutation();
  const [separate, { isLoading: separating }] = useKeepSeparateMutation();
  const [choices, setChoices] = React.useState<Choices>({});
  const busy = merging || separating;

  React.useEffect(() => {
    if (data) setChoices(initialChoices(data.fields));
  }, [data]);

  const run = async (action: () => Promise<unknown>, message: string) => {
    try {
      await action();
      enqueueSnackbar(message, { variant: 'success' });
      onClose();
    } catch (e) {
      enqueueSnackbar(errorMessage(e) ?? 'Could not complete the request', { variant: 'error' });
    }
  };

  return (
    <Dialog open onClose={busy ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Merge {inquiryCode} with existing customer</DialogTitle>
      <DialogContent>
        {error ? (
          <Typography color="error">{errorMessage(error) ?? 'Could not load the comparison'}</Typography>
        ) : !data || isFetching ? (
          <CircularProgress />
        ) : (
          <Stack spacing={1.5}>
            <Typography variant="body2">
              {data.customer.name} ({data.customer.code})
            </Typography>
            {data.fields.map((row) => (
              <FieldRow key={row.field} row={row} choice={choices[row.field]} onChange={(c) => setChoices((prev) => ({ ...prev, [row.field]: c }))} />
            ))}
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, flexWrap: 'wrap', gap: 1 }}>
        <Button color="error" disabled={!data || busy} onClick={() => data && run(() => separate({ id: inquiryId, customerId: data.customer.id }).unwrap(), 'Kept as a separate customer')}>
          Not the same customer
        </Button>
        <Box sx={{ flex: 1 }} />
        <Button onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button
          variant="contained"
          disabled={!data || isFetching || busy || !canMerge(data.fields, choices)}
          onClick={() => data && run(() => merge({ id: inquiryId, customerId: data.customer.id, values: mergedValues(data.fields, choices) }).unwrap(), 'Customer merged')}
        >
          Merge
        </Button>
      </DialogActions>
    </Dialog>
  );
}