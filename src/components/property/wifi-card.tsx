"use client";

import { useState } from "react";
import { Check, Copy, Wifi } from "lucide-react";

type WifiCardProps = {
  ssid: string;
  password: string;
};

export function WifiCard({ ssid, password }: WifiCardProps) {
  const [copied, setCopied] = useState(false);

  async function copyPassword() {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="rounded-lg border border-outline-variant bg-surface-card p-4">
      <div className="flex items-center gap-2 text-on-surface-variant">
        <Wifi className="size-4" aria-hidden="true" />
        <span className="text-label-sm uppercase tracking-wide">
          Wi-Fi de la casa
        </span>
      </div>
      <p className="mt-2 font-display text-headline-md text-on-surface">
        {ssid}
      </p>
      <div className="mt-3 flex items-center justify-between gap-3 rounded-md bg-surface-subtle px-3 py-2">
        <code className="truncate font-mono text-mono-md text-on-surface">
          {password}
        </code>
        <button
          type="button"
          onClick={copyPassword}
          aria-label={copied ? "Clave copiada" : "Copiar clave del Wi-Fi"}
          className="inline-flex items-center gap-1.5 rounded-full border border-outline px-2.5 py-1 text-label-sm text-on-surface-variant transition-colors duration-150 hover:bg-surface-card"
        >
          {copied ? (
            <Check className="size-3.5 text-secondary" aria-hidden="true" />
          ) : (
            <Copy className="size-3.5" aria-hidden="true" />
          )}
          {copied ? "Copiada" : "Copiar"}
        </button>
      </div>
      <span aria-live="polite" className="sr-only">
        {copied ? "Clave copiada al portapapeles" : ""}
      </span>
    </div>
  );
}
