'use client';

import * as React from 'react';
import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import Box from '@mui/material/Box';
import Collapse from '@mui/material/Collapse';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Iconify from '@/core/ui/Iconify';
import { Pill } from '@/core/ui/common';
import { tokens } from '@/core/theme/palette';
import { useAuth } from '@/core/auth/useAuth';
import { EntityLink } from '@/features/gallery/components/shared';
import { dayOf } from '@/lib/dates';
import { fDate } from '@/lib/formatters';
import type { IncomingConsignment, IncomingConsignments } from '@/lib/types';

type Tone = 'overdue' | 'today' | 'soon' | 'later';

const TONES: Record<Tone, { bg: string; fg: string; accent: string }> = {
  overdue: { bg: '#FDECEC', fg: '#B42318', accent: '#E5484D' },
  today: { bg: '#FFF4E0', fg: '#B54708', accent: '#F59E0B' },
  soon: { bg: '#E8F1FF', fg: '#1D4ED8', accent: '#1665F5' },
  later: { bg: '#EEF1F6', fg: '#5B6B8C', accent: '#B6C2D9' },
};

/** Expected consignments grouped by the day the artist work is due, earliest first. */
const groupByReadyDay = (items: IncomingConsignment[]) => {
  const days = new Map<string, IncomingConsignment[]>();
  items.forEach((i) => days.set(dayOf(i.readyDate), [...(days.get(dayOf(i.readyDate)) ?? []), i]));
  return Array.from(days, ([day, rows]) => ({ day, rows })).sort((a, b) => a.day.localeCompare(b.day));
};

/** How far the expected day is from today, and the colour that goes with it. */
const when = (day: string): { label: string; tone: Tone; days: number } => {
  const days = differenceInCalendarDays(parseISO(day), new Date());
  if (days < 0) return { label: `Overdue by ${-days} day${days === -1 ? '' : 's'}`, tone: 'overdue', days };
  if (days === 0) return { label: 'Today', tone: 'today', days };
  if (days === 1) return { label: 'Tomorrow', tone: 'soon', days };
  return { label: `In ${days} days`, tone: days <= 7 ? 'soon' : 'later', days };
};

/** Earliest expected day, as the subtitle of a KPI card. */
export const nextConsignmentLabel = (data?: IncomingConsignments) => {
  const first = groupByReadyDay(data?.results ?? [])[0];
  return first ? `Next: ${fDate(first.day)}` : 'None expected';
};

function Badge({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <Box
      component="span"
      sx={{ display: 'inline-block', px: 1.25, py: 0.35, borderRadius: 99, fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap', bgcolor: TONES[tone].bg, color: TONES[tone].fg }}
    >
      {children}
    </Box>
  );
}

export function IncomingConsignmentsPanel({ data }: { data?: IncomingConsignments }) {
  const { can } = useAuth();
  // Collapsed by default so the dashboard stays compact; the badges in the header already show what needs attention.
  const [open, setOpen] = React.useState(true);
  const groups = React.useMemo(() => groupByReadyDay(data?.results ?? []), [data]);
  if (!data) return null;

  const countWhere = (test: (days: number) => boolean) => groups.filter((g) => test(when(g.day).days)).reduce((n, g) => n + g.rows.length, 0);
  const summary: { label: string; tone: Tone; count: number }[] = [
    { label: 'Overdue', tone: 'overdue', count: countWhere((d) => d < 0) },
    { label: 'Today', tone: 'today', count: countWhere((d) => d === 0) },
    { label: 'Next 7 days', tone: 'soon', count: countWhere((d) => d > 0 && d <= 7) },
  ];

  return (
    <Box sx={{ bgcolor: '#fff', border: `1px solid ${tokens.border}`, borderRadius: 2, mb: 2.5, overflow: 'hidden' }}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap={1.5}
        role="button"
        tabIndex={0}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setOpen((v) => !v);
          }
        }}
        sx={{ p: 2.5, pb: 2, cursor: 'pointer', userSelect: 'none', '&:hover': { bgcolor: tokens.bg } }}
      >
        <Box>
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography variant="h6">Incoming Consignments</Typography>
            <Badge tone="soon">{data.count}</Badge>
          </Stack>
          <Typography variant="body2" sx={{ color: tokens.muted }}>
            Products with the artist or on commission, by the date they are expected to be ready.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
          {summary.map((s) => (
            <Badge key={s.label} tone={s.count ? s.tone : 'later'}>
              {s.label}: {s.count}
            </Badge>
          ))}
          <Iconify icon="mdi:chevron-down" width={24} sx={{ color: tokens.muted, transition: 'transform 0.2s', transform: open ? 'rotate(180deg)' : 'none' }} />
        </Stack>
      </Stack>

      <Collapse in={open} unmountOnExit>
        <Box sx={{ maxHeight: 460, overflowY: 'auto', borderTop: `1px solid ${tokens.border}` }}>
          {groups.map(({ day, rows }) => {
            const w = when(day);
            return (
              <Stack
                key={day}
                direction={{ xs: 'column', sm: 'row' }}
                gap={{ xs: 1.5, sm: 3 }}
                sx={{ px: 2.5, py: 2, borderBottom: `1px solid ${tokens.border}`, borderLeft: `4px solid ${TONES[w.tone].accent}`, '&:last-of-type': { borderBottom: 0 } }}
              >
                <Stack direction="row" alignItems="center" spacing={2} sx={{ minWidth: { sm: 250 } }}>
                  <Box sx={{ width: 58, py: 0.75, textAlign: 'center', borderRadius: 1.5, bgcolor: TONES[w.tone].bg, color: TONES[w.tone].fg }}>
                    <Typography sx={{ fontSize: 22, fontWeight: 800, lineHeight: 1.1 }}>{format(parseISO(day), 'dd')}</Typography>
                    <Typography sx={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}>{format(parseISO(day), 'MMM yyyy')}</Typography>
                  </Box>
                  <Box>
                    <Badge tone={w.tone}>{w.label}</Badge>
                    <Typography variant="body2" sx={{ mt: 0.5, color: tokens.muted }}>
                      {rows.length} consignment{rows.length === 1 ? '' : 's'}
                    </Typography>
                  </Box>
                </Stack>

                <Stack direction="row" flexWrap="wrap" useFlexGap gap={1.25} sx={{ flex: 1 }}>
                  {rows.map((r) => (
                    <Box key={r.id} sx={{ minWidth: 220, px: 1.5, py: 1, border: `1px solid ${tokens.border}`, borderRadius: 1.5, bgcolor: tokens.bg }}>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: tokens.ink, overflowWrap: 'anywhere' }}>
                        {r.productName}
                      </Typography>
                      <Typography variant="caption" sx={{ display: 'block', color: tokens.muted }}>
                        {r.artistName ? `Artist: ${r.artistName}` : 'No artist assigned'} · {r.customerName}
                      </Typography>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.75 }}>
                        <Pill label={r.productStatus} />
                        {can('sales', 'view') ? <EntityLink href={`/sales/${r.saleId}`}>{r.saleNumber}</EntityLink> : <Typography variant="body2">{r.saleNumber}</Typography>}
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              </Stack>
            );
          })}
          {groups.length === 0 && <Typography sx={{ textAlign: 'center', py: 4, color: tokens.muted }}>No consignments are expected.</Typography>}
        </Box>
      </Collapse>
    </Box>
  );
}