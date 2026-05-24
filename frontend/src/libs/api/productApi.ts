import { getAxiosInstance } from "../utils/getAxiosInstance";
import { errorHandler } from "../utils/errorHandler";
import type { Product } from "../../types/Product";

export const getProducts = async (
  env: "server" | "client",
  page: number = 1,
  size: number = 10,
  brands: number[] = [],
  categories: number[] = [],
  search: string = "",
  minPrice?: number,
  maxPrice?: number
)
  : Promise<{
    items: Product[];
    total: number;
    page: number;
    size: number;
    pages: number;
  }> => {
  const axiosInstance = getAxiosInstance(env);
  const cleanedSearch = search.trim();

  try {
    const response = await axiosInstance.get("/products/", {
      params: {
        page,
        size,
        ...(brands.length > 0 ? { brand_id: brands } : {}),       
        ...(categories.length > 0 ? { category_id: categories } : {}), 
        ...(cleanedSearch ? { name: cleanedSearch } : {}),       
        ...(minPrice !== undefined ? { precio_min: minPrice } : {}),
        ...(maxPrice !== undefined ? { precio_max: maxPrice } : {}),
      },
      paramsSerializer: (params) => {
        const searchParams = new URLSearchParams();
        for (const [key, value] of Object.entries(params)) {
          if (Array.isArray(value)) {
            value.forEach((v) => searchParams.append(key, String(v)));
          } else {
            searchParams.append(key, String(value));
          }
        }
        return searchParams.toString();
      },
    });

    return response.data;
  } catch (error) {
    throw errorHandler(error);
  }
};
export const getProductById = async (
  env: "server" | "client",
  id: number
): Promise<Product> => {
  const axiosInstance = getAxiosInstance(env);
  try {
    const response = await axiosInstance.get(`/products/${id}`);
    return response.data;
  } catch (error) {
    throw errorHandler(error);
  }
};
