import { Product } from "./Product";

export interface RecommendationResponse {
  productos: Product[];
  source?: string;
}
