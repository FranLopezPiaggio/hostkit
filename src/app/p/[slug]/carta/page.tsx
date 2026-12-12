import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getDb } from "@/db";
import {
  CartaClient,
  type CartaProduct,
} from "@/components/cart/carta-client";
import { listProducts } from "@/modules/catalog/products";
import { getPropertyGuide } from "../data";

export const metadata: Metadata = {
  title: "Carta de vinos · StayLedger",
  description:
    "Elegí tu botella y sumala a la cuenta de tu estadía, sin login ni pagos.",
};

function CartaSkeleton() {
  return (
    <main className="min-h-dvh bg-surface">
      <div className="h-16 animate-pulse border-b border-outline-variant bg-surface-subtle" />
      <div className="mx-auto w-full max-w-[430px] space-y-3 px-4 py-4">
        <div className="h-36 animate-pulse rounded-lg bg-surface-subtle" />
        <div className="h-36 animate-pulse rounded-lg bg-surface-subtle" />
        <div className="h-36 animate-pulse rounded-lg bg-surface-subtle" />
      </div>
    </main>
  );
}

async function Carta({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = await getPropertyGuide(slug);

  if (!guide) notFound();

  const listed = await listProducts(getDb(), { category: "vinos" });

  const products: CartaProduct[] = listed.map((product) => ({
    id: product.id,
    name: product.name,
    origin: product.origin,
    description: product.description,
    priceCents: product.priceCents,
    stock: product.stock,
    imageUrl: product.imageUrl,
  }));

  return (
    <CartaClient
      slug={guide.property.slug}
      propertyName={guide.property.name}
      products={products}
    />
  );
}

export default function CartaPage({ params }: PageProps<"/p/[slug]/carta">) {
  return (
    <Suspense fallback={<CartaSkeleton />}>
      <Carta params={params} />
    </Suspense>
  );
}
