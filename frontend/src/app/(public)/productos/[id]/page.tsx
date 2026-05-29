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
    const relatedProducts = await getRelatedProducts(
      "server",
      parseInt(id)
    );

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
        

        {relatedProducts?.productos?.length > 0 && (
          <RelatedProducts
            products={relatedProducts.productos}
            currentProductId={parseInt(id)}
          />
        )}
      </div>
    );
  } catch (error) {
    console.error("Error fetching product", error);
    notFound();
  }
}
