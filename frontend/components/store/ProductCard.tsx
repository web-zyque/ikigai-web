"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { useCart } from "@/hooks/use-cart";
import { useIsInCart } from "@/stores/cart-store";
import { useMe } from "@/hooks/auth/use-me";
import { useServerCart } from "@/hooks/use-server-cart";
import { useToastStore } from "@/stores/toast-store";
import { saveBuyNowSelection } from "@/lib/buy-now-checkout";
import ProductVariantModal from "./ProductVariantModal";

export interface Product {
  id: number | string;
  name: string;
  price: string;
  image: string;
  category?: string;
  categoryLabel?: string;
  brand?: string;
  partType?: string;
  description?: string;
  sizes?: string[];
  color?: string;
  inStock?: boolean;
  acceptCod?: boolean;
  acceptUpi?: boolean;
}

interface ProductCardProps {
  product: Product;
  showServerCartState?: boolean;
}

export default function ProductCard({ product, showServerCartState = false }: ProductCardProps) {
  const router = useRouter();
  const { addToCart, addToCartAndWait, isCartSyncPending } = useCart();
  const { data: user } = useMe();
  const { data: serverCart } = useServerCart({ enabled: showServerCartState && !!user });
  const addToast = useToastStore((state) => state.addToast);
  const isInGuestCart = useIsInCart(product.id);
  const [isAdding, setIsAdding] = useState(false);
  const [isPreparingCheckout, setIsPreparingCheckout] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const addInFlight = useRef(false);
  const buyNowInFlight = useRef(false);
  
  const isInServerCart = serverCart?.items.some(
    (item) =>
      String(item.productId) === String(product.id) &&
      (item.variantId ?? "") === "",
  );
  const isAdded = showServerCartState && user
    ? (isInServerCart ?? isInGuestCart)
    : isInGuestCart;

  // Check if product has variants (sizes or colors)
  const hasVariants = (product.sizes && product.sizes.length > 0) || !!product.color;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    // If product has variants, open modal
    if (hasVariants) {
      setIsModalOpen(true);
      return;
    }

    // Direct add for products without variants
    if (isAdded || addInFlight.current || (showServerCartState && isCartSyncPending)) return;
    
    if (!showServerCartState) {
      addToCart({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        acceptCod: product.acceptCod,
        acceptUpi: product.acceptUpi,
      });
      return;
    }
    
    addInFlight.current = true;
    setIsAdding(true);
    void addToCartAndWait({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      acceptCod: product.acceptCod,
      acceptUpi: product.acceptUpi,
    }).then((added) => {
      addToast(
        added ? "Added to the cart successfully" : "Could not add the item to your cart. Please try again.",
        added ? "success" : "error",
      );
    }).finally(() => {
      addInFlight.current = false;
      setIsAdding(false);
    });
  };

  const handleModalAddToCart = (options: {
    variantId?: string;
    size?: string;
    color?: string;
    quantity: number;
  }) => {
    if (addInFlight.current || (showServerCartState && isCartSyncPending)) return;
    
    if (!showServerCartState) {
      addToCart({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        size: options.size,
        color: options.color,
        variantId: options.variantId,
        acceptCod: product.acceptCod,
        acceptUpi: product.acceptUpi,
      }, options.quantity);
      setIsModalOpen(false);
      addToast("Added to the cart successfully", "success");
      return;
    }
    
    addInFlight.current = true;
    setIsAdding(true);
    void addToCartAndWait({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      size: options.size,
      color: options.color,
      variantId: options.variantId,
      acceptCod: product.acceptCod,
      acceptUpi: product.acceptUpi,
    }, options.quantity).then((added) => {
      if (added) {
        setIsModalOpen(false);
        addToast("Added to the cart successfully", "success");
      } else {
        addToast("Could not add the item to your cart. Please try again.", "error");
      }
    }).finally(() => {
      addInFlight.current = false;
      setIsAdding(false);
    });
  };

  const productUrl = `/products/${product.id}`;

  const handleBuyNow = () => {
    if (buyNowInFlight.current || product.inStock === false) return;
    
    // If product has variants, open modal (or redirect to product page)
    if (hasVariants) {
      router.push(productUrl);
      return;
    }
    
    buyNowInFlight.current = true;
    setIsPreparingCheckout(true);
    saveBuyNowSelection({ productId: String(product.id), variantId: null, quantity: 1 });
    router.push("/checkout");
  };

  return (
    <>
      <div className="group/card flex flex-col rounded-[20px] bg-[#121212] border border-white/5 overflow-hidden hover:-translate-y-1 transition-transform duration-300">
        <Link href={productUrl} className="block relative w-full aspect-[3/4] bg-[#0a0a0a] shrink-0 p-4">
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 20vw"
            className="object-contain mix-blend-screen p-4 group-hover/card:scale-110 transition-transform duration-500"
          />
        </Link>
        <div className="flex flex-col p-4 grow">
          {product.brand && (
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#992222] mb-0.5 truncate">
              {product.brand}
            </p>
          )}
          <Link href={productUrl}>
            <h3 className="text-[13px] font-medium text-white line-clamp-2 h-[40px] mb-1 hover:text-[#992222] transition-colors">
              {product.name}
            </h3>
          </Link>
          <p className="text-lg font-bold text-[#992222] mb-2">{product.price}</p>
          <div className="mt-auto flex w-full gap-2 transition-all duration-300">
            {showServerCartState ? (
              <button
                type="button"
                onClick={handleBuyNow}
                disabled={isPreparingCheckout || product.inStock === false}
                className={`${isAdded ? "w-full" : "w-[70%]"} flex items-center justify-center rounded-full bg-[#640C0C] py-2.5 text-[13px] font-medium text-white transition-all duration-300 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60`}
              >
                {isPreparingCheckout ? <Loader2 className="h-4 w-4 animate-spin" aria-label="Preparing checkout" /> : "Buy Now"}
              </button>
            ) : (
              <Link
                href={productUrl}
                className={`${isAdded ? "w-full" : "w-[70%]"} flex items-center justify-center rounded-full bg-[#640C0C] py-2.5 text-[13px] font-medium text-white transition-all duration-300 hover:opacity-90`}
              >
                Buy Now
              </Link>
            )}
            {!isAdded && (
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isAdding || (showServerCartState && isCartSyncPending)}
                aria-label="Add to cart"
                aria-busy={isAdding}
                className="grid w-[30%] place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-[#640C0C] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isAdding ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                ) : (
                  <img src="/shopping-bag.svg" alt="cart" className="h-5 w-5 brightness-0 invert opacity-80" />
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Variant Selection Modal */}
      <ProductVariantModal
        productId={product.id}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAddToCart={handleModalAddToCart}
        isLoading={isAdding}
      />
    </>
  );
}
