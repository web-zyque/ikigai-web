"use client";

import { useState, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Inter } from "next/font/google";
import { SlidersHorizontal, X, RotateCcw, Loader2, Search } from "lucide-react";
import FilterSidebar from "@/components/store/FilterSidebar";
import ProductCard from "@/components/store/ProductCard";
import SearchBar from "@/components/store/SearchBar";
import { useStoreProducts } from "@/hooks/use-store-products";
import { useCategories } from "@/hooks/use-categories";
import { mapProductsToStoreProducts } from "@/lib/product-mapper";
import type { StoreProduct } from "@/lib/product-mapper";

const inter = Inter({ subsets: ["latin"] });

interface ProductsListProps {
  initialCategory?: string;
  initialSearch?: string;
  initialBrand?: string;
}

export default function ProductsList({
  initialCategory = "",
  initialSearch = "",
  initialBrand = "",
}: ProductsListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentCategory = searchParams.get("category") ?? initialCategory;
  const currentSearch = searchParams.get("search") ?? searchParams.get("q") ?? initialSearch;
  const currentBrand = searchParams.get("brand") ?? initialBrand;

  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const { data: categories } = useCategories(false);

  // Fetch all active products to get total count for "All Products"
  const { data: allProductsData } = useStoreProducts({
    limit: 1, // We only need the total count, not actual products
  });

  const { data: apiData, isLoading, error } = useStoreProducts({
    search: currentSearch || undefined,
    categoryId: (currentCategory && currentCategory !== "all") ? currentCategory : undefined,
  });

  const results = useMemo(() => {
    if (!apiData?.products || apiData.products.length === 0) return [];
    
    let products = mapProductsToStoreProducts(apiData.products);
    
    if (currentBrand) {
      const brandLower = currentBrand.toLowerCase();
      products = products.filter(p => 
        p.brand.toLowerCase().includes(brandLower)
      );
    }
    
    return products;
  }, [apiData, currentBrand]);

  const updateUrl = (updates: {
    category?: string | null;
    search?: string | null;
    brand?: string | null;
  }) => {
    const params = new URLSearchParams(searchParams.toString());
    if (updates.category !== undefined) {
      if (!updates.category || updates.category === "all") params.delete("category");
      else params.set("category", updates.category);
    }
    if (updates.search !== undefined) {
      if (!updates.search) {
        params.delete("search");
        params.delete("q");
      } else {
        params.set("search", updates.search);
      }
    }
    if (updates.brand !== undefined) {
      if (!updates.brand) params.delete("brand");
      else params.set("brand", updates.brand);
    }
    const queryStr = params.toString();
    router.push(queryStr ? `/products?${queryStr}` : "/products");
  };

  const handleSearch = (query: string) => {
    updateUrl({ search: query || null });
  };

  const activeCategoryLabel = useMemo(() => {
    if (!currentCategory || currentCategory === "all") return "All Products";
    const category = categories?.find((cat) => cat.id === currentCategory);
    return category?.name || "All Products";
  }, [currentCategory, categories]);

  const pageTitle = useMemo(() => {
    if (currentSearch) {
      return `Results for "${currentSearch}"`;
    }
    if (currentBrand) {
      return `Products by ${currentBrand}`;
    }
    return activeCategoryLabel;
  }, [currentSearch, currentBrand, activeCategoryLabel]);

  const popularSuggestions = [
    "Brakes",
    "LED Lighting",
    "Suspension",
    "Alloy Wheels",
    "Brembo",
    "Bosch",
    "Akrapovic",
    "Exhaust",
  ];

  return (
    <div className={`${inter.className} bg-black text-white`}>
      <div className="mx-auto max-w-[1400px] px-6 lg:px-12 flex gap-10 lg:gap-14 items-start">
        {/* Sticky Desktop Filter Sidebar */}
        <div
          className="filter-scroll hidden lg:block sticky top-0 h-screen overflow-y-auto overflow-x-hidden shrink-0 w-52 pt-10 pb-12 pr-2"
          style={{
            scrollbarWidth: "thin",
            scrollbarColor: "rgba(255,255,255,0.18) transparent",
          }}
        >
          <FilterSidebar 
            activeCategory={currentCategory} 
            totalProducts={allProductsData?.total || 0}
          />
        </div>

        {/* Main Products Content */}
        <main className="flex-1 min-w-0 pt-10 pb-16">
          <div className="mb-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
                  {pageTitle}
                </h1>
                <p className="mt-1.5 text-xs text-white/40">
                  {results.length} product{results.length !== 1 ? "s" : ""}{" "}
                  {currentSearch ? "found for your search" : "available"}
                </p>
              </div>

              {/* Top search & filter bar */}
              <div className="flex items-center gap-2.5">
                <SearchBar 
                  initialValue={currentSearch}
                  onSearch={handleSearch}
                  className="w-full sm:w-64"
                />

                <button
                  onClick={() => setMobileFilterOpen(true)}
                  className="flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm text-white/70 hover:border-white/40 hover:text-white transition-colors lg:hidden shrink-0"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  Filter
                </button>
              </div>
            </div>

            {/* Active search filter pills */}
            {(currentSearch || currentBrand || (currentCategory && currentCategory !== "all")) && (
              <div className="mt-4 flex flex-wrap items-center gap-2 pt-3 border-t border-white/10">
                <span className="text-xs text-white/40">Active filters:</span>

                {currentSearch && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs text-white border border-white/20">
                    Search: <strong>&ldquo;{currentSearch}&rdquo;</strong>
                    <button
                      type="button"
                      onClick={() => updateUrl({ search: null })}
                      className="ml-1 text-white/40 hover:text-white"
                      aria-label="Remove search filter"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}

                {currentBrand && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs text-white border border-white/20">
                    Brand: <strong>{currentBrand}</strong>
                    <button
                      type="button"
                      onClick={() => updateUrl({ brand: null })}
                      className="ml-1 text-white/40 hover:text-white"
                      aria-label="Remove brand filter"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}

                {currentCategory && currentCategory !== "all" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs text-white border border-white/20">
                    Category: <strong>{activeCategoryLabel}</strong>
                    <button
                      type="button"
                      onClick={() => updateUrl({ category: null })}
                      className="ml-1 text-white/40 hover:text-white"
                      aria-label="Remove category filter"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => updateUrl({ category: null, search: null, brand: null })}
                  className="flex items-center gap-1 text-xs text-[#e05252] hover:underline ml-2"
                >
                  <RotateCcw className="h-3 w-3" />
                  Clear all
                </button>
              </div>
            )}
          </div>

          {/* Product Grid */}
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader2 className="h-10 w-10 text-[#640C0C] animate-spin mb-4" />
              <p className="text-sm text-white/60">Loading products...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="mb-4 grid h-16 w-16 place-items-center rounded-full bg-red-500/10 border border-red-500/20">
                <X className="h-7 w-7 text-red-400" />
              </div>
              <h2 className="text-lg font-semibold text-white/80 mb-2">
                Failed to load products
              </h2>
              <p className="text-sm text-white/40 max-w-sm mb-6">
                We couldn&apos;t fetch products from the server. Please try again later.
              </p>
            </div>
          ) : results.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="mb-4 grid h-16 w-16 place-items-center rounded-full bg-white/5 border border-white/10">
                <Search className="h-7 w-7 text-white/30" />
              </div>
              <h2 className="text-lg font-semibold text-white/80 mb-2">
                No products found {currentSearch ? `for "${currentSearch}"` : ""}
              </h2>
              <p className="text-sm text-white/40 max-w-sm mb-6">
                We couldn&apos;t find matching parts. Try checking your spelling or explore these popular searches:
              </p>
              <div className="flex flex-wrap justify-center gap-2 max-w-md">
                {popularSuggestions.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => updateUrl({ search: term })}
                    className="rounded-full bg-white/10 px-3.5 py-1.5 text-xs text-white/80 hover:bg-[#640C0C] hover:text-white transition-colors border border-white/15"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
              {results.map((product) => (
                <ProductCard key={product.id} product={product} showServerCartState />
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Mobile filter drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="absolute left-0 top-0 h-full w-72 bg-[#0a0a0a] border-r border-white/10 p-6 overflow-y-auto">
            <div className="mb-6 flex items-center justify-between">
              <p className="text-sm font-semibold text-white">Filter</p>
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                aria-label="Close filter"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <FilterSidebar 
              activeCategory={currentCategory}
              totalProducts={allProductsData?.total || 0}
            />
          </div>
        </div>
      )}
    </div>
  );
}
