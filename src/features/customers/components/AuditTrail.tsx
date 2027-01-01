'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { FilterSelect, Pager, Panel, tableWrap, usePageReset, usePaging } from '@/core/ui/common';
import Iconify from '@/core/ui/Iconify';
import { tokens } from '@/core/theme/palette';
import { errorMessage } from '@/core/api/errors';
import { fDateTime, initials } from '@/lib/formatters';
import { useGetCustomerChangesQuery, useGetCustomerHistoryQuery } from '../api';
import { fieldLabel, show, type AuditUser } from '../history';

const Who = ({ by, at, verb }: { by: AuditUser; at: string; verb: string }) => (
  <Stack direction="row" spacing={1.5} alignItems="center">
    <Box sx={{ width: 36, height: 36, borderRadius: '50%', bgcolor: '#E3EDFF', color: tokens.blue, display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 700, flexShrink: 0 }}>{initials(by.name)}</Box>
    <Box>
      <Typography sx={{ fontSize: 13, fontWeight: 700, color: tokens.ink }}>
        {by.name} {verb}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {by.email}, {by.role}, {fDateTime(at)}
      </Typography>
    </Box>
  </Stack>
);

const Old = ({ children }: { children: React.ReactNode }) => <Box component="span" sx={{ px: 0.75, borderRadius: 1, bgcolor: '#FFECEC', color: '#C62828', textDecoration: children === '—' ? 'none' : 'line-through', overflowWrap: 'anywhere' }}>{children}</Box>;
const New = ({ children }: { children: React.ReactNode }) => <Box component="span" sx={{ px: 0.75, borderRadius: 1, bgcolor: '#E9F8EE', color: '#14732F', fontWeight: 700, overflowWrap: 'anywhere' }}>{children}</Box>;
const Arrow = () => <Iconify icon="mdi:arrow-right" width={16} sx={{ color: tokens.muted }} />;

export default function AuditTrail({ customerId }: { customerId: string }) {
  const { data, isLoading, error } = useGetCustomerHistoryQuery(customerId, { refetchOnMountOrArgChange: true });
  const [field, setField] = React.useState('');
  const [userId, setUserId] = React.useState('');
  const paging = usePaging(10);
  usePageReset(paging.setPage, `${field}|${userId}`);
  const changes = useGetCustomerChangesQuery(
    { id: customerId, field: field || undefined, userId: userId || undefined, page: paging.page, pageSize: paging.size },
    { refetchOnMountOrArgChange: true },
  );

  if (isLoading) return <CircularProgress />;
  if (error || !data) return <Typography color="error">Could not load the audit trail: {errorMessage(error) ?? 'Unknown error'}</Typography>;

  const entries = changes.data?.results ?? [];
  const total = changes.data?.count ?? 0;

  return (
    <Stack spacing={2}>
      <Panel title="Original vs Current">
        <Box sx={{ mb: 2 }}>
          <Who by={data.original.createdBy} at={data.original.createdAt} verb="created this customer" />
        </Box>
        <Box sx={tableWrap}>
          <Table size="small">
            <TableHead>
              <TableRow>
                {['Field', 'Original', 'Current', 'Full trail'].map((h) => (
                  <TableCell key={h}>{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {data.fields.map((r) => (
                <TableRow key={r.field} sx={{ bgcolor: r.trail.length ? '#FFFBF0' : undefined }}>
                  <TableCell sx={{ fontWeight: 700, color: tokens.ink }}>{fieldLabel(r.field)}</TableCell>
                  <TableCell sx={{ overflowWrap: 'anywhere' }}>{show(r.original)}</TableCell>
                  <TableCell sx={{ overflowWrap: 'anywhere' }}>{show(r.current)}</TableCell>
                  <TableCell>
                    {r.trail.length === 0 ? (
                      <Typography variant="caption" color="text.secondary">
                        Never changed
                      </Typography>
                    ) : (
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.5 }}>
                        <span>{show(r.original)}</span>
                        {r.trail.map((value, i) => (
                          <React.Fragment key={i}>
                            <Arrow />
                            <span>{show(value)}</span>
                          </React.Fragment>
                        ))}
                      </Box>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      </Panel>

      <Panel title={`Change History (${total})`}>
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', mb: 2 }}>
          <FilterSelect value={field} onChange={setField} all="All fields" width={220} options={data.fields.filter((r) => r.trail.length).map((r) => ({ value: r.field, label: fieldLabel(r.field) }))} />
          <FilterSelect value={userId} onChange={setUserId} all="All users" width={220} options={data.users.map((u) => ({ value: u.id, label: u.name }))} />
        </Box>
        {changes.error && <Typography color="error">{errorMessage(changes.error) ?? 'Could not load changes'}</Typography>}
        {changes.isFetching && <CircularProgress size={20} />}
        {!changes.isFetching && !changes.error && entries.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
            No changes recorded.
          </Typography>
        )}
        <Stack spacing={1.5}>
          {entries.map((e) => (
            <Box key={e.id} sx={{ border: `1px solid ${tokens.border}`, borderRadius: 2, p: 1.5 }}>
              <Who by={e.changedBy} at={e.changedAt} verb={`changed ${e.changes.length} ${e.changes.length === 1 ? 'field' : 'fields'}`} />
              <Stack spacing={0.75} sx={{ mt: 1.25, pl: { sm: 6 } }}>
                {e.note && (
                  <Typography variant="caption" color="text.secondary">
                    {e.note}
                  </Typography>
                )}
                {e.changes.map((c) => (
                  <Box key={c.field} sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, fontSize: 13 }}>
                    <Box sx={{ width: 160, fontWeight: 600, color: tokens.ink }}>{fieldLabel(c.field)}</Box>
                    <Old>{show(c.from)}</Old>
                    <Arrow />
                    <New>{show(c.to)}</New>
                  </Box>
                ))}
              </Stack>
            </Box>
          ))}
        </Stack>
        <Pager paging={paging} total={total} noun="changes" />
      </Panel>
    </Stack>
  );
}