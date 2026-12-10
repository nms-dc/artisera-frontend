'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useSnackbar } from 'notistack';
import { PageHeader, Pill, Pager, usePaging, QueryState, tableWrap, usePageReset, LabeledSelect } from '@/core/ui/common';
import Iconify from '@/core/ui/Iconify';
import { handleSubmitError } from '@/core/ui/forms';
import { useAuth } from '@/core/auth/useAuth';
import { tokens } from '@/core/theme/palette';
import { EMAIL_EVENTS, EMAIL_STATUSES } from '@/lib/constants';
import { fDateTime } from '@/lib/formatters';
import { useGetEmailsQuery, useOverrideEmailMutation, useSendEmailMutation } from '../api';
import { EntityLink } from './shared';
import type { EmailRow, EmailStatus } from '@/lib/types';

const eventLabel = (e: string) => EMAIL_EVENTS[e] ?? e.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
const relatedHref = (r: EmailRow) => (r.relatedId ? (r.relatedType === 'sale' ? `/sales/${r.relatedId}` : r.relatedType === 'order' ? `/orders/${r.relatedId}` : null) : null);

/** Email log: the RM is the default sender; the Gallery Manager can send, resend or override. */
export function EmailsList() {
  const { can } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const canAct = can('orders', 'edit');
  const [draft, setDraft] = React.useState<{ event: string; status: string }>({ event: '', status: '' });
  const [applied, setApplied] = React.useState(draft);
  const paging = usePaging(10);
  usePageReset(paging.setPage, JSON.stringify(applied));
  const { data, isFetching, error } = useGetEmailsQuery({
    event: applied.event || undefined,
    status: (applied.status || undefined) as EmailStatus | undefined,
    page: paging.page,
    pageSize: paging.size,
  });
  const rows = data?.results ?? [];
  const [send, { isLoading: sending }] = useSendEmailMutation();
  const [override, { isLoading: overriding }] = useOverrideEmailMutation();
  const [overrideTarget, setOverrideTarget] = React.useState<EmailRow | null>(null);
  const [reason, setReason] = React.useState('');

  const doSend = async (r: EmailRow) => {
    try {
      await send(r.id).unwrap();
      enqueueSnackbar(r.status === 'Sent' ? 'Email sent again.' : 'Email sent.', { variant: 'success' });
    } catch (e) {
      enqueueSnackbar(handleSubmitError(e), { variant: 'error' });
    }
  };
  const doOverride = async () => {
    if (!overrideTarget) return;
    try {
      await override({ id: overrideTarget.id, reason: reason.trim() || undefined }).unwrap();
      enqueueSnackbar('Email overridden and sent.', { variant: 'success' });
      setOverrideTarget(null);
      setReason('');
    } catch (e) {
      enqueueSnackbar(handleSubmitError(e), { variant: 'error' });
    }
  };

  const heads = ['#', 'Event', 'Recipient', 'Subject', 'Related', 'Status', 'Sent By', 'Created', 'Sent At', 'Action'];
  return (
    <Box>
      <PageHeader title="Emails" subtitle="Emails sent for sales and certificates. The RM sends by default; the Gallery Manager can send, resend or override." />
      <Stack direction="row" spacing={1.5} alignItems="flex-end" sx={{ mb: 2, flexWrap: 'wrap', rowGap: 1.5 }}>
        <Box sx={{ width: 200 }}>
          <LabeledSelect
            label="Event"
            value={draft.event}
            onChange={(v) => setDraft((p) => ({ ...p, event: v }))}
            options={[{ value: '', label: 'All' }, ...Object.entries(EMAIL_EVENTS).map(([value, label]) => ({ value, label }))]}
          />
        </Box>
        <Box sx={{ width: 180 }}>
          <LabeledSelect
            label="Status"
            value={draft.status}
            onChange={(v) => setDraft((p) => ({ ...p, status: v }))}
            options={[{ value: '', label: 'All' }, ...EMAIL_STATUSES.map((s) => ({ value: s, label: s }))]}
          />
        </Box>
        <Button variant="contained" onClick={() => setApplied(draft)}>
          Apply
        </Button>
        <Button
          variant="outlined"
          onClick={() => {
            const empty = { event: '', status: '' };
            setDraft(empty);
            setApplied(empty);
          }}
        >
          Reset
        </Button>
      </Stack>

      <Box sx={tableWrap}>
        <Table size="small">
          <TableHead>
            <TableRow>
              {heads.map((h) => (
                <TableCell key={h} sx={{ whiteSpace: 'nowrap' }}>
                  {h}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            <QueryState loading={isFetching && !data} error={error} empty={!isFetching && rows.length === 0} colSpan={heads.length} emptyText="No emails yet." />
            {rows.map((r, i) => {
              const href = relatedHref(r);
              return (
                <TableRow key={r.id} hover sx={{ opacity: isFetching ? 0.6 : 1 }}>
                  <TableCell>{(paging.page - 1) * paging.size + i + 1}</TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>{eventLabel(r.event)}</TableCell>
                  <TableCell sx={{ overflowWrap: 'anywhere' }}>{r.recipient}</TableCell>
                  <TableCell sx={{ minWidth: 180, overflowWrap: 'anywhere' }}>{r.subject || '—'}</TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    {href ? <EntityLink href={href}>{r.relatedType === 'sale' ? 'Sale' : 'Order'}</EntityLink> : r.relatedType || '—'}
                  </TableCell>
                  <TableCell>
                    <Stack spacing={0.5} alignItems="flex-start">
                      <Pill label={r.status} />
                      {r.status === 'Failed' && r.error && (
                        <Tooltip title={r.error}>
                          <Typography variant="caption" sx={{ color: '#C62828', maxWidth: 160 }} noWrap>
                            {r.error}
                          </Typography>
                        </Tooltip>
                      )}
                      {r.status === 'Overridden' && r.overriddenBy && (
                        <Typography variant="caption" sx={{ color: tokens.muted }}>
                          by {r.overriddenBy.name}
                        </Typography>
                      )}
                    </Stack>
                  </TableCell>
                  <TableCell>{r.sentBy?.name ?? '—'}</TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>{fDateTime(r.createdAt)}</TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>{fDateTime(r.sentAt)}</TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    {canAct && r.status !== 'Overridden' ? (
                      <Stack direction="row" spacing={1}>
                        <Button size="small" variant="outlined" disabled={sending} onClick={() => doSend(r)}>
                          {r.status === 'Sent' ? 'Resend' : 'Send'}
                        </Button>
                        {r.status === 'Pending' && (
                          <Button size="small" variant="outlined" color="warning" onClick={() => setOverrideTarget(r)}>
                            Override
                          </Button>
                        )}
                      </Stack>
                    ) : (
                      '—'
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Box>
      <Pager paging={paging} total={data?.count ?? 0} noun="emails" />

      <Dialog open={Boolean(overrideTarget)} onClose={() => setOverrideTarget(null)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogContent sx={{ pb: 1 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <Iconify icon="mdi:email-fast-outline" width={26} sx={{ color: tokens.blue }} />
              <Typography variant="h5">Override Email</Typography>
            </Stack>
            <IconButton aria-label="Close" onClick={() => setOverrideTarget(null)} size="small">
              <Iconify icon="mdi:close" />
            </IconButton>
          </Stack>
          <Typography variant="body2" sx={{ mb: 1.5 }}>
            The RM&rsquo;s email to {overrideTarget?.recipient} is cancelled and marked Overridden. You send it instead. Both stay in the log.
          </Typography>
          <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5, color: tokens.ink }}>
            Reason (optional)
          </Typography>
          <TextField
            fullWidth
            multiline
            minRows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="For example: RM unavailable"
            inputProps={{ maxLength: 300, 'aria-label': 'Reason' }}
            helperText={`${reason.length}/300`}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button variant="outlined" fullWidth onClick={() => setOverrideTarget(null)}>
            Cancel
          </Button>
          <Button variant="contained" fullWidth disabled={overriding} onClick={doOverride}>
            Override and Send
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}