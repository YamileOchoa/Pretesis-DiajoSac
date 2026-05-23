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

interface ProductDetailProps {
  product: Product;
}

const ProductDetail: React.FC<ProductDetailProps> = ({ product }) => {
  const { isAuthenticated } = useAuth();
  const [isZoomActive, setIsZoomActive] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [quantity, setQuantity] = useState(1);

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

  return (
    <>
      <div className={styles.productLayout}>
        <div className={styles.imageSection}>
          <div className={styles.imageContainer}>
            <Image
              src={image_url || "/placeholder.svg"}
              alt={name}
              width={600}
              height={600}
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
          {isAuthenticated && price != null ? (
            <div className={styles.priceBox}>
              <div className={styles.priceHeader}>
                <span className={styles.priceValue}>
                  S/ {unitPrice.toFixed(2)}
                </span>
                {stock > 0 && (
                  <span className={styles.stockBadge}>
                    En stock
                  </span>
                )}
              </div>
              <p className={styles.priceNote}>
                Precio sin IGV · Recojo gratuito en tienda
              </p>

              <div className={styles.quantitySection}>
                <span className={styles.quantityLabel}>CANT.</span>
                <div className={styles.quantityControls}>
                  <button
                    className={styles.quantityBtn}
                    onClick={() => handleQuantityChange(-1)}
                    disabled={quantity <= 1}
                    aria-label="Reducir cantidad"
                  >
                    <Minus size={16} />
                  </button>
                  <span className={styles.quantityInput}>{quantity}</span>
                  <button
                    className={styles.quantityBtn}
                    onClick={() => handleQuantityChange(1)}
                    disabled={quantity >= maxQty}
                    aria-label="Aumentar cantidad"
                  >
                    <Plus size={16} />
                  </button>
                </div>
                <div className={styles.totalRow}>
                  <span className={styles.totalLabel}>Total</span>
                  <span className={styles.totalValue}>
                    S/ {totalPrice.toFixed(2)}
                  </span>
                </div>
              </div>

              <button className={styles.addToCartBtn}>
                <ShoppingCart size={20} />
                Añadir al carrito
              </button>
            </div>
          ) : !isAuthenticated ? (
            <div className={styles.loginPrompt}>
              <LogIn size={20} />
              <div>
                <p className={styles.loginPromptTitle}>
                  Inicia sesión para ver precios
                </p>
                <p className={styles.loginPromptText}>
                  Accede a precios, stock y compra directa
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
                <Download size={20} />
                Ver ficha técnica
              </a>
            )}
            <a href="/contacto" className={styles.contactButton}>
              <Phone size={20} />
              Hacer consulta
            </a>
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

