"use client";

import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { dropsDealsService } from "@/services/drops-deals.service";
import { Loader2 } from "lucide-react";

const SECTION_TITLE = "Latest Drops & Deals";

const badgeColors: Record<string, string> = {
  NEW: "bg-cyan-950",
  "BEST SELLER": "bg-[#640C0C]",
  HOT: "bg-red-700",
};

export default function Offers() {
  const { data: drops, isLoading } = useQuery({
    queryKey: ["drops-deals-active"],
    queryFn: dropsDealsService.listActive,
  });

  // Show top 4 active drops for homepage
  const displayDrops = drops?.slice(0, 4) ?? [];

  if (isLoading) {
    return (
      <section className="bg-black text-white py-12">
        <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-12 flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-[#640C0C]" />
        </div>
      </section>
    );
  }

  if (!displayDrops || displayDrops.length === 0) {
    return null; // Hide section if no active drops
  }

  return (
    <section className="bg-black text-white py-12">
      <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-12">

        <div className="mb-8">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-block h-1 w-6 rounded-full bg-[#640C0C]" />
            <span className="text-[10px] sm:text-xs lg:text-sm font-semibold uppercase tracking-widest text-[#640C0C]">
              Limited Time
            </span>
          </div>
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
              {SECTION_TITLE}
            </h2>
            <Link
              href="/offers"
              className="shrink-0 text-sm font-semibold text-[#640C0C] transition-opacity hover:opacity-80"
            >
              View All
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-4 lg:gap-5">
          {displayDrops.map((drop) => {
            const imageUrl = drop.product?.images?.[0]?.imageUrl || "/images/placeholder.jpg";
            const productName = drop.product?.name || "Product";
            const productId = drop.product?.id;

            return (
              <Link
                key={drop.id}
                href={productId ? `/products/${productId}` : "#"}
                className="group relative block w-full aspect-3/3 rounded-2xl overflow-hidden bg-[#0a0a0a] border border-white/5 transition-all duration-300 hover:-translate-y-1 hover:border-white/20 hover:shadow-2xl hover:shadow-black/70"
              >
                <Image
                  src={imageUrl}
                  alt={productName}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-contain mix-blend-screen transition-transform duration-500 group-hover:scale-105 p-4"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

                <span
                  className={`absolute top-3 left-3 ${badgeColors[drop.badge] ?? "bg-[#640C0C]"} px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full text-white shadow`}
                >
                  {drop.badge}
                </span>

                <div className="absolute bottom-0 left-0 right-0 p-4">
                  <p className="text-[13px] font-semibold text-white leading-snug line-clamp-2 drop-shadow">
                    {drop.headline}
                  </p>
                </div>

                <div className="absolute inset-0 rounded-2xl ring-0 ring-white/0 transition-all duration-300 group-hover:ring-1 group-hover:ring-white/15 pointer-events-none" />
              </Link>
            );
          })}
        </div>

      </div>
    </section>
  );
}