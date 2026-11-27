"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type HeroNavLink = {
  label: string;
  href: string;
};

export interface VideoHeroNavProps {
  storeName?: string;
  logoHref?: string;
  links?: HeroNavLink[];
  showActions?: boolean;
  className?: string;
}

export const DEFAULT_HERO_NAV_LINKS: HeroNavLink[] = [
  { label: "Shop", href: "/products" },
  { label: "Collections", href: "/collections" },
  { label: "Our Craft", href: "/pages/our-craft" },
  { label: "Stories", href: "/pages/journal" },
  { label: "About", href: "/pages/about" },
];

/**
 * Top overlay navigation bar:
 * Absolutely positioned at the top of the video hero, sitting above the video
 * and the dimming layer. On desktop, shows horizontal brand, links and actions;
 * on narrow viewports, collapses into an accessible mobile menu.
 */
export function VideoHeroNav({
  storeName = "ATELIER",
  logoHref = "/",
  links = DEFAULT_HERO_NAV_LINKS,
  showActions = true,
  className,
}: VideoHeroNavProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close mobile drawer on Escape key
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  // Lock background scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  return (
    <header
      data-overlay="top-nav"
      className={cn(
        "absolute top-0 left-0 right-0 z-30 w-full transition-all duration-200",
        "border-b border-white/10 bg-gradient-to-b from-black/60 to-transparent",
        className,
      )}
    >
      <div className="pt-container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 sm:h-24">
          {/* Brand Logo / Name */}
          <div className="flex items-center gap-3">
            <Link
              href={logoHref}
              className="text-xl sm:text-2xl font-extrabold tracking-widest uppercase font-heading text-white hover:text-white/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-sm"
            >
              {storeName}
            </Link>
          </div>

          {/* Desktop Navigation Links */}
          <nav
            aria-label="Hero navigation"
            className="hidden md:flex items-center gap-7 lg:gap-9 text-sm font-medium tracking-wide text-white/90"
          >
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="hover:text-white transition-colors duration-150 py-1 relative group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-sm"
              >
                <span>{link.label}</span>
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-white scale-x-0 group-hover:scale-x-100 transition-transform duration-200 origin-left" />
              </Link>
            ))}
          </nav>

          {/* Desktop Right Actions */}
          <div className="hidden md:flex items-center gap-4 text-white">
            {showActions && (
              <>
                <Link
                  href="/search"
                  aria-label="Search catalog"
                  className="p-2 rounded-full hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Search className="w-5 h-5 text-white/90" />
                </Link>
                <Link
                  href="/account"
                  aria-label="Customer account"
                  className="p-2 rounded-full hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <User className="w-5 h-5 text-white/90" />
                </Link>
                <Link
                  href="/cart"
                  aria-label="Shopping bag"
                  className="p-2 rounded-full hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <ShoppingBag className="w-5 h-5 text-white/90" />
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Trigger */}
          <div className="flex md:hidden items-center gap-2">
            {showActions && (
              <Link
                href="/cart"
                aria-label="Shopping bag"
                className="p-2 rounded-full text-white hover:bg-white/10 transition-colors"
              >
                <ShoppingBag className="w-5 h-5" />
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open mobile menu"
              aria-expanded={mobileMenuOpen}
              className="p-2 rounded-full text-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="fixed inset-0 z-50 md:hidden flex flex-col bg-[#141210]/95 backdrop-blur-xl text-white animate-in fade-in duration-200"
        >
          {/* Mobile Drawer Header */}
          <div className="flex items-center justify-between px-6 h-20 border-b border-white/10">
            <span className="text-xl font-extrabold tracking-widest uppercase font-heading">
              {storeName}
            </span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close mobile menu"
              className="p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Mobile Navigation Links */}
          <nav className="flex-1 overflow-y-auto px-6 py-8 flex flex-col gap-6 text-lg font-medium">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="hover:text-white text-white/80 transition-colors py-1 border-b border-white/5"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Mobile Footer Actions */}
          <div className="p-6 border-t border-white/10 flex items-center justify-around text-sm text-white/80">
            <Link
              href="/search"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 hover:text-white"
            >
              <Search className="w-4 h-4" />
              <span>Search</span>
            </Link>
            <Link
              href="/account"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 hover:text-white"
            >
              <User className="w-4 h-4" />
              <span>Account</span>
            </Link>
            <Link
              href="/cart"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 hover:text-white"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Bag</span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
