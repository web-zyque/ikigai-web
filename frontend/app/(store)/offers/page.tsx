"use client"

import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { dropsDealsService } from "@/services/drops-deals.service";
import { Loader2 } from "lucide-react";

const badgeColors: Record<string, string> = {
    NEW: "bg-cyan-950",
    "BEST SELLER": "bg-[#640C0C]",
    HOT: "bg-red-700",
};

export default function OffersPage() {
    const { data: drops, isLoading } = useQuery({
        queryKey: ["drops-deals-active"],
        queryFn: dropsDealsService.listActive,
    });

    if (isLoading) {
        return (
            <main className="min-h-screen bg-black text-white">
                <div className="flex items-center justify-center min-h-screen">
                    <Loader2 className="h-8 w-8 animate-spin text-[#640C0C]" />
                </div>
            </main>
        );
    }

    const offers = drops ?? [];

    return (
        <main className="min-h-screen bg-black text-white">
            <section className="mx-auto w-full max-w-[1400px] px-6 pt-12 pb-8 lg:px-12 lg:pt-16">     
                <div className="mb-2 flex items-center gap-2">
                    <span className="inline-block h-1 w-6 rounded-full bg-[#640C0C]" />

                    <span className="text-[10px] font-semibold uppercase tracking-widest text-[#640C0C] sm:text-xs lg:text-sm">
                        Limited Time
                    </span>
                </div>

                <div className="flex items-end justify-between gap-3">
                    <div>
                        <h1 className="text-xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
                            Latest Drops & Deals
                        </h1>

                        <p className="mt-2 max-w-2xl text-sm text-white/50 sm:text-base">
                            Explore our latest offers, new arrivals, and limited time deals.
                        </p>
                    </div>

                    <span className="shrink-0 text-xs text-white/40 sm:text-sm">
                        {offers.length} {offers.length === 1 ? 'Offer' : 'Offers'}
                    </span>
                </div>
            </section>

            {/* Offers Grid */}
            <section className="mx-auto w-full max-w-[1400px] px-6 pb-16 lg:px-12 lg:pb-24">
                {offers.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                        <p className="text-lg text-white/50">No active offers at the moment.</p>
                        <Link 
                            href="/products" 
                            className="mt-4 text-sm font-semibold text-[#640C0C] hover:opacity-80"
                        >
                            Browse All Products
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-5">
                        {offers.map((drop) => {
                            const imageUrl = drop.product?.images?.[0]?.imageUrl || "/images/placeholder.jpg";
                            const productName = drop.product?.name || "Product";
                            const productId = drop.product?.id;

                            return (
                                <Link
                                    key={drop.id}
                                    href={productId ? `/products/${productId}` : "#"}
                                    className="group relative block aspect-square w-full overflow-hidden rounded-2xl border border-white/5 bg-[#0a0a0a] transition-all duration-300 hover:-translate-y-1 hover:border-white/20 hover:shadow-2xl hover:shadow-black/70"
                                >
                                    <Image
                                        src={imageUrl}
                                        alt={productName}
                                        fill
                                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                                        className="object-contain mix-blend-screen p-4 transition-transform duration-500 group-hover:scale-105"
                                    />

                                    {/* Bottom Gradient */}
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

                                    {/* Badge */}
                                    <span
                                        className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow ${badgeColors[drop.badge] ?? "bg-[#640C0C]"
                                            }`}
                                    >
                                        {drop.badge}
                                    </span>

                                    {/* Title */}
                                    <div className="absolute bottom-0 left-0 right-0 p-4">
                                        <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-white drop-shadow">
                                            {drop.headline}
                                        </p>
                                    </div>

                                    {/* Hover Border */}
                                    <div className="pointer-events-none absolute inset-0 rounded-2xl ring-0 ring-white/0 transition-all duration-300 group-hover:ring-1 group-hover:ring-white/15" />
                                </Link>
                            );
                        })}
                    </div>
                )}
            </section>
        </main>
    );
}
