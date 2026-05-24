"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Check, SlidersHorizontal, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import styles from "./filterbar.module.css";

export interface FilterOption {
  id: number;
  name: string;
}

export interface FilterBarProps {
  categories: FilterOption[];
  brands: FilterOption[];
  selectedCategories: number[];
  selectedBrands: number[];
  minPrice?: string;
  maxPrice?: string;
  className?: string;
}

const FilterBar: React.FC<FilterBarProps> = ({
  categories,
  brands,
  selectedCategories = [],
  selectedBrands = [],
  minPrice = "",
  maxPrice = "",
  className = "",
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const { isAuthenticated } = useAuth();

  const [localSelectedCategories, setLocalSelectedCategories] = useState<number[]>(selectedCategories);
  const [localSelectedBrands, setLocalSelectedBrands] = useState<number[]>(selectedBrands);
  const [localMinPrice, setLocalMinPrice] = useState<string>(minPrice);
  const [localMaxPrice, setLocalMaxPrice] = useState<string>(maxPrice);

  useEffect(() => {
    setLocalSelectedCategories(selectedCategories);
    setLocalSelectedBrands(selectedBrands);
    setLocalMinPrice(minPrice);
    setLocalMaxPrice(maxPrice);
  }, [selectedCategories, selectedBrands, minPrice, maxPrice]);

  const totalSelectedFilters = localSelectedCategories.length + localSelectedBrands.length + (localMinPrice ? 1 : 0) + (localMaxPrice ? 1 : 0);

  const handlePriceSubmit = () => {
    const params = new URLSearchParams(searchParams.toString());
    
    if (localMinPrice) {
      params.set("min_price", localMinPrice);
    } else {
      params.delete("min_price");
    }

    if (localMaxPrice) {
      params.set("max_price", localMaxPrice);
    } else {
      params.delete("max_price");
    }

    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  };

  const updateFilters = (type: "category" | "brand", id: number, isSelected: boolean) => {
    const params = new URLSearchParams(searchParams.toString());
    
    let currentCategories = [...localSelectedCategories];
    let currentBrands = [...localSelectedBrands];

    if (type === "category") {
      if (isSelected) {
        currentCategories = currentCategories.filter(cid => cid !== id);
      } else {
        currentCategories.push(id);
      }
      setLocalSelectedCategories(currentCategories);
    } else {
      if (isSelected) {
        currentBrands = currentBrands.filter(bid => bid !== id);
      } else {
        currentBrands.push(id);
      }
      setLocalSelectedBrands(currentBrands);
    }

    // If it's desktop, update URL immediately
    if (window.innerWidth > 768) {
      if (currentCategories.length > 0) {
        params.set("category", currentCategories.join(","));
      } else {
        params.delete("category");
      }

      if (currentBrands.length > 0) {
        params.set("brand", currentBrands.join(","));
      } else {
        params.delete("brand");
      }

      params.delete("page");
      router.push(`${pathname}?${params.toString()}`);
    }
  };

  const applyFilters = () => {
    const params = new URLSearchParams(searchParams.toString());
    
    if (localSelectedCategories.length > 0) {
      params.set("category", localSelectedCategories.join(","));
    } else {
      params.delete("category");
    }

    if (localSelectedBrands.length > 0) {
      params.set("brand", localSelectedBrands.join(","));
    } else {
      params.delete("brand");
    }

    if (localMinPrice) {
      params.set("min_price", localMinPrice);
    } else {
      params.delete("min_price");
    }

    if (localMaxPrice) {
      params.set("max_price", localMaxPrice);
    } else {
      params.delete("max_price");
    }

    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
    setIsDrawerOpen(false);
  };

  const clearFilters = () => {
    setLocalSelectedCategories([]);
    setLocalSelectedBrands([]);
    setLocalMinPrice("");
    setLocalMaxPrice("");
    
    const params = new URLSearchParams(searchParams.toString());
    params.delete("category");
    params.delete("brand");
    params.delete("min_price");
    params.delete("max_price");
    params.delete("page");
    
    router.push(`${pathname}?${params.toString()}`);
    setIsDrawerOpen(false);
  };

  return (
    <div className={`${styles.filterBar} ${className}`} id="filter-bar">
      {/* Desktop Filters */}
      <div className={styles.desktopFilters}>
        <div className={styles.filterHeader}>
          <h2 className={styles.filterTitle}>Filtros</h2>
        </div>

        {/* Categories Filter */}
        {categories.length > 0 && (
          <div className={styles.filterSection}>
            <h3 className={styles.sectionTitle}>Categorías</h3>
            <div className={styles.filterOptions}>
              {categories.map((category) => {
                const isSelected = localSelectedCategories.includes(category.id);
                return (
                  <button
                    key={category.id}
                    onClick={() => updateFilters("category", category.id, isSelected)}
                    className={`${styles.filterOption} ${isSelected ? styles.selected : ""}`}
                  >
                    <div className={styles.checkbox}>
                      {isSelected && <Check className={styles.checkIcon} size={12} />}
                    </div>
                    <span className={styles.optionName}>{category.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Brands Filter */}
        {brands.length > 0 && (
          <div className={styles.filterSection}>
            <h3 className={styles.sectionTitle}>Marcas</h3>
            <div className={styles.filterOptions}>
              {brands.map((brand) => {
                const isSelected = localSelectedBrands.includes(brand.id);
                return (
                  <button
                    key={brand.id}
                    onClick={() => updateFilters("brand", brand.id, isSelected)}
                    className={`${styles.filterOption} ${isSelected ? styles.selected : ""}`}
                  >
                    <div className={styles.checkbox}>
                      {isSelected && <Check className={styles.checkIcon} size={12} />}
                    </div>
                    <span className={styles.optionName}>{brand.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Price Filter */}
        {isAuthenticated && (
          <div className={styles.filterSection}>
            <h3 className={styles.sectionTitle}>Precio (S/)</h3>
            <div className={styles.priceInputs}>
              <input
                type="number"
                placeholder="Mín"
                className={styles.priceInput}
                value={localMinPrice}
                onChange={(e) => setLocalMinPrice(e.target.value)}
                min="0"
              />
              <span className={styles.priceSeparator}>-</span>
              <input
                type="number"
                placeholder="Máx"
                className={styles.priceInput}
                value={localMaxPrice}
                onChange={(e) => setLocalMaxPrice(e.target.value)}
                min="0"
              />
            </div>
            <button onClick={handlePriceSubmit} className={styles.priceApplyButton}>
              Aplicar Precio
            </button>
          </div>
        )}
      </div>

      {/* Mobile Filter Button */}
      <button
        type="button"
        className={styles.mobileFilterButton}
        onClick={() => setIsDrawerOpen(true)}
      >
        <SlidersHorizontal size={18} />
        <span>Filtrar</span>
        {totalSelectedFilters > 0 && (
          <span className={styles.filterBadge}>{totalSelectedFilters}</span>
        )}
      </button>

      {/* Mobile Filter Drawer */}
      <div className={`${styles.mobileDrawerContainer} ${isDrawerOpen ? styles.open : ""}`}>
        <div className={styles.mobileDrawer}>
          <div className={styles.drawerHeader}>
            <h2 className={styles.drawerTitle}>Filtros</h2>
            <button
              type="button"
              className={styles.closeButton}
              onClick={() => setIsDrawerOpen(false)}
            >
              <X size={20} />
            </button>
          </div>

          <div className={styles.drawerContent}>
            {totalSelectedFilters > 0 && (
              <div className={styles.selectedFilters}>
                <span className={styles.selectedCount}>
                  {totalSelectedFilters} {totalSelectedFilters === 1 ? "filtro seleccionado" : "filtros seleccionados"}
                </span>
                <button
                  type="button"
                  className={styles.clearButton}
                  onClick={() => {
                    setLocalSelectedCategories([]);
                    setLocalSelectedBrands([]);
                    setLocalMinPrice("");
                    setLocalMaxPrice("");
                  }}
                >
                  Limpiar 
                </button>
              </div>
            )}

            {/* Mobile Categories Filter */}
            {categories.length > 0 && (
              <div className={styles.filterSection}>
                <h3 className={styles.sectionTitle}>Categorías</h3>
                <div className={styles.filterOptions}>
                  {categories.map((category) => {
                    const isSelected = localSelectedCategories.includes(category.id);
                    return (
                      <label key={category.id} className={`${styles.filterOption} ${isSelected ? styles.selected : ""}`}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => updateFilters("category", category.id, isSelected)}
                          className={styles.filterCheckbox}
                        />
                        <div className={styles.checkbox}>
                          {isSelected && <Check className={styles.checkIcon} size={12} />}
                        </div>
                        <span className={styles.optionName}>{category.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Mobile Brands Filter */}
            {brands.length > 0 && (
              <div className={styles.filterSection}>
                <h3 className={styles.sectionTitle}>Marcas</h3>
                <div className={styles.filterOptions}>
                  {brands.map((brand) => {
                    const isSelected = localSelectedBrands.includes(brand.id);
                    return (
                      <label key={brand.id} className={`${styles.filterOption} ${isSelected ? styles.selected : ""}`}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => updateFilters("brand", brand.id, isSelected)}
                          className={styles.filterCheckbox}
                        />
                        <div className={styles.checkbox}>
                          {isSelected && <Check className={styles.checkIcon} size={12} />}
                        </div>
                        <span className={styles.optionName}>{brand.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Mobile Price Filter */}
            {isAuthenticated && (
              <div className={styles.filterSection}>
                <h3 className={styles.sectionTitle}>Precio (S/)</h3>
                <div className={styles.priceInputs}>
                  <input
                    type="number"
                    placeholder="Mín"
                    className={styles.priceInput}
                    value={localMinPrice}
                    onChange={(e) => setLocalMinPrice(e.target.value)}
                    min="0"
                  />
                  <span className={styles.priceSeparator}>-</span>
                  <input
                    type="number"
                    placeholder="Máx"
                    className={styles.priceInput}
                    value={localMaxPrice}
                    onChange={(e) => setLocalMaxPrice(e.target.value)}
                    min="0"
                  />
                </div>
              </div>
            )}
          </div>

          <div className={styles.drawerFooter}>
            <button type="button" onClick={clearFilters} className={styles.clearFiltersButton}>
              Limpiar filtros
            </button>
            <button type="button" onClick={applyFilters} className={styles.applyButton}>
              Aplicar filtros
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FilterBar;
