import { addDays, format, isBefore, parseISO, startOfDay } from 'date-fns';
import { v4 as uuid } from './uuid';
import { customers, inquiries, orders, saleProducts, sales, users } from './seed';
import { fail, has, isAdmin, match, need, needFields, nowIso, paginate, readIds, normPhone, summary } from './helpers';
import { NOT_HANDLED, serSaleSummary } from './gallery';
import { GALLERY_ROLE } from '@/lib/constants';
import type { RawCustomer, RawInquiry, RawSale } from './db';
import type { AppNotification, CustomerMatch, MatchField, User } from '@/lib/types';
import type { Todo, TodoKind, TodoLink, TodoLinkType } from '@/features/todo/types';
import type { AuditEntry, AuditUser } from '@/features/customers/history';

type Reminder = {
  id: string;
  userId: string;
  title: string;
  dueDate: string;
  dueTime: string | null;
  priority: 'Normal' | 'High';
  note: string | null;
  linkType: TodoLinkType | null;
  linkId: string | null;
  done: boolean;
};
type AuditValues = Record<string, string | null>;
type Entry = AuditEntry & { customerId: string };
type Origin = { createdAt: string; createdBy: AuditUser; values: AuditValues };

const reminders: Reminder[] = [];
const entries: Entry[] = [];
const origins = new Map<string, Origin>();
const snapshots = new Map<string, AuditValues>();
const separated = new Set<string>();

const day = (d: Date) => format(d, 'yyyy-MM-dd');
const dayOf = (iso: string) => day(parseISO(iso));
const open = (i: RawInquiry) => i.status !== 'Won' && i.status !== 'Lost';
const customerById = (id: string) => customers.find((c) => c.id === id);

const auditUser = (id: string): AuditUser => {
  const x = users.find((u) => u.id === id) ?? users[0]!;
  const role = x.roleId === 'ADMIN' ? 'Admin' : x.roleId === GALLERY_ROLE ? 'Gallery Manager' : 'Relationship Manager';
  return { id: x.id, name: x.name, email: x.email, role };
};

const valuesOf = (c: RawCustomer): AuditValues => ({
  clientNumber: c.clientNumber ?? null,
  name: c.name,
  phone: c.phone,
  altPhone: c.altPhone || null,
  email: c.email || null,
  customerType: c.customerType,
  status: c.status,
  ltv: c.ltv != null ? String(c.ltv) : null,
  source: c.source,
  rm: summary(c.rmId)?.name ?? null,
  address1: c.address1 || null,
  address2: c.address2 || null,
  location: c.location || null,
  state: c.state || null,
  pin: c.pin || null,
  country: c.country || null,
  notes: c.notes || null,
});

const highest = (pattern: RegExp, list: (string | null | undefined)[]) => list.reduce((max, v) => Math.max(max, Number(v?.match(pattern)?.[1] ?? 0)), 0);
export const nextCustomerCode = () => `CUST${String(highest(/^CUST(\d+)$/, customers.map((c) => c.code)) + 1).padStart(4, '0')}`;
const nextClientNumber = () => `A${String(highest(/^A(\d+)$/, customers.map((c) => c.clientNumber)) + 1).padStart(4, '0')}`;

const assignClientNumbers = () =>
  customers.forEach((c) => {
    if (c.customerType === 'Client' && !c.clientNumber) c.clientNumber = nextClientNumber();
  });

function track(c: RawCustomer, actorId: string, note?: string) {
  const now = valuesOf(c);
  const before = snapshots.get(c.id);
  snapshots.set(c.id, now);
  if (!before) {
    origins.set(c.id, { createdAt: c.createdAt, createdBy: auditUser(actorId), values: now });
    return;
  }
  const changes = Object.keys(now)
    .filter((field) => before[field] !== now[field])
    .map((field) => ({ field, from: before[field] ?? null, to: now[field] ?? null }));
  if (changes.length === 0 && !note) return;
  entries.push({ id: uuid(), customerId: c.id, changedAt: nowIso(), changedBy: auditUser(actorId), note: note ?? null, changes });
}

export function syncCustomers(actorId: string, noteFor?: { customerId: string; note: string }) {
  assignClientNumbers();
  customers.forEach((c) => track(c, actorId, noteFor?.customerId === c.id ? noteFor.note : undefined));
}

export function customerMatch(i: RawInquiry): CustomerMatch | null {
  if (i.rmId || !open(i)) return null;
  const own = customerById(i.customerId);
  if (!own) return null;
  const found = customers
    .filter((c) => c.id !== own.id && c.createdAt < own.createdAt && !separated.has(`${i.id}:${c.id}`))
    .map((c) => {
      const matched: MatchField[] = [];
      if (c.name.trim().toLowerCase() === own.name.trim().toLowerCase()) matched.push('name');
      if (normPhone(c.phone) === normPhone(own.phone)) matched.push('phone');
      if (c.email && c.email.toLowerCase() === (own.email ?? '').toLowerCase()) matched.push('email');
      return { c, matched };
    })
    .filter((x) => x.matched.includes('phone') || x.matched.includes('email'))
    .sort((a, b) => b.matched.length - a.matched.length)[0];
  return found ? { customerId: found.c.id, customerCode: found.c.code, matchedFields: found.matched } : null;
}

const MERGE_FIELDS = ['name', 'phone', 'email', 'altPhone', 'address1', 'address2', 'location', 'state', 'pin', 'country'] as const;

function absorb(inquiry: RawInquiry, target: RawCustomer, actorId: string, note: string) {
  const source = customerById(inquiry.customerId)!;
  target.clientNumber = target.clientNumber || source.clientNumber;
  inquiries.filter((i) => i.customerId === source.id).forEach((i) => (i.customerId = target.id));
  if (!sales.some((s) => s.customerId === source.id)) customers.splice(customers.indexOf(source), 1);
  syncCustomers(actorId, { customerId: target.id, note });
}

function mergeFullMatches(actorId: string) {
  inquiries.forEach((i) => {
    const found = customerMatch(i);
    if (found?.matchedFields.length === 3) absorb(i, customerById(found.customerId)!, actorId, `Auto-merged from ${i.code}`);
  });
}

function mergeContext(u: User, inquiryId: string) {
  need(u, 'customers', 'edit');
  const inquiry = inquiries.find((i) => i.id === inquiryId);
  if (!inquiry) fail(404, 'Inquiry not found.');
  const found = customerMatch(inquiry);
  if (!found) fail(409, 'This inquiry has no customer match.');
  return { inquiry, source: customerById(inquiry.customerId)!, target: customerById(found.customerId)! };
}

const RECORDS: Record<TodoLinkType, (id: string) => string | undefined> = {
  inquiry: (id) => inquiries.find((i) => i.id === id)?.code,
  customer: (id) => customerById(id)?.name,
  sale: (id) => {
    const s = sales.find((x) => x.id === id);
    return s && serSaleSummary(s).saleNumber;
  },
  order: (id) => {
    for (const s of sales) {
      const o = serSaleSummary(s).orders.find((x) => x.id === id);
      if (o) return o.orderNumber;
    }
    return undefined;
  },
};

const linkOf = (r: Reminder): TodoLink | null => {
  if (!r.linkType || !r.linkId) return null;
  return { type: r.linkType, id: r.linkId, label: RECORDS[r.linkType](r.linkId) ?? '—' };
};

const reminderTodo = (r: Reminder): Todo => {
  const link = linkOf(r);
  const customerId =
    r.linkType === 'customer'
      ? r.linkId
      : r.linkType === 'inquiry'
        ? inquiries.find((i) => i.id === r.linkId)?.customerId
        : r.linkType === 'sale'
          ? sales.find((s) => s.id === r.linkId)?.customerId
          : sales.find((s) => serSaleSummary(s).orders.some((o) => o.id === r.linkId))?.customerId;
  return {
    id: r.id,
    kind: 'REMINDER',
    title: r.title,
    customerName: (customerId && customerById(customerId)?.name) || null,
    dueDate: r.dueDate,
    dueTime: r.dueTime,
    priority: r.priority,
    done: r.done,
    note: r.note,
    link,
  };
};

function systemItem(kind: TodoKind, key: string, title: string, customerId: string, dueDate: string, link: TodoLink, priority: 'Normal' | 'High' = 'Normal'): Todo {
  return { id: `sys:${kind}:${key}`, kind, title, customerName: customerById(customerId)?.name ?? null, dueDate, dueTime: null, priority, done: false, note: null, link };
}

const inquiryLink = (i: RawInquiry, tab?: TodoLink['tab']): TodoLink => ({ type: 'inquiry', id: i.id, label: i.code, tab: tab ?? null });

function adminItems(): Todo[] {
  const today = startOfDay(new Date());
  const unassigned = inquiries.filter((i) => !i.rmId && open(i)).map((i) => systemItem('UNASSIGNED_INQUIRY', i.id, `Assign ${i.code}`, i.customerId, dayOf(i.createdAt), inquiryLink(i), i.priority));
  const overdue = inquiries
    .filter((i) => i.rmId && open(i) && i.nextFollowUp && isBefore(parseISO(i.nextFollowUp), today))
    .map((i) => systemItem('FOLLOWUP', i.id, `Overdue follow-up: ${summary(i.rmId)?.name ?? ''}`, i.customerId, dayOf(i.nextFollowUp!), inquiryLink(i), i.priority));
  return [...unassigned, ...overdue];
}

function rmItems(u: User): Todo[] {
  return inquiries
    .filter((i) => i.rmId === u.id && open(i))
    .flatMap((i) => {
      if (i.status === 'Touchbase') return [systemItem('TOUCHBASE_PENDING', i.id, 'Do touchbase', i.customerId, dayOf(i.assignedOn ?? i.createdAt), inquiryLink(i, 'touchbase'), i.priority)];
      if (!i.nextFollowUp) return [];
      const [kind, title, tab] =
        i.status === 'Touchbase Follow-up'
          ? (['FOLLOWUP', 'Follow up', 'followup'] as const)
          : i.status === 'Active Conversations'
            ? (['ACTIVE_FOLLOWUP', 'Continue conversation', 'active'] as const)
            : (['NURTURE_FOLLOWUP', 'Nurture follow-up', 'nurture'] as const);
      return [systemItem(kind, i.id, title, i.customerId, dayOf(i.nextFollowUp), inquiryLink(i, tab), i.priority)];
    });
}

function galleryItems(): Todo[] {
  const saleLink = (s: RawSale): TodoLink => ({ type: 'sale', id: s.id, label: serSaleSummary(s).saleNumber, tab: null });
  return sales.flatMap((s) => {
    const items: Todo[] = [];
    const waiting = saleProducts.filter((p) => p.saleId === s.id && !p.orderId);
    if (!s.rmNotifiedAt) items.push(systemItem('RM_EMAIL_PENDING', s.id, 'RM email pending', s.customerId, dayOf(s.saleDate), saleLink(s), 'High'));
    else if (waiting.some((p) => p.productStatus === 'In Stock')) items.push(systemItem('ORDER_TO_CREATE', s.id, 'Create order', s.customerId, dayOf(s.saleDate), saleLink(s)));
    waiting
      .filter((p) => p.productStatus !== 'In Stock' && p.commissionReadyDate)
      .forEach((p) => items.push(systemItem('READY_DATE', p.id, `Ready date: ${p.name}`, s.customerId, dayOf(p.commissionReadyDate!), saleLink(s))));
    serSaleSummary(s).orders.forEach((row) => {
      const o = orders.find((x) => x.id === row.id)!;
      const link: TodoLink = { type: 'order', id: o.id, label: row.orderNumber, tab: null };
      if (!o.actualDispatchDate && s.requiredShipmentDate) items.push(systemItem('DISPATCH_DUE', o.id, 'Dispatch order', s.customerId, dayOf(s.requiredShipmentDate), link, 'High'));
      if (s.certificatePlan === 'Send Separately' && !o.certificateSentAt) items.push(systemItem('CERTIFICATE_DUE', o.id, 'Send certificate', s.customerId, day(addDays(parseISO(o.createdAt), 7)), link));
    });
    return items;
  });
}

const todosFor = (u: User): Todo[] => [
  ...reminders.filter((r) => r.userId === u.id).map(reminderTodo),
  ...(isAdmin(u) ? adminItems() : u.role === GALLERY_ROLE ? galleryItems() : rmItems(u)),
];

export function reminderNotifications(u: User): AppNotification[] {
  const now = new Date();
  const today = day(now);
  return reminders
    .filter((r) => r.userId === u.id && !r.done && (r.dueDate < today || (r.dueDate === today && (!r.dueTime || r.dueTime <= format(now, 'HH:mm')))))
    .map((r) => {
      const id = `REMINDER:${r.id}:${r.dueDate}${r.dueTime ?? ''}`;
      const ref = (type: TodoLinkType) => (r.linkType === type ? r.linkId : null);
      return {
        id,
        type: 'REMINDER',
        title: 'Reminder',
        body: r.title,
        inquiryId: ref('inquiry'),
        customerId: ref('customer'),
        saleId: ref('sale'),
        orderId: ref('order'),
        tab: null,
        read: readIds.has(`${u.id}:${id}`),
        createdAt: new Date(`${r.dueDate}T${r.dueTime ?? '09:00'}`).toISOString(),
      };
    });
}

function reminderFrom(data: Record<string, any>, current?: Reminder): Omit<Reminder, 'id' | 'userId'> {
  const next = { title: '', dueDate: '', dueTime: null, priority: 'Normal' as const, note: null, linkType: null, linkId: null, done: false, ...current, ...data };
  needFields(next, ['title', 'dueDate']);
  return next;
}

function ownReminder(u: User, id: string) {
  const r = reminders.find((x) => x.id === id);
  if (!r) fail(404, 'Reminder not found.');
  if (r.userId !== u.id) fail(403, 'You can only change your own reminders.');
  return r;
}

export function featureRoutes(u: User, m: string, url: string, data: any, params: Record<string, any>): unknown {
  let p: Record<string, string> | null;

  if (match(url, '/crm/todos') && m === 'GET') return { results: todosFor(u) };
  if (match(url, '/crm/reminders') && m === 'POST') {
    const r = { ...reminderFrom(data), id: uuid(), userId: u.id };
    reminders.push(r);
    return reminderTodo(r);
  }
  if ((p = match(url, '/crm/reminders/:id')) && m === 'PATCH') {
    const r = ownReminder(u, p.id);
    Object.assign(r, reminderFrom(data, r));
    return reminderTodo(r);
  }
  if ((p = match(url, '/crm/reminders/:id')) && m === 'DELETE') {
    reminders.splice(reminders.indexOf(ownReminder(u, p.id)), 1);
    return {};
  }

  if ((p = match(url, '/crm/customers/:id/history')) && m === 'GET') {
    need(u, 'customers', 'view');
    const c = customerById(p.id);
    const origin = origins.get(p.id);
    if (!c || !origin) fail(404, 'Customer not found.');
    const mine = entries.filter((e) => e.customerId === c.id);
    const current = valuesOf(c);
    const fields = Object.keys(current).map((field) => ({
      field,
      original: origin.values[field] ?? null,
      current: current[field] ?? null,
      trail: mine.flatMap((e) => e.changes.filter((x) => x.field === field).map((x) => x.to)),
    }));
    const changers = Array.from(new Map(mine.map((e) => [e.changedBy.id, e.changedBy])).values());
    return { original: { createdAt: origin.createdAt, createdBy: origin.createdBy }, fields, users: changers };
  }
  if ((p = match(url, '/crm/customers/:id/history/changes')) && m === 'GET') {
    need(u, 'customers', 'view');
    const id = p.id;
    const rows = entries
      .filter((e) => e.customerId === id && (!params.userId || e.changedBy.id === params.userId) && (!params.field || e.changes.some((x) => x.field === params.field)))
      .map((e) => ({ ...e, changes: e.changes.filter((x) => !params.field || x.field === params.field) }))
      .reverse()
      .sort((a, b) => b.changedAt.localeCompare(a.changedAt));
    return paginate(rows, params);
  }

  if ((p = match(url, '/crm/inquiries/:id/merge-preview')) && m === 'GET') {
    const { source, target } = mergeContext(u, p.id);
    return {
      customer: { id: target.id, code: target.code, name: target.name },
      fields: MERGE_FIELDS.map((field) => ({ field, existing: target[field] || null, incoming: source[field] || null })).filter((f) => f.existing || f.incoming),
    };
  }
  if ((p = match(url, '/crm/inquiries/:id/merge')) && m === 'POST') {
    const { inquiry, source, target } = mergeContext(u, p.id);
    if (source.clientNumber && target.clientNumber && source.clientNumber !== target.clientNumber) fail(409, 'Both records have different A numbers. Admin review is needed.');
    const values: Record<string, string> = data.values ?? {};
    if (values.phone && customers.some((c) => c.id !== target.id && c.id !== source.id && normPhone(c.phone) === normPhone(values.phone!))) fail(400, { phone: ['Another customer already has this phone number.'] });
    MERGE_FIELDS.forEach((field) => {
      if (values[field] !== undefined) target[field] = values[field]!;
    });
    absorb(inquiry, target, u.id, `Merged from ${inquiry.code}`);
    return {};
  }
  if ((p = match(url, '/crm/inquiries/:id/keep-separate')) && m === 'POST') {
    const { inquiry, target } = mergeContext(u, p.id);
    separated.add(`${inquiry.id}:${target.id}`);
    return {};
  }

  return NOT_HANDLED;
}

export function blockUnresolved(ids: string[]) {
  if (ids.some((id) => inquiries.some((i) => i.id === id && customerMatch(i)))) fail(409, 'Resolve the customer match before assigning an RM.');
}

export const matchesClientNumber = (q: string | undefined, c: RawCustomer) => Boolean(q?.trim()) && has(q, c.clientNumber);

function incoming(n: number, base: RawCustomer, changes: Partial<RawCustomer>) {
  const at = nowIso();
  const customer: RawCustomer = { ...base, ...changes, id: `c-mail-${n}`, code: nextCustomerCode(), clientNumber: null, ltv: null, customerType: 'Prospect', customerSince: null, rmId: null, source: 'Website', notes: undefined, createdAt: at };
  customers.push(customer);
  const template = inquiries[0]!;
  inquiries.unshift({ ...template, id: `inq-mail-${n}`, code: `INQ-${String(9000 + n).padStart(5, '0')}`, customerId: customer.id, source: 'Website', priority: 'High', status: 'Touchbase', rmId: null, assignedOn: null, nextFollowUp: null, lastContact: null, closedAt: null, createdAt: at, updatedAt: at });
}

function seedDemo() {
  const admin = users.find((x) => x.roleId === 'ADMIN')!;
  customers.filter((c) => inquiries.some((i) => i.customerId === c.id && i.status === 'Won')).forEach((c) => (c.customerType = 'Client'));
  customers
    .filter((c) => c.customerType === 'Client')
    .forEach((c, n) => (c.clientNumber = `A${String(2043 - n).padStart(4, '0')}`));
  customers.slice(0, 5).forEach((c, n) => (c.ltv = (n + 1) * 150000));
  sales.filter((s) => orders.some((o) => o.saleId === s.id)).forEach((s, n) => (s.requiredShipmentDate = addDays(new Date(), n + 1).toISOString()));

  const first = customers[0]!;
  const name = first.name;
  const location = first.location;
  first.name = `${name.split(' ')[0]} S`;
  first.location = 'Pune';
  syncCustomers(admin.id);
  const rm = users.find((x) => x.roleId === 'RM' && x.status === 'Active')!;
  first.location = location;
  syncCustomers(rm.id);
  first.name = name;
  syncCustomers(admin.id);
  entries.filter((e) => e.customerId === first.id).forEach((e, n) => (e.changedAt = addDays(new Date(), n - 3).toISOString()));

  incoming(1, customers[1]!, {});
  incoming(2, customers[2]!, { phone: '+91 90000 12345', location: 'Hosur', state: 'Tamil Nadu' });
  incoming(3, customers[3]!, { email: 'new.address@example.com' });
  syncCustomers(admin.id);
  mergeFullMatches(admin.id);

  const demo = (userId: string, title: string, offset: number, linkType: TodoLinkType | null, linkId: string | null) =>
    reminders.push({ id: uuid(), userId, title, dueDate: day(addDays(new Date(), offset)), dueTime: null, priority: 'Normal', note: null, linkType, linkId, done: false });
  demo(admin.id, 'Review unassigned inquiries', 0, null, null);
  demo(admin.id, 'Call the client about the quote', 2, 'customer', first.id);
  users
    .filter((x) => x.roleId === 'RM' && x.status === 'Active')
    .forEach((x) => demo(x.id, 'Share the new catalogue', 0, null, null));
  users.filter((x) => x.roleId === GALLERY_ROLE).forEach((x) => demo(x.id, 'Confirm packing material stock', 0, null, null));
}

seedDemo();