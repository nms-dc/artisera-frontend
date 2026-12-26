import { apiSlice } from '@/store/apiSlice';
import { endpoints } from '@/core/api/endpoints';
import type { ReminderInput, TodosResponse } from './types';

export const todoApi = apiSlice.injectEndpoints({
  endpoints: (b) => ({
    getTodos: b.query<TodosResponse, void>({ query: () => ({ url: endpoints.todos.list }), providesTags: [{ type: 'Todo', id: 'LIST' }] }),
    createReminder: b.mutation<void, ReminderInput>({
      query: (data) => ({ url: endpoints.reminders.list, method: 'POST', data }),
      invalidatesTags: [{ type: 'Todo', id: 'LIST' }],
    }),
    updateReminder: b.mutation<void, { id: string; changes: Partial<ReminderInput> & { done?: boolean } }>({
      query: ({ id, changes }) => ({ url: endpoints.reminders.detail(id), method: 'PATCH', data: changes }),
      invalidatesTags: [{ type: 'Todo', id: 'LIST' }],
    }),
    deleteReminder: b.mutation<void, string>({
      query: (id) => ({ url: endpoints.reminders.detail(id), method: 'DELETE' }),
      invalidatesTags: [{ type: 'Todo', id: 'LIST' }],
    }),
  }),
});
export const { useGetTodosQuery, useCreateReminderMutation, useUpdateReminderMutation, useDeleteReminderMutation } = todoApi;