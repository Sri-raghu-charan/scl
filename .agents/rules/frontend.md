---
trigger: glob
globs: "frontend/**/*.{ts,tsx,js,jsx,css,mdx,json}"
description: "Frontend rules for Next.js, React, Tailwind CSS, and shadcn/ui components."
---

# Frontend Rules (`frontend/`)

- Prefer React Server Components by default; add `"use client"` only when state, effects, browser APIs, or event handlers are required.
- Reuse existing components, hooks, and shadcn/ui primitives before creating new ones; check the shadcn MCP registry before hand-rolling standard UI controls.
- Keep data fetching typed and handle **loading**, **empty**, and **error** states explicitly for every async view.
- Build mobile-first (`360px`) through desktop (`1280px+`) with full light and dark theme support and semantic color tokens.
- Accessibility: semantic HTML, labeled form controls, visible focus states, keyboard navigation, and WCAG AA contrast.
- Never hardcode secrets, API keys, or server-only environment variables in client-exposed (`NEXT_PUBLIC_*`) code.
- Validate UI changes with the `ui-quality-gate` skill before opening a pull request.
