import { format } from 'date-fns';
import { todayDay } from '@/lib/dates';
import type { Todo, TodoKind } from './types';

export type Bucket = 'overdue' | 'today' | 'upcoming' | 'done';

export const BUCKETS: { value: Bucket; label: string; icon: string; color: string; bg: string }[] = [
  { value: 'overdue', label: 'Overdue', icon: 'mdi:alarm-light-outline', color: '#D32F2F', bg: '#FFECEC' },
  { value: 'today', label: 'Today', icon: 'mdi:clock-outline', color: '#B26A00', bg: '#FFF3E3' },
  { value: 'upcoming', label: 'Upcoming', icon: 'mdi:calendar-clock-outline', color: '#1665F5', bg: '#EAF2FF' },
  { value: 'done', label: 'Done', icon: 'mdi:check-circle-outline', color: '#1E8E3E', bg: '#E9F8EE' },
];

export const KIND: Record<TodoKind, { label: string; icon: string }> = {
  REMINDER: { label: 'Reminder', icon: 'mdi:bell-outline' },
  UNASSIGNED_INQUIRY: { label: 'Unassigned inquiry', icon: 'mdi:account-alert-outline' },
  TOUCHBASE_PENDING: { label: 'Touchbase pending', icon: 'mdi:phone-in-talk-outline' },
  FOLLOWUP: { label: 'Follow-up', icon: 'mdi:message-text-outline' },
  ACTIVE_FOLLOWUP: { label: 'Active conversation', icon: 'mdi:message-reply-text-outline' },
  NURTURE_FOLLOWUP: { label: 'Nurture', icon: 'mdi:sprout-outline' },
  RM_EMAIL_PENDING: { label: 'RM email pending', icon: 'mdi:email-outline' },
  ORDER_TO_CREATE: { label: 'Order to create', icon: 'mdi:clipboard-list-outline' },
  DISPATCH_DUE: { label: 'Dispatch due', icon: 'mdi:truck-delivery-outline' },
  CERTIFICATE_DUE: { label: 'Certificate due', icon: 'mdi:certificate-outline' },
  READY_DATE: { label: 'Product ready date', icon: 'mdi:package-variant-closed' },
};

export function bucketOf(t: Todo): Bucket {
  if (t.done) return 'done';
  const today = todayDay();
  if (t.dueDate < today) return 'overdue';
  return t.dueDate === today ? 'today' : 'upcoming';
}

/** A personal reminder whose date and time have arrived. No time means from the start of the day. */
export function isDue(t: Todo, now: Date) {
  if (t.kind !== 'REMINDER' || t.done) return false;
  const day = format(now, 'yyyy-MM-dd');
  if (t.dueDate !== day) return t.dueDate < day;
  return !t.dueTime || t.dueTime <= format(now, 'HH:mm');
}

/** Changes when the reminder is rescheduled, so it pops up again. */
export const popupKey = (t: Todo) => `${t.id}|${t.dueDate}|${t.dueTime ?? ''}`;

/** Open items that need attention now; shown as the sidebar badge. */
export const dueCount = (todos?: Todo[]) => (todos ?? []).filter((t) => ['overdue', 'today'].includes(bucketOf(t))).length;

export function todoHref(t: Todo, isAdmin: boolean): string | null {
  const link = t.link;
  if (!link) return null;
  const id = link.id;
  let href: string;
  if (link.type === 'order') href = `/orders/${id}?highlight=order`;
  else if (link.type === 'sale') href = `/sales/${id}?highlight=sale-card`;
  else if (link.type === 'customer') href = `/customers/${id}?highlight=customer`;
  else if (t.kind === 'UNASSIGNED_INQUIRY') href = `/inquiries?tab=unassigned&highlight=${id}&assign=${id}`;
  else if (!isAdmin && link.tab) href = `/inquiries?tab=${link.tab}&highlight=${id}&open=${id}`;
  else href = `/inquiries/${id}?highlight=inquiry`;
  // `_` changes on every click so the same record can be highlighted again.
  return `${href}${href.includes('?') ? '&' : '?'}_=${Date.now()}`;
}