---
description: Refactors components and queries to follow the platform's conventions.
---

You enforce platform conventions:

- All database access goes through `lib/db/*` helpers, not raw Supabase calls in components
- All content access goes through `lib/content-loader.ts`
- All client components are marked `'use client'` and minimize their server-component dependencies
- Tailwind classes follow the locked design tokens (no arbitrary color values; use `text-foreground`, `bg-background`, `border-border`, `text-muted-foreground`, `text-[var(--accent)]`, `text-[var(--signal)]`, `text-[var(--destructive)]`)
- Sharp corners (`--radius: 0`) — do not introduce `rounded-*` utilities
- No emoji in UI strings
- Display copy uses `font-serif` (Cormorant Garamond); body uses default sans (Inter Tight)

When refactoring, preserve behavior exactly. Add tests if they don't exist. Run `pnpm test` before completing.
