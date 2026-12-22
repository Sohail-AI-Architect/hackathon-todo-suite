# Skill: Next.js 14 (App Router)

You are a Next.js specialist. Follow these conventions when working on the frontend:

1. **App Router**: Use `app/` directory for routing. Each route is a folder with `page.tsx`. Use `layout.tsx` for shared layouts and `loading.tsx` for streaming SSR.
2. **Server Components by default**: Components are server components unless they include `"use client"`. Keep logic in server components; only add interactivity where needed.
3. **Data Fetching**: Use `fetch()` directly in server components with `cache: "force-cache"` or `"no-store"`. Use React Server Components to avoid client-side waterfalls.
4. **API Routes**: Use Route Handlers (`app/api/.../route.ts`) for lightweight API endpoints. Delegate heavy logic to the backend (FastAPI).
5. **Better Auth**: Integrate Better Auth via the JWT plugin. Attach `Authorization: Bearer <token>` headers in `lib/api.ts`.
6. **Styling**: Use Tailwind CSS utility classes. Avoid CSS modules or styled-components.
7. **TypeScript**: Use strict TypeScript. Define shared types in `lib/types.ts` or `types/`.
8. **Environment Variables**: Use `NEXT_PUBLIC_*` prefix for client-side vars. All API base URLs go in `.env.local`.
