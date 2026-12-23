'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useSnackbar } from 'notistack';
import Iconify from '@/core/ui/Iconify';
import { tokens } from '@/core/theme/palette';
import { useAuth } from '@/core/auth/useAuth';
import { errorMessage } from '@/core/api/errors';
import { fDay, fMon } from '@/lib/formatters';
import { useGetTodosQuery, useUpdateReminderMutation } from '../api';
import { isDue, popupKey, todoHref } from '../utils';
import type { Todo } from '../types';

/** Pops up reminders once their date and time arrive. Each one is shown once per browser. */
export default function ReminderPopup() {
  const router = useRouter();
  const { user } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const { data } = useGetTodosQuery(undefined, { skip: !user });
  const [update, { isLoading }] = useUpdateReminderMutation();
  const [seen, setSeen] = React.useState<string[]>([]);
  const [now, setNow] = React.useState(() => new Date());
  const storageKey = `todo-popup-seen:${user?.id ?? ''}`;

  React.useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(t);
  }, []);

  React.useEffect(() => {
    try {
      setSeen(JSON.parse(localStorage.getItem(storageKey) ?? '[]'));
    } catch {
      setSeen([]);
    }
  }, [storageKey]);

  const due = user ? (data?.results ?? []).filter((t) => isDue(t, now) && !seen.includes(popupKey(t))) : [];

  const markSeen = (items: Todo[]) => {
    const next = [...seen, ...items.map(popupKey)].slice(-200);
    setSeen(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      /* storage blocked: the popup may show again after a reload */
    }
  };

  const view = (t: Todo) => {
    markSeen([t]);
    router.push(todoHref(t, user?.role === 'ADMIN') ?? '/todo');
  };

  const done = async (t: Todo) => {
    try {
      await update({ id: t.id, changes: { done: true } }).unwrap();
      enqueueSnackbar('Marked done', { variant: 'success' });
    } catch (e) {
      enqueueSnackbar(errorMessage(e) ?? 'Could not update the reminder', { variant: 'error' });
    }
  };

  if (due.length === 0) return null;

  return (
    <Dialog open onClose={() => markSeen(due)} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Iconify icon="mdi:bell-ring-outline" width={24} sx={{ color: '#F59E0B' }} />
        {due.length === 1 ? 'Reminder' : `${due.length} reminders`}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={1.5}>
          {due.map((t) => (
            <Box key={t.id} sx={{ border: `1px solid ${tokens.border}`, borderRadius: 2, p: 1.5 }}>
              <Typography sx={{ fontSize: 14, fontWeight: 700, color: tokens.ink }}>{t.title}</Typography>
              <Typography variant="body2" color="text.secondary">
                {[`${fDay(t.dueDate)} ${fMon(t.dueDate)}`, t.dueTime, t.link?.label, t.note].filter(Boolean).join(', ')}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                <Button size="small" variant="contained" onClick={() => view(t)}>
                  Open
                </Button>
                <Button size="small" variant="outlined" disabled={isLoading} onClick={() => done(t)}>
                  Mark done
                </Button>
              </Stack>
            </Box>
          ))}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={() => markSeen(due)}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}