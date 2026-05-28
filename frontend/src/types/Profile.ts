export interface UserProfile {
  id: string;

  first_name: string | null;
  last_name: string | null;

  email: string;
  phone: string | null;
  dni: string | null;

  avatar_url: string | null;

  auth_provider: string;
  email_verified: boolean;

  created_at: string;
}