'use client';

import * as React from 'react';
import Button from '@mui/material/Button';
import Iconify from '@/core/ui/Iconify';
import type { TodoLinkType } from '../types';
import ReminderDialog from './ReminderDialog';

/** "Remind me" on a record page: opens the reminder dialog with that record already linked. */
export default function RemindMeButton({ type, id, label }: { type: TodoLinkType; id: string; label: string }) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button variant="outlined" startIcon={<Iconify icon="mdi:bell-plus-outline" width={18} />} onClick={() => setOpen(true)}>
        Remind me
      </Button>
      {open && <ReminderDialog preset={{ type, id, label }} linkTypes={[type]} onClose={() => setOpen(false)} />}
    </>
  );
}