import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { tokens } from '@/core/theme/palette';
import type { OrderDetail, SaleDetail } from '@/lib/types';

export type OrderNote = { id: string; label: string; notes: string };

/**
 * Notes captured when the inquiry was marked Won: the sale notes, the shipment instructions and the order notes of each
 * product in this order. The sale is optional (it is only loaded for users who can view sales); product notes still come
 * from the order itself.
 */
export const orderNotesOf = (order: OrderDetail, sale?: SaleDetail): OrderNote[] => {
  const items: OrderNote[] = [];
  const add = (id: string, label: string, value?: string | null) => value?.trim() && items.push({ id, label, notes: value.trim() });
  add('sale-notes', 'Sale notes', sale?.notes);
  add('shipment-instructions', 'Shipment instructions', sale?.shipmentInstructions);
  order.products.forEach((p) => add(p.id, p.name, p.orderNotes ?? sale?.products.find((sp) => sp.id === p.id)?.orderNotes));
  return items;
};

export function OrderNotesList({ items }: { items: OrderNote[] }) {
  return (
    <Box sx={{ mt: 1.5, display: 'flex', flexDirection: 'column', gap: 1, maxHeight: 280, overflowY: 'auto' }}>
      {items.map((n) => (
        <Box key={n.id} sx={{ p: 1.25, border: `1px solid ${tokens.border}`, borderRadius: 1.5 }}>
          <Typography variant="body2" sx={{ fontWeight: 700, color: tokens.ink }}>
            {n.label}
          </Typography>
          <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {n.notes}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}