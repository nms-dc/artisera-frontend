export type TodoKind =
  | 'REMINDER'
  | 'UNASSIGNED_INQUIRY'
  | 'TOUCHBASE_PENDING'
  | 'FOLLOWUP'
  | 'ACTIVE_FOLLOWUP'
  | 'NURTURE_FOLLOWUP'
  | 'RM_EMAIL_PENDING'
  | 'ORDER_TO_CREATE'
  | 'DISPATCH_DUE'
  | 'CERTIFICATE_DUE'
  | 'READY_DATE';

export type TodoLinkType = 'inquiry' | 'customer' | 'sale' | 'order';

export type TodoLink = {
  type: TodoLinkType;
  id: string;
  /** Record number or name shown on the line. */
  label: string;
  /** Inquiry list tab, for RM inquiry items. */
  tab?: 'touchbase' | 'followup' | 'active' | 'nurture' | null;
};

export type Todo = {
  id: string;
  kind: TodoKind;
  title: string;
  customerName: string | null;
  dueDate: string; // yyyy-MM-dd
  dueTime: string | null; // HH:mm
  priority: 'Normal' | 'High';
  done: boolean;
  note: string | null;
  link: TodoLink | null;
};

export type TodosResponse = { results: Todo[] };

export type ReminderInput = {
  title: string;
  dueDate: string;
  dueTime: string | null;
  priority: 'Normal' | 'High';
  note: string | null;
  linkType: TodoLinkType | null;
  linkId: string | null;
};