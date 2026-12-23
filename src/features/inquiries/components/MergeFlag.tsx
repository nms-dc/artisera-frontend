'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Iconify from '@/core/ui/Iconify';
import { fieldLabel } from '@/features/customers/history';
import type { Inquiry } from '@/lib/types';
import { mismatchedFields } from '../merge';
import MergeDialog from './MergeDialog';

export default function MergeFlag({ inquiry, canMerge }: { inquiry: Inquiry; canMerge: boolean }) {
  const [open, setOpen] = React.useState(false);
  const match = inquiry.match;
  if (!match) return null;
  const mismatch = mismatchedFields(match);
  const clean = mismatch.length === 0;

  return (
    <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.75, flexWrap: 'wrap', rowGap: 0.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, px: 0.75, py: 0.25, borderRadius: 1, fontSize: 11, fontWeight: 700, bgcolor: clean ? '#E9F8EE' : '#FFF4E0', color: clean ? '#14732F' : '#B45309' }}>
        <Iconify icon={clean ? 'mdi:check-circle-outline' : 'mdi:alert-outline'} width={14} />
        {clean ? `Matches ${match.customerCode}` : `${match.customerCode}: ${mismatch.map((f) => fieldLabel(f).toLowerCase()).join(', ')} differs`}
      </Box>
      {canMerge && (
        <Button size="small" variant="outlined" startIcon={<Iconify icon="mdi:call-merge" width={16} />} onClick={() => setOpen(true)}>
          {clean ? 'Merge' : 'Review'}
        </Button>
      )}
      {open && <MergeDialog inquiryId={inquiry.id} inquiryCode={inquiry.code} onClose={() => setOpen(false)} />}
    </Stack>
  );
}