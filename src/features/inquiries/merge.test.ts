import { describe, expect, it } from 'vitest';
import { canMerge, initialChoices, isAssignLocked, mergedValues, mismatchedFields, type MergeField } from './merge';

const fields: MergeField[] = [
  { field: 'name', existing: 'Aishwarya', incoming: 'aishwarya ' },
  { field: 'phone', existing: '+91 98765 43210', incoming: '9876543210' },
  { field: 'email', existing: 'a@x.com', incoming: 'b@x.com' },
  { field: 'location', existing: null, incoming: 'Hosur' },
];

describe('merge', () => {
  it('flags only the fields that did not match', () => {
    expect(mismatchedFields({ customerId: '1', customerCode: 'C1', matchedFields: ['name', 'email'] })).toEqual(['phone']);
  });
  it('locks assignment only while there is a mismatch', () => {
    const match = { customerId: '1', customerCode: 'C1', matchedFields: ['email' as const] };
    expect(isAssignLocked({ rm: null, match })).toBe(true);
    expect(isAssignLocked({ rm: null, match: null })).toBe(false);
    expect(isAssignLocked({ rm: null, match: { ...match, matchedFields: ['name', 'phone', 'email'] } })).toBe(false);
  });
  it('needs a choice for every real conflict', () => {
    const choices = initialChoices(fields);
    expect(canMerge(fields, choices)).toBe(false);
    expect(canMerge(fields, { ...choices, email: { source: 'existing', value: 'a@x.com' } })).toBe(true);
  });
  it('sends only values that change the customer', () => {
    const choices = { ...initialChoices(fields), email: { source: 'existing' as const, value: 'a@x.com' } };
    expect(mergedValues(fields, choices)).toEqual({ location: 'Hosur' });
  });
  it('rejects an invalid edited email', () => {
    expect(canMerge(fields, { ...initialChoices(fields), email: { source: 'edit', value: 'bad' } })).toBe(false);
  });
});