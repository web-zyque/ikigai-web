"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useCategories } from "@/hooks/use-categories";

interface FilterSidebarProps {
  activeCategory: string;
  totalProducts?: number;
}

export default function FilterSidebar({ activeCategory, totalProducts = 0 }: FilterSidebarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: categories, isLoading } = useCategories(false);

  const handleSelect = (categoryId: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (categoryId === "all") {
      params.delete("category");
    } else {
      params.set("category", categoryId);
    }
    const queryStr = params.toString();
    router.push(queryStr ? `/products?${queryStr}` : "/products");
  };

  const isAllActive = !activeCategory || activeCategory === "all";

  return (
    <aside className="w-52 shrink-0">
      <div>
        <p className="text-[10px] uppercase tracking-widest text-white/30 mb-4">Filter</p>

        <ul className="mb-6">
          <li>
            <button
              onClick={() => handleSelect("all")}
              className={`w-full text-left flex items-center justify-between py-1.5 text-[13px] transition-colors border-l-2 pl-2 ${
                isAllActive
                  ? "text-[#640C0C] font-bold border-[#640C0C]"
                  : "text-white/50 hover:text-white border-transparent"
              }`}
            >
              All Products
              {totalProducts > 0 && (
                <span className={`text-[11px] ${isAllActive ? "text-white/60" : "text-white/25"}`}>
                  {totalProducts}
                </span>
              )}
            </button>
          </li>
        </ul>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-5 w-5 text-white/40 animate-spin" />
          </div>
        ) : categories && categories.length > 0 ? (
          <div>
            <p className="text-[10px] uppercase tracking-widest text-white/30 mb-2 mt-1">
              Categories
            </p>
            <ul className="space-y-0.5">
              {categories.map((category) => {
                const isActive = activeCategory === category.id;
                return (
                  <li key={category.id}>
                    <button
                      onClick={() => handleSelect(category.id)}
                      className={`w-full text-left flex items-center justify-between py-1.5 text-[13px] transition-colors border-l-2 pl-2 ${
                        isActive
                          ? "text-[#640C0C] font-bold border-[#640C0C]"
                          : "text-white/50 hover:text-white border-transparent"
                      }`}
                    >
                      <span className="whitespace-nowrap overflow-hidden text-ellipsis">
                        {category.name}
                      </span>
                      {category.productsCount !== undefined && category.productsCount > 0 && (
                        <span className={`text-[11px] ${isActive ? "text-white/60" : "text-white/25"}`}>
                          {category.productsCount}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <p className="text-xs text-white/40 italic">No categories available</p>
        )}
      </div>
    </aside>
  );
}
