"use client";

import { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { X, Minus, Plus, Loader2 } from "lucide-react";
import { useStoreProduct } from "@/hooks/use-store-products";
import { parseColorString, getColorInfo } from "@/lib/color-utils";

interface ProductVariantModalProps {
  productId: string | number;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (options: {
    variantId?: string;
    size?: string;
    color?: string;
    quantity: number;
  }) => void;
  isLoading?: boolean;
}

export default function ProductVariantModal({
  productId,
  isOpen,
  onClose,
  onAddToCart,
  isLoading = false,
}: ProductVariantModalProps) {
  const { data: apiProduct, isLoading: isProductLoading } = useStoreProduct(String(productId));
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [quantity, setQuantity] = useState(1);

  // Parse available colors
  const productColors = useMemo(() => {
    if (!apiProduct) return [];
    
    if (apiProduct.variants && apiProduct.variants.length > 0) {
      return apiProduct.variants.map(variant => ({
        ...getColorInfo(variant.colorName),
        variantId: variant.id,
        stock: variant.stockQuantity,
      }));
    }
    
    if (apiProduct.color) {
      const colorNames = parseColorString(apiProduct.color);
      return colorNames.map(name => getColorInfo(name));
    }
    
    return [];
  }, [apiProduct]);

  const availableSizes = useMemo(() => {
    if (!apiProduct?.sizes || apiProduct.sizes.length === 0) return [];
    return apiProduct.sizes;
  }, [apiProduct]);

  // Auto-select first color and size on load
  useEffect(() => {
    if (productColors.length > 0 && !selectedColor) {
      setSelectedColor(productColors[0].name);
      if ('variantId' in productColors[0]) {
        setSelectedVariantId(productColors[0].variantId as string);
      }
    }
  }, [productColors, selectedColor]);

  useEffect(() => {
    if (availableSizes.length > 0 && !selectedSize) {
      setSelectedSize(availableSizes[0]);
    }
  }, [availableSizes, selectedSize]);

  // Get active variant based on selected color
  const activeVariant = useMemo(() => {
    if (!apiProduct?.variants || apiProduct.variants.length === 0) return null;
    
    if (selectedVariantId) {
      return apiProduct.variants.find(v => v.id === selectedVariantId) || apiProduct.variants[0];
    }
    
    if (selectedColor) {
      return apiProduct.variants.find(
        v => v.colorName.toLowerCase() === selectedColor.toLowerCase()
      ) || apiProduct.variants[0];
    }
    
    return apiProduct.variants[0];
  }, [apiProduct, selectedVariantId, selectedColor]);

  // Get display image
  const displayImage = useMemo(() => {
    if (activeVariant?.images && activeVariant.images.length > 0) {
      const mainImg = activeVariant.images.find(img => img.isMainImage);
      return mainImg?.imageUrl || activeVariant.images[0]?.imageUrl;
    }
    
    if (apiProduct?.images && apiProduct.images.length > 0) {
      const mainImg = apiProduct.images.find(img => img.isMainImage);
      return mainImg?.imageUrl || apiProduct.images[0]?.imageUrl;
    }
    
    return "/placeholder-product.png";
  }, [apiProduct, activeVariant]);

  const handleColorSelect = (colorName: string, variantId?: string) => {
    setSelectedColor(colorName);
    if (variantId) {
      setSelectedVariantId(variantId);
    }
  };

  const handleAddToCart = () => {
    const hasColors = productColors.length > 0;
    const hasSizes = availableSizes.length > 0;

    // Validate required selections
    if (hasColors && !selectedColor) {
      return; // Button should be disabled, but extra safety
    }
    if (hasSizes && !selectedSize) {
      return;
    }

    onAddToCart({
      variantId: selectedVariantId || undefined,
      size: selectedSize || undefined,
      color: selectedColor || undefined,
      quantity,
    });
  };

  const canAddToCart = useMemo(() => {
    const hasColors = productColors.length > 0;
    const hasSizes = availableSizes.length > 0;
    
    if (hasColors && !selectedColor) return false;
    if (hasSizes && !selectedSize) return false;
    
    return true;
  }, [productColors, availableSizes, selectedColor, selectedSize]);

  const getButtonText = () => {
    if (!canAddToCart) {
      const missing = [];
      if (productColors.length > 0 && !selectedColor) missing.push("color");
      if (availableSizes.length > 0 && !selectedSize) missing.push("size");
      return `Select ${missing.join(" & ")}`;
    }
    return "Add to Cart";
  };

  const calculateDiscount = () => {
    if (!apiProduct?.mrpPrice || !apiProduct?.sellingPrice) return null;
    const mrp = parseFloat(apiProduct.mrpPrice);
    const selling = parseFloat(apiProduct.sellingPrice);
    if (mrp <= selling) return null;
    return Math.round(((mrp - selling) / mrp) * 100);
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <div
          className="bg-[#121212] rounded-2xl border border-white/10 shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden pointer-events-auto animate-in zoom-in-95 duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
            <h2 className="text-lg font-semibold text-white">Select Options</h2>
            <button
              onClick={onClose}
              className="text-white/60 hover:text-white transition-colors p-1 hover:bg-white/5 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="overflow-y-auto max-h-[calc(90vh-140px)]">
            {isProductLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-[#992222]" />
              </div>
            ) : apiProduct ? (
              <div className="p-6 space-y-6">
                {/* Product Header */}
                <div className="flex gap-4">
                  {/* Product Image */}
                  <div className="relative w-24 h-24 bg-[#0a0a0a] rounded-xl overflow-hidden shrink-0 border border-white/5">
                    <Image
                      src={displayImage}
                      alt={apiProduct.name}
                      fill
                      className="object-contain p-2"
                    />
                  </div>

                  {/* Product Info */}
                  <div className="flex-1 min-w-0">
                    {apiProduct.brand && (
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#992222] mb-1">
                        {apiProduct.brand}
                      </p>
                    )}
                    <h3 className="text-base font-medium text-white mb-2 line-clamp-2">
                      {apiProduct.name}
                    </h3>
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-xl font-bold text-[#992222]">
                        ₹{parseFloat(apiProduct.sellingPrice).toLocaleString()}
                      </span>
                      {apiProduct.mrpPrice && parseFloat(apiProduct.mrpPrice) > parseFloat(apiProduct.sellingPrice) && (
                        <>
                          <span className="text-sm text-white/40 line-through">
                            ₹{parseFloat(apiProduct.mrpPrice).toLocaleString()}
                          </span>
                          {calculateDiscount() && (
                            <span className="text-xs font-medium text-green-400">
                              {calculateDiscount()}% OFF
                            </span>
                          )}
                        </>
                      )}
                    </div>
                    <Link
                      href={`/products/${productId}`}
                      className="text-xs text-[#992222] hover:text-[#cc3333] mt-2 inline-block"
                      onClick={onClose}
                    >
                      View full details →
                    </Link>
                  </div>
                </div>

                {/* Color Selector */}
                {productColors.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-white/80 mb-3">
                      Color: <span className="text-white font-semibold">{selectedColor || 'Select'}</span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {productColors.map((color) => {
                        const isSelected = selectedColor === color.name;
                        const isOutOfStock = 'stock' in color && (color.stock as number) === 0;
                        
                        return (
                          <button
                            key={color.name}
                            onClick={() => !isOutOfStock && handleColorSelect(color.name, 'variantId' in color ? color.variantId as string : undefined)}
                            disabled={isOutOfStock}
                            className={`
                              group relative flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 transition-all
                              ${isSelected 
                                ? 'border-[#992222] bg-[#992222]/10' 
                                : 'border-white/10 hover:border-white/30'
                              }
                              ${isOutOfStock 
                                ? 'opacity-40 cursor-not-allowed' 
                                : 'cursor-pointer'
                              }
                            `}
                          >
                            <div
                              className="w-5 h-5 rounded-full border-2 border-white/20 shrink-0"
                              style={{ backgroundColor: color.hex }}
                            />
                            <span className={`text-sm ${isSelected ? 'text-white font-medium' : 'text-white/70'}`}>
                              {color.name}
                            </span>
                            {isOutOfStock && (
                              <span className="text-xs text-red-400">(Out of stock)</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Size Selector */}
                {availableSizes.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-white/80 mb-3">
                      Size: <span className="text-white font-semibold">{selectedSize || 'Select'}</span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {availableSizes.map((size) => {
                        const isSelected = selectedSize === size;
                        
                        return (
                          <button
                            key={size}
                            onClick={() => setSelectedSize(size)}
                            className={`
                              px-4 py-2.5 rounded-lg border-2 transition-all min-w-[60px]
                              ${isSelected 
                                ? 'border-[#992222] bg-[#992222]/10 text-white font-medium' 
                                : 'border-white/10 hover:border-white/30 text-white/70'
                              }
                            `}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Quantity Selector */}
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-3">
                    Quantity
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      disabled={quantity <= 1}
                      className="w-10 h-10 flex items-center justify-center rounded-lg border border-white/10 hover:border-white/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <Minus className="w-4 h-4 text-white" />
                    </button>
                    <span className="text-lg font-medium text-white min-w-[40px] text-center">
                      {quantity}
                    </span>
                    <button
                      onClick={() => setQuantity(Math.min(999, quantity + 1))}
                      disabled={quantity >= 999}
                      className="w-10 h-10 flex items-center justify-center rounded-lg border border-white/10 hover:border-white/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <Plus className="w-4 h-4 text-white" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center text-white/60">
                Product not found
              </div>
            )}
          </div>

          {/* Footer */}
          {apiProduct && (
            <div className="px-6 py-4 border-t border-white/5 flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 py-3 px-4 rounded-lg border border-white/10 text-white hover:bg-white/5 transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleAddToCart}
                disabled={!canAddToCart || isLoading}
                className="flex-1 py-3 px-4 rounded-lg bg-[#992222] hover:bg-[#cc3333] disabled:bg-[#992222]/40 disabled:cursor-not-allowed text-white font-medium transition-colors flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Adding...
                  </>
                ) : (
                  getButtonText()
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
