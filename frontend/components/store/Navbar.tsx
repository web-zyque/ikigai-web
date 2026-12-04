"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FaLinkedin, FaInstagram, FaFacebook } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import { Search, X } from "lucide-react";
import { AuthButton } from "./AuthButton";
import SearchBar from "./SearchBar";
import { useCartTotalItems } from "@/stores/cart-store";
import { useMe } from "@/hooks/auth";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "Products", href: "/products" },
  { label: "About us", href: "/about" },
  { label: "Contact us", href: "/contact" },
];

const socials = [
  { name: "Instagram", icon: FaInstagram, href: "" },
  { name: "Twitter", icon: FaXTwitter, href: "" },
  { name: "LinkedIn", icon: FaLinkedin, href: "" },
  { name: "Facebook", icon: FaFacebook, href: "" },
];

function CartIcon() {
  const itemCount = useCartTotalItems();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <Link href="/cart" className="relative group flex h-10 w-10 items-center justify-center rounded-full bg-white/5 border border-white/10 transition-colors hover:bg-white/10">
      <img src="/shopping-bag.svg" alt="cart" className="h-4 w-4 brightness-0 invert opacity-90 transition-opacity" />
      {isMounted && itemCount > 0 && (
        <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#640C0C] text-[9px] font-bold text-white shadow-sm shadow-black">
          {itemCount}
        </span>
      )}
    </Link>
  );
}

export default function Navbar() {
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Close search modal on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsSearchOpen(false);
    };
    
    if (isSearchOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }
    
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [isSearchOpen]);

  return (
    <>
      <header className="w-full border-b border-white/5 bg-black">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-12">
          <Link href="/" className="flex items-center gap-2 text-xl font-bold text-white">
            <Image src="/images/logo.png" alt="IKIGAI" height={32} width={32} />
            IKIGAI
          </Link>

          <nav className="hidden gap-10 text-xs text-white/80 md:flex">
            {navLinks.map((l) => (
              <Link key={l.label} href={l.href} className="transition-colors hover:text-white">
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-4 text-xs">
            <button
              onClick={() => setIsSearchOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 border border-white/10 transition-colors hover:bg-white/10"
              aria-label="Search products"
            >
              <Search className="h-4 w-4 text-white/90" />
            </button>
            <CartIcon />
            <AuthButton />
          </div>
        </div>
      </header>

      {/* Search Modal */}
      {isSearchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            onClick={() => setIsSearchOpen(false)}
          />
          <div className="relative w-full max-w-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Search Products</h2>
              <button
                onClick={() => setIsSearchOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                aria-label="Close search"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <SearchBar className="w-full" />
          </div>
        </div>
      )}
    </>
  );
}
