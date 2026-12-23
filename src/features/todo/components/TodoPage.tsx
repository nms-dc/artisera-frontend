'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { format } from 'date-fns';
import { useSnackbar } from 'notistack';
import Iconify from '@/core/ui/Iconify';
import ConfirmDialog from '@/core/ui/ConfirmDialog';
import { FilterSelect, Pill, SearchBox } from '@/core/ui/common';
import { tokens } from '@/core/theme/palette';
import { useAuth } from '@/core/auth/useAuth';
import { errorMessage } from '@/core/api/errors';
import { GALLERY_ROLE } from '@/lib/constants';
import { fDay, fMon } from '@/lib/formatters';
import { useDeleteReminderMutation, useGetTodosQuery, useUpdateReminderMutation } from '../api';
import { BUCKETS, KIND, bucketOf, todoHref, type Bucket } from '../utils';
import type { Todo, TodoKind, TodoLinkType } from '../types';
import ReminderDialog from './ReminderDialog';

export default function TodoPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const { data, isLoading, error } = useGetTodosQuery(undefined, { refetchOnMountOrArgChange: true, refetchOnFocus: true });
  const [update] = useUpdateReminderMutation();
  const [remove, { isLoading: removing }] = useDeleteReminderMutation();

  const [bucket, setBucket] = React.useState<Bucket | ''>('');
  const [kind, setKind] = React.useState('');
  const [q, setQ] = React.useState('');
  const [dialog, setDialog] = React.useState<{ reminder?: Todo } | null>(null);
  const [deleting, setDeleting] = React.useState<Todo | null>(null);

  const isAdmin = user?.role === 'ADMIN';
  const linkTypes: TodoLinkType[] = user?.role === GALLERY_ROLE ? ['sale', 'order'] : ['inquiry', 'customer'];

  const all = data?.results ?? [];
  const needle = q.trim().toLowerCase();
  const filtered = all
    .filter((t) => !kind || t.kind === kind)
    .filter((t) => !needle || [t.title, t.customerName, t.link?.label].some((v) => v?.toLowerCase().includes(needle)))
    .sort((a, b) => `${a.dueDate} ${a.dueTime ?? '99'}`.localeCompare(`${b.dueDate} ${b.dueTime ?? '99'}`));
  // Done items stay hidden until the Done tile is picked.
  const sections = BUCKETS.filter((b) => (bucket ? b.value === bucket : b.value !== 'done'))
    .map((b) => ({ ...b, items: filtered.filter((t) => bucketOf(t) === b.value) }))
    .filter((s) => s.items.length > 0);
  const kinds = Array.from(new Set(all.map((t) => t.kind))) as TodoKind[];

  const open = (t: Todo) => {
    const href = todoHref(t, isAdmin);
    if (href) router.push(href);
    else if (t.kind === 'REMINDER') setDialog({ reminder: t });
  };

  const run = async (action: Promise<unknown>, done: string) => {
    try {
      await action;
      enqueueSnackbar(done, { variant: 'success' });
    } catch (e) {
      enqueueSnackbar(errorMessage(e) ?? 'Something went wrong', { variant: 'error' });
    }
  };

  return (
    <Box>
      <Box sx={{ borderRadius: 3, p: 3, color: '#fff', background: `linear-gradient(120deg, ${tokens.navy}, ${tokens.blue})`, display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', justifyContent: 'space-between' }}>
        <Box>
          <Typography variant="h4" sx={{ color: '#fff' }}>
            To Do
          </Typography>
          <Typography sx={{ color: 'rgba(255,255,255,.8)', fontSize: 14 }}>{format(new Date(), 'EEEE, dd MMMM yyyy')}</Typography>
        </Box>
        <Button variant="contained" onClick={() => setDialog({})} startIcon={<Iconify icon="mdi:plus" />} sx={{ bgcolor: '#fff', color: tokens.ink, '&:hover': { bgcolor: '#E3EDFF' } }}>
          Add reminder
        </Button>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 2, my: 2 }}>
        {BUCKETS.map((b) => {
          const on = bucket === b.value;
          return (
            <Box
              key={b.value}
              component="button"
              type="button"
              aria-pressed={on}
              onClick={() => setBucket(on ? '' : b.value)}
              sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 2, textAlign: 'left', font: 'inherit', cursor: 'pointer', bgcolor: on ? b.bg : '#fff', border: `2px solid ${on ? b.color : tokens.border}`, borderRadius: 2 }}
            >
              <Box sx={{ width: 42, height: 42, borderRadius: '50%', bgcolor: b.bg, color: b.color, display: 'grid', placeItems: 'center' }}>
                <Iconify icon={b.icon} width={22} />
              </Box>
              <Box>
                <Typography sx={{ fontSize: 26, fontWeight: 800, lineHeight: 1.1, color: tokens.ink }}>{all.filter((t) => bucketOf(t) === b.value).length}</Typography>
                <Typography variant="body2">{b.label}</Typography>
              </Box>
            </Box>
          );
        })}
      </Box>

      <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', mb: 2 }}>
        <SearchBox value={q} onChange={setQ} placeholder="Search title, customer or number" width={320} />
        <FilterSelect value={kind} onChange={setKind} all="All types" width={200} options={kinds.map((k) => ({ value: k, label: KIND[k].label }))} />
      </Box>

      {isLoading && (
        <Box sx={{ py: 8, textAlign: 'center' }}>
          <CircularProgress />
        </Box>
      )}
      {error && <Typography sx={{ py: 6, textAlign: 'center', color: '#D32F2F' }}>Could not load your to do list: {errorMessage(error) ?? 'Unknown error'}</Typography>}
      {!isLoading && !error && sections.length === 0 && (
        <Typography color="text.secondary" sx={{ py: 6, textAlign: 'center' }}>
          Nothing here. Use Add reminder to plan your next task.
        </Typography>
      )}

      {sections.map((s) => (
        <Box key={s.value} sx={{ mb: 3 }}>
          <Typography variant="subtitle1" sx={{ color: s.color, mb: 1 }}>
            {s.label} ({s.items.length})
          </Typography>
          <Box sx={{ bgcolor: '#fff', border: `1px solid ${tokens.border}`, borderRadius: 2, overflow: 'hidden' }}>
            {s.items.map((t) => {
              const mine = t.kind === 'REMINDER';
              return (
                <Box
                  key={t.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => open(t)}
                  onKeyDown={(e) => e.target === e.currentTarget && e.key === 'Enter' && open(t)}
                  sx={{ display: 'flex', alignItems: 'center', gap: 2, px: 2, py: 1.25, cursor: 'pointer', borderLeft: `4px solid ${s.color}`, borderBottom: `1px solid ${tokens.border}`, '&:last-child': { borderBottom: 0 }, '&:hover, &:focus-visible': { bgcolor: '#F0F6FF' } }}
                >
                  <Box sx={{ width: 46, py: 0.5, textAlign: 'center', borderRadius: 1.5, bgcolor: s.bg, color: s.color, flexShrink: 0 }}>
                    <Typography sx={{ fontSize: 18, fontWeight: 800, lineHeight: 1.1, color: 'inherit' }}>{fDay(t.dueDate)}</Typography>
                    <Typography sx={{ fontSize: 11, color: 'inherit' }}>{fMon(t.dueDate)}</Typography>
                  </Box>
                  <Iconify icon={KIND[t.kind].icon} width={22} sx={{ color: tokens.muted, flexShrink: 0 }} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography noWrap sx={{ fontSize: 14, fontWeight: 700, color: tokens.ink, textDecoration: t.done ? 'line-through' : 'none' }}>
                      {t.title}
                    </Typography>
                    <Typography noWrap variant="body2" color="text.secondary">
                      {[KIND[t.kind].label, t.customerName, t.link?.label, t.dueTime, t.note].filter(Boolean).join(', ')}
                    </Typography>
                  </Box>
                  {t.priority === 'High' && <Pill label="High" />}
                  {mine && (
                    <Box sx={{ display: 'flex' }} onClick={(e) => e.stopPropagation()}>
                      <Tooltip title={t.done ? 'Reopen' : 'Mark done'}>
                        <IconButton aria-label={t.done ? 'Reopen' : 'Mark done'} onClick={() => run(update({ id: t.id, changes: { done: !t.done } }).unwrap(), t.done ? 'Reminder reopened' : 'Marked done')}>
                          <Iconify icon={t.done ? 'mdi:history' : 'mdi:check-circle-outline'} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Edit">
                        <IconButton aria-label="Edit" onClick={() => setDialog({ reminder: t })}>
                          <Iconify icon="mdi:pencil-outline" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton aria-label="Delete" onClick={() => setDeleting(t)}>
                          <Iconify icon="mdi:trash-can-outline" />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  )}
                  <Iconify icon="mdi:chevron-right" sx={{ color: tokens.muted, flexShrink: 0, visibility: t.link ? 'visible' : 'hidden' }} />
                </Box>
              );
            })}
          </Box>
        </Box>
      ))}

      {dialog && <ReminderDialog reminder={dialog.reminder} linkTypes={linkTypes} onClose={() => setDialog(null)} />}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete reminder"
        message={`"${deleting?.title ?? ''}" will be removed.`}
        confirmLabel="Delete"
        busy={removing}
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          await run(remove(deleting.id).unwrap(), 'Reminder deleted');
          setDeleting(null);
        }}
      />
    </Box>
  );
}