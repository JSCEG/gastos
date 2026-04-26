# gastos

Aplicacion web para control de gastos, servicios, pagos, contratos y generacion de reporte PDF.

## Stack

- Astro
- React
- Tailwind CSS
- SQLite (`better-sqlite3`)

## Desarrollo local

```bash
npm install
npm run dev
```

La app corre por defecto en `http://localhost:4321`.

## Build

```bash
npm run build
```

## Estructura relevante

- `src/pages/`: rutas de la aplicacion
- `src/components/`: componentes React de gestion
- `src/lib/db.ts`: base SQLite local
- `public/logo.png`: logo del proyecto

## Nota de despliegue

El proyecto actual esta preparado para entorno Node con acceso a filesystem local.
No es compatible de forma directa con Cloudflare Pages/Workers porque usa:

- `@astrojs/node`
- `better-sqlite3`
- escritura de archivos locales para evidencias

Para moverlo a Cloudflare habria que adaptar persistencia y runtime.
