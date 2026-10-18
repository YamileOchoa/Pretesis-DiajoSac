"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import type { Product } from "@/types/Product";
import {
  createQuoteRequest,
  type QuoteRequestIn,
  type QuoteCreatedOut,
} from "@/libs/api/quoteApi";

export interface QuoteCartItem {
  product_id: number;
  quantity: number;
  product: Product;
}

export interface QuoteContactData {
  sender_first_name: string;
  sender_last_name: string;
  sender_email: string;
  sender_phone: string;
  sender_company: string;
  message?: string;
}

interface QuoteCartContextType {
  items: QuoteCartItem[];
  isQuoteCartOpen: boolean;
  quoteCount: number;
  openQuoteCart: () => void;
  closeQuoteCart: () => void;
  addToQuote: (product: Product, quantity?: number) => void;
  updateQuoteQuantity: (productId: number, quantity: number) => void;
  removeFromQuote: (productId: number) => void;
  clearQuoteCart: () => void;
  submitQuote: (contactData: QuoteContactData) => Promise<QuoteCreatedOut>;
}

const STORAGE_KEY = "diajo_quote_cart";
const MAX_DISTINCT_ITEMS = 50;
const MIN_QUANTITY = 1;
const MAX_QUANTITY = 100000;

const QuoteCartContext = createContext<QuoteCartContextType | undefined>(undefined);

export const QuoteCartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<QuoteCartItem[]>([]);
  const [isQuoteCartOpen, setIsQuoteCartOpen] = useState<boolean>(false);
  const [isMounted, setIsMounted] = useState<boolean>(false);

  const openQuoteCart = useCallback(() => setIsQuoteCartOpen(true), []);
  const closeQuoteCart = useCallback(() => setIsQuoteCartOpen(false), []);

  // Helper to persist to localStorage
  const persistQuoteCart = useCallback((newItems: QuoteCartItem[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newItems));
    } catch (e) {
      console.error("Error saving quote cart to localStorage:", e);
    }
  }, []);

  // Read persisted quote cart on mount to prevent SSR hydration mismatch
  useEffect(() => {
    const cached = localStorage.getItem(STORAGE_KEY);
    if (cached) {
      try {
        setItems(JSON.parse(cached));
      } catch (e) {
        console.error("Error parsing cached quote cart:", e);
      }
    }
    setIsMounted(true);
  }, []);

  // Add item to quote cart
  const addToQuote = useCallback(
    (product: Product, quantity: number = 1) => {
      if (quantity < MIN_QUANTITY) {
        throw new Error(`La cantidad mínima es ${MIN_QUANTITY}`);
      }

      const existingIndex = items.findIndex((i) => i.product_id === product.id);

      if (existingIndex === -1 && items.length >= MAX_DISTINCT_ITEMS) {
        throw new Error(`No puedes agregar más de ${MAX_DISTINCT_ITEMS} productos distintos a la cotización.`);
      }

      let updatedItems: QuoteCartItem[];

      if (existingIndex !== -1) {
        const targetQty = items[existingIndex].quantity + quantity;
        if (targetQty > MAX_QUANTITY) {
          throw new Error(`La cantidad máxima permitida por producto es ${MAX_QUANTITY.toLocaleString()}`);
        }
        updatedItems = items.map((item, idx) =>
          idx === existingIndex ? { ...item, quantity: targetQty, product } : item
        );
      } else {
        if (quantity > MAX_QUANTITY) {
          throw new Error(`La cantidad máxima permitida por producto es ${MAX_QUANTITY.toLocaleString()}`);
        }
        updatedItems = [...items, { product_id: product.id, quantity, product }];
      }

      setItems(updatedItems);
      persistQuoteCart(updatedItems);
      openQuoteCart();
    },
    [items, openQuoteCart, persistQuoteCart]
  );

  // Update item quantity
  const updateQuoteQuantity = useCallback(
    (productId: number, quantity: number) => {
      if (quantity < MIN_QUANTITY) {
        return;
      }
      if (quantity > MAX_QUANTITY) {
        throw new Error(`La cantidad máxima permitida por producto es ${MAX_QUANTITY.toLocaleString()}`);
      }

      const updated = items.map((i) =>
        i.product_id === productId ? { ...i, quantity } : i
      );
      setItems(updated);
      persistQuoteCart(updated);
    },
    [items, persistQuoteCart]
  );

  // Remove item
  const removeFromQuote = useCallback(
    (productId: number) => {
      const updated = items.filter((i) => i.product_id !== productId);
      setItems(updated);
      persistQuoteCart(updated);
    },
    [items, persistQuoteCart]
  );

  // Clear quote cart
  const clearQuoteCart = useCallback(() => {
    setItems([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.error("Error removing quote cart from localStorage:", e);
    }
  }, []);

  // Submit quote to backend
  const submitQuote = useCallback(
    async (contactData: QuoteContactData): Promise<QuoteCreatedOut> => {
      const payload: QuoteRequestIn = {
        sender_first_name: contactData.sender_first_name.trim(),
        sender_last_name: contactData.sender_last_name.trim(),
        sender_email: contactData.sender_email.trim(),
        sender_phone: contactData.sender_phone.trim(),
        sender_company: contactData.sender_company.trim(),
        message: contactData.message?.trim() || "",
        items: items.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
        })),
      };

      const result = await createQuoteRequest(payload);
      clearQuoteCart();
      return result;
    },
    [items, clearQuoteCart]
  );

  const quoteCount = isMounted
    ? items.reduce((acc, item) => acc + item.quantity, 0)
    : 0;

  const value: QuoteCartContextType = {
    items: isMounted ? items : [],
    isQuoteCartOpen,
    quoteCount,
    openQuoteCart,
    closeQuoteCart,
    addToQuote,
    updateQuoteQuantity,
    removeFromQuote,
    clearQuoteCart,
    submitQuote,
  };

  return (
    <QuoteCartContext.Provider value={value}>
      {children}
    </QuoteCartContext.Provider>
  );
};

export const useQuoteCart = (): QuoteCartContextType => {
  const context = useContext(QuoteCartContext);
  if (context === undefined) {
    throw new Error("useQuoteCart must be used within a QuoteCartProvider");
  }
  return context;
};
