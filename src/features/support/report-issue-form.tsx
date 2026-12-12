"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { href } from "../../lib/links";
import type { MarketRef } from "../../lib/market";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const CHANNEL = process.env.NEXT_PUBLIC_CHANNEL ?? "web";

const CATEGORIES = [
  "Order & Delivery",
  "Payment",
  "Product Issue",
  "Website Bug",
  "Account",
  "Other",
];

export function ReportIssueForm({ market }: { market: MarketRef }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]!);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [pageUrl, setPageUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/v1/store/issues`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-market": market.market,
          "x-locale": market.locale,
          "x-channel": CHANNEL,
          ...(typeof window !== "undefined" ? { "x-tenant-host": window.location.host } : {}),
        },
        body: JSON.stringify({
          reporterName: name.trim() || null,
          reporterEmail: email.trim(),
          orderNumber: orderNumber.trim() || null,
          category,
          title: title.trim(),
          description: description.trim(),
          pageUrl: pageUrl.trim() || (typeof window !== "undefined" ? window.location.href : null),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
      if (!res.ok) {
        setError(data.message ?? "Could not submit your issue report. Please check your details and try again.");
        return;
      }
      setSubmittedId(data.id ?? "submitted");
      setTitle("");
      setDescription("");
      setOrderNumber("");
      setPageUrl("");
    } catch {
      setError("Network error while submitting your report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedId) {
    return (
      <div className="rounded-xl border border-[#E6DFD5] bg-white p-8 space-y-4">
        <span className="inline-block rounded-full bg-[#006E65]/10 px-3 py-1 text-xs font-semibold text-[#006E65]">
          Report received
        </span>
        <h2 className="font-heading text-2xl font-semibold text-[#1F1A17]">Thank you for letting us know.</h2>
        <p className="text-sm leading-relaxed text-[#6B625C]">
          Our store support team has received your issue report (Reference:{" "}
          <span className="font-mono text-xs text-[#1F1A17]">{submittedId}</span>) and will follow up at{" "}
          <strong className="text-[#1F1A17]">{email}</strong>.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={() => setSubmittedId(null)}
            className="rounded-lg bg-[#4D0F28] px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            Report another issue
          </button>
          <Link
            href={href(market, "/products")}
            className="rounded-lg border border-[#E6DFD5] bg-white px-5 py-2.5 text-sm font-semibold text-[#1F1A17]! hover:border-[#4D0F28]"
          >
            Continue shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-[#E6DFD5] bg-white p-6 sm:p-8 space-y-5">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="issue-name" className="block text-xs font-semibold uppercase tracking-wider text-[#6B625C]">
            Your name (optional)
          </label>
          <input
            id="issue-name"
            type="text"
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Nusrat Jahan"
            className="w-full rounded-lg border border-[#E6DFD5] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1F1A17] focus:border-[#4D0F28] focus:outline-none"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="issue-email" className="block text-xs font-semibold uppercase tracking-wider text-[#6B625C]">
            Email address *
          </label>
          <input
            id="issue-email"
            type="email"
            required
            maxLength={160}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-lg border border-[#E6DFD5] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1F1A17] focus:border-[#4D0F28] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="issue-category" className="block text-xs font-semibold uppercase tracking-wider text-[#6B625C]">
            Issue category *
          </label>
          <select
            id="issue-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-lg border border-[#E6DFD5] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1F1A17] focus:border-[#4D0F28] focus:outline-none"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="issue-order" className="block text-xs font-semibold uppercase tracking-wider text-[#6B625C]">
            Order number (optional)
          </label>
          <input
            id="issue-order"
            type="text"
            maxLength={60}
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="e.g. ORD-1042"
            className="w-full rounded-lg border border-[#E6DFD5] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1F1A17] focus:border-[#4D0F28] focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="issue-title" className="block text-xs font-semibold uppercase tracking-wider text-[#6B625C]">
          Summary *
        </label>
        <input
          id="issue-title"
          type="text"
          required
          minLength={3}
          maxLength={160}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Brief description of the issue"
          className="w-full rounded-lg border border-[#E6DFD5] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1F1A17] focus:border-[#4D0F28] focus:outline-none"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="issue-desc" className="block text-xs font-semibold uppercase tracking-wider text-[#6B625C]">
          Details *
        </label>
        <textarea
          id="issue-desc"
          required
          minLength={10}
          maxLength={4000}
          rows={5}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Please include what happened, any error message, or steps to reproduce..."
          className="w-full rounded-lg border border-[#E6DFD5] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1F1A17] focus:border-[#4D0F28] focus:outline-none"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="issue-url" className="block text-xs font-semibold uppercase tracking-wider text-[#6B625C]">
          Page URL (optional)
        </label>
        <input
          id="issue-url"
          type="text"
          maxLength={500}
          value={pageUrl}
          onChange={(e) => setPageUrl(e.target.value)}
          placeholder="https://..."
          className="w-full rounded-lg border border-[#E6DFD5] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1F1A17] focus:border-[#4D0F28] focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center justify-center rounded-lg bg-[#4D0F28] px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {submitting ? "Submitting…" : "Submit Issue Report"}
      </button>
    </form>
  );
}
