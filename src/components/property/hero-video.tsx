"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ExternalLink, MapPin } from "lucide-react";

type HeroVideoProps = {
  name: string;
  address: string;
  addressUrl?: string | null;
  video?: string | null;
  poster: string;
};

export function HeroVideo({
  name,
  address,
  addressUrl,
  video,
  poster,
}: HeroVideoProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [reduced, setReduced] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const frame = window.requestAnimationFrame(() =>
      setReduced(media.matches),
    );
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    const el = videoRef.current;
    if (!section || !el || reduced || failed) return;

    let raf = 0;

    const update = () => {
      if (!el.duration || Number.isNaN(el.duration)) return;
      const total = section.offsetHeight - window.innerHeight;
      const top = section.getBoundingClientRect().top;
      const progress = total <= 0 ? 0 : Math.min(Math.max(-top / total, 0), 1);
      el.currentTime = progress * el.duration;
    };

    const schedule = () => {
      window.cancelAnimationFrame(raf);
      raf = window.requestAnimationFrame(update);
    };

    el.addEventListener("loadedmetadata", update);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    update();

    return () => {
      window.cancelAnimationFrame(raf);
      el.removeEventListener("loadedmetadata", update);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [reduced, failed]);

  const showVideo = Boolean(video) && !reduced && !failed;

  return (
    <section ref={sectionRef} className="relative h-[220svh] bg-on-surface">
      <div className="sticky top-0 flex h-svh flex-col justify-center overflow-hidden text-white">
        {showVideo ? (
          <video
            ref={videoRef}
            src={video ?? undefined}
            poster={poster}
            muted
            playsInline
            preload="auto"
            onError={() => setFailed(true)}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <Image
            src={poster}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        )}

        <div className="absolute inset-0 bg-on-surface/80" />

        <div className="relative z-10 px-6">
          <p className="font-mono text-label-md uppercase tracking-[0.22em] text-white/70">
            {name}
          </p>
          <h1 className="mt-3 max-w-xl font-display text-display-lg-mobile font-semibold leading-tight sm:text-display-lg">
            Bienvenidos a {name}
          </h1>
          <div className="mt-2 flex items-center gap-1.5 text-label-sm text-white/75">
            <MapPin className="size-3.5" aria-hidden="true" />
            {address}
          </div>
          <p className="mt-3 max-w-md text-body-lg text-white/85">
            Tu estadía, sin fricciones: la casa, los servicios y la cava en un
            solo lugar.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href="#contenido"
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-label-lg text-on-surface transition-colors duration-150 hover:bg-surface-subtle"
            >
              Recorrer la casa
              <ArrowDown className="size-4" aria-hidden="true" />
            </a>
            {addressUrl && (
              <a
                href={addressUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-white/30 px-4 py-2.5 text-label-md text-white/90 transition-colors duration-150 hover:bg-white/10"
              >
                <MapPin className="size-4" aria-hidden="true" />
                Cómo llegar
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
