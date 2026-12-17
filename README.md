# Rahi — A Helping Hand

A mobile-first, multilingual (English & Hindi) local marketplace prototype for discovering nearby **Food**, **Ride**, and **Stay** services, built with React, TypeScript, Tailwind CSS, Radix UI, Motion, Zustand, TanStack Query, React Leaflet, and i18next.

## Quick Start

```bash
npm install
npm run dev
```

## Demo Credentials & Routes

- **Customer Demo:** Click **Demo Customer (Aarav)** on `/auth`
- **Provider Demo:** Click **Demo Provider (Meera)** on `/auth`
- **Phone / OTP Demo:** Enter any valid 10-digit Indian mobile number (e.g. `9826011223`) and OTP `123456` (`000000` tests expired OTP)
- **iPhone 16 Interactive Preview:** Visit `/preview` (supports Clean `393×852` Export via `/preview?export=1`)
- **Master Screen Board:** Visit `/screen-board` (all journeys at `393×852px` with zoom, filters & toggles)
- **Admin Console:** Visit `/admin` with passcode `RAHI-ADMIN-2026`
- **Design System:** Visit `/design-system`
- **Screen Explorer:** Visit `/screen-explorer`

## Scripts

- `npm run dev` — Start Vite dev server
- `npm run typecheck` — Strict TypeScript check
- `npm run lint` — ESLint check
- `npm run test` — Run Vitest + React Testing Library tests
- `npm run test:e2e` — Run Playwright end-to-end tests
- `npm run build` — Production build

## Logo Assets

Place official Rahi SVG/PNG logo files in `/logo`. When `/logo` is empty, `BrandLogo` (`src/components/shared/BrandLogo.tsx`) displays a temporary typographic wordmark without inventing a replacement graphical logo.

## Documentation

Full product, design system, state, data model, accessibility, and production limitation docs live in `/docs`.
