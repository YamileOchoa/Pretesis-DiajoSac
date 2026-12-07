export type SocialPostStatus = "borrador" | "publicado" | "error";

export type SocialTone = "profesional" | "cercano" | "urgente";

export interface SocialPost {
  id: string;
  product_id: number | null;
  ai_title: string | null;
  ai_description: string | null;
  ai_hashtags: string[] | null;
  image_url: string | null;
  status: SocialPostStatus;
  meta_post_id: string | null;
  facebook_published: boolean;
  instagram_published: boolean;
  published_at: string | null;
  error_message: string | null;
  created_at: string;
}

export interface MetaStatus {
  dry_run: boolean;
  graph_version: string;
  facebook_configured: boolean;
  instagram_configured: boolean;
}

export interface GeneratePostPayload {
  product_id: number;
  tone: SocialTone;
  extra_instructions?: string;
}

export interface UpdatePostPayload {
  ai_title?: string;
  ai_description?: string;
  ai_hashtags?: string[];
  image_url?: string;
}
