"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowLeft, Check, Info, Minus, Plus, Wine } from "lucide-react";
import { formatARS } from "@/lib/money";

export type CartaProduct = {
  id: string;
  name: string;
  origin: string;
  description: string;
  priceCents: number;
  stock: number;
  imageUrl: string | null;
};

type CartaClientProps = {
  slug: string;
  propertyName: string;
  products: CartaProduct[];
};

type Receipt = {
  id: number;
  totalCents: number;
  items: { name: string; quantity: number }[];
};

export function CartaClient({ slug, propertyName, products }: CartaClientProps) {
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const idempotencyKeyRef = useRef(crypto.randomUUID());

  const selected = Object.entries(quantities).filter(([, qty]) => qty > 0);
  const bottleCount = selected.reduce((total, [, qty]) => total + qty, 0);
  const totalCents = selected.reduce((total, [id, qty]) => {
    const product = products.find((item) => item.id === id);
    return product ? total + product.priceCents * qty : total;
  }, 0);

  function changeQuantity(productId: string, delta: number, stock: number) {
    setError(null);
    setQuantities((current) => {
      const next = Math.min(Math.max((current[productId] ?? 0) + delta, 0), stock);
      return { ...current, [productId]: next };
    });
  }

  async function confirmOrder() {
    setSending(true);
    setError(null);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          propertySlug: slug,
          idempotencyKey: idempotencyKeyRef.current,
          items: selected.map(([productId, quantity]) => ({
            productId,
            quantity,
          })),
        }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error ?? "No se pudo confirmar el consumo");
      }

      const body = (await response.json()) as {
        order: {
          id: number;
          totalCents: number;
          items: { name: string; quantity: number }[];
        };
      };

      setReceipt({
        id: body.order.id,
        totalCents: body.order.totalCents,
        items: body.order.items,
      });
      idempotencyKeyRef.current = crypto.randomUUID();
      setQuantities({});
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo confirmar el consumo",
      );
    } finally {
      setSending(false);
    }
  }

  function closeReceipt() {
    setReceipt(null);
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-surface pb-24">
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-outline-variant bg-surface px-4 py-3">
        <Link
          href={`/p/${slug}`}
          aria-label="Volver a la guía de la casa"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-outline-variant bg-surface-card text-on-surface transition-colors duration-150 hover:bg-surface-subtle"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
        </Link>
        <div>
          <h1 className="font-display text-headline-lg-mobile font-semibold text-on-surface">
            Carta de vinos
          </h1>
          <p className="text-body-sm text-on-surface-variant">
            Cava privada · Sumálos directo a tu estadía
          </p>
        </div>
      </header>

      <main className="flex flex-col gap-3 px-4 py-4">
        {products.map((product) => {
          const quantity = quantities[product.id] ?? 0;
          const soldOut = product.stock === 0;

          return (
            <article
              key={product.id}
              className={`rounded-lg border border-outline-variant bg-surface-card p-4 ${
                soldOut ? "opacity-70" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-label-sm text-on-surface-variant">
                    {product.origin}
                  </p>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-title-lg font-semibold text-on-surface">
                      {product.name}
                    </h2>
                    {soldOut && (
                      <span className="rounded-full bg-surface-subtle px-2 py-0.5 text-label-sm text-on-surface-variant">
                        Sin stock
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-body-sm text-on-surface-variant">
                    {product.description}
                  </p>
                  <p className="mt-2 text-title-md font-semibold text-on-surface">
                    {formatARS(product.priceCents)}
                  </p>
                </div>
                {product.imageUrl && (
                  <div className="relative size-16 shrink-0 overflow-hidden rounded-md border border-outline-variant">
                    <Image
                      src={product.imageUrl}
                      alt={product.name}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between">
                {soldOut ? (
                  <p className="text-label-md text-on-surface-variant">
                    Reponemos pronto
                  </p>
                ) : (
                  <span aria-live="polite" className="text-body-sm text-on-surface-variant">
                    {quantity === 0
                      ? product.stock <= 3
                        ? `Quedan ${product.stock}`
                        : "Disponible"
                      : `${quantity} elegida${quantity > 1 ? "s" : ""}`}
                  </span>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={soldOut || quantity === 0}
                    onClick={() =>
                      changeQuantity(product.id, -1, product.stock)
                    }
                    aria-label={`Quitar una botella de ${product.name}`}
                    className="inline-flex size-8 items-center justify-center rounded-full border border-outline text-on-surface transition-colors duration-150 hover:bg-surface-subtle disabled:opacity-40"
                  >
                    <Minus className="size-3.5" aria-hidden="true" />
                  </button>
                  <span className="w-6 text-center text-title-md tabular-nums text-on-surface">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={soldOut || quantity >= product.stock}
                    onClick={() =>
                      changeQuantity(product.id, 1, product.stock)
                    }
                    aria-label={`Agregar una botella de ${product.name}`}
                    className="inline-flex size-8 items-center justify-center rounded-full bg-primary text-on-primary transition-opacity duration-150 hover:opacity-95 disabled:opacity-40"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </main>

      {error && (
        <p
          role="alert"
          className="mx-4 mb-3 rounded-md bg-error-container px-3 py-2 text-body-sm text-on-error-container"
        >
          {error}
        </p>
      )}

      {bottleCount > 0 && (
        <div
          className="fixed inset-x-0 bottom-0 z-30 border-t border-outline-variant bg-surface p-3"
          style={{ boxShadow: "0 8px 24px rgba(28, 25, 23, 0.08)" }}
        >
          <div className="mx-auto flex w-full max-w-[430px] items-center justify-between px-1 pb-3">
            <div>
              <p className="text-label-md text-on-surface-variant">
                {bottleCount} botella{bottleCount > 1 ? "s" : ""} elegida
                {bottleCount > 1 ? "s" : ""}
              </p>
              <p className="font-display text-title-lg font-semibold tabular-nums text-on-surface">
                {formatARS(totalCents)}
              </p>
            </div>
            <button
              type="button"
              onClick={confirmOrder}
              disabled={sending}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-label-lg text-on-primary transition-opacity duration-150 hover:opacity-95 disabled:opacity-60"
            >
              <Wine className="size-4" aria-hidden="true" />
              {sending ? "Confirmando..." : "Confirmar consumo"}
            </button>
          </div>
        </div>
      )}

      {receipt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="receipt-title"
          className="fixed inset-0 z-40 flex items-end bg-on-surface/40 p-4 sm:items-center sm:justify-center"
        >
          <div className="w-full max-w-sm rounded-lg bg-surface-card p-6">
            <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-secondary-container text-on-secondary-container">
              <Check className="size-6" aria-hidden="true" />
            </div>
            <h2
              id="receipt-title"
              className="text-center font-display text-headline-md font-semibold text-on-surface"
            >
              Consumo confirmado
            </h2>
            <p className="mt-1 text-center text-body-sm text-on-surface-variant">
              Pedido #{receipt.id} · {propertyName}
            </p>

            <ul className="mt-4 space-y-1.5 border-t border-outline-variant pt-4">
              {receipt.items.map((item) => (
                <li
                  key={item.name}
                  className="flex justify-between text-body-sm text-on-surface"
                >
                  <span>
                    {item.quantity}x {item.name}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-3 flex justify-between border-t border-outline-variant pt-3 text-title-md font-semibold tabular-nums text-on-surface">
              <span>Total</span>
              <span>{formatARS(receipt.totalCents)}</span>
            </div>

            <p className="mt-4 flex items-start gap-2 rounded-md bg-secondary-container px-3 py-2 text-body-sm text-on-secondary-container">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Se sumará a la cuenta de tu estadía (no necesitás pagar ahora).
            </p>

            <button
              type="button"
              onClick={closeReceipt}
              className="mt-4 w-full rounded-full bg-primary px-5 py-3 text-label-lg text-on-primary transition-opacity duration-150 hover:opacity-95"
            >
              Listo, ¡salud!
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
