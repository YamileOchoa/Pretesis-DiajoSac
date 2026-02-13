export interface Webinar {
    id: number;
    title: string;
    description?: string;
    event_date: string; // ISO date string
    start_time: string;
    end_time: string;
    is_active: number;
    created_at: string; // ISO date string
}
