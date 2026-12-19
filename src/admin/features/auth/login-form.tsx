"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { apiErrorBody, fieldErrors } from "../../store/api-errors";
import { usePostV1AdminSessionLoginMutation } from "../../store/api.generated";
import { pathAfterSignIn, safeNext } from "./auth-api";

const MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: "That email and password don't match an account.",
  ACCOUNT_DISABLED: "This account is disabled. Ask an Owner to re-enable it.",
  RATE_LIMITED: "Too many attempts. Wait a minute and try again.",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginForm({
  defaultEmail,
  defaultPassword,
  title = "Sign in",
  subtitle = "Use your staff account.",
  defaultNext,
}: {
  defaultEmail?: string;
  defaultPassword?: string;
  title?: string;
  subtitle?: string;
  defaultNext?: string;
}) {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"), defaultNext ?? "/admin");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrs, setFieldErrs] = useState<{ email?: string; password?: string }>({});
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const [login, { isLoading: pending, isSuccess }] = usePostV1AdminSessionLoginMutation();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");

    const nextFieldErrs: { email?: string; password?: string } = {};
    if (!email) {
      nextFieldErrs.email = "Email is required.";
    } else if (!EMAIL_RE.test(email)) {
      nextFieldErrs.email = "Enter a valid email address (for example, name@example.com).";
    }
    if (!password) {
      nextFieldErrs.password = "Password is required.";
    }

    setError(null);
    if (nextFieldErrs.email || nextFieldErrs.password) {
      setFieldErrs(nextFieldErrs);
      if (nextFieldErrs.email) emailRef.current?.focus();
      else passwordRef.current?.focus();
      return;
    }

    setFieldErrs({});
    try {
      const { status } = await login({
        body: { email, password },
      }).unwrap();
      const target = pathAfterSignIn(status, next);
      if (status === "authenticated") {
        // Full navigation bypasses any stale App Router redirect cache from when the user was signed out.
        window.location.replace(target);
      } else {
        router.replace(target);
      }
    } catch (err) {
      const body = apiErrorBody(err);
      const serverFields = fieldErrors(err);
      if (serverFields.email?.[0] || serverFields.password?.[0]) {
        const mapped = {
          ...(serverFields.email?.[0] ? { email: serverFields.email[0] } : {}),
          ...(serverFields.password?.[0] ? { password: serverFields.password[0] } : {}),
        };
        setFieldErrs(mapped);
        if (mapped.email) emailRef.current?.focus();
        else passwordRef.current?.focus();
        return;
      }
      setError((body && MESSAGES[body.code]) ?? body?.message ?? "Sign-in failed.");
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      <div className="space-y-1">
        <h1 className="text-2xl font-medium tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </div>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <FieldGroup>
        <Field data-invalid={!!fieldErrs.email || undefined}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            ref={emailRef}
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            defaultValue={defaultEmail}
            aria-invalid={!!fieldErrs.email}
            onChange={() => {
              if (fieldErrs.email) setFieldErrs((prev) => ({ ...prev, email: undefined }));
            }}
            required
            autoFocus
          />
          <FieldError>{fieldErrs.email}</FieldError>
        </Field>
        <Field data-invalid={!!fieldErrs.password || undefined}>
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <Input
            ref={passwordRef}
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            defaultValue={defaultPassword}
            aria-invalid={!!fieldErrs.password}
            onChange={() => {
              if (fieldErrs.password) setFieldErrs((prev) => ({ ...prev, password: undefined }));
            }}
            required
          />
          <FieldError>{fieldErrs.password}</FieldError>
        </Field>
      </FieldGroup>
      <Button type="submit" size="lg" className="w-full" disabled={pending || isSuccess}>
        {pending || isSuccess ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
