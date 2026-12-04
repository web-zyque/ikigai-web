"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Search, X, Loader2, Package, Layers } from "lucide-react";
import { useStoreProducts } from "@/hooks/use-store-products";
import { useCategories } from "@/hooks/use-categories";
import { mapProductsToStoreProducts } from "@/lib/product-mapper";
import Image from "next/image";

interface SearchBarProps {
  initialValue?: string;
  onSearch?: (query: string) => void;
  className?: string;
}

export default function SearchBar({ initialValue = "", onSearch, className = "" }: SearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialValue);
  const [isOpen, setIsOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Debounced search query
  const [debouncedQuery, setDebouncedQuery] = useState(query);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  // Fetch search results
  const { data: productsData, isLoading: isLoadingProducts } = useStoreProducts({
    search: debouncedQuery || undefined,
    limit: 5,
  });

  const { data: categoriesData, isLoading: isLoadingCategories } = useCategories(false);

  // Filter categories by search query
  const filteredCategories = useMemo(() => {
    if (!debouncedQuery || !categoriesData) return [];
    const lowerQuery = debouncedQuery.toLowerCase();
    return categoriesData
      .filter(cat => cat.name.toLowerCase().includes(lowerQuery))
      .slice(0, 3);
  }, [debouncedQuery, categoriesData]);

  const products = useMemo(() => {
    if (!productsData?.products) return [];
    return mapProductsToStoreProducts(productsData.products);
  }, [productsData]);

  const isLoading = isLoadingProducts || isLoadingCategories;
  const hasResults = products.length > 0 || filteredCategories.length > 0;
  const showDropdown = isOpen && debouncedQuery.trim().length > 0;

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setIsFocused(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Update query when initialValue changes
  useEffect(() => {
    setQuery(initialValue);
  }, [initialValue]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      setIsOpen(false);
      setIsFocused(false);
      inputRef.current?.blur();
      
      if (onSearch) {
        onSearch(trimmed);
      } else {
        router.push(`/products?search=${encodeURIComponent(trimmed)}`);
      }
    }
  };

  const handleClear = () => {
    setQuery("");
    setDebouncedQuery("");
    setIsOpen(false);
    inputRef.current?.focus();
    
    if (onSearch) {
      onSearch("");
    }
  };

  const handleProductClick = (productId: string) => {
    setIsOpen(false);
    setIsFocused(false);
    router.push(`/products/${productId}`);
  };

  const handleCategoryClick = (categoryId: string) => {
    setIsOpen(false);
    setIsFocused(false);
    router.push(`/products?category=${categoryId}`);
  };

  const handleViewAllResults = () => {
    setIsOpen(false);
    setIsFocused(false);
    if (query.trim()) {
      router.push(`/products?search=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <div ref={searchRef} className={`relative ${className}`}>
      <form onSubmit={handleSubmit} className="relative">
        <div
          className={`flex items-center w-full rounded-full bg-white/10 px-3.5 py-2 border transition-colors ${
            isFocused
              ? "border-white/40 bg-white/15"
              : "border-white/20"
          }`}
        >
          <Search className="h-4 w-4 text-white/40 mr-2 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => {
              setIsFocused(true);
              if (query.trim()) {
                setIsOpen(true);
              }
            }}
            placeholder="Search parts, brands..."
            className="w-full bg-transparent text-xs text-white placeholder-white/40 outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={handleClear}
              className="text-white/40 hover:text-white ml-1 shrink-0"
              aria-label="Clear input"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </form>

      {/* Search Results Dropdown */}
      {showDropdown && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-[#0a0a0a] border border-white/20 rounded-xl shadow-2xl overflow-hidden z-50 max-h-[500px] overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-5 w-5 text-white/40 animate-spin" />
            </div>
          ) : hasResults ? (
            <div className="py-2">
              {/* Categories Section */}
              {filteredCategories.length > 0 && (
                <div className="mb-2">
                  <div className="px-4 py-2 flex items-center gap-2">
                    <Layers className="h-3.5 w-3.5 text-white/40" />
                    <span className="text-[10px] uppercase tracking-widest text-white/30 font-semibold">
                      Categories
                    </span>
                  </div>
                  {filteredCategories.map((category) => (
                    <button
                      key={category.id}
                      onClick={() => handleCategoryClick(category.id)}
                      className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-white/5 transition-colors text-left"
                    >
                      {category.imageUrl ? (
                        <div className="relative h-10 w-10 shrink-0 rounded-lg overflow-hidden bg-white/5">
                          <Image
                            src={category.imageUrl}
                            alt={category.name}
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        </div>
                      ) : (
                        <div className="h-10 w-10 shrink-0 rounded-lg bg-white/5 flex items-center justify-center">
                          <Layers className="h-5 w-5 text-white/30" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-white font-medium truncate">
                          {category.name}
                        </p>
                        <p className="text-xs text-white/40">
                          {category.productsCount || 0} products
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Products Section */}
              {products.length > 0 && (
                <div>
                  {filteredCategories.length > 0 && (
                    <div className="border-t border-white/10 my-2" />
                  )}
                  <div className="px-4 py-2 flex items-center gap-2">
                    <Package className="h-3.5 w-3.5 text-white/40" />
                    <span className="text-[10px] uppercase tracking-widest text-white/30 font-semibold">
                      Products
                    </span>
                  </div>
                  {products.map((product) => (
                    <button
                      key={product.id}
                      onClick={() => handleProductClick(product.id)}
                      className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-white/5 transition-colors text-left"
                    >
                      <div className="relative h-12 w-12 shrink-0 rounded-lg overflow-hidden bg-white/5">
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-white font-medium truncate">
                          {product.name}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs text-white/60">{product.brand}</span>
                          <span className="text-xs text-white/30">•</span>
                          <span className="text-xs text-[#640C0C] font-semibold">
                            {product.price}
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* View All Results */}
              <div className="border-t border-white/10 mt-2">
                <button
                  onClick={handleViewAllResults}
                  className="w-full px-4 py-3 text-xs text-center text-white/60 hover:text-white hover:bg-white/5 transition-colors font-medium"
                >
                  View all results for &ldquo;{query}&rdquo;
                </button>
              </div>
            </div>
          ) : (
            <div className="px-4 py-8 text-center">
              <div className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-white/5 mx-auto">
                <Search className="h-5 w-5 text-white/30" />
              </div>
              <p className="text-sm text-white/60 mb-1">No results found</p>
              <p className="text-xs text-white/40">
                Try a different search term
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
