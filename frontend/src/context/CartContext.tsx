"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";
import {
  getCart,
  addToCartApi,
  updateCartItemApi,
  deleteCartItemApi,
  clearCartApi,
  type CartItemResponse,
} from "@/libs/api/cartApi";
import type { Product, ProductVariant } from "@/types/Product";

interface CartContextType {
  cartItems: CartItemResponse[];
  isLoading: boolean;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (product: Product, variant: ProductVariant | null, quantity: number) => Promise<void>;
  updateQuantity: (itemId: number, quantity: number) => Promise<void>;
  removeItem: (itemId: number) => Promise<void>;
  clearCart: () => Promise<void>;
  cartCount: number;
  cartTotal: number;
  refreshCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [cartItems, setCartItems] = useState<CartItemResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [isMounted, setIsMounted] = useState<boolean>(false);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  // Fetch cart from backend API (used for initial load and error recovery)
  const fetchCartFromBackend = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsLoading(true);
    try {
      const data = await getCart();
      setCartItems(data.items || []);
      localStorage.setItem("diajo_cart", JSON.stringify(data.items || []));
    } catch (error: any) {
      // Preserva el carrito en caché local sin disparar Console Error en Next.js ante caída de BD/red
      console.warn("No se pudo sincronizar el carrito con el servidor:", error?.message || error);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  // Persist to localStorage helper
  const persistCart = useCallback((items: CartItemResponse[]) => {
    localStorage.setItem("diajo_cart", JSON.stringify(items));
  }, []);

  // Read persisted cart on mount to avoid hydration mismatch
  useEffect(() => {
    const cached = localStorage.getItem("diajo_cart");
    if (cached) {
      try {
        setCartItems(JSON.parse(cached));
      } catch (e) {
        console.error("Error parsing cached cart:", e);
      }
    }
    setIsMounted(true);
  }, []);

  // Sync on auth change
  useEffect(() => {
    if (isMounted) {
      if (isAuthenticated) {
        fetchCartFromBackend();
      } else {
        setCartItems([]);
        localStorage.removeItem("diajo_cart");
      }
    }
  }, [isAuthenticated, isMounted, fetchCartFromBackend]);

  // Add to cart
  const addToCart = useCallback(
    async (product: Product, variant: ProductVariant | null, quantity: number) => {
      const maxQty = Math.min(
        product.max_units_per_order || 10,
        (variant ? variant.stock : product.stock) || 0
      );

      const existing = cartItems.find(
        (item) => item.product_id === product.id && item.variant_id === (variant?.id || null)
      );

      const targetQty = (existing?.quantity || 0) + quantity;
      if (targetQty > maxQty) {
        throw new Error(
          `No se pueden añadir más unidades. Límite máximo: ${maxQty} (Disponible: ${variant ? variant.stock : product.stock})`
        );
      }

      if (isAuthenticated) {
        // Optimistic update
        let optimisticItems: CartItemResponse[];
        if (existing) {
          optimisticItems = cartItems.map((i) =>
            i.id === existing.id ? { ...i, quantity: targetQty } : i
          );
        } else {
          const tempItem: CartItemResponse = {
            id: Date.now(),
            product_id: product.id,
            variant_id: variant?.id || null,
            quantity: targetQty,
            product,
            variant,
          };
          optimisticItems = [...cartItems, tempItem];
        }
        setCartItems(optimisticItems);
        persistCart(optimisticItems);
        openCart();

        try {
          await addToCartApi(product.id, variant?.id || null, quantity);
          // Sync accurate data from server in background
          await fetchCartFromBackend();
        } catch (error: any) {
          setCartItems(cartItems);
          persistCart(cartItems);
          const msg =
            error?.response?.data?.detail ||
            error?.message ||
            "Error al añadir el producto al carrito";
          showToast(msg, "error");  
        }
      } else {
        const newLocalItem: CartItemResponse = {
          id: existing?.id || Date.now(),
          product_id: product.id,
          variant_id: variant?.id || null,
          quantity: targetQty,
          product,
          variant,
        };
        let updated: CartItemResponse[];
        if (existing) {
          updated = cartItems.map((item) => (item.id === existing.id ? newLocalItem : item));
        } else {
          updated = [...cartItems, newLocalItem];
        }
        setCartItems(updated);
        persistCart(updated);
        openCart();
      }
    },
    [isAuthenticated, cartItems, fetchCartFromBackend, openCart, persistCart]
  );

  // Update quantity — optimistic update, no full refetch on success
  const updateQuantity = useCallback(
    async (itemId: number, quantity: number) => {
      if (quantity < 1) return;

      const item = cartItems.find((i) => i.id === itemId);
      if (!item) return;

      const maxQty = Math.min(
        item.product.max_units_per_order || 10,
        (item.variant ? item.variant.stock : item.product.stock) || 0
      );

      if (quantity > maxQty) {
        throw new Error(`Stock insuficiente. Cantidad máxima permitida: ${maxQty}`);
      }

      // Optimistic update — instant feedback
      const prevItems = cartItems;
      const updated = cartItems.map((i) => (i.id === itemId ? { ...i, quantity } : i));
      setCartItems(updated);
      persistCart(updated);

      if (isAuthenticated) {
        try {
          await updateCartItemApi(itemId, quantity);
          // No fetchCartFromBackend — optimistic is accurate enough
        } catch (error: any) {
          setCartItems(prevItems);
          persistCart(prevItems);
          const msg =
            error?.response?.data?.detail ||
            error?.message ||
            "Error al actualizar la cantidad";
          throw new Error(msg);
        }
      }
    },
    [isAuthenticated, cartItems, persistCart]
  );

  // Remove item — optimistic delete with toast
  const removeItem = useCallback(
    async (itemId: number) => {
      const item = cartItems.find((i) => i.id === itemId);
      const productName = item?.product?.name || "Producto";

      // Optimistic delete — instant feedback
      const prevItems = cartItems;
      const updated = cartItems.filter((i) => i.id !== itemId);
      setCartItems(updated);
      persistCart(updated);

      // Show toast immediately
      showToast(`"${productName}" eliminado del carrito`, "success");

      if (isAuthenticated) {
        try {
          let realItemId = itemId;
          if (itemId > 9_999_999_999) {
            const freshData = await import("@/libs/api/cartApi").then((m) => m.getCart());
            const freshItem = freshData.items.find(
              (i) =>
                i.product_id === item?.product_id &&
                i.variant_id === item?.variant_id
            );
            if (freshItem) {
              realItemId = freshItem.id;
              const freshUpdated = freshData.items.filter((i) => i.id !== realItemId);
              setCartItems(freshUpdated);
              persistCart(freshUpdated);
            } else {
              return;
            }
          }
          await deleteCartItemApi(realItemId);
        } catch (error: any) {
          // Revert on error
          setCartItems(prevItems);
          persistCart(prevItems);
          showToast(error?.message || "No se pudo eliminar el producto. Intenta de nuevo.", "error");
          console.warn("No se pudo eliminar el producto del carrito:", error?.message || error);
        }
      }
    },
    [isAuthenticated, cartItems, persistCart, showToast]
  );

  // Clear cart
  const clearCart = useCallback(async () => {
    if (isAuthenticated) {
      setIsLoading(true);
      try {
        await clearCartApi();
        setCartItems([]);
        localStorage.removeItem("diajo_cart");
      } catch (error: any) {
        console.warn("No se pudo vaciar el carrito en el servidor:", error?.message || error);
      } finally {
        setIsLoading(false);
      }
    } else {
      setCartItems([]);
      localStorage.removeItem("diajo_cart");
    }
  }, [isAuthenticated]);

  const cartCount = isMounted ? cartItems.reduce((acc, item) => acc + item.quantity, 0) : 0;

  const cartTotal = isMounted
    ? cartItems.reduce((acc, item) => {
      const price =
        item.variant?.price !== null && item.variant?.price !== undefined
          ? Number(item.variant.price)
          : Number(item.product.price || 0);
      return acc + price * item.quantity;
    }, 0)
    : 0;

  const value: CartContextType = {
    cartItems: isMounted ? cartItems : [],
    isLoading,
    isCartOpen,
    openCart,
    closeCart,
    addToCart,
    updateQuantity,
    removeItem,
    clearCart,
    cartCount,
    cartTotal,
    refreshCart: fetchCartFromBackend,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};
