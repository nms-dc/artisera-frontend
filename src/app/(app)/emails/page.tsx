'use client';

import RequirePermission from '@/core/auth/RequirePermission';
import { EmailsList } from '@/features/gallery/components/EmailsList';

export default function Page() {
  return (
    <RequirePermission module="orders" action="view">
      <EmailsList />
    </RequirePermission>
  );
}