export interface TrainingVideo {
    id: number;
    title: string;
    description?: string;
    youtube_url: string;
    youtube_id: string;
    thumbnail_url: string;
    duration: string;
    category_id: number;
    is_featured: number;
    is_new: number;
    is_active: number;
    created_at: string;
}