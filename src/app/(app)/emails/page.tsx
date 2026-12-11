'use client';

import { notFound } from 'next/navigation';
import RequirePermission from '@/core/auth/RequirePermission';
import { FEATURES } from '@/lib/constants';
import { EmailsList } from '@/features/gallery/components/EmailsList';

export default function Page() {
  if (!FEATURES.emails) notFound();
  return (
    <RequirePermission module="orders" action="view">
      <EmailsList />
    </RequirePermission>
  );
}