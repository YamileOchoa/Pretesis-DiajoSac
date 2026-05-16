import axiosAdminInstance from "../../axiosAdminInstance";
import type { Product } from "../../../types/Product";

export const getAdminProducts = async (): Promise<Product[]> => {
    try {
        const response = await axiosAdminInstance.get("/admin/products/");
        return response.data;
    } catch (error: any) {
        throw new Error("Error al obtener los productos");
    }
};

export const getAdminProductById = async (id: number): Promise<Product> => {
    try {
        const response = await axiosAdminInstance.get(`/admin/products/${id}`);
        return response.data;
    } catch (error: any) {
        throw new Error("Error al obtener el producto");
    }
};

export const createProduct = async (productData: Omit<Product, "id" | "category" | "brand">): Promise<Product> => {
    try {
        const response = await axiosAdminInstance.post("/admin/products/", productData);
        return response.data;
    } catch (error: any) {
        throw new Error("Error al crear el producto");
    }
};

export const updateProduct = async (id: number, productData: Omit<Product, "id" | "category" | "brand">): Promise<Product> => {
    try {
        const response = await axiosAdminInstance.put(`/admin/products/${id}`, productData);
        return response.data;
    } catch (error: any) {
        throw new Error("Error al actualizar el producto");
    }
};

export const deleteProduct = async (id: number): Promise<void> => {
    try {
        await axiosAdminInstance.delete(`/admin/products/${id}`);
    } catch (error: any) {
        throw new Error("Error al eliminar el producto");
    }
};