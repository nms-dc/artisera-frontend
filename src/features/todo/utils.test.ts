import { describe, expect, it } from 'vitest';
import { isDue } from './utils';
import type { Todo } from './types';

const now = new Date(2026, 11, 23, 10, 30);
const todo = (changes: Partial<Todo>): Todo => ({ id: '1', kind: 'REMINDER', title: 'Call', customerName: null, dueDate: '2026-12-23', dueTime: null, priority: 'Normal', done: false, note: null, link: null, ...changes });

describe('isDue', () => {
  it('is due once the date and time arrive', () => {
    expect(isDue(todo({}), now)).toBe(true);
    expect(isDue(todo({ dueTime: '10:30' }), now)).toBe(true);
    expect(isDue(todo({ dueDate: '2026-12-22', dueTime: '23:00' }), now)).toBe(true);
  });
  it('is not due early, when done, or for system items', () => {
    expect(isDue(todo({ dueTime: '10:31' }), now)).toBe(false);
    expect(isDue(todo({ dueDate: '2026-12-24' }), now)).toBe(false);
    expect(isDue(todo({ done: true }), now)).toBe(false);
    expect(isDue(todo({ kind: 'FOLLOWUP' }), now)).toBe(false);
  });
});