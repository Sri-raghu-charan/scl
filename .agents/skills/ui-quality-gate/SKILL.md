---
name: ui-quality-gate
description: Use after building or modifying any UI page or component to verify responsive layout, themes, screenshots, console errors, contrast, keyboard navigation, and UI states.
---

# UI Quality Gate

Run against the live local app using Chrome DevTools MCP (or Playwright MCP when enabled for automated testing).

## Checklist

1. **Viewports & Themes**: Open each affected route in all 4 combinations:
   - `360px` mobile width — light mode
   - `360px` mobile width — dark mode
   - Desktop (`1280px+`) — light mode
   - Desktop (`1280px+`) — dark mode
2. **Screenshots**: Capture a screenshot of each combination and inspect for clipping, overflow, horizontal scroll, alignment, and spacing.
3. **Console & Network**: Confirm zero uncaught console errors, hydration warnings, or unexpected failed requests (`4xx`/`5xx`).
4. **Contrast & Readability**: Check foreground/background contrast in both light and dark modes (WCAG AA: 4.5:1 normal text, 3:1 large text/UI controls).
5. **Keyboard & Focus**: Tab through interactive elements; confirm logical order, visible focus rings, `Enter`/`Space`/`Escape` behavior, and no focus traps.
6. **States**: Verify **loading**, **empty**, and **error** states render cleanly and offer clear recovery actions.
7. **Report**: Summarize what passed, what failed, and every fix applied (with screenshots or console output as evidence).
