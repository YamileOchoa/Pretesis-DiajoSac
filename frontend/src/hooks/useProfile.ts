import { useEffect, useState, useCallback } from "react";

import {
  getProfile,
  updateProfile,
  changePassword,
} from "@/services/profile.service";
import { useAuth } from "@/context/AuthContext";

import type { UserProfile } from "@/types/Profile";

export const useProfile = () => {
  const { isAuthenticated } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchProfile = useCallback(async () => {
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
  }, []);

  const updateUserProfile = async (data: {
    first_name?: string;
    last_name?: string;
    phone?: string;
    dni?: string;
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
    if (isAuthenticated) {
      fetchProfile();
    } else {
      setProfile(null);
      setLoading(false);
    }
  }, [isAuthenticated, fetchProfile]);

  return {
    profile,
    loading,
    error,
    refetch: fetchProfile,
    updateUserProfile,
    updateUserPassword,
  };
};