'use client';

import * as React from 'react';
import { addDays, format } from 'date-fns';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useSnackbar } from 'notistack';
import Iconify from '@/core/ui/Iconify';
import DateField from '@/core/ui/DateField';
import { handleSubmitError } from '@/core/ui/forms';
import { tokens } from '@/core/theme/palette';
import { fDate, fDateTime } from '@/lib/formatters';
import { todayDay } from '@/lib/dates';
import { useSetCertificateSnoozeMutation } from '../api';
import type { OrderDetail } from '@/lib/types';

export type SnoozeTarget = { id: string; orderNumber: string; dueDate?: string | null };

const QUICK_DAYS = [3, 7, 14];
const dayOnly = (iso?: string | null) => (iso ? iso.slice(0, 10) : '');

/** Snooze the due date of a certificate that is sent separately. The reason is optional but is shown in the order activity. */
export function CertificateSnoozeDialog({ target, onClose }: { target: SnoozeTarget | null; onClose: () => void }) {
  const { enqueueSnackbar } = useSnackbar();
  const [snooze, { isLoading }] = useSetCertificateSnoozeMutation();
  const [dueDate, setDueDate] = React.useState('');
  const [reason, setReason] = React.useState('');
  React.useEffect(() => {
    if (target) {
      setDueDate('');
      setReason('');
    }
  }, [target]);

  const submit = async () => {
    if (!target) return;
    if (!dueDate) {
      enqueueSnackbar('Pick the new due date.', { variant: 'warning' });
      return;
    }
    if (dueDate < todayDay()) {
      enqueueSnackbar('The new due date cannot be in the past.', { variant: 'warning' });
      return;
    }
    try {
      await snooze({ id: target.id, dueDate, reason: reason.trim() || undefined }).unwrap();
      enqueueSnackbar(`Certificate due date moved to ${fDate(dueDate)}.`, { variant: 'success' });
      onClose();
    } catch (e) {
      enqueueSnackbar(handleSubmitError(e), { variant: 'error' });
    }
  };

  return (
    <Dialog open={Boolean(target)} onClose={onClose} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogContent sx={{ pb: 1 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <Iconify icon="mdi:clock-outline" width={26} sx={{ color: tokens.blue }} />
            <Typography variant="h5">Snooze Certificate</Typography>
          </Stack>
          <IconButton aria-label="Close" onClick={onClose} size="small">
            <Iconify icon="mdi:close" />
          </IconButton>
        </Stack>
        <Typography variant="body2" sx={{ mb: 1.5 }}>
          Order {target?.orderNumber}
          {target?.dueDate ? ` · currently due ${fDate(target.dueDate)}` : ''}. Choose a new due date.
        </Typography>
        <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5, color: tokens.ink }}>
          New due date *
        </Typography>
        <DateField value={dueDate} onChange={(e) => setDueDate(e.target.value)} inputProps={{ 'aria-label': 'New due date', min: todayDay() }} />
        <Stack direction="row" spacing={1} sx={{ mt: 1, mb: 2 }}>
          {QUICK_DAYS.map((d) => (
            <Button key={d} size="small" variant="outlined" onClick={() => setDueDate(format(addDays(new Date(), d), 'yyyy-MM-dd'))}>
              +{d} days
            </Button>
          ))}
        </Stack>
        <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5, color: tokens.ink }}>
          Reason (optional)
        </Typography>
        <TextField
          fullWidth
          multiline
          minRows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="For example: certificate not received from the artist"
          inputProps={{ maxLength: 300, 'aria-label': 'Reason' }}
          helperText={`${reason.length}/300. If you add a reason, it is shown in the order activity.`}
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button variant="outlined" fullWidth onClick={onClose}>
          Cancel
        </Button>
        <Button variant="contained" fullWidth disabled={isLoading} onClick={submit}>
          Update Due Date
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/** Due date, snooze button and snooze history for an order whose certificate is sent separately (order Activity tab). */
export function CertificateDueInfo({ order, canEdit }: { order: OrderDetail; canEdit: boolean }) {
  const [target, setTarget] = React.useState<SnoozeTarget | null>(null);
  const due = dayOnly(order.certificateDueDate);
  const pending = order.certificateSeparately && !order.certificateSentAt;
  const snoozes = order.certificateSnoozes ?? [];
  if (!pending && snoozes.length === 0) return null;
  const overdue = pending && Boolean(due) && due < todayDay();
  const today = pending && due === todayDay();

  return (
    <Box sx={{ p: 2, borderRadius: 2, border: `1px solid ${tokens.border}`, bgcolor: '#fff' }}>
      {pending && (
        <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between" sx={{ flexWrap: 'wrap', rowGap: 1 }}>
          <Box>
            <Typography sx={{ fontWeight: 700, color: tokens.ink }}>Certificate due date</Typography>
            <Typography variant="body2" sx={{ color: overdue ? '#D32F2F' : today ? '#B7791F' : tokens.muted, fontWeight: overdue || today ? 700 : 400 }}>
              {due ? fDate(due) : 'Set after the order is dispatched (dispatch date + 7 days)'}
              {overdue ? ' · Overdue' : today ? ' · Due today' : ''}
            </Typography>
          </Box>
          {canEdit && due && (
            <Button variant="outlined" startIcon={<Iconify icon="mdi:clock-outline" width={18} />} onClick={() => setTarget({ id: order.id, orderNumber: order.orderNumber, dueDate: due })}>
              Snooze
            </Button>
          )}
        </Stack>
      )}
      {snoozes.length > 0 && (
        <Box sx={{ mt: pending ? 1.5 : 0 }}>
          <Typography variant="body2" sx={{ fontWeight: 600, color: tokens.ink, mb: 0.5 }}>
            Snooze history ({snoozes.length})
          </Typography>
          {snoozes.map((s, i) => (
            <Typography key={i} variant="body2" sx={{ color: tokens.muted, overflowWrap: 'anywhere' }}>
              {fDateTime(s.at)} · {s.by?.name ?? '—'} · {s.previousDueDate ? `${fDate(s.previousDueDate)} → ` : ''}
              {fDate(s.dueDate)}
              {s.reason ? ` · ${s.reason}` : ''}
            </Typography>
          ))}
        </Box>
      )}
      <CertificateSnoozeDialog target={target} onClose={() => setTarget(null)} />
    </Box>
  );
}