import React from "react";
import { getBrands } from "@/libs/api/brandApi";
import { getCategories } from "@/libs/api/categoryApi";
import { getProducts } from "@/libs/api/productApi";
import Breadcrumbs from "@/components/Breadcrumbs";
import ProductCard from "@/components/ProductCard";
import ActiveFilters from "@/components/ActiveFilters";
import FilterBar from "@/components/FilterBar";
import Pagination from "@/components/pagination/Pagination";
import { SearchX } from "lucide-react";
import styles from "./productos.module.css";

export const dynamic = "force-dynamic";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined };
}) {
  const params = await searchParams;
  const currentPage = parseInt((params.page as string) || "1");
  const pageSize = 24;

  const breadcrumbItems = [
    { label: "Productos", href: "/productos", current: true },
  ];

  const allCategories = await getCategories("server");
  const allBrands = await getBrands("server");

  const categoryParam = params.category as string;
  const brandParam = params.brand as string;
  const searchParam = (params.name as string) || "";

  const selectedCategories = categoryParam
    ? categoryParam.split(",").map((id) => parseInt(id))
    : [];

  const selectedBrands = brandParam
    ? brandParam.split(",").map((id) => parseInt(id))
    : [];

  const {
    items: products,
    total,
    pages: totalPages,
  } = await getProducts(
    "server",
    currentPage,
    pageSize,
    selectedBrands,
    selectedCategories,
    searchParam
  );

  const activeFilters = [
    ...selectedCategories.map((id) => {
      const category = allCategories.find((c) => c.id === id);
      return category
        ? { id, name: category.name, type: "category" as const }
        : null;
    }),
    ...selectedBrands.map((id) => {
      const brand = allBrands.find((b) => b.id === id);
      return brand ? { id, name: brand.name, type: "brand" as const } : null;
    }),
  ].filter((filter): filter is { id: number; name: string; type: "category" | "brand" } => filter !== null);

  // Reconstruct base URL without page for pagination
  const urlParams = new URLSearchParams();
  if (categoryParam) urlParams.set("category", categoryParam);
  if (brandParam) urlParams.set("brand", brandParam);
  if (searchParam) urlParams.set("name", searchParam);
  const paginationBaseUrl = `/productos${urlParams.toString() ? `?${urlParams.toString()}` : ""}`;

  return (
    <div className={styles.pageWrapper}>
      <section className={styles.breadcrumbSection}>
        <Breadcrumbs items={breadcrumbItems} />
      </section>

      <div className={styles.container}>
        <div className={styles.pageTitleContainer}>
          <h1 className={styles.pageTitle}>Productos</h1>
        </div>

        <div className={styles.productSearchContainer}>
          <form className={styles.searchWrapper} action="/productos" method="get">
            <input
              type="text"
              name="name"
              defaultValue={searchParam}
              placeholder="Buscar productos..."
            />
            <button type="submit">Buscar</button>
          </form>
        </div>

        <div className={styles.productsLayout}>
          <div className={styles.productsContainer}>
            <aside className={styles.sidebarFilters}>
              <FilterBar
                categories={allCategories}
                brands={allBrands}
                selectedCategories={selectedCategories}
                selectedBrands={selectedBrands}
              />
            </aside>

            <main className={styles.productsMain}>
              <section className={styles.activeFiltersSection}>
                <ActiveFilters filters={activeFilters} baseUrl="/productos" />
              </section>

              <header className={styles.productsHeader}>
                <div className={styles.productsCount}>
                  <p>
                    Mostrando <strong>{products.length}</strong> de{" "}
                    <strong>{total}</strong> productos
                  </p>
                </div>
              </header>

              <section className={styles.productsListing}>
                {products.length > 0 ? (
                  <>
                    <div className={styles.productsGrid}>
                      {products.map((product) => (
                        <div key={product.id} className={styles.productItem}>
                          <ProductCard product={product} />
                        </div>
                      ))}
                    </div>
                    <div className={styles.paginationNav}>
                      <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        baseUrl={paginationBaseUrl}
                      />
                    </div>
                  </>
                ) : (
                  <div className={styles.noResultsContainer}>
                    <div className={styles.noResultsIcon}>
                      <SearchX size={48} />
                    </div>
                    <h3 className={styles.noResultsTitle}>
                      No se encontraron productos
                    </h3>
                    <p className={styles.noResultsMessage}>
                      Intenta con otros filtros o explora todas nuestras
                      categorías.
                    </p>
                    <a href="/productos" className={styles.noResultsButton}>
                      Ver todos los productos
                    </a>
                  </div>
                )}
              </section>
            </main>
          </div>
        </div>
      </div>
    </div>
  );
}
