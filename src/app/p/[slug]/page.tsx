import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  AirVent,
  ArrowRight,
  BedDouble,
  ChefHat,
  Clock,
  Flame,
  Sparkles,
  Trophy,
  Waves,
  Wine,
  type LucideIcon,
} from "lucide-react";
import { HeroVideo } from "@/components/property/hero-video";
import { WifiCard } from "@/components/property/wifi-card";
import { getPropertyGuide } from "./data";

export const metadata: Metadata = {
  title: "Guía de la casa · hostkit",
  description:
    "Guía de la propiedad por QR: servicios, comodities, reglas y acceso a la cava sin login.",
};

const amenityIcons: Record<string, LucideIcon> = {
  pool: Waves,
  outdoor_grill: Flame,
  kitchen: ChefHat,
  bed: BedDouble,
  ac_unit: AirVent,
  tennis: Trophy,
};

function SectionTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="mb-4">
      <h2 className="font-display text-headline-lg-mobile font-semibold text-on-surface">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-1 text-body-sm text-on-surface-variant">{subtitle}</p>
      )}
    </div>
  );
}

function GuideSkeleton() {
  return (
    <main className="min-h-dvh bg-surface">
      <div className="h-[100svh] animate-pulse bg-surface-subtle" />
      <div className="mx-auto w-full max-w-2xl space-y-4 px-5 py-10">
        <div className="h-32 animate-pulse rounded-lg bg-surface-subtle" />
        <div className="h-64 animate-pulse rounded-lg bg-surface-subtle" />
      </div>
    </main>
  );
}

async function Guide({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = await getPropertyGuide(slug);

  if (!guide) notFound();

  const { property, amenities } = guide;
  const heroPoster = property.images[0] ?? "/images/lalupita/galeria-atardecer.jpg";
  const gallery = property.images.slice(1, 7);
  const wineHref = `/p/${property.slug}/carta`;

  return (
    <main className="bg-surface">
      <HeroVideo
        name={property.name}
        address={property.address}
        addressUrl={property.addressUrl}
        video={property.videoUrl}
        poster={heroPoster}
      />

      <div
        id="contenido"
        className="mx-auto w-full max-w-2xl px-5 pb-28 pt-10 md:px-8"
      >
        <section className="mb-10">
          <SectionTitle title="La casa" />
          <p className="text-body-lg text-on-surface-variant">
            {property.description}
          </p>
        </section>

        <section className="mb-10" aria-label="Acceso rápido">
          <SectionTitle
            title="Tu acceso"
            subtitle="Check-in y check-out por día completo."
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <WifiCard
              ssid={property.wifiSsid}
              password={property.wifiPassword}
            />
            <div className="grid gap-2 rounded-lg border border-outline-variant bg-surface-card p-4">
              <div className="flex items-center gap-2 text-on-surface-variant">
                <Clock className="size-4" aria-hidden="true" />
                <span className="text-label-sm uppercase tracking-wide">
                  Horarios
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-body-sm text-on-surface-variant">
                  Check-in
                </span>
                <span className="font-mono text-mono-md text-on-surface">
                  {property.checkinTime}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-body-sm text-on-surface-variant">
                  Check-out
                </span>
                <span className="font-mono text-mono-md text-on-surface">
                  {property.checkoutTime}
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="mb-10">
          <SectionTitle title="Qué incluye tu estadía" />
          <ul className="grid gap-3 sm:grid-cols-2">
            {amenities.map((amenity) => {
              const Icon = amenityIcons[amenity.icon] ?? Sparkles;
              return (
                <li
                  key={amenity.id}
                  className="flex items-start gap-3 rounded-lg border border-outline-variant bg-surface-card p-4"
                >
                  <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-on-surface">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-title-md text-on-surface">
                      {amenity.label}
                    </p>
                    <p className="mt-0.5 text-body-sm text-on-surface-variant">
                      {amenity.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="mb-10">
          <SectionTitle
            title="Un recorrido por la casa"
            subtitle="Fotos reales del frente, la pileta y los espacios compartidos."
          />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {gallery.map((image, index) => (
              <div
                key={`${image}-${index}`}
                className={
                  index === 0
                    ? "col-span-2 row-span-2 aspect-[4/3] overflow-hidden rounded-lg border border-outline-variant"
                    : "aspect-square overflow-hidden rounded-md border border-outline-variant"
                }
              >
                <Image
                  src={image}
                  alt={`Foto de ${property.name}`}
                  fill
                  sizes="(max-width: 640px) 50vw, 300px"
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
          </div>
        </section>

        <section className="mb-10">
          <SectionTitle title="Reglas de la casa" />
          <ol className="space-y-3">
            {property.rules.map((rule, index) => (
              <li key={rule} className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-label-sm font-semibold text-on-surface">
                  {index + 1}
                </span>
                <p className="text-body-md text-on-surface-variant">{rule}</p>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <Link
            href={wineHref}
            className="flex items-center justify-between gap-4 rounded-lg bg-primary px-5 py-5 text-on-primary transition-opacity duration-150 hover:opacity-95"
          >
            <div>
              <p className="font-display text-headline-md font-semibold">
                Carta de vinos
              </p>
              <p className="mt-1 text-body-sm text-on-primary/80">
                Elegí tu botella y sumala a la cuenta de tu estadía.
              </p>
            </div>
            <span className="inline-flex size-11 items-center justify-center rounded-full bg-on-primary/15">
              <Wine className="size-5" aria-hidden="true" />
            </span>
          </Link>
        </section>
      </div>

      <nav
        aria-label="Acceso a la cava"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-outline-variant bg-surface p-3 md:hidden"
        style={{ boxShadow: "0 8px 24px rgba(28, 25, 23, 0.08)" }}
      >
        <Link
          href={wineHref}
          className="flex items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 text-label-lg text-on-primary transition-opacity duration-150 hover:opacity-95"
        >
          <Wine className="size-4" aria-hidden="true" />
          Carta de vinos
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </nav>
    </main>
  );
}

export default function PropertyPage({
  params,
}: PageProps<"/p/[slug]">) {
  return (
    <Suspense fallback={<GuideSkeleton />}>
      <Guide params={params} />
    </Suspense>
  );
}
