'use client';

import * as React from 'react';
import NextLink from 'next/link';
import Drawer from '@mui/material/Drawer';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import CircularProgress from '@mui/material/CircularProgress';
import Table from '@mui/material/Table';
import TableHead from '@mui/material/TableHead';
import TableBody from '@mui/material/TableBody';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import Tooltip from '@mui/material/Tooltip';
import { BarChart, Bar, XAxis, YAxis, Tooltip as ChartTooltip, ResponsiveContainer } from 'recharts';
import { format, parse } from 'date-fns';
import Iconify from '@/core/ui/Iconify';
import { Panel, Pill } from '@/core/ui/common';
import { tokens } from '@/core/theme/palette';
import { CHART } from '@/lib/constants';
import { fDate, fDateTime, fINR, fNum } from '@/lib/formatters';
import { errorMessage } from '@/core/api/errors';
import { useGetCustomerHistoryDetailQuery } from '../api';
import type { InquiryStatus } from '@/lib/types';

const STRIP_COLORS = { won: CHART.green, lost: '#D32F2F', open: CHART.blue, nurture: CHART.amber };
const stripColor = (s: InquiryStatus) => (s === 'Won' ? STRIP_COLORS.won : s === 'Lost' ? STRIP_COLORS.lost : s === 'Nurture' ? STRIP_COLORS.nurture : STRIP_COLORS.open);
const KIND_COLOR: Record<string, string> = { Inquiry: CHART.blue, Status: CHART.purple, Touchbase: CHART.amber, Sale: CHART.green, Order: CHART.orange, Delivery: '#0E9F9F' };
const monthLabel = (m: string) => {
  try {
    return format(parse(m, 'yyyy-MM', new Date()), 'MMM yy');
  } catch {
    return m;
  }
};

export function JourneyStrip({ items }: { items: { id: string; code: string; status: InquiryStatus; value: number | null }[] }) {
  return (
    <Box>
      <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', rowGap: 0.5 }}>
        {items.map((i) => (
          <Tooltip key={i.id} title={`${i.code} · ${i.status} · ${fINR(i.value ?? undefined)}`}>
            <Box component={NextLink} href={`/inquiries/${i.id}`} sx={{ width: 28, height: 18, borderRadius: 0.5, bgcolor: stripColor(i.status), display: 'block' }} />
          </Tooltip>
        ))}
      </Stack>
      <Stack direction="row" spacing={2} sx={{ mt: 1 }}>
        {[
          ['Won', STRIP_COLORS.won],
          ['Lost', STRIP_COLORS.lost],
          ['Open', STRIP_COLORS.open],
          ['Nurture', STRIP_COLORS.nurture],
        ].map(([l, c]) => (
          <Stack key={l} direction="row" spacing={0.5} alignItems="center">
            <Box sx={{ width: 10, height: 10, borderRadius: 0.5, bgcolor: c }} />
            <Typography variant="caption">{l}</Typography>
          </Stack>
        ))}
      </Stack>
    </Box>
  );
}

export default function CustomerHistoryDetail({ customerId, onClose }: { customerId: string | null; onClose: () => void }) {
  const { data, isFetching, error } = useGetCustomerHistoryDetailQuery(customerId ?? '', { skip: !customerId });
  const inquiries = React.useMemo(() => [...(data?.inquiries ?? [])].sort((a, b) => a.createdAt.localeCompare(b.createdAt)), [data]);
  const timeline = React.useMemo(() => [...(data?.timeline ?? [])].sort((a, b) => a.at.localeCompare(b.at)), [data]);
  const months = (data?.revenueByMonth ?? []).map((r) => ({ name: monthLabel(r.month), revenue: r.revenue }));
  const t = data?.totals;

  return (
    <Drawer anchor="right" open={!!customerId} onClose={onClose} PaperProps={{ sx: { width: { xs: '100%', md: 680 }, bgcolor: tokens.bg } }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ p: 2, bgcolor: '#fff', borderBottom: `1px solid ${tokens.border}` }}>
        <Box>
          <Typography variant="h6" sx={{ color: tokens.ink }}>
            {data?.customer.name ?? 'Customer'}
          </Typography>
          {data && (
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography variant="caption">{data.customer.code}</Typography>
              <Pill label={data.customer.customerType} />
            </Stack>
          )}
        </Box>
        <IconButton onClick={onClose} aria-label="Close">
          <Iconify icon="mdi:close" width={22} />
        </IconButton>
      </Stack>
      <Box sx={{ p: 2, overflowY: 'auto' }}>
        {isFetching && !data && (
          <Box sx={{ display: 'grid', placeItems: 'center', py: 8 }}>
            <CircularProgress size={28} />
          </Box>
        )}
        {!!error && <Typography color="error">Could not load customer: {errorMessage(error)}</Typography>}
        {data && (
          <Stack spacing={2}>
            <Grid container spacing={1.5}>
              {[
                ['Total Inquiries', fNum(t?.totalInquiries)],
                ['Won', fNum(t?.won)],
                ['Lost', fNum(t?.lost)],
                ['Total Revenue', fINR(t?.totalRevenue)],
              ].map(([l, v]) => (
                <Grid item xs={6} sm={3} key={l}>
                  <Box sx={{ bgcolor: '#fff', border: `1px solid ${tokens.border}`, borderRadius: 2, p: 1.5 }}>
                    <Typography variant="caption">{l}</Typography>
                    <Typography sx={{ fontWeight: 800, color: tokens.ink, fontSize: 18 }}>{v}</Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>

            <Panel title="Journey">{inquiries.length ? <JourneyStrip items={inquiries} /> : <Typography variant="body2">No inquiries.</Typography>}</Panel>

            <Panel title="Revenue over time">
              {months.length ? (
                <Box sx={{ height: 180 }}>
                  <ResponsiveContainer>
                    <BarChart data={months} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} />
                      <YAxis tickLine={false} axisLine={false} fontSize={11} tickFormatter={(v: number) => fNum(v)} width={60} />
                      <ChartTooltip cursor={{ fill: '#F0F5FF' }} formatter={(v: number) => fINR(v)} />
                      <Bar dataKey="revenue" fill={CHART.green} radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              ) : (
                <Typography variant="body2">No won revenue yet.</Typography>
              )}
            </Panel>

            <Panel title={`Inquiries (${inquiries.length})`} sx={{ overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    {['Inquiry', 'Status', 'Value (₹)', 'RM', 'Created', 'Closed'].map((h) => (
                      <TableCell key={h}>{h}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {[...inquiries].reverse().map((i) => (
                    <TableRow key={i.id} hover>
                      <TableCell>
                        <NextLink href={`/inquiries/${i.id}`} style={{ color: tokens.blue, textDecoration: 'none' }}>
                          {i.code}
                        </NextLink>
                      </TableCell>
                      <TableCell>
                        <Pill label={i.status} />
                      </TableCell>
                      <TableCell>{fNum(i.value ?? undefined)}</TableCell>
                      <TableCell>{i.rm ?? '—'}</TableCell>
                      <TableCell>{fDate(i.createdAt)}</TableCell>
                      <TableCell>{fDate(i.closedAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Panel>

            <Panel title="Timeline">
              {timeline.length === 0 && <Typography variant="body2">No activity yet.</Typography>}
              <Stack spacing={0}>
                {timeline.map((e, idx) => (
                  <Stack key={`${e.at}-${idx}`} direction="row" spacing={1.5} sx={{ pb: 1.5 }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: KIND_COLOR[e.kind] ?? CHART.grey, mt: 0.6 }} />
                      {idx < timeline.length - 1 && <Box sx={{ width: 2, flex: 1, bgcolor: tokens.border, mt: 0.5 }} />}
                    </Box>
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {e.title}
                      </Typography>
                      <Typography variant="caption">
                        {e.kind} · {fDateTime(e.at)}
                        {e.by ? ` · ${e.by}` : ''}
                      </Typography>
                    </Box>
                  </Stack>
                ))}
              </Stack>
            </Panel>
          </Stack>
        )}
      </Box>
    </Drawer>
  );
}