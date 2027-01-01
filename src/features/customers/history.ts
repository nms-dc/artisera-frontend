import type { Paginated } from '@/lib/types';

export type AuditUser = { id: string; name: string; email: string; role: string };
export type AuditFieldChange = { field: string; from: string | null; to: string | null };
export type AuditEntry = { id: string; changedAt: string; changedBy: AuditUser; note?: string | null; changes: AuditFieldChange[] };
export type FieldTrail = { field: string; original: string | null; current: string | null; trail: (string | null)[] };
export type CustomerHistory = {
  original: { createdAt: string; createdBy: AuditUser };
  fields: FieldTrail[];
  users: AuditUser[];
};
export type AuditPage = Paginated<AuditEntry>;
export type AuditParams = { id: string; field?: string; userId?: string; page: number; pageSize: number };

export const FIELD_LABEL: Record<string, string> = {
  code: 'Customer ID',
  clientNumber: 'A number',
  name: 'Name',
  phone: 'Phone',
  altPhone: 'Alternate phone',
  email: 'Email',
  customerType: 'Customer type',
  customerSince: 'Customer since',
  status: 'Status',
  ltv: 'LTV',
  source: 'Source',
  rm: 'Relationship manager',
  address1: 'Address line 1',
  address2: 'Address line 2',
  location: 'City',
  state: 'State',
  pin: 'PIN code',
  country: 'Country',
  notes: 'Notes',
};

export const fieldLabel = (field: string) => FIELD_LABEL[field] ?? field;
export const show = (v: string | null | undefined) => (v === null || v === undefined || v === '' ? '—' : v);