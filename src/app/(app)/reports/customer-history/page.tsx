'use client';

import { notFound } from 'next/navigation';
import RequirePermission from '@/core/auth/RequirePermission';
import { FEATURES } from '@/lib/constants';
import CustomerHistoryReport from '@/features/reports/components/CustomerHistoryReport';

export default function CustomerHistoryPage() {
  if (!FEATURES.customerHistory) notFound();
  return (
    <RequirePermission module="reports" action="view">
      <CustomerHistoryReport />
    </RequirePermission>
  );
}