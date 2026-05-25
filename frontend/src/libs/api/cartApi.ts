import axiosClientInstance from "../axiosClientInstance";
import { errorHandler } from "../utils/errorHandler";
import type { Product, ProductVariant } from "@/types/Product";

export interface CartItemResponse {
  id: number;
  product_id: number;
  variant_id: number | null;
  quantity: number;
  product: Product;
  variant: ProductVariant | null;
}

export interface CartDetailResponse {
  id: string;
  items: CartItemResponse[];
}

export const getCart = async (): Promise<CartDetailResponse> => {
  try {
    const response = await axiosClientInstance.get("/cart/");
    return response.data;
  } catch (error) {
    throw errorHandler(error);
  }
};

export const addToCartApi = async (
  productId: number,
  variantId: number | null,
  quantity: number
): Promise<{ message: string }> => {
  try {
    const response = await axiosClientInstance.post("/cart/items", {
      product_id: productId,
      variant_id: variantId,
      quantity,
    });
    return response.data;
  } catch (error) {
    throw errorHandler(error);
  }
};

export const updateCartItemApi = async (
  itemId: number,
  quantity: number
): Promise<{ message: string }> => {
  try {
    const response = await axiosClientInstance.put(`/cart/items/${itemId}`, {
      quantity,
    });
    return response.data;
  } catch (error) {
    throw errorHandler(error);
  }
};

export const deleteCartItemApi = async (
  itemId: number
): Promise<{ message: string }> => {
  try {
    const response = await axiosClientInstance.delete(`/cart/items/${itemId}`);
    return response.data;
  } catch (error) {
    throw errorHandler(error);
  }
};

export const clearCartApi = async (): Promise<{ message: string }> => {
  try {
    const response = await axiosClientInstance.delete("/cart/");
    return response.data;
  } catch (error) {
    throw errorHandler(error);
  }
};
