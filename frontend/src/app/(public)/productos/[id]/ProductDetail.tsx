"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Maximize2, CheckCircle2, Download, Phone, X, Minus, Plus, ShoppingCart, ClipboardList } from "lucide-react";
import styles from "./product-detail.module.css";
import type { Product, ProductVariant } from "@/types/Product";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useQuoteCart } from "@/context/QuoteCartContext";
import { useToast } from "@/context/ToastContext";
import toast from "react-hot-toast";

interface ProductDetailProps {
  product: Product;
}
const ProductDetail: React.FC<ProductDetailProps> = ({ product }) => {
  const { isAuthenticated } = useAuth();
  const { addToCart, isLoading } = useCart();
  const { addToQuote } = useQuoteCart();
  const { showToast } = useToast();
  const [isZoomActive, setIsZoomActive] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [quantity, setQuantity] = useState(1);
  const [quoteQuantity, setQuoteQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [showFeatures, setShowFeatures] = useState(false);

  const { name, description, technical_sheet_name, image_url, characteristics, brand, price, stock, max_units_per_order, } = product;

  // Deduplicate variants by combination unique size + color (keep first occurrence)
  const deduplicatedVariants: ProductVariant[] = [];
  const seenCombinations = new Set<string>();
  if (product.variants) {
    for (const v of product.variants) {
      const key = `${v.size || ""}-${v.color || ""}`;
      if (!seenCombinations.has(key)) {
        seenCombinations.add(key);
        deduplicatedVariants.push(v);
      }
    }
  }

  // Get active variants with stock > 0
  const activeVariants = deduplicatedVariants.filter((v) => v.is_active && v.stock > 0);

  const isProductOutOfStock = product.has_variants
    ? activeVariants.length === 0
    : (stock === 0);

  // Check what attributes exist in the active variants
  const hasSizes = activeVariants.some(
    (v) => v.size !== null && v.size !== undefined && v.size !== ""
  );
  const hasColors = activeVariants.some(
    (v) => v.color !== null && v.color !== undefined && v.color !== ""
  );

  // Find selected variant matching size and color selection based on available attributes
  const selectedVariant = product.has_variants
    ? activeVariants.find((v) => {
      if (hasSizes && hasColors) {
        return v.size === selectedSize && v.color === selectedColor;
      } else if (hasSizes) {
        return v.size === selectedSize;
      } else if (hasColors) {
        return v.color === selectedColor;
      }
      return false;
    })
    : null;

  // Extract unique sizes from active variants
  const availableSizes = Array.from(
    new Set(
      activeVariants
        .map((v) => v.size)
        .filter((size): size is string => size !== null && size !== undefined && size !== "")
    )
  );

  // Extract unique colors:
  // - If the product has both sizes and colors: colors of variants matching the selected size.
  // - If the product only has colors: all unique colors of active variants.
  const availableColors = hasSizes && hasColors
    ? (selectedSize
      ? Array.from(
        new Set(
          activeVariants
            .filter((v) => v.size === selectedSize)
            .map((v) => v.color)
            .filter((color): color is string => color !== null && color !== undefined && color !== "")
        )
      )
      : [])
    : (hasColors
      ? Array.from(
        new Set(
          activeVariants
            .map((v) => v.color)
            .filter((color): color is string => color !== null && color !== undefined && color !== "")
        )
      )
      : []);

  // Selection is complete if:
  // - Product doesn't have variants
  // - OR it has both and both are selected
  // - OR it has only sizes and size is selected
  // - OR it has only colors and color is selected
  const isVariantSelectionComplete = !product.has_variants || (
    hasSizes && hasColors ? (selectedSize !== null && selectedColor !== null) :
      hasSizes ? (selectedSize !== null) :
        hasColors ? (selectedColor !== null) :
          false
  );

  const currentMaxStock = product.has_variants
    ? (selectedVariant ? selectedVariant.stock : 0)
    : (stock || 0);

  const maxQty = Math.max(1, Math.min(max_units_per_order || 10, currentMaxStock || 10));

  // Reset or adjust quantity if selectedVariant stock changes
  React.useEffect(() => {
    if (product.has_variants && selectedVariant) {
      const variantMax = Math.max(1, Math.min(max_units_per_order || 10, selectedVariant.stock));
      setQuantity((prev) => Math.min(prev, variantMax));
    }
  }, [selectedVariant, product.has_variants, max_units_per_order]);

  const handleZoomIn = () => setZoomLevel((prev) => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoomLevel((prev) => Math.max(prev - 0.25, 1));

  const handleQuantityChange = (delta: number) => {
    setQuantity((prev) => Math.max(1, Math.min(maxQty, prev + delta)));
  };

  const unitPrice = (product.has_variants && selectedVariant)
    ? (selectedVariant.price != null ? Number(selectedVariant.price) : (price != null ? Number(price) : 0))
    : (price != null ? Number(price) : 0);

  const totalPrice = unitPrice * quantity;

  let buttonText = "Añadir al carrito";
  let isButtonDisabled = false;

  if (isProductOutOfStock) {
    buttonText = "Agotado";
    isButtonDisabled = true;
  } else if (product.has_variants) {
    if (!isVariantSelectionComplete) {
      buttonText = "Selecciona una opción";
      isButtonDisabled = true;
    } else {
      buttonText = adding ? "Añadiendo..." : "Añadir al carrito";
      isButtonDisabled = adding || isLoading;
    }
  } else {
    buttonText = adding ? "Añadiendo..." : "Añadir al carrito";
    isButtonDisabled = adding || isLoading;
  }

  const handleAddToCart = async () => {
    setAdding(true);
    try {
      await addToCart(product, selectedVariant || null, quantity);
    } finally {
      setAdding(false);
    }
  };

  const handleQuoteQuantityChange = (delta: number) => {
    setQuoteQuantity((prev) => Math.max(1, Math.min(100000, prev + delta)));
  };

  const handleAddToQuote = () => {
    try {
      addToQuote(product, quoteQuantity);
      showToast(`"${product.name}" añadido a la cotización`, "success");
    } catch (err: any) {
      showToast(err.message || "Error al agregar a la cotización", "error");
    }
  };


  return (
    <>
      <div className={styles.productLayout}>
        <div className={styles.leftColumn}>
          <div className={styles.imageSection}>
            <div className={styles.imageContainer}>
              <Image
                src={image_url || "/placeholder.svg"}
                alt={name}
                fill
                sizes="100vw"
                style={{ objectFit: "contain" }}
                priority
                className={styles.productImage}
              />
              <button
                className={styles.zoomButton}
                onClick={() => setIsZoomActive(true)}
                aria-label="Ampliar imagen"
              >
                <Maximize2 size={20} />
              </button>
            </div>
          </div>
        </div>

        <div className={styles.rightColumn}>
          <div className={styles.mainInfo}>
            <div className={styles.brandBadge}>Marca: {brand.name}</div>
            <h1 className={styles.productTitle}>{name}</h1>
            <div className={styles.productDescription}>
              <p>{description}</p>
            </div>

            {/* If NOT authenticated, show features here (under description, before login prompt) */}
            {!isAuthenticated && (
              <div className={styles.featuresSection}>
                <h2 className={styles.sectionTitle}>Características principales</h2>
                <ul className={styles.featuresList}>
                  {Array.isArray(characteristics) &&
                    characteristics.map((feature, index) => (
                      <li key={index} className={styles.featureItem}>
                        <CheckCircle2 className={styles.checkIcon} size={20} />
                        {feature}
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </div>
          {/* Selection of variants (sizes and colors) */}
          {product.has_variants && (hasSizes || hasColors) && (
            <div className={styles.variantsContainer}>
              {hasSizes && (
                <div className={styles.variantSection}>
                  <span className={styles.variantTitle}>Talla</span>
                  <div className={styles.variantOptions}>
                    {availableSizes.map((size) => (
                      <button
                        key={size}
                        type="button"
                        className={`${styles.variantBtn} ${selectedSize === size ? styles.variantBtnSelected : ""}`}
                        onClick={() => {
                          setSelectedSize(size);
                          setSelectedColor(null);
                        }}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {hasColors && (
                <div className={styles.variantSection}>
                  <span className={styles.variantTitle}>Color</span>
                  {(!hasSizes || selectedSize) ? (
                    <div className={styles.variantOptions}>
                      {availableColors.map((color) => (
                        <button
                          key={color}
                          type="button"
                          className={`${styles.variantBtn} ${selectedColor === color ? styles.variantBtnSelected : ""
                            }`}
                          onClick={() => setSelectedColor(color)}
                        >
                          {color}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className={styles.variantPlaceholder}>
                      Selecciona una talla para ver los colores disponibles
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* === Price, Variants & Cart Section === */}
          <div className={styles.actionCard}>
            {/* Price Header (Visible if authenticated and price exists) */}
            {isAuthenticated && price != null && (
              <div className={styles.priceHeader}>
                <span className={styles.priceValue}>
                  S/ {unitPrice.toFixed(2)}
                </span>
                <p className={styles.priceNote}>
                  Precio con IGV · Recojo gratuito en tienda
                </p>
                {isProductOutOfStock && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-600 border border-red-200 w-max mt-2">
                    Agotado
                  </span>
                )}
              </div>
            )}

            {/* Quantity, Cart and Actions */}
            {isAuthenticated && price != null ? (
              <>
                <div className={styles.quantityRow}>
                  <div className={styles.quantityGroup}>
                    <span className={styles.quantityLabel}>CANT.</span>
                    <div className={styles.quantityControls}>
                      <button
                        className={styles.quantityBtn}
                        onClick={() => handleQuantityChange(-1)}
                        disabled={quantity <= 1 || isProductOutOfStock || (product.has_variants && !selectedVariant)}
                        aria-label="Reducir cantidad"
                      >
                        <Minus size={14} strokeWidth={3} />
                      </button>
                      <span className={styles.quantityInput}>{quantity}</span>
                      <button
                        className={styles.quantityBtn}
                        onClick={() => handleQuantityChange(1)}
                        disabled={quantity >= maxQty || isProductOutOfStock || (product.has_variants && !selectedVariant)}
                        aria-label="Aumentar cantidad"
                      >
                        <Plus size={14} strokeWidth={3} />
                      </button>
                    </div>
                  </div>

                  <div className={styles.totalGroup}>
                    <span className={styles.totalLabel}>Total</span>
                    <span className={styles.totalValue}>
                      S/ {totalPrice.toFixed(2)}
                    </span>
                  </div>
                </div>

                <button
                  className={`${styles.addToCartBtn} ${isButtonDisabled ? "opacity-50 cursor-not-allowed" : ""}`}
                  disabled={isButtonDisabled}
                  onClick={handleAddToCart}
                >
                  <ShoppingCart size={20} />
                  {buttonText}
                </button>
              </>
            ) : !isAuthenticated ? (
              <div className={styles.quoteActionSection}>
                <div className={styles.quoteHeader}>
                  <p className={styles.quoteTitle}>Cotización</p>
                </div>

                <div className={styles.quoteQtyRow}>
                  <div className={styles.quantityGroup}>
                    <span className={styles.quantityLabel}>CANT.</span>
                    <div className={styles.quantityControls}>
                      <button
                        type="button"
                        className={styles.quantityBtn}
                        onClick={() => handleQuoteQuantityChange(-1)}
                        disabled={quoteQuantity <= 1}
                        aria-label="Reducir cantidad"
                      >
                        <Minus size={14} strokeWidth={3} />
                      </button>
                      <span className={styles.quantityInput}>{quoteQuantity}</span>
                      <button
                        type="button"
                        className={styles.quantityBtn}
                        onClick={() => handleQuoteQuantityChange(1)}
                        disabled={quoteQuantity >= 100000}
                        aria-label="Aumentar cantidad"
                      >
                        <Plus size={14} strokeWidth={3} />
                      </button>
                    </div>
                  </div>
                  <span className="text-xs text-gray-500 font-medium">
                    {quoteQuantity === 1 ? "1 unidad" : `${quoteQuantity.toLocaleString()} unidades`}
                  </span>
                </div>

                <button
                  type="button"
                  className={styles.quoteBtn}
                  onClick={handleAddToQuote}
                >
                  <ClipboardList size={20} />
                  <span>Agregar a cotización</span>
                </button>

                <p className={styles.retailLoginLink}>
                  ¿Deseas comprar como cliente minorista?{" "}
                  <Link href="/login">Inicia sesión aquí</Link>
                </p>
              </div>
            ) : null}

            <div className={styles.actionsSection}>
              {technical_sheet_name !== "NA" && (
                <a
                  href={`https://diajosac.com/fichas_tecnicas/${technical_sheet_name}`}
                  className={styles.technicalButton}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Download size={18} />
                  Ver ficha técnica
                </a>
              )}
              <a href="/contacto" className={styles.contactButton}>
                <Phone size={18} />
                Hacer consulta
              </a>
            </div>
          </div>
        </div>

        {/* Descripción y características — solo autenticados, debajo de imagen */}
        {isAuthenticated && (
          <>
            <div className={styles.featuresAccordion}>
              <button
                className={styles.featuresToggle}
                onClick={() => setShowFeatures(!showFeatures)}
              >
                <span className={styles.sectionTitle}>Características principales</span>
                <span className={styles.toggleIcon}>{showFeatures ? "−" : "+"}</span>
              </button>
              {showFeatures && (
                <ul className={styles.featuresList}>
                  {Array.isArray(characteristics) &&
                    characteristics.map((feature, index) => (
                      <li key={index} className={styles.featureItem}>
                        <CheckCircle2 className={styles.checkIcon} size={20} />
                        {feature}
                      </li>
                    ))}
                </ul>
              )}
            </div>
          </>
        )}
      </div>

      {isZoomActive && (
        <div
          className={`${styles.zoomModal} ${styles.active}`}
          onClick={() => setIsZoomActive(false)}
        >
          <div
            className={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>{name}</h3>
              <button
                className={styles.closeButton}
                onClick={() => setIsZoomActive(false)}
              >
                <X size={24} />
              </button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.zoomedImageContainer}>
                <Image
                  src={image_url || "/placeholder.svg"}
                  alt={name}
                  width={800}
                  height={800}
                  className={styles.zoomedImage}
                  style={{ transform: `scale(${zoomLevel})` }}
                />
              </div>
              <div className={styles.zoomControls}>
                <button
                  className={styles.zoomControlButton}
                  onClick={handleZoomOut}
                  disabled={zoomLevel <= 1}
                >
                  <Minus size={20} />
                </button>
                <span className={styles.zoomLevel}>
                  {Math.round(zoomLevel * 100)}%
                </span>
                <button
                  className={styles.zoomControlButton}
                  onClick={handleZoomIn}
                  disabled={zoomLevel >= 3}
                >
                  <Plus size={20} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ProductDetail;

