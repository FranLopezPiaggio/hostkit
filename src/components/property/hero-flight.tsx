"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ArrowDown, MapPin, SkipForward } from "lucide-react";

const INTRO_MS = 2200;

type HeroFlightProps = {
  slug: string;
  name: string;
  address: string;
  image: string;
};

function AerialMap() {
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="aerial-grid"
          width="4"
          height="4"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 4 0 L 0 0 0 4"
            fill="none"
            stroke="#D6D1C7"
            strokeWidth="0.15"
          />
        </pattern>
      </defs>
      <rect width="100" height="100" fill="#EFEBE3" />
      <rect width="100" height="100" fill="url(#aerial-grid)" />
      <path
        d="M6 18 L58 10 L88 34 L82 82 L30 92 L9 64 Z"
        fill="#E3E8DC"
        stroke="#BFC9B8"
        strokeWidth="0.4"
      />
      <path
        d="M20 74 C35 68 52 70 72 58"
        fill="none"
        stroke="#D8D3C8"
        strokeWidth="3"
      />
      <rect
        x="34"
        y="26"
        width="32"
        height="24"
        rx="1.4"
        fill="#F8F5EF"
        stroke="#8C867C"
        strokeWidth="0.5"
      />
      <path
        d="M34 38 L50 31 L66 38"
        fill="none"
        stroke="#A89F91"
        strokeWidth="0.4"
      />
      <rect
        x="62"
        y="55"
        width="14"
        height="9"
        rx="1.6"
        fill="#CBD9DA"
        stroke="#9FB1B2"
        strokeWidth="0.4"
      />
      <path
        d="M29 55 L38 50 L47 55 L47 62 L29 62 Z"
        fill="#E9E1D4"
        stroke="#B6AB9A"
        strokeWidth="0.35"
      />
      <circle cx="50" cy="38" r="1.8" fill="#6B2737" />
      <circle cx="50" cy="38" r="3.6" fill="#6B2737" opacity="0.18" />
    </svg>
  );
}

export function HeroFlight({ slug, name, address, image }: HeroFlightProps) {
  const [ready, setReady] = useState(false);
  const storageKey = `hostkit:intro:${slug}`;

  useEffect(() => {
    const seen =
      window.sessionStorage.getItem(storageKey) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (seen) {
      const frame = window.requestAnimationFrame(() => setReady(true));
      return () => window.cancelAnimationFrame(frame);
    }

    const timer = window.setTimeout(() => {
      window.sessionStorage.setItem(storageKey, "1");
      setReady(true);
    }, INTRO_MS);

    return () => window.clearTimeout(timer);
  }, [storageKey]);

  function skip() {
    window.sessionStorage.setItem(storageKey, "1");
    setReady(true);
  }

  return (
    <section className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden bg-on-surface text-white">
      <noscript>
        <style>{`[data-hero-content]{opacity:1!important;transform:none!important}[data-hero-map]{display:none!important}`}</style>
      </noscript>

      <div
        className={`absolute inset-0 transition-transform duration-[2400ms] ease-[cubic-bezier(0.2,0,0,1)] ${
          ready ? "scale-100" : "scale-110"
        }`}
      >
        <Image
          src={image}
          alt={`Frente de ${name}`}
          fill
          priority
          sizes="100vw"
          className={`object-cover transition-opacity duration-[1600ms] ${
            ready ? "opacity-100" : "opacity-50"
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-on-surface/90 via-on-surface/25 to-on-surface/70" />
      </div>

      <div
        data-hero-map
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-[transform,opacity] duration-[2200ms] ease-[cubic-bezier(0.2,0,0,1)] ${
          ready ? "scale-[2.8] opacity-0" : "scale-100 opacity-100"
        }`}
        style={{ transformOrigin: "52% 44%" }}
      >
        <AerialMap />
      </div>

      <header className="relative z-10 flex items-start justify-between px-5 pt-6">
        <p className="font-mono text-label-md uppercase tracking-[0.22em] text-white/80">
          {name}
        </p>
        {!ready && (
          <button
            type="button"
            onClick={skip}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/30 px-3 py-1.5 text-label-sm text-white/90 transition-colors duration-150 hover:bg-white/10"
          >
            <SkipForward className="size-3.5" aria-hidden="true" />
            Saltar
          </button>
        )}
      </header>

      <div
        data-hero-content
        className={`relative z-10 px-5 pb-10 transition-all duration-500 ${
          ready ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
        }`}
      >
        <div className="mb-3 inline-flex items-center gap-1.5 text-label-sm text-white/75">
          <MapPin className="size-3.5" aria-hidden="true" />
          {address}
        </div>
        <h1 className="max-w-md font-display text-display-lg-mobile font-semibold leading-tight sm:text-display-lg">
          Bienvenidos a {name}
        </h1>
        <p className="mt-3 max-w-sm text-body-lg text-white/85">
          Tu estadía, sin fricciones: la casa, los servicios y la cava en un
          solo lugar.
        </p>
        {ready && (
          <a
            href="#contenido"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-label-lg text-on-surface transition-colors duration-150 hover:bg-surface-subtle"
          >
            Recorrer la casa
            <ArrowDown className="size-4" aria-hidden="true" />
          </a>
        )}
      </div>
    </section>
  );
}
