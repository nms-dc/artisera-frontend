import { beforeAll, describe, expect, it } from 'vitest';

const store = new Map<string, string>();
Object.assign(globalThis, {
  window: { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } },
});

let call: (method: string, url: string, data?: any, params?: Record<string, any>) => Promise<any>;
const as = (id: string) => store.set('mock_user_id', id);

beforeAll(async () => {
  const { mockDispatch } = await import('./server');
  call = (method, url, data, params) => mockDispatch({ method, url: `/v1${url}`, data, params });
});

describe('mock features', () => {
  it('lists to-dos for every role and manages reminders', async () => {
    for (const id of ['u-aishvarya', 'u-priya', 'u-anita']) {
      as(id);
      const { results } = await call('GET', '/crm/todos/');
      expect(results.length).toBeGreaterThan(1);
    }
    as('u-aishvarya');
    const r = await call('POST', '/crm/reminders/', { title: 'Test', dueDate: '2020-01-01', dueTime: null, priority: 'High', note: null, linkType: null, linkId: null });
    const notes = await call('GET', '/crm/notifications/');
    expect(notes.results.some((n: any) => n.type === 'REMINDER' && n.body === 'Test')).toBe(true);
    expect((await call('PATCH', `/crm/reminders/${r.id}/`, { done: true })).done).toBe(true);
    await call('DELETE', `/crm/reminders/${r.id}/`);
    expect((await call('GET', '/crm/todos/')).results.some((t: any) => t.id === r.id)).toBe(false);
  });

  it('records edits in the audit trail', async () => {
    as('u-aishvarya');
    await call('PATCH', '/crm/customers/c4/', { name: 'Radhi', ltv: 900 });
    const page = await call('GET', '/crm/customers/c4/history/changes/', undefined, { page: 1, pageSize: 10 });
    expect(page.results[0].changes.map((c: any) => c.field).sort()).toEqual(['ltv', 'name']);
    const history = await call('GET', '/crm/customers/c4/history/');
    expect(history.fields.find((f: any) => f.field === 'name').trail).toEqual(['Radhi']);
  });

  it('flags, previews and merges matching inquiries', async () => {
    as('u-aishvarya');
    const list = await call('GET', '/crm/inquiries/', undefined, { tab: 'unassigned', pageSize: 100 });
    const byId = (id: string) => list.results.find((i: any) => i.id === id);
    expect(byId('inq-mail-1').match.matchedFields).toEqual(['name', 'phone', 'email']);
    expect(byId('inq-mail-2').match.matchedFields).toEqual(['name', 'email']);
    await expect(call('POST', '/crm/inquiries/inq-mail-2/assign/', { rmId: 'u-priya', priority: 'High' })).rejects.toMatchObject({ response: { status: 409 } });
    await call('POST', '/crm/inquiries/inq-mail-1/assign/', { rmId: 'u-priya', priority: 'High' });
    expect((await call('GET', '/crm/inquiries/inq-mail-1/')).match.matchedFields).toHaveLength(3);
    const preview = await call('GET', '/crm/inquiries/inq-mail-2/merge-preview/');
    await call('POST', '/crm/inquiries/inq-mail-2/merge/', { customerId: preview.customer.id, values: { location: 'Hosur' } });
    const page = await call('GET', `/crm/customers/${preview.customer.id}/history/changes/`, undefined, {});
    expect(page.results[0].note).toBe('Merged from INQ-09002');
    await call('POST', '/crm/inquiries/inq-mail-1/keep-separate/', { customerId: 'c2' });
    expect((await call('GET', '/crm/inquiries/inq-mail-1/')).match).toBeNull();
  });

  it('serves A numbers and finds customers by them', async () => {
    as('u-aishvarya');
    const found = await call('GET', '/crm/customers/', undefined, { q: 'A2043' });
    expect(found.results[0].clientNumber).toBe('A2043');
    expect(found.results[0].code).toMatch(/^CUST\d{4}$/);
  });
});