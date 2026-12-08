"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { href } from "../../lib/links";
import type { MarketRef } from "../../lib/market";
import { Icon } from "../storefront/icon";

export function HeaderInlineSearch({
  market,
  placeholder,
  label,
}: {
  market: MarketRef;
  placeholder: string;
  label: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();
    const base = href(market, "/search");
    router.push(q ? `${base}?q=${encodeURIComponent(q)}` : base);
  }

  return (
    <form onSubmit={onSubmit} className="relative hidden flex-1 max-w-md items-center md:flex">
      <label className="sr-only" htmlFor="header-inline-search">
        {label}
      </label>
      <span className="pointer-events-none absolute left-3.5 text-[#D6C0AA]" aria-hidden="true">
        <Icon name="search" size="sm" />
      </span>
      <input
        id="header-inline-search"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded border border-[#B89C82]/50 bg-[#533A2A] py-2 pr-4 pl-10 text-sm text-[#F6E1CE] placeholder:text-[#D6C0AA] focus:border-[#F6E1CE] focus:ring-1 focus:ring-[#F6E1CE] focus:outline-none"
      />
    </form>
  );
}
