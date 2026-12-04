"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, useEffect, useMemo } from "react";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { Inter } from "next/font/google";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useIsInCart } from "@/stores/cart-store";
import { useMe } from "@/hooks/auth/use-me";
import { useServerCart } from "@/hooks/use-server-cart";
import { useToastStore } from "@/stores/toast-store";
import { useStoreProducts } from "@/hooks/use-store-products";
import { useCart } from "@/hooks/use-cart";
import { mapProductsToStoreProducts } from "@/lib/product-mapper";
import { saveBuyNowSelection } from "@/lib/buy-now-checkout";
import ProductVariantModal from "./ProductVariantModal";

const inter = Inter({ subsets: ["latin"] });

export default function BestSellers() {
  const { addToCart } = useCart();
  const addToast = useToastStore((state) => state.addToast);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const { data: apiData, isLoading } = useStoreProducts({ limit: 20 });

  const products = useMemo(() => {
    if (!apiData?.products || apiData.products.length === 0) return [];
    
    return mapProductsToStoreProducts(apiData.products).slice(0, 10);
  }, [apiData]);

  const checkScroll = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(Math.ceil(scrollLeft + clientWidth) < scrollWidth - 10);
    }
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener("resize", checkScroll);
    return () => window.removeEventListener("resize", checkScroll);
  }, []);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const { scrollLeft, clientWidth } = scrollRef.current;
      const scrollTo =
        direction === "left"
          ? scrollLeft - clientWidth * 0.8
          : scrollLeft + clientWidth * 0.8;
      scrollRef.current.scrollTo({ left: scrollTo, behavior: "smooth" });
    }
  };

  return (
    <section className="bg-black text-white py-12 relative">
      <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-12 relative">
        <div className="mb-8 flex items-center justify-between">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">Best Selling Products</h2>
          <Link
            href="/products"
            className="shrink-0 text-sm font-semibold text-[#640C0C] transition-opacity hover:opacity-80"
          >
            View All
          </Link>
        </div>

        <div className="relative group">
          <div className={`pointer-events-none absolute left-0 top-0 z-10 h-full w-12 sm:w-20 bg-gradient-to-r from-black via-black/80 to-transparent transition-opacity duration-300 ${canScrollLeft ? 'opacity-100' : 'opacity-0'}`} />
          <div className={`pointer-events-none absolute right-0 top-0 z-10 h-full w-12 sm:w-20 bg-gradient-to-l from-black via-black/80 to-transparent transition-opacity duration-300 ${canScrollRight ? 'opacity-100' : 'opacity-0'}`} />

          <button
            onClick={() => scroll("left")}
            className={`absolute -left-2 sm:-left-4 top-1/2 z-20 -translate-y-1/2 grid h-10 w-10 place-items-center rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white transition-all hover:bg-[#640C0C] ${canScrollLeft ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'}`}
            aria-label="Scroll left"
          >
            <FaChevronLeft className="h-4 w-4 pr-0.5" />
          </button>

          <button
            onClick={() => scroll("right")}
            className={`absolute -right-2 sm:-right-4 top-1/2 z-20 -translate-y-1/2 grid h-10 w-10 place-items-center rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white transition-all hover:bg-[#640C0C] ${canScrollRight ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'}`}
            aria-label="Scroll right"
          >
            <FaChevronRight className="h-4 w-4 pl-0.5" />
          </button>

          <div
            ref={scrollRef}
            onScroll={checkScroll}
            className="flex gap-4 overflow-x-auto snap-x snap-mandatory scrollbar-hide pt-4 pb-4 items-stretch"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {isLoading ? (
              <div className="w-full flex items-center justify-center py-20">
                <Loader2 className="h-8 w-8 text-[#640C0C] animate-spin" />
              </div>
            ) : products.length === 0 ? (
              <div className="w-full flex items-center justify-center py-20 text-white/60">
                <p className="text-sm">No products available at the moment.</p>
              </div>
            ) : (
              products.map((product) => <BestSellerCard key={product.id} product={product} addToCart={addToCart} addToast={addToast} />)
            )}

            <div className={`${inter.className} snap-start shrink-0 pl-4 pr-12 self-stretch flex items-center justify-center`}>
              <Link
                href="/products"
                className="group flex items-center gap-2 rounded-full bg-[#640C0C] px-6 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 whitespace-nowrap"
              >
                Show All
                <FaChevronRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// Separate card component to use hook per product
function BestSellerCard({ 
  product, 
  addToCart,
  addToast 
}: { 
  product: any; 
  addToCart: (p: any, qty?: number) => void;
  addToast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const router = useRouter();
  const { data: user } = useMe();
  const { data: serverCart } = useServerCart({ enabled: !!user });
  const { addToCartAndWait, isCartSyncPending } = useCart();
  const isInGuestCart = useIsInCart(product.id);
  const isInServerCart = serverCart?.items.some(
    (item) => String(item.productId) === String(product.id),
  ) ?? false;
  const isAdded = user ? isInServerCart : isInGuestCart;
  const [isPreparingCheckout, setIsPreparingCheckout] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const buyNowInFlight = useRef(false);
  const addInFlight = useRef(false);

  // Check if product has variants (sizes or colors)
  const hasVariants = (product.sizes && product.sizes.length > 0) || !!product.color;

  const handleBuyNow = () => {
    if (buyNowInFlight.current || product.inStock === false) return;
    
    // If product has variants, redirect to product page for Buy Now
    if (hasVariants) {
      router.push(`/products/${product.id}`);
      return;
    }
    
    buyNowInFlight.current = true;
    setIsPreparingCheckout(true);
    saveBuyNowSelection({ productId: String(product.id), variantId: null, quantity: 1 });
    router.push("/checkout");
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    // If product has variants, open modal
    if (hasVariants) {
      setIsModalOpen(true);
      return;
    }

    // Direct add for products without variants
    if (isAdded || addInFlight.current || isCartSyncPending) return;
    
    if (!user) {
      // Guest cart
      addToCart({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        acceptCod: product.acceptCod,
        acceptUpi: product.acceptUpi,
      }, 1);
      addToast("Added to the cart successfully", "success");
      return;
    }
    
    // Authenticated cart
    addInFlight.current = true;
    setIsAdding(true);
    void addToCartAndWait({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      acceptCod: product.acceptCod,
      acceptUpi: product.acceptUpi,
    }, 1).then((added) => {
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
    if (addInFlight.current || isCartSyncPending) return;
    
    if (!user) {
      // Guest cart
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
    
    // Authenticated cart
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

  return (
    <>
      <div
        className={`group/card ${inter.className} snap-start shrink-0 w-[47vw] sm:w-[calc((100%-32px)/3.2)] lg:w-[calc((100%-64px)/5.2)] h-auto sm:h-[480px] flex flex-col rounded-[20px] bg-[#121212] border border-white/5 overflow-hidden hover:-translate-y-1 transition-transform duration-300`}
      >
        <Link href={`/products/${product.id}`} className="block relative w-full aspect-[3/4] bg-[#0a0a0a] shrink-0 p-4">
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className="object-contain mix-blend-screen p-4 group-hover/card:scale-110 transition-transform duration-500"
          />
        </Link>

        <div className="flex flex-col p-4 grow-0 sm:grow">
          {product.brand && (
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#992222] mb-0.5 truncate">
              {product.brand}
            </p>
          )}
          <Link href={`/products/${product.id}`}>
            <h3 className="text-[13px] font-medium text-white line-clamp-2 h-[40px] mb-1 hover:text-[#992222] transition-colors">
              {product.name}
            </h3>
          </Link>
          <p className="text-lg font-bold text-[#992222] mb-2">{product.price}</p>

          <div className="mt-0 sm:mt-auto flex w-full gap-2 font-sans transition-all duration-300">
            <button
              type="button"
              onClick={handleBuyNow}
              disabled={isPreparingCheckout || product.inStock === false}
              className="flex-1 text-center rounded-full bg-[#640C0C] py-2.5 text-[13px] font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPreparingCheckout ? <Loader2 className="mx-auto h-4 w-4 animate-spin" aria-label="Preparing checkout" /> : "Buy Now"}
            </button>
            {!isAdded && (
              <button
                onClick={handleAddToCart}
                disabled={isAdding || isCartSyncPending}
                aria-label="Add to cart"
                className="grid h-10 w-14 shrink-0 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-60"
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
