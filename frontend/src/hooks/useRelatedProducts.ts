import { useState, useEffect } from "react";
import { getRelatedProducts } from "@/services/recommendation.service";
import type { RecommendationResponse } from "@/types/Recommendation";

export const useRelatedProducts = (productId: number | null) => {
  const [data, setData] = useState<RecommendationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRelated = async () => {
      if (!productId) return;
      setData(null);

      setLoading(true);
      setError(null);
      try {
        const response = await getRelatedProducts("client", productId);
        setData(response);
      } catch (err: any) {
        setError(err?.message || "Error al cargar los productos relacionados.");
      } finally {
        setLoading(false);
      }
    };

    fetchRelated();
  }, [productId]);

  return { data, loading, error };
};
