'use client';

import * as React from 'react';
import Autocomplete from '@mui/material/Autocomplete';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { useSnackbar } from 'notistack';
import DateField from '@/core/ui/DateField';
import { useDebounced } from '@/core/ui/common';
import { errorMessage } from '@/core/api/errors';
import { todayDay } from '@/lib/dates';
import { useGetInquiriesQuery } from '@/features/inquiries/api';
import { useGetCustomersQuery } from '@/features/customers/api';
import { useGetOrdersQuery, useGetSalesQuery } from '@/features/gallery/api';
import { useCreateReminderMutation, useUpdateReminderMutation } from '../api';
import type { Todo, TodoLink, TodoLinkType } from '../types';

type Option = { id: string; label: string };
const LINK_LABEL: Record<TodoLinkType, string> = { inquiry: 'Inquiry', customer: 'Customer', sale: 'Sale', order: 'Order' };

function useRecordOptions(type: TodoLinkType | '', q: string): Option[] {
  const params = { q, page: 1, pageSize: 20 };
  const inquiries = useGetInquiriesQuery({ ...params, tab: 'all' }, { skip: type !== 'inquiry' });
  const customers = useGetCustomersQuery(params, { skip: type !== 'customer' });
  const sales = useGetSalesQuery(params, { skip: type !== 'sale' });
  const orders = useGetOrdersQuery(params, { skip: type !== 'order' });
  if (type === 'inquiry') return (inquiries.data?.results ?? []).map((i) => ({ id: i.id, label: `${i.code} - ${i.customer.name}` }));
  if (type === 'customer') return (customers.data?.results ?? []).map((c) => ({ id: c.id, label: `${c.name} (${c.code})` }));
  if (type === 'sale') return (sales.data?.results ?? []).map((s) => ({ id: s.id, label: `${s.saleNumber} - ${s.customer.name}` }));
  if (type === 'order') return (orders.data?.results ?? []).map((o) => ({ id: o.id, label: `${o.orderNumber} - ${o.customer.name}` }));
  return [];
}

/** Add a reminder, or edit one when `reminder` is given. Mount it only while open. */
export default function ReminderDialog({ reminder, preset, linkTypes, onClose }: { reminder?: Todo; preset?: TodoLink; linkTypes: TodoLinkType[]; onClose: () => void }) {
  const linked = reminder?.link ?? preset;
  const { enqueueSnackbar } = useSnackbar();
  const [title, setTitle] = React.useState(reminder?.title ?? '');
  const [dueDate, setDueDate] = React.useState(reminder?.dueDate ?? todayDay());
  const [dueTime, setDueTime] = React.useState(reminder?.dueTime ?? '');
  const [priority, setPriority] = React.useState<'Normal' | 'High'>(reminder?.priority ?? 'Normal');
  const [note, setNote] = React.useState(reminder?.note ?? '');
  const [type, setType] = React.useState<TodoLinkType | ''>(linked?.type ?? '');
  const [record, setRecord] = React.useState<Option | null>(linked ? { id: linked.id, label: linked.label } : null);
  const [search, setSearch] = React.useState('');
  const options = useRecordOptions(type, useDebounced(search));

  const [create, { isLoading: creating }] = useCreateReminderMutation();
  const [update, { isLoading: updating }] = useUpdateReminderMutation();
  const valid = title.trim() !== '' && dueDate !== '' && (!type || record !== null);

  const save = async () => {
    const body = {
      title: title.trim(),
      dueDate,
      dueTime: dueTime || null,
      priority,
      note: note.trim() || null,
      linkType: type || null,
      linkId: type ? (record?.id ?? null) : null,
    };
    try {
      if (reminder) await update({ id: reminder.id, changes: body }).unwrap();
      else await create(body).unwrap();
      enqueueSnackbar('Reminder saved', { variant: 'success' });
      onClose();
    } catch (e) {
      enqueueSnackbar(errorMessage(e) ?? 'Could not save the reminder', { variant: 'error' });
    }
  };

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{reminder ? 'Edit reminder' : 'Add reminder'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField label="Remind me to" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus required />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <DateField label="Date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} inputProps={{ min: todayDay() }} />
            <TextField label="Time" type="time" fullWidth value={dueTime} onChange={(e) => setDueTime(e.target.value)} InputLabelProps={{ shrink: true }} />
            <TextField select label="Priority" fullWidth value={priority} onChange={(e) => setPriority(e.target.value as 'Normal' | 'High')}>
              <MenuItem value="Normal">Normal</MenuItem>
              <MenuItem value="High">High</MenuItem>
            </TextField>
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              select
              label="Link to"
              value={type}
              sx={{ minWidth: 150 }}
              SelectProps={{ displayEmpty: true }}
              InputLabelProps={{ shrink: true }}
              onChange={(e) => {
                setType(e.target.value as TodoLinkType | '');
                setRecord(null);
                setSearch('');
              }}
            >
              <MenuItem value="">Custom</MenuItem>
              {linkTypes.map((t) => (
                <MenuItem key={t} value={t}>
                  {LINK_LABEL[t]}
                </MenuItem>
              ))}
            </TextField>
            {type && (
              <Autocomplete
                fullWidth
                options={options}
                value={record}
                filterOptions={(x) => x}
                isOptionEqualToValue={(a, b) => a.id === b.id}
                onChange={(_e, v) => setRecord(v)}
                onInputChange={(_e, v, reason) => reason === 'input' && setSearch(v)}
                renderInput={(p) => <TextField {...p} label={`Search ${LINK_LABEL[type].toLowerCase()}`} />}
              />
            )}
          </Stack>
          <TextField label="Note" value={note} onChange={(e) => setNote(e.target.value)} multiline minRows={3} />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button variant="outlined" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="contained" disabled={!valid || creating || updating} onClick={save}>
          Save reminder
        </Button>
      </DialogActions>
    </Dialog>
  );
}