import type { CustomerMatch, MatchField } from '@/lib/types';

export type MergeField = { field: string; existing: string | null; incoming: string | null };
export type MergePreview = { customer: { id: string; code: string; name: string }; fields: MergeField[] };
export type Choice = { source: 'existing' | 'incoming' | 'edit'; value: string };
export type Choices = Record<string, Choice | undefined>;

const MATCH_FIELDS: MatchField[] = ['name', 'phone', 'email'];
const REQUIRED = ['name', 'phone'];

export const mismatchedFields = (match: CustomerMatch) => MATCH_FIELDS.filter((f) => !match.matchedFields.includes(f));

export const isAssignLocked = (i: { rm?: unknown; match?: CustomerMatch | null }) => !i.rm && Boolean(i.match) && mismatchedFields(i.match!).length > 0;

const normalise = (field: string, value: string | null) => {
  const text = (value ?? '').trim();
  if (field === 'phone' || field === 'altPhone') return text.replace(/\D/g, '').slice(-10);
  return text.replace(/\s+/g, ' ').toLowerCase();
};

export const differs = (f: MergeField) => Boolean(f.incoming?.trim()) && normalise(f.field, f.existing) !== normalise(f.field, f.incoming);

export function initialChoices(fields: MergeField[]): Choices {
  return Object.fromEntries(fields.filter((f) => differs(f) && !f.existing?.trim()).map((f) => [f.field, { source: 'incoming' as const, value: f.incoming! }]));
}

export function choiceError(field: string, choice: Choice | undefined) {
  if (!choice) return 'Choose a value';
  if (choice.source !== 'edit') return null;
  if (REQUIRED.includes(field) && !choice.value.trim()) return 'Required';
  if (field === 'email' && choice.value.trim() && !/^\S+@\S+\.\S+$/.test(choice.value.trim())) return 'Enter a valid email';
  return null;
}

export const canMerge = (fields: MergeField[], choices: Choices) => fields.filter(differs).every((f) => !choiceError(f.field, choices[f.field]));

export function mergedValues(fields: MergeField[], choices: Choices): Record<string, string> {
  return Object.fromEntries(
    fields.filter(differs).flatMap((f) => {
      const value = choices[f.field]?.value.trim();
      return value === undefined || value === (f.existing ?? '').trim() ? [] : [[f.field, value]];
    }),
  );
}