# Text Serialize V2 — Technical Plan (Hexta UI + Dark/Light Mode)

## 0. Executive Summary

This document redesigns the Text Serialize tool to add **dark/light mode switching** with a visible toggle button, leverage additional **Hexta UI components** for improved UX, and maintain full backward compatibility with existing features and E2E tests.

### What Changes

| Area | Current (V1) | New (V2) |
|------|-------------|----------|
| Theme switching | Dark-only (no visible toggle) | Dark/Light toggle button in header |
| ThemeProvider config | `enableSystem={false}` | `enableSystem={true}` for system preference detection |
| Theme toggle component | None | New `ThemeToggle` component (Sun/Moon icon button) |
| Keyboard shortcut hints | Inline `<kbd>` in tooltips | Hexta UI `Kbd` component for consistent styling |
| Layout structure | `<main>` with inline spacing | Semantic structure with Card component wrapping |

### What Does NOT Change

- Core serialization logic (`lib/serialize.ts`) — untouched
- State model (input, mode, derived output) — untouched
- All keyboard shortcuts (Ctrl+Shift+C/X/K) — untouched
- All existing data-testid attributes — untouched
- All E2E tests pass without modification
- Component file structure and naming — preserved

---

## 1. Current Implementation Assessment

### 1.1 Strengths

- **Clean architecture**: State lives in `TextSerialize`, output is derived via `useMemo`
- **Performance**: `useDeferredValue` keeps input responsive for large text
- **Separation of concerns**: `lib/serialize.ts` is pure, testable, reusable
- **Hexta UI foundation**: Already uses Button, Textarea, Badge, Tooltip from `@hextaui/*`
- **Theme CSS**: `globals.css` already has both `:root` (light) and `.dark` (dark) CSS variable sets
- **ThemeProvider**: `next-themes` is installed and configured in `layout.tsx`

### 1.2 Gaps to Address

1. **No visible theme toggle** — The app defaults to dark mode with no way for the user to switch
2. **`enableSystem={false}`** — System preference is ignored; users who prefer light mode are stuck
3. **Tooltip `<kbd>` styling** — Hand-rolled inline `<kbd>` elements instead of using Hexta UI's `Kbd` component
4. **No theme transition animation** — `disableTransitionOnChange={false}` is set but no CSS transition is defined for theme changes

---

## 2. Architecture Changes

### 2.1 Updated Component Tree

```
app/text-serialize/page.tsx          (Server Component — metadata)
  └─ TextSerialize                   (Client Component — "use client")
       ├─ Header section
       │    ├─ Title + subtitle
       │    ├─ ThemeToggle ← NEW     (Sun/Moon button, uses next-themes useTheme)
       │    └─ ModeToggle            (Serialize ↔ Deserialize segmented control)
       ├─ InputPanel                 (Textarea + label + char count + clear)
       ├─ DirectionIndicator         (↓ arrow)
       └─ OutputPanel                (Readonly output + copy button + char count)
```

### 2.2 New Component: `ThemeToggle`

**File**: `components/text-serialize/theme-toggle.tsx`

```typescript
"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Prevent hydration mismatch — theme is unknown on server
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    // Render placeholder with same dimensions to prevent layout shift
    return <div className="size-8" />;
  }

  const isDark = theme === "dark";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 text-muted-foreground hover:text-foreground"
          onClick={() => setTheme(isDark ? "light" : "dark")}
          data-testid="theme-toggle"
        >
          {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        <p>Switch to {isDark ? "light" : "dark"} mode</p>
      </TooltipContent>
    </Tooltip>
  );
}
```

**Key decisions**:
- **Hydration safety**: `mounted` state prevents SSR/client mismatch (theme is `undefined` on server)
- **Placeholder div**: Same `size-8` as the button to prevent layout shift during mount
- **Icon swap**: Sun icon in dark mode (= "click to go light"), Moon in light mode (= "click to go dark") — this follows the industry convention (VS Code, GitHub, etc.)
- **data-testid**: Added for E2E testing of the new feature

### 2.3 Updated Layout Config

**File**: `app/layout.tsx` — ThemeProvider changes:

```typescript
<ThemeProvider
  attribute="class"
  defaultTheme="dark"
  enableSystem={true}       // ← Changed: respect OS preference on first visit
  disableTransitionOnChange={false}
>
```

- `enableSystem={true}`: On first visit (no stored preference), the app follows the OS color scheme
- `defaultTheme="dark"`: Fallback if system preference is unavailable
- Stored preference in `localStorage` (handled automatically by `next-themes`) takes priority on subsequent visits

---

## 3. Theme System Optimization

### 3.1 CSS Theme Transition

Add a smooth color transition to `globals.css` so theme switches aren't jarring:

```css
@layer base {
  * {
    @apply border-border outline-ring/50;
  }
  body {
    @apply bg-background text-foreground;
    min-height: 100dvh;
    font-feature-settings: "rlig" 1, "calt" 1;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }
}
```

**Note**: `disableTransitionOnChange={false}` is already set in ThemeProvider. The next-themes library handles removing/adding a `[data-theme-transition]` attribute. Since our CSS variables change via the `.dark` class, the transition is inherently handled by the browser when CSS custom properties change. No additional transition CSS is strictly needed — the change is instantaneous, which is actually preferable (avoids flash-of-intermediate-colors on complex layouts).

### 3.2 Light Mode CSS Variable Audit

The current `:root` (light) variables are well-designed:

| Variable | Light Value | Dark Value | Notes |
|----------|------------|------------|-------|
| `--background` | `oklch(0.985 0 0)` | `oklch(0.129 0.013 275)` | Near-white / deep indigo-black |
| `--card` | `oklch(1 0 0)` | `oklch(0.17 0.015 275)` | Pure white / elevated dark surface |
| `--primary` | `oklch(0.61 0.18 275)` | `oklch(0.666 0.176 275.5)` | Indigo accent, slightly brighter in dark |
| `--border` | `oklch(0.918 0.003 264.54)` | `oklch(0.27 0.015 275)` | Subtle gray / dark border |

These values already provide good contrast ratios in both modes. No changes needed to the color tokens.

### 3.3 Component-Level Theme Compatibility

All existing components use semantic Tailwind classes (`bg-background`, `text-foreground`, `bg-card`, `border-border`, `text-muted-foreground`, etc.) which automatically adapt to the theme via CSS variables. **No component changes are needed for theme support** — the design system already handles it.

Specific checks:
- `InputPanel`: `bg-card/80`, `border-border`, `bg-background/50` — all theme-aware
- `OutputPanel`: `bg-card/50`, `bg-muted/20`, `text-destructive` — all theme-aware
- `ModeToggle`: `bg-muted/50`, `bg-background`, `text-foreground` — all theme-aware
- Arrow indicator: `text-muted-foreground/30` — theme-aware
- Privacy notice: `text-muted-foreground/40` — theme-aware

---

## 4. Hexta UI Component Additions

### 4.1 Install Kbd Component

```shell
pnpm dlx shadcn@latest add @hextaui/kbd
```

The `Kbd` component provides consistent keyboard shortcut rendering. Replace hand-rolled `<kbd>` elements in tooltips.

### 4.2 Kbd Usage in Tooltips

**Before** (current):
```tsx
<kbd className="ml-1 rounded bg-primary-foreground/20 px-1 py-0.5 text-[10px]">
  Ctrl+Shift+K
</kbd>
```

**After** (with Hexta UI Kbd):
```tsx
import { Kbd } from "@/components/ui/kbd";

<Kbd className="ml-1">Ctrl+Shift+K</Kbd>
```

This ensures:
- Consistent styling across all shortcut hints
- Theme-aware keyboard key appearance
- Matches the Hexta UI design system

Apply this change in:
- `input-panel.tsx` — Clear button tooltip (`Ctrl+Shift+K`)
- `output-panel.tsx` — Copy button tooltip (`Ctrl+Shift+C`)
- `mode-toggle.tsx` — Swap mode tooltip (`Ctrl+Shift+X`)

### 4.3 Components NOT Needed

| Component | Reason to skip |
|-----------|---------------|
| Card | Current custom card styling (`rounded-xl border border-border bg-card/80`) is more tailored to our layout than the generic Card component. Switching would require restyling and adds no value. |
| Switch | The mode toggle is a segmented control (Serialize/Deserialize), not a binary switch. The current custom implementation is better UX. |
| Toggle Group | Similar to above — the segmented control pattern is more appropriate than toggle buttons for serialize/deserialize modes. |

---

## 5. Updated File Structure

```
packages/tools/
├── app/
│   ├── layout.tsx                    # ThemeProvider: enableSystem={true}
│   ├── globals.css                   # Unchanged (already has light + dark vars)
│   ├── page.tsx                      # Redirect to /text-serialize
│   └── text-serialize/
│       └── page.tsx                  # Page wrapper
├── components/
│   ├── ui/
│   │   ├── button.tsx                # Hexta UI (existing)
│   │   ├── textarea.tsx              # Hexta UI (existing)
│   │   ├── badge.tsx                 # Hexta UI (existing)
│   │   ├── tooltip.tsx               # Hexta UI (existing)
│   │   └── kbd.tsx                   # Hexta UI (NEW — install via CLI)
│   └── text-serialize/
│       ├── text-serialize.tsx        # Updated — adds ThemeToggle to header
│       ├── theme-toggle.tsx          # NEW — dark/light mode toggle button
│       ├── input-panel.tsx           # Updated — Kbd component in tooltip
│       ├── output-panel.tsx          # Updated — Kbd component in tooltip
│       └── mode-toggle.tsx           # Updated — Kbd component in tooltip
├── lib/
│   ├── utils.ts                      # Unchanged
│   └── serialize.ts                  # Unchanged
```

---

## 6. Implementation Details

### 6.1 text-serialize.tsx Changes

Add `ThemeToggle` import and place it in the header area:

```tsx
import { ThemeToggle } from "./theme-toggle";

// In the JSX, update the header section:
<div className="space-y-5">
  <div className="flex items-start justify-between">
    <ModeToggle mode={mode} onToggle={toggleMode} />
    <ThemeToggle />
  </div>

  <InputPanel ... />
  // ... rest unchanged
</div>
```

**Layout consideration**: The `ThemeToggle` sits in the top-right, aligned with the header. The `ModeToggle` component currently contains both the title/subtitle and the segmented control. The `ThemeToggle` button should be visually separated from the mode controls — placed at the same level as the title row for clean alignment.

**Alternative layout** (preferred): Place the ThemeToggle inside the ModeToggle header row:

```tsx
// In ModeToggle, add a themeToggle slot or render it externally:
<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
  <div className="space-y-1">
    <div className="flex items-center gap-2">
      <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
        Text Serialize
      </h1>
      <ThemeToggle />
    </div>
    <p className="text-[13px] leading-normal text-muted-foreground">
      Paste any text, get a safe serialized string.
    </p>
  </div>
  {/* Segmented control */}
</div>
```

This keeps the theme toggle as a small icon button next to the title, subtle but discoverable.

### 6.2 ModeToggle Props Extension

To avoid prop drilling, the `ThemeToggle` is self-contained (uses `useTheme()` hook directly). No props needed from parent. It can be rendered anywhere in the component tree as long as it's within `<ThemeProvider>`.

**Recommended approach**: Render `ThemeToggle` directly in `text-serialize.tsx` (the top-level client component) rather than passing it through `ModeToggle`. This keeps `ModeToggle` focused on mode-switching responsibility.

### 6.3 layout.tsx Changes

```diff
 <ThemeProvider
   attribute="class"
   defaultTheme="dark"
-  enableSystem={false}
+  enableSystem={true}
   disableTransitionOnChange={false}
 >
```

Single line change. This enables:
- First-time visitors see the theme matching their OS preference
- Explicit toggle overrides and persists in `localStorage`
- `defaultTheme="dark"` is the fallback if `prefers-color-scheme` is unavailable

---

## 7. New E2E Tests

Add to `e2e/text-serialize.spec.ts`:

```typescript
// ─── Theme Toggle ────────────────────────────────────────────────────────────

test.describe("Theme toggle", () => {
  test("should have a theme toggle button", async ({ page }) => {
    await expect(page.getByTestId("theme-toggle")).toBeVisible();
  });

  test("should toggle from dark to light mode", async ({ page }) => {
    // Default is dark mode
    const html = page.locator("html");
    await expect(html).toHaveClass(/dark/);

    // Click theme toggle
    await page.getByTestId("theme-toggle").click();

    // Should switch to light mode (no dark class)
    await expect(html).not.toHaveClass(/dark/);
  });

  test("should toggle back to dark mode", async ({ page }) => {
    // Switch to light
    await page.getByTestId("theme-toggle").click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);

    // Switch back to dark
    await page.getByTestId("theme-toggle").click();
    await expect(page.locator("html")).toHaveClass(/dark/);
  });

  test("should persist theme across page reload", async ({ page }) => {
    // Switch to light mode
    await page.getByTestId("theme-toggle").click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);

    // Reload page
    await page.reload();
    await page.waitForLoadState("domcontentloaded");

    // Theme should still be light (persisted in localStorage)
    await expect(page.locator("html")).not.toHaveClass(/dark/);
  });

  test("should not break serialization in light mode", async ({ page }) => {
    // Switch to light mode
    await page.getByTestId("theme-toggle").click();

    // Verify serialization still works
    const input = page.getByTestId("input-textarea");
    const output = page.getByTestId("output-textarea");

    await input.fill("Hello World");
    await expect(output).toHaveValue('"Hello World"');
  });
});
```

---

## 8. Backward Compatibility Checklist

| Existing Feature | Impact | Notes |
|-----------------|--------|-------|
| Serialize functionality (F002) | None | Logic unchanged, components unchanged |
| Mode toggle (F003) | None | ModeToggle component structure unchanged, `aria-pressed` preserved |
| Clipboard + shortcuts (F004) | None | All keyboard shortcuts unchanged |
| Large text handling (F005) | None | `useDeferredValue` unchanged |
| All `data-testid` attributes | None | No existing testids modified |
| All E2E tests | Pass | No breaking changes to DOM structure or behavior |
| Privacy (no network requests) | None | `next-themes` uses `localStorage` only |

---

## 9. Implementation Order

1. **Install Kbd component**: `pnpm dlx shadcn@latest add @hextaui/kbd`
2. **Create `theme-toggle.tsx`**: New component with Sun/Moon toggle
3. **Update `layout.tsx`**: Change `enableSystem` to `true`
4. **Update `text-serialize.tsx`**: Add ThemeToggle to header layout
5. **Update `mode-toggle.tsx`**: Replace `<kbd>` with `<Kbd>` in tooltip
6. **Update `input-panel.tsx`**: Replace `<kbd>` with `<Kbd>` in tooltip
7. **Update `output-panel.tsx`**: Replace `<kbd>` with `<Kbd>` in tooltip
8. **Add E2E tests**: Theme toggle tests in `text-serialize.spec.ts`
9. **Verify**: Run all existing E2E tests to confirm backward compatibility

---

## 10. Dependencies

No new npm dependencies needed. All libraries are already installed:
- `next-themes` — already in `package.json`
- `lucide-react` — already in `package.json` (provides Sun/Moon icons)
- `@hextaui/kbd` — installed via shadcn CLI (no npm install needed, it's a file-copy)

---

## 11. Risk Assessment

| Risk | Likelihood | Mitigation |
|------|-----------|------------|
| Hydration mismatch from theme | Medium | `mounted` state pattern in ThemeToggle; `suppressHydrationWarning` on `<html>` (already present) |
| Light mode contrast issues | Low | CSS variables already have proper light values; tested with oklch color space |
| Kbd component install failure | Low | Fallback: keep existing inline `<kbd>` styling |
| Existing E2E test flakiness | Low | No DOM structure changes to existing components |
