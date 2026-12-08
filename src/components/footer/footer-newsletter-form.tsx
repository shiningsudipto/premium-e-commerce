"use client";

import { useActionState, useId } from "react";
import { useTranslations } from "next-intl";
import { subscribeToLetter, type SubscribeState } from "../../blocks/letters/actions";

export function FooterNewsletterForm({
  placeholder = "you@yourbrand.com",
  buttonLabel = "Join",
  accentColor,
  accentTextColor,
}: {
  placeholder?: string;
  buttonLabel?: string;
  accentColor?: string;
  accentTextColor?: string;
}) {
  const [state, action, pending] = useActionState<SubscribeState, FormData>(subscribeToLetter, {
    status: "idle",
    email: "",
  });
  const t = useTranslations("newsletter");
  const id = useId();
  const invalid = state.status === "invalid";

  if (state.status === "subscribed" || state.status === "pending") {
    return (
      <p className="text-sm text-[#F6E1CE]" role="status">
        {state.status === "pending" ? t("confirmEmail", { email: state.email }) : t("subscribed")}
      </p>
    );
  }

  return (
    <form action={action} className="space-y-2 pt-1" noValidate>
      <div className="flex items-center gap-2">
        <label htmlFor={id} className="sr-only">
          Email address
        </label>
        <input
          id={id}
          name="email"
          type="email"
          required
          defaultValue={state.email}
          placeholder={placeholder}
          aria-invalid={invalid || undefined}
          className="min-w-0 flex-1 rounded border border-[#B89C82]/60 bg-[#533A2A] px-3.5 py-2.5 text-sm text-[#F6E1CE] placeholder:text-[#D6C0AA] focus:border-[#F6E1CE] focus:ring-1 focus:ring-[#F6E1CE] focus:outline-none"
        />
        <button
          type="submit"
          disabled={pending}
          style={{
            ...(accentColor ? { backgroundColor: accentColor } : {}),
            ...(accentTextColor ? { color: accentTextColor } : {}),
          }}
          className="shrink-0 rounded bg-[#F6E1CE] px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-[#2A2522] transition-colors duration-150 hover:opacity-90 disabled:opacity-60"
        >
          {pending ? "…" : buttonLabel}
        </button>
      </div>
      {invalid && (
        <p className="text-xs text-[#FFECEF]" role="alert">
          {t("invalid")}
        </p>
      )}
    </form>
  );
}
