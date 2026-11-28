'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { Pill } from '@/core/ui/common';
import { tokens } from '@/core/theme/palette';
import { useAuth } from '@/core/auth/useAuth';
import { EntityLink } from '@/features/gallery/components/shared';
import { dayOf } from '@/lib/dates';
import { fDate } from '@/lib/formatters';
import type { IncomingConsignment, IncomingConsignments } from '@/lib/types';

/** Expected consignments grouped by the day the artist work is due, earliest first. */
const groupByReadyDay = (items: IncomingConsignment[]) => {
  const days = new Map<string, IncomingConsignment[]>();
  items.forEach((i) => days.set(dayOf(i.readyDate), [...(days.get(dayOf(i.readyDate)) ?? []), i]));
  return Array.from(days, ([day, rows]) => ({ day, rows })).sort((a, b) => a.day.localeCompare(b.day));
};

/** Earliest expected day, as the subtitle of a KPI card. */
export const nextConsignmentLabel = (data?: IncomingConsignments) => {
  const first = groupByReadyDay(data?.results ?? [])[0];
  return first ? `Next: ${fDate(first.day)}` : 'None expected';
};

export function IncomingConsignmentsPanel({ data }: { data?: IncomingConsignments }) {
  const { can } = useAuth();
  const days = React.useMemo(() => groupByReadyDay(data?.results ?? []), [data]);
  if (!data) return null;
  return (
    <Box sx={{ bgcolor: '#fff', border: `1px solid ${tokens.border}`, borderRadius: 2, mb: 2.5, overflow: 'hidden' }}>
      <Typography variant="h6" sx={{ p: 2, pb: 0.5 }}>
        Incoming Consignments ({data.count})
      </Typography>
      <Typography variant="body2" sx={{ px: 2, pb: 1.5 }}>
        Products with the artist or on commission, by the date they are expected to be ready.
      </Typography>
      <Table size="small">
        <TableHead>
          <TableRow>
            {['Expected Date', 'Consignments', 'Products'].map((h) => (
              <TableCell key={h}>{h}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {days.map(({ day, rows }) => (
            <TableRow key={day}>
              <TableCell sx={{ whiteSpace: 'nowrap', fontWeight: 600 }}>{fDate(day)}</TableCell>
              <TableCell>{rows.length}</TableCell>
              <TableCell>
                {rows.map((r) => (
                  <Stack key={r.id} direction="row" spacing={1} alignItems="center" sx={{ py: 0.25 }}>
                    <Typography variant="body2">
                      {r.productName}
                      {r.artistName ? ` — ${r.artistName}` : ''}
                    </Typography>
                    <Pill label={r.productStatus} />
                    {can('sales', 'view') ? <EntityLink href={`/sales/${r.saleId}`}>{r.saleNumber}</EntityLink> : <Typography variant="body2">{r.saleNumber}</Typography>}
                  </Stack>
                ))}
              </TableCell>
            </TableRow>
          ))}
          {days.length === 0 && (
            <TableRow>
              <TableCell colSpan={3} sx={{ textAlign: 'center', py: 3, color: tokens.muted }}>
                No consignments are expected.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Box>
  );
}