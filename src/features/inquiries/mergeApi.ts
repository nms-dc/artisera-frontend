import { apiSlice } from '@/store/apiSlice';
import { endpoints } from '@/core/api/endpoints';
import type { MergePreview } from './merge';

const affected = (inquiryId: string, customerId: string) => [
  { type: 'Inquiry' as const, id: inquiryId },
  { type: 'Inquiry' as const, id: 'LIST' },
  { type: 'InquiryCounts' as const, id: 'ALL' },
  { type: 'Customer' as const, id: customerId },
  { type: 'Customer' as const, id: 'LIST' },
  { type: 'Dashboard' as const, id: 'ALL' },
  { type: 'Notification' as const, id: 'ALL' },
];

export const mergeApi = apiSlice.injectEndpoints({
  endpoints: (b) => ({
    getMergePreview: b.query<MergePreview, string>({ query: (id) => ({ url: endpoints.inquiries.mergePreview(id) }) }),
    mergeCustomer: b.mutation<void, { id: string; customerId: string; values: Record<string, string> }>({
      query: ({ id, ...data }) => ({ url: endpoints.inquiries.merge(id), method: 'POST', data }),
      invalidatesTags: (_r, _e, { id, customerId }) => affected(id, customerId),
    }),
    keepSeparate: b.mutation<void, { id: string; customerId: string }>({
      query: ({ id, ...data }) => ({ url: endpoints.inquiries.keepSeparate(id), method: 'POST', data }),
      invalidatesTags: (_r, _e, { id, customerId }) => affected(id, customerId),
    }),
  }),
});
export const { useGetMergePreviewQuery, useMergeCustomerMutation, useKeepSeparateMutation } = mergeApi;