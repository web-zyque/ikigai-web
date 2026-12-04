"use client";

import { useEffect, useState } from "react";
import { X, ChevronDown, Search, TrendingUp, Flame , PackagePlus, Zap} from "lucide-react";
import type { DealType, CreateDropDealDto } from "@/types/drops-deals.types";
import type { ProductResponse } from "@/types/products.types";

export interface AddEditDropDealModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: CreateDropDealDto) => Promise<void>;
  products: ProductResponse[];
}

type Step = "type" | "product" | "preview";

const DEAL_TYPES: Array<{ id: DealType; label: string; icon: React.ElementType; description: string; badge: string; color: string }> = [
  {
    id: "NEW_DROP",
    label: "New Drop",
    icon: PackagePlus,
    description: "Highlight new arrivals and fresh inventory",
    badge: "NEW",
    color: "emerald",
  },
  {
    id: "BEST_SELLING",
    label: "Best Selling",
    icon: TrendingUp,
    description: "Showcase customer favorites and top performers",
    badge: "BEST SELLER",
    color: "blue",
  },
  {
    id: "HOT_DEAL",
    label: "Hot Deal",
    icon: Flame,
    description: "Promote limited-time offers and discounts",
    badge: "HOT",
    color: "red",
  },
];

function calculateDiscount(sellingPrice: string | number, mrpPrice?: string | number): number {
  const sellingNum = typeof sellingPrice === 'string' ? parseFloat(sellingPrice) : sellingPrice;
  const mrpNum = mrpPrice ? (typeof mrpPrice === 'string' ? parseFloat(mrpPrice) : mrpPrice) : 0;
  
  if (!mrpNum || mrpNum <= sellingNum) return 0;
  // Calculate discount percentage from MRP to selling price
  const rawDiscount = ((mrpNum - sellingNum) / mrpNum) * 100;
  // Round down to nearest 5%
  return Math.floor(rawDiscount / 5) * 5;
}

function generateBadgeAndHeadline(dealType: DealType, productName: string, discount: number): { badge: string; headline: string } {
  switch (dealType) {
    case "NEW_DROP":
      return {
        badge: "NEW",
        headline: `New Arrival: ${productName}`,
      };
    case "BEST_SELLING":
      return {
        badge: "BEST SELLER",
        headline: `Customer Favorite: ${productName}`,
      };
    case "HOT_DEAL":
      if (discount >= 5) {
        return {
          badge: "HOT",
          headline: `Hot Deal: Up to ${discount}% Off ${productName}`,
        };
      }
      return {
        badge: "HOT",
        headline: `Limited Offer: ${productName}`,
      };
  }
}

export default function AddEditDropDealModal({
  isOpen,
  onClose,
  onSave,
  products,
}: AddEditDropDealModalProps) {
  const [step, setStep] = useState<Step>("type");
  const [dealType, setDealType] = useState<DealType | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<ProductResponse | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showProductDropdown, setShowProductDropdown] = useState(false);
  const [dropdownInputFocused, setDropdownInputFocused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const getMainImage = (product: ProductResponse) => {
    const mainImg = product.images.find(img => img.isMainImage);
    return mainImg?.imageUrl || product.images[0]?.imageUrl || "/placeholder.png";
  };

  useEffect(() => {
    if (!isOpen) {
      setStep("type");
      setDealType(null);
      setSelectedProduct(null);
      setSearchQuery("");
      setShowProductDropdown(false);
      setDropdownInputFocused(false);
      setError("");
    }
  }, [isOpen]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('[data-dropdown-container]')) {
        setShowProductDropdown(false);
        setDropdownInputFocused(false);
      }
    };

    if (showProductDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showProductDropdown]);

  if (!isOpen) return null;

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDealTypeSelect = (type: DealType) => {
    setDealType(type);
    setStep("product");
  };

  const handleProductSelect = (product: ProductResponse) => {
    setSelectedProduct(product);
    setSearchQuery(product.name);
    setShowProductDropdown(false);
    setStep("preview");
  };

  const handleSave = async () => {
    if (!dealType || !selectedProduct) return;
    setError("");
    setBusy(true);
    try {
      await onSave({
        productId: selectedProduct.id,
        dealType,
        isActive: true,
      });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save drop/deal.");
    } finally {
      setBusy(false);
    }
  };

  const discount = selectedProduct
    ? calculateDiscount(selectedProduct.sellingPrice, selectedProduct.mrpPrice)
    : 0;

  const preview = selectedProduct && dealType
    ? generateBadgeAndHeadline(dealType, selectedProduct.name, discount)
    : null;

  const selectedTypeConfig = DEAL_TYPES.find((t) => t.id === dealType);

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-3xl border border-white/10 bg-[#121212] text-white shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/5 px-6 py-4 bg-[#0a0a0a]">
          <div>
            <h2 className="text-lg font-bold">Add Drop / Deal</h2>
            <p className="text-xs text-white/50 mt-0.5">
              {step === "type" && "Step 1 of 3: Choose deal type"}
              {step === "product" && "Step 2 of 3: Select product"}
              {step === "preview" && "Step 3 of 3: Review and save"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-2 text-white/60 hover:bg-white/10"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[70vh] overflow-y-auto [scrollbar-width:thin] [-ms-overflow-style:auto] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-track]:bg-transparent">
          {/* Step 1: Deal Type Selection */}
          {step === "type" && (
            <div className="space-y-3">
              <p className="text-sm text-white/70 mb-4">
                Select the type of drop or deal you want to create:
              </p>
              {DEAL_TYPES.map((type) => {
                const Icon = type.icon;
                return (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => handleDealTypeSelect(type.id)}
                    className="w-full flex items-start gap-4 p-4 rounded-xl border border-white/10 bg-[#0a0a0a] hover:bg-white/[0.02] hover:border-white/20 transition-all text-left"
                  >
                    <div
                      className={`shrink-0 w-12 h-12 rounded-xl flex items-center justify-center ${
                        type.color === "emerald"
                          ? "bg-emerald-500/10 text-emerald-400"
                          : type.color === "blue"
                          ? "bg-blue-500/10 text-blue-400"
                          : "bg-red-500/10 text-red-400"
                      }`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-sm font-bold text-white">{type.label}</h3>
                      <p className="text-xs text-white/50 mt-0.5">{type.description}</p>
                      <div className="mt-2">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide ${
                            type.color === "emerald"
                              ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                              : type.color === "blue"
                              ? "bg-blue-500/15 text-blue-300 border border-blue-500/30"
                              : "bg-red-500/15 text-red-300 border border-red-500/30"
                          }`}
                        >
                          {type.badge}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Step 2: Product Selection */}
          {step === "product" && selectedTypeConfig && (
            <div className="space-y-4 pb-24">
              <div className="p-4 rounded-xl border border-white/10 bg-[#0a0a0a]">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      selectedTypeConfig.color === "emerald"
                        ? "bg-emerald-500/10"
                        : selectedTypeConfig.color === "blue"
                        ? "bg-blue-500/10"
                        : "bg-red-500/10"
                    }`}
                  >
                    <selectedTypeConfig.icon
                      className={`h-5 w-5 ${
                        selectedTypeConfig.color === "emerald"
                          ? "text-emerald-400"
                          : selectedTypeConfig.color === "blue"
                          ? "text-blue-400"
                          : "text-red-400"
                      }`}
                    />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-white/50">Selected Type</p>
                    <p className="text-sm font-bold text-white">{selectedTypeConfig.label}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep("type")}
                    className="text-xs text-white/50 hover:text-white underline"
                  >
                    Change
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-white/70 mb-2">
                  Search and select product
                </label>
                <div className="relative" data-dropdown-container>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/40 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setShowProductDropdown(true);
                      }}
                      onFocus={() => {
                        setShowProductDropdown(true);
                        setDropdownInputFocused(true);
                      }}
                      onBlur={() => setDropdownInputFocused(false)}
                      placeholder="Type product name..."
                      className="w-full h-11 pl-10 pr-10 rounded-xl border border-white/10 bg-black text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/30 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setShowProductDropdown(!showProductDropdown);
                        setDropdownInputFocused(!showProductDropdown);
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/40 hover:text-white/60 transition-colors"
                    >
                      <ChevronDown size={16} className={`transform transition-transform ${showProductDropdown ? 'rotate-180' : ''}`} />
                    </button>
                  </div>

                  {showProductDropdown && filteredProducts.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-2 max-h-60 overflow-y-auto rounded-xl border border-white/10 bg-[#0a0a0a] shadow-2xl z-50 [scrollbar-width:thin] [-ms-overflow-style:auto] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-track]:bg-transparent">
                      {filteredProducts.map((product) => {
                        const productDiscount = calculateDiscount(product.sellingPrice, product.mrpPrice);
                        const sellingPrice = parseFloat(product.sellingPrice);
                        const mrpPrice = product.mrpPrice ? parseFloat(product.mrpPrice) : null;
                        
                        return (
                          <button
                            key={product.id}
                            type="button"
                            onClick={() => handleProductSelect(product)}
                            className="w-full flex items-center gap-3 p-3 hover:bg-white/[0.02] transition-colors text-left border-b border-white/5 last:border-0"
                          >
                            <img
                              src={getMainImage(product)}
                              alt={product.name}
                              className="w-12 h-12 rounded-lg object-cover bg-white/5 flex-shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-white truncate">{product.name}</p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-xs text-white/90 font-semibold">
                                  ₹{sellingPrice}
                                </span>
                                {mrpPrice && mrpPrice > sellingPrice && (
                                  <>
                                    <span className="text-xs text-white/40 line-through">
                                      ₹{mrpPrice}
                                    </span>
                                    <span className="text-xs text-emerald-400 font-medium">
                                      {productDiscount}% off
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Preview */}
          {step === "preview" && selectedProduct && preview && selectedTypeConfig && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl border border-white/10 bg-[#0a0a0a]">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      selectedTypeConfig.color === "emerald"
                        ? "bg-emerald-500/10"
                        : selectedTypeConfig.color === "blue"
                        ? "bg-blue-500/10"
                        : "bg-red-500/10"
                    }`}
                  >
                    <selectedTypeConfig.icon
                      className={`h-5 w-5 ${
                        selectedTypeConfig.color === "emerald"
                          ? "text-emerald-400"
                          : selectedTypeConfig.color === "blue"
                          ? "text-blue-400"
                          : "text-red-400"
                      }`}
                    />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-white/50">Deal Type</p>
                    <p className="text-sm font-bold text-white">{selectedTypeConfig.label}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep("type")}
                    className="text-xs text-white/50 hover:text-white underline"
                  >
                    Change
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-white/10 bg-[#0a0a0a]">
                <div className="flex items-center gap-3">
                  <img
                    src={getMainImage(selectedProduct)}
                    alt={selectedProduct.name}
                    className="w-14 h-14 rounded-lg object-cover bg-white/5"
                  />
                  <div className="flex-1">
                    <p className="text-xs text-white/50">Selected Product</p>
                    <p className="text-sm font-bold text-white">{selectedProduct.name}</p>
                    <p className="text-xs text-white/70 mt-0.5">
                      ₹{selectedProduct.sellingPrice}
                      {discount >= 5 && (
                        <span className="ml-2 text-emerald-400">({discount}% off)</span>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setStep("product");
                      setShowProductDropdown(true);
                    }}
                    className="text-xs text-white/50 hover:text-white underline"
                  >
                    Change
                  </button>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-white/70 mb-3">Storefront Card Preview</p>
                <div className="relative group rounded-xl overflow-hidden border border-white/10 bg-[#0a0a0a] p-4">
                  <div className="relative aspect-square rounded-lg overflow-hidden bg-white/5 mb-3">
                    <img
                      src={getMainImage(selectedProduct)}
                      alt={selectedProduct.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 left-2">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide ${
                          selectedTypeConfig.color === "emerald"
                            ? "bg-emerald-500 text-white"
                            : selectedTypeConfig.color === "blue"
                            ? "bg-blue-500 text-white"
                            : "bg-red-500 text-white"
                        }`}
                      >
                        {preview.badge}
                      </span>
                    </div>
                  </div>
                  <h3 className="text-sm font-bold text-white line-clamp-2">{preview.headline}</h3>
                  <p className="text-xs text-white/50 mt-1 line-clamp-1">{selectedProduct.name}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-sm font-bold text-white">
                      ₹{selectedProduct.sellingPrice}
                    </span>
                    {selectedProduct.mrpPrice && parseFloat(selectedProduct.mrpPrice) > parseFloat(selectedProduct.sellingPrice) && (
                      <span className="text-xs text-white/40 line-through">
                        ₹{selectedProduct.mrpPrice}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm text-red-400 mt-4">
              {error}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 border-t border-white/5 px-6 py-4 bg-[#0a0a0a]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/15 px-5 py-2 text-xs hover:bg-white/5 transition-colors"
          >
            Cancel
          </button>
          {step === "preview" && (
            <button
              disabled={busy || !selectedProduct || !dealType}
              onClick={handleSave}
              className="rounded-full bg-[#640C0C] px-5 py-2 text-xs font-semibold disabled:opacity-50 hover:bg-[#8b0d0d] transition-colors"
            >
              {busy ? "Saving…" : "Save Drop / Deal"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
