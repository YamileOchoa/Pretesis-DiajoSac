export interface WebinarRegistrationCreate {
    webinar_id: number;
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    company: string;
    message?: string;
}

// Tipo para RECIBIR datos del backend (con id y created_at)
export interface WebinarRegistration {
    id: number;
    webinar_id: number;
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    company: string;
    message?: string;
    created_at: string;
}