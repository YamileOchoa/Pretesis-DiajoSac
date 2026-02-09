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
