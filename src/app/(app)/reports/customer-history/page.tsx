'use client';

import RequirePermission from '@/core/auth/RequirePermission';
import CustomerHistoryReport from '@/features/reports/components/CustomerHistoryReport';

export default function CustomerHistoryPage() {
  return (
    <RequirePermission module="reports" action="view">
      <CustomerHistoryReport />
    </RequirePermission>
  );
}