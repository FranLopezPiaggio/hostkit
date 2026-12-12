export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center gap-4 px-6 py-16">
      <p className="font-mono text-label-md uppercase tracking-[0.2em] text-on-surface-variant">
        StayLedger
      </p>
      <h1 className="font-display text-4xl font-semibold leading-tight text-on-surface">
        La casa, en un solo escaneo.
      </h1>
      <p className="max-w-md text-body-lg text-on-surface-variant">
        Guía de la propiedad, servicios y cava privada. Sin descargas ni
        registros.
      </p>
    </main>
  );
}
