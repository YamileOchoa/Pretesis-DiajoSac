import { useEffect, useState } from "react";

import {
  getProfile,
  updateProfile,
  changePassword,
} from "@/services/profile.service";

import type { UserProfile } from "@/types/Profile";

export const useProfile = () => {
  const [profile, setProfile] =
    useState<UserProfile | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const fetchProfile = async () => {
    try {
      setLoading(true);

      const data = await getProfile();

      setProfile(data);
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
        "Error obteniendo perfil"
      );
    } finally {
      setLoading(false);
    }
  };
  const updateUserProfile = async (data: {
    first_name?: string;
    last_name?: string;
    phone?: string;
  }) => {
    const updated = await updateProfile(data);

    setProfile(updated);

    return updated;
  };

  const updateUserPassword = async (data: {
    current_password: string;
    new_password: string;
  }) => {
    return await changePassword(data);
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  return {
    profile,
    loading,
    error,
    refetch: fetchProfile,
    updateUserProfile,
    updateUserPassword,
  };
};