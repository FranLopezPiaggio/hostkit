# StayLedger (hostkit)

Web app para una casa de alquiler temporal: guía pública por QR, cava privada con
pedidos sin login y panel privado para la dueña (estadías, consumos, stock y
auditorías físicas).

## Stack

- Next.js 16 (App Router) + TypeScript strict + Tailwind 4
- PostgreSQL (Neon) + Drizzle ORM / Drizzle Kit
- Vitest + PGlite para tests de integración
- npm

## Setup

```bash
cp .env.example .env      # completá DATABASE_URL y SESSION_SECRET
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

## Scripts

| script | qué hace |
|---|---|
| `npm run dev` | servidor de desarrollo |
| `npm run build` / `start` | build y arranque de producción |
| `npm run lint` | ESLint |
| `npm run typecheck` | tipos de rutas + `tsc --noEmit` |
| `npm test` | tests (unitarios + migración/seed sobre PGlite) |
| `make gates` | lint + typecheck + test (gate de cada tarea) |
| `npm run db:generate` | genera migración desde `src/db/schema.ts` |
| `npm run db:migrate` | aplica migraciones contra `DATABASE_URL` |
| `npm run db:seed` | carga la propiedad demo, la cava y pedidos de ejemplo |

## Estructura

- `src/app/` — rutas públicas (`/p/[slug]`), panel (`/admin/*`) y Route Handlers (`/api/*`).
- `src/db/` — conexión, esquema Drizzle, migraciones y seed.
- `src/modules/` — dominio por módulo (properties, stays, catalog, orders, inventory, notifications).
- `src/lib/` — auth de admin, hash de passwords y helpers.

## Tests

`npm test` aplica las migraciones reales sobre PGlite en memoria y verifica
constraints, idempotencia y el trigger append-only de `inventory_movements`.

`npm run db:migrate` usa el driver `@neondatabase/serverless`, así que necesita
una base Neon real (o un proxy WebSocket). Para validar SQL sin red, usá los tests.

## Deploy

Target pendiente de definir. `@opennextjs/cloudflare` todavía no soporta de forma
completa `cacheComponents: true` (bugs abiertos de streaming y 500s). Hasta
resolverlo, el build se valida en runtime Node y Cloudflare queda como decisión
abierta para la fase de deploy.
