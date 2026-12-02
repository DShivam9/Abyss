"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { ArcHoverText } from "./ArcHoverLink";
import "./release-updates-form.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface ReleaseUpdatesFormProps {
  variant?: "inline" | "stacked";
  showConsent?: boolean;
  confirmedMessage?: string;
}

export function ReleaseUpdatesForm({
  variant = "stacked",
  showConsent = true,
  confirmedMessage,
}: ReleaseUpdatesFormProps) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "error" | "submitted">("idle");

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = email.trim();
    if (!EMAIL_PATTERN.test(trimmed)) {
      setStatus("error");
      return;
    }
    setStatus("submitted");
    setEmail("");
  };

  if (status === "submitted") {
    const message =
      confirmedMessage ??
      (variant === "inline"
        ? "You're on the list. We'll only write when new drops land."
        : "You're on the list.");

    return (
      <div className={`release-updates-confirmed is-${variant}`} role="status" aria-live="polite">
        {variant === "stacked" && <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={1.9} />}
        <span>{message}</span>
      </div>
    );
  }

  return (
    <form className={`release-updates-form is-${variant}`} onSubmit={handleSubmit} noValidate>
      {variant === "inline" ? (
        <div className={`release-updates-inline-row ${status === "error" ? "is-error" : ""}`}>
          <input
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (status === "error") setStatus("idle");
            }}
            placeholder="you@domain.com"
            aria-label="Email address for Abyss updates"
            autoComplete="email"
            className="release-updates-inline-input"
          />
          <button type="submit" className="release-updates-inline-submit">
            <ArcHoverText left="I'm" right="in" />
          </button>
        </div>
      ) : (
        <>
          <input
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (status === "error") setStatus("idle");
            }}
            placeholder="you@domain.com"
            aria-label="Email address for Abyss updates"
            autoComplete="email"
            className="release-updates-stacked-input"
          />
          {status === "error" && (
            <p className="release-updates-error" role="alert">
              Enter a valid email address.
            </p>
          )}
          <button type="submit" className="release-updates-stacked-submit">
            I&apos;m in
          </button>
        </>
      )}

      {variant === "inline" && status === "error" && (
        <span className="release-updates-error" role="alert">
          Enter a valid email address.
        </span>
      )}

      {showConsent && (
        <p className="release-updates-consent">
          By subscribing, you agree to our{" "}
          <Link href="/privacy-policy" className="release-updates-consent-link">
            Privacy Policy
          </Link>
          .
        </p>
      )}
    </form>
  );
}
