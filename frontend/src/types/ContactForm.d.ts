export type ContactForm = {
  sender_first_name: string;
  sender_last_name: string;
  sender_email: string;
  sender_phone: string;
  sender_company: string;
  message: string;
};

export type ContactMessage = ContactForm & {
  id: number;
  created_at: string;
  is_responded: boolean;
  // Solo si el mensaje vino del formulario de cotización
  quote_id?: string | null;
  quote_status?: string | null;
};
