import React from "react";
import { notFound } from "next/navigation";
import { getProductById } from "@/libs/api/productApi";
import { getRelatedProducts } from "@/services/recommendation.service";
import Breadcrumbs from "@/components/Breadcrumbs";
import RelatedProducts from "@/components/RelatedProducts";
import ProductDetail from "./ProductDetail";
import TrackProductView from "./TrackProductView";
import styles from "./product-page.module.css";

export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
}: {
  params: { id: string };
}) {
  const { id } = await params;
  const idIsValid = /^\d+$/.test(id);

  if (!idIsValid) {
    notFound();
  }

  try {
    const product = await getProductById("server", parseInt(id));
    let relatedProducts: Awaited<ReturnType<typeof getRelatedProducts>> | null = null;
    try {
      relatedProducts = await getRelatedProducts("server", parseInt(id));
    } catch (relatedError: any) {
      console.warn("No se pudieron cargar productos relacionados:", relatedError?.message || relatedError);
    }

    const breadcrumbItems = [
      { label: "Productos", href: "/productos" },
      {
        label: product.category.name,
        href: `/productos?category=${product.category.id}`,
      },
      { label: product.name, href: `/productos/${id}`, current: true },
    ];

    return (
      <div className={styles.container}>
        <section className={styles.breadcrumbSection}>
          <Breadcrumbs items={breadcrumbItems} />
        </section>

        <ProductDetail product={product} />
        <TrackProductView id={parseInt(id)} />
        

        {relatedProducts && relatedProducts.productos?.length > 0 && (
          <RelatedProducts
            products={relatedProducts.productos}
            currentProductId={parseInt(id)}
          />
        )}
      </div>
    );
  } catch (error: any) {
    if (error?.status >= 500 || error?.isNetworkError || error?.isServiceUnavailable) {
      console.warn("ProductPage: servicio no disponible al obtener producto", error?.message || error);
      return (
        <div className={styles.container} style={{ padding: "4rem 1.5rem", textAlign: "center" }}>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 700, color: "#111827", marginBottom: "0.75rem" }}>
            No pudimos cargar el producto en este momento
          </h1>
          <p style={{ color: "#6b7280", marginBottom: "1.5rem" }}>
            {error?.message || "El servicio no está disponible temporalmente. Por favor, intenta nuevamente en unos momentos."}
          </p>
          <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center" }}>
            <a
              href={`/productos/${id}`}
              style={{
                padding: "0.625rem 1.25rem",
                backgroundColor: "#01b051",
                color: "#fff",
                borderRadius: "8px",
                fontWeight: 600,
              }}
            >
              Reintentar
            </a>
            <a
              href="/productos"
              style={{
                padding: "0.625rem 1.25rem",
                border: "1px solid #d1d5db",
                color: "#374151",
                borderRadius: "8px",
                fontWeight: 600,
              }}
            >
              Volver al catálogo
            </a>
          </div>
        </div>
      );
    }
    console.warn("ProductPage: producto no encontrado", id);
    notFound();
  }
}
