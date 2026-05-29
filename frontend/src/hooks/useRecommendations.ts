import { useState, useEffect } from "react";
import { getUserRecommendations } from "@/services/recommendation.service";
import type { RecommendationResponse } from "@/types/Recommendation";

export const useRecommendations = (userId: string | null) => {
  const [data, setData] = useState<RecommendationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRecommendations = async () => {
      if (!userId) return;
      setData(null);

      setLoading(true);
      setError(null);
      try {
        const response = await getUserRecommendations(userId);
        setData(response);
      } catch (err: any) {
        setError(err?.message || "Error al cargar las recomendaciones.");
      } finally {
        setLoading(false);
      }
    };

    fetchRecommendations();
  }, [userId]);

  return { data, loading, error };
};
