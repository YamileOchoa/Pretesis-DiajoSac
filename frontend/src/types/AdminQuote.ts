export type QuoteStatus =
  | "pendiente"
  | "en_proceso"
  | "enviada"
  | "aceptada"
  | "rechazada";

// Pydantic serializa los Decimal como string ("12.50"), por eso los montos llegan como string o number
export type Money = string | number | null;

export interface QuoteListItem {
  id: string;
  status: QuoteStatus;
  sender_company: string;
  sender_name: string;
  sender_email: string;
  items_count: number;
  total_estimated: Money;
  has_pdf: boolean;
  created_at: string;
}

export interface QuoteListResponse {
  items: QuoteListItem[];
  total: number;
  page: number;
  pages: number;
}

export interface QuoteItem {
  id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  unit_price: Money;
  subtotal: Money;
}

export interface QuoteContact {
  id: number;
  sender_first_name: string;
  sender_last_name: string;
  sender_email: string;
  sender_phone: string;
  sender_company: string;
  message: string;
}

export interface QuoteDetail {
  id: string;
  status: QuoteStatus;
  contact: QuoteContact;
  items: QuoteItem[];
  total: Money;
  subtotal: Money;
  igv: Money;
  ai_notes: string | null;
  admin_notes: string | null;
  has_pdf: boolean;
  sent_at: string | null;
}

export interface QuoteItemPayload {
  product_id: number;
  quantity: number;
  unit_price: number | null;
}
