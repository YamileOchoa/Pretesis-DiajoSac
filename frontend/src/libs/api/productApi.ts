import { getAxiosInstance } from "../utils/getAxiosInstance";
import { errorHandler } from "../utils/errorHandler";
import type { Product } from "../../types/Product";

export const getProducts = async (
  env: "server" | "client",
  page: number = 1,
  size: number = 10,
  brands: number[] = [],
  categories: number[] = [],
  search: string = ""
)
  : Promise<{
    items: Product[];
    total: number;
    page: number;
    size: number;
    pages: number;
  }> => {
  const axiosInstance = getAxiosInstance(env);
  try {
    const response = await axiosInstance.get("/products/", {
      params: {
        page,
        size,
        brand_id: brands,
        category_id: categories,
        ...(search ? { name: search } : {}),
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
