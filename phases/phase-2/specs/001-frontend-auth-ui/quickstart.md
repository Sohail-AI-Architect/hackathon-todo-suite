# Quickstart: Next.js Frontend

## Prerequisites

- Node.js 18+ (LTS recommended)
- npm or yarn
- Backend server running at `http://localhost:8000`

## Setup

```bash
# 1. Install dependencies
cd frontend
npm install

# 2. Configure environment
cp .env.example .env.local
```

Edit `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_AUTH_URL=http://localhost:8000/api/auth
```

## Development

```bash
npm run dev
# Open http://localhost:3000
```

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm run test` | Run Vitest unit tests |
| `npm run test:e2e` | Run Playwright E2E tests |

## Project Map

```
frontend/
├── src/
│   ├── app/            # App Router pages
│   │   ├── page.tsx          # Landing page
│   │   ├── layout.tsx        # Root layout
│   │   ├── sign-in/page.tsx  # Sign-in
│   │   ├── sign-up/page.tsx  # Sign-up
│   │   └── dashboard/        # Dashboard (auth-gated)
│   ├── components/     # Reusable UI components
│   ├── lib/            # Utilities (api.ts, types.ts)
│   └── styles/         # Global styles
├── public/             # Static assets
├── tailwind.config.ts
├── tsconfig.json
├── next.config.js
└── package.json
```
