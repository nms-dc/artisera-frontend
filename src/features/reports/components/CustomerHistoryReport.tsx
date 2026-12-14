'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Grid from '@mui/material/Grid';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Table from '@mui/material/Table';
import TableHead from '@mui/material/TableHead';
import TableBody from '@mui/material/TableBody';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LabelList } from 'recharts';
import { format } from 'date-fns';
import { useSnackbar } from 'notistack';
import {
  PageHeader,
  SearchBox,
  Pill,
  Pager,
  usePaging,
  useDebounced,
  QueryState,
  tableWrap,
  usePageReset,
  useSort,
  SortHead,
  LabeledSelect,
  KpiCard,
  Panel,
} from '@/core/ui/common';
import Iconify from '@/core/ui/Iconify';
import DateField from '@/core/ui/DateField';
import { tokens } from '@/core/theme/palette';
import { CHART, CUSTOMER_TYPES, STATUSES } from '@/lib/constants';
import { fDate, fINR, fNum } from '@/lib/formatters';
import { useAuth } from '@/core/auth/useAuth';
import { useRms } from '@/features/users/api';
import { downloadFile } from '@/core/api/download';
import { endpoints } from '@/core/api/endpoints';
import { handleSubmitError } from '@/core/ui/forms';
import { errorMessage } from '@/core/api/errors';
import { useGetCustomerHistoryQuery } from '../api';
import CustomerHistoryDetail from './CustomerHistoryDetail';
import type { CustomerHistoryFilters, InquiryStatus, CustomerType } from '@/lib/types';

const TYPE_COLORS = [CHART.blue, CHART.green, CHART.purple, CHART.amber, CHART.pink];
const pct = (n: number | null | undefined) => (n === null || n === undefined ? '—' : `${Number(n.toFixed(1))}%`);

export default function CustomerHistoryReport() {
  const { user } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const rms = useRms();
  const [draft, setDraft] = React.useState<CustomerHistoryFilters>({});
  const [filters, setFilters] = React.useState<CustomerHistoryFilters>({});
  const [q, setQ] = React.useState('');
  const dq = useDebounced(q);
  const paging = usePaging(10);
  const { ordering, toggle } = useSort();
  const [openId, setOpenId] = React.useState<string | null>(null);
  usePageReset(paging.setPage, JSON.stringify([filters, dq, ordering]));

  const { data, isFetching, error } = useGetCustomerHistoryQuery({
    ...filters,
    search: dq || undefined,
    ordering: ordering || undefined,
    page: paging.page,
    pageSize: paging.size,
  });
  const rows = data?.results ?? [];
  const s = data?.summary;

  const set = (k: keyof CustomerHistoryFilters) => (v: string) => setDraft((p) => ({ ...p, [k]: v || undefined }));
  const all = (xs: { value: string; label: string }[]) => [{ value: '', label: 'All' }, ...xs];

  const exportXlsx = async () => {
    try {
      await downloadFile(
        endpoints.reports.customerHistoryExport,
        { ...filters, search: dq || undefined, ordering: ordering || undefined },
        `customer-history-${format(new Date(), 'yyyyMMdd')}.xlsx`,
      );
    } catch (e) {
      enqueueSnackbar(handleSubmitError(e), { variant: 'error' });
    }
  };

  const funnel = s
    ? [
        { label: 'Inquiries', value: s.funnel.inquiries, color: CHART.blue },
        { label: 'Touchbase', value: s.funnel.touchbase, color: CHART.amber },
        { label: 'Active', value: s.funnel.active, color: CHART.purple },
        { label: 'Won', value: s.funnel.won, color: CHART.green },
      ]
    : [];
  const funnelMax = Math.max(1, ...funnel.map((f) => f.value));
  const top = (s?.topCustomers ?? []).slice(0, 10);
  const byType = s?.revenueByType ?? [];

  const heads: [string, string?][] = [
    ['Customer', 'name'],
    ['Type'],
    ['RM'],
    ['Location'],
    ['Inquiries', 'totalInquiries'],
    ['Open'],
    ['Won', 'won'],
    ['Lost', 'lost'],
    ['Nurture'],
    ['Win Rate', 'winRate'],
    ['Revenue (₹)', 'totalRevenue'],
    ['Avg Deal (₹)', 'avgDealValue'],
    ['Largest Deal (₹)', 'largestDeal'],
    ['First Inquiry', 'firstInquiryAt'],
    ['Last Activity', 'lastActivityAt'],
    ['Days Since Contact', 'daysSinceLastActivity'],
    ['Orders', 'ordersCount'],
    ['Last Order', 'lastOrderAt'],
  ];

  return (
    <Box>
      <PageHeader
        crumbs={[{ label: 'Reports', href: '/reports/inquiry-summary' }, { label: 'Customer History' }]}
        title="Customer History"
        subtitle="Every customer's inquiries, revenue and activity in one place, including customers with only lost inquiries."
      />

      <Stack direction="row" spacing={1.5} alignItems="flex-end" sx={{ mb: 2, flexWrap: 'wrap', rowGap: 1.5 }}>
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
            Date Range
          </Typography>
          <Stack direction="row" spacing={0.75} alignItems="center">
            <DateField value={draft.from ?? ''} onChange={(e) => set('from')(e.target.value)} sx={{ width: 150 }} />
            <span>–</span>
            <DateField value={draft.to ?? ''} onChange={(e) => set('to')(e.target.value)} sx={{ width: 150 }} />
          </Stack>
        </Box>
        {user?.role === 'ADMIN' && (
          <Box sx={{ width: 170 }}>
            <LabeledSelect label="Relationship Manager" value={draft.rmId ?? ''} onChange={set('rmId')} options={all(rms.map((u) => ({ value: u.id, label: u.name })))} />
          </Box>
        )}
        <Box sx={{ width: 160 }}>
          <LabeledSelect
            label="Customer Type"
            value={draft.customerType ?? ''}
            onChange={(v) => setDraft((p) => ({ ...p, customerType: (v || undefined) as CustomerType | undefined }))}
            options={all(CUSTOMER_TYPES.map((t) => ({ value: t, label: t })))}
          />
        </Box>
        <Box sx={{ width: 170 }}>
          <LabeledSelect
            label="Inquiry Status"
            value={draft.status ?? ''}
            onChange={(v) => setDraft((p) => ({ ...p, status: (v || undefined) as InquiryStatus | undefined }))}
            options={all(STATUSES.map((x) => ({ value: x, label: x })))}
          />
        </Box>
        <Box sx={{ flex: 1 }} />
        <Button variant="contained" onClick={() => setFilters(draft)}>
          Apply
        </Button>
        <Button
          variant="outlined"
          onClick={() => {
            setDraft({});
            setFilters({});
          }}
        >
          Reset
        </Button>
        <Button variant="outlined" startIcon={<Iconify icon="mdi:download" width={18} />} onClick={exportXlsx}>
          Export
        </Button>
      </Stack>

      {!!error && (
        <Typography color="error" sx={{ mb: 2 }}>
          Could not load the report: {errorMessage(error)}
        </Typography>
      )}

      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid item xs={12} md={4}>
          <Panel title="Funnel" sx={{ height: '100%' }}>
            <Stack spacing={1.25}>
              {funnel.map((f, i) => (
                <Box key={f.label}>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2">{f.label}</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {fNum(f.value)}
                      {i > 0 && funnel[i - 1].value ? ` (${Math.round((f.value / funnel[i - 1].value) * 100)}%)` : ''}
                    </Typography>
                  </Stack>
                  <Box sx={{ height: 12, bgcolor: '#EEF2F8', borderRadius: 1 }}>
                    <Box sx={{ height: '100%', width: `${(f.value / funnelMax) * 100}%`, bgcolor: f.color, borderRadius: 1 }} />
                  </Box>
                </Box>
              ))}
            </Stack>
          </Panel>
        </Grid>
        <Grid item xs={12} md={5}>
          <Panel title="Top 10 Customers by Revenue" sx={{ height: '100%' }}>
            {top.length ? (
              <Box sx={{ height: Math.max(160, top.length * 26) }}>
                <ResponsiveContainer>
                  <BarChart data={top} layout="vertical" margin={{ top: 0, right: 64, left: 0, bottom: 0 }}>
                    <XAxis type="number" hide />
                    <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} fontSize={11} width={110} />
                    <Tooltip cursor={{ fill: '#F0F5FF' }} formatter={(v: number) => fINR(v)} />
                    <Bar dataKey="revenue" fill={CHART.blue} radius={[0, 3, 3, 0]}>
                      <LabelList dataKey="revenue" position="right" fontSize={11} formatter={(v: number) => fNum(v)} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            ) : (
              <Typography variant="body2">No revenue yet.</Typography>
            )}
          </Panel>
        </Grid>
        <Grid item xs={12} md={3}>
          <Stack spacing={2}>
            <KpiCard label="Dormant Clients" value={s?.dormantCount ?? 0} sub="No activity in 90 days" icon="mdi:calendar-clock-outline" tone="orange" />
            <Panel title="Revenue by Type">
              {byType.length ? (
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Box sx={{ width: 90, height: 90, flexShrink: 0 }}>
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie data={byType} dataKey="revenue" nameKey="customerType" innerRadius={26} outerRadius={42} stroke="none">
                          {byType.map((_, i) => (
                            <Cell key={i} fill={TYPE_COLORS[i % TYPE_COLORS.length]} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </Box>
                  <Stack spacing={0.5} sx={{ minWidth: 0 }}>
                    {byType.map((t, i) => (
                      <Stack key={t.customerType} direction="row" spacing={0.75} alignItems="center">
                        <Box sx={{ width: 8, height: 8, borderRadius: 0.5, bgcolor: TYPE_COLORS[i % TYPE_COLORS.length], flexShrink: 0 }} />
                        <Typography variant="caption" noWrap>
                          {t.customerType}: {fINR(t.revenue)}
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>
                </Stack>
              ) : (
                <Typography variant="body2">No revenue yet.</Typography>
              )}
            </Panel>
          </Stack>
        </Grid>
      </Grid>

      <Box sx={{ mb: 2 }}>
        <SearchBox value={q} onChange={setQ} placeholder="Search by customer name, code, email or phone..." />
      </Box>
      <Box sx={tableWrap}>
        <Table size="small">
          <TableHead>
            <TableRow>
              {heads.map(([h, f]) =>
                f ? (
                  <SortHead key={h} field={f} ordering={ordering} onSort={toggle} sx={{ whiteSpace: 'nowrap' }}>
                    {h}
                  </SortHead>
                ) : (
                  <TableCell key={h} sx={{ whiteSpace: 'nowrap' }}>
                    {h}
                  </TableCell>
                ),
              )}
            </TableRow>
          </TableHead>
          <TableBody>
            <QueryState loading={isFetching && !data} error={error} empty={!isFetching && rows.length === 0} colSpan={heads.length} emptyText="No customers for these filters." />
            {rows.map((r) => (
              <TableRow key={r.customerId} hover onClick={() => setOpenId(r.customerId)} sx={{ cursor: 'pointer', opacity: isFetching ? 0.6 : 1 }}>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>
                  <Typography variant="body2" sx={{ fontWeight: 600, color: tokens.blue }}>
                    {r.name}
                  </Typography>
                  <Typography variant="caption">{r.code}</Typography>
                </TableCell>
                <TableCell>
                  <Stack spacing={0.5} alignItems="flex-start">
                    <Pill label={r.customerType} />
                    {r.dormant && <Pill label="Dormant" kind="Repeat Prospect" />}
                  </Stack>
                </TableCell>
                <TableCell>{r.rm?.name ?? 'Unassigned'}</TableCell>
                <TableCell>{r.location || '—'}</TableCell>
                <TableCell align="center">{r.totalInquiries}</TableCell>
                <TableCell align="center">{r.open}</TableCell>
                <TableCell align="center">{r.won}</TableCell>
                <TableCell align="center">{r.lost}</TableCell>
                <TableCell align="center">{r.nurture}</TableCell>
                <TableCell>{pct(r.winRate)}</TableCell>
                <TableCell>{fNum(r.totalRevenue)}</TableCell>
                <TableCell>{fNum(r.avgDealValue ?? undefined)}</TableCell>
                <TableCell>{fNum(r.largestDeal ?? undefined)}</TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{fDate(r.firstInquiryAt)}</TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{fDate(r.lastActivityAt)}</TableCell>
                <TableCell align="center">{r.daysSinceLastActivity ?? '—'}</TableCell>
                <TableCell align="center">{r.ordersCount}</TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{fDate(r.lastOrderAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
      <Pager paging={paging} total={data?.count ?? 0} noun="customers" />
      <CustomerHistoryDetail customerId={openId} onClose={() => setOpenId(null)} />
    </Box>
  );
}