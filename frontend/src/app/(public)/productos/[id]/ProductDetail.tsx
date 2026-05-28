"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Maximize2,
  CheckCircle2,
  Download,
  Phone,
  X,
  Minus,
  Plus,
  ShoppingCart,
  LogIn,
} from "lucide-react";
import styles from "./product-detail.module.css";
import type { Product } from "@/types/Product";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";

interface ProductDetailProps {
  product: Product;
}

const ProductDetail: React.FC<ProductDetailProps> = ({ product }) => {
  const { isAuthenticated } = useAuth();
  const { addToCart, isLoading } = useCart();
  const [isZoomActive, setIsZoomActive] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  const {
    name,
    description,
    technical_sheet_name,
    image_url,
    characteristics,
    brand,
    price,
    stock,
    max_units_per_order,
  } = product;

  const maxQty = Math.min(max_units_per_order || 10, stock || 10);

  const handleZoomIn = () => setZoomLevel((prev) => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoomLevel((prev) => Math.max(prev - 0.25, 1));

  const handleQuantityChange = (delta: number) => {
    setQuantity((prev) => Math.max(1, Math.min(maxQty, prev + delta)));
  };

  const unitPrice = price != null ? Number(price) : 0;
  const totalPrice = unitPrice * quantity;

  const handleAddToCart = async () => {
    setAdding(true);
    try {
      await addToCart(product, null, quantity);
    } catch (err: any) {
      alert(err.message || "Error al agregar el producto al carrito");
    } finally {
      setAdding(false);
    }
  };

  return (
    <>
      <div className={styles.productLayout}>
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

        <div className={styles.infoSection}>
          <div className={styles.brandBadge}>Marca: {brand.name}</div>
          <h1 className={styles.productTitle}>{name}</h1>
          <div className={styles.productDescription}>
            <p>{description}</p>
          </div>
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

          {/* === AUTH-CONDITIONAL: Price & Cart Section === */}
          <div className={styles.actionCard}>
            {isAuthenticated && price != null ? (
              <>
                <div className={styles.priceHeader}>
                  <span className={styles.priceValue}>
                    S/ {unitPrice.toFixed(2)}
                  </span>
                  <p className={styles.priceNote}>
                    Precio sin IGV · Recojo gratuito en tienda
                  </p>
                  {stock === 0 && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-600 border border-red-200 w-max mt-2">
                      Agotado
                    </span>
                  )}
                </div>

                <div className={styles.quantityRow}>
                  <div className={styles.quantityGroup}>
                    <span className={styles.quantityLabel}>CANT.</span>
                    <div className={styles.quantityControls}>
                      <button
                        className={styles.quantityBtn}
                        onClick={() => handleQuantityChange(-1)}
                        disabled={quantity <= 1 || stock === 0}
                        aria-label="Reducir cantidad"
                      >
                        <Minus size={14} strokeWidth={3} />
                      </button>
                      <span className={styles.quantityInput}>{quantity}</span>
                      <button
                        className={styles.quantityBtn}
                        onClick={() => handleQuantityChange(1)}
                        disabled={quantity >= maxQty || stock === 0}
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
                  className={`${styles.addToCartBtn} ${(stock === 0 || adding || isLoading) ? "opacity-50 cursor-not-allowed" : ""}`}
                  disabled={stock === 0 || adding || isLoading}
                  onClick={handleAddToCart}
                >
                  <ShoppingCart size={20} />
                  {stock === 0 ? "Agotado" : adding ? "Añadiendo..." : "Añadir al carrito"}
                </button>
              </>
            ) : !isAuthenticated ? (
              <div className={styles.loginPrompt}>
                <div className={styles.loginIconWrapper}>
                  <LogIn size={24} />
                </div>
                <div>
                  <p className={styles.loginPromptTitle}>
                    Inicia sesión para ver precios y comprar
                  </p>
                  <p className={styles.loginPromptText}>
                    Puedes consultar o iniciar sesión para adquirir este producto
                  </p>
                </div>
                <Link href="/login" className={styles.loginPromptBtn}>
                  Iniciar sesión
                </Link>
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

