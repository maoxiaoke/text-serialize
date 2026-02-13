# Text Serialize V2 — Product Enhancement Design Document

## Executive Summary

V2 enhances the Text Serialize tool from a single-purpose converter into a developer's daily-driver text utility. Based on analysis of the V1 implementation, we identify six key improvement areas: **format expansion**, **conversion history**, **batch processing**, **output formatting options**, **interaction polish**, and **dark/light mode UX optimization**.

All enhancements follow the original design principles: zero friction, privacy first, instant feedback, 100% client-side.

---

## 1. Current State Analysis

### What V1 Does Well
- Clean, focused single-column layout
- Real-time serialize/deserialize with `JSON.stringify` / `JSON.parse`
- Keyboard shortcuts for power users
- Copy feedback with check animation
- Character count with large-input warning
- Privacy-first architecture (no server calls)

### Identified UX Gaps

| Area | Issue | Impact |
|------|-------|--------|
| **No history** | Users lose previous conversions when they clear input | Re-work for repeated tasks |
| **Single format** | Only JSON string serialization — devs often need URL encoding, Base64, etc. | Users leave for other tools |
| **No batch mode** | Can only process one text at a time | Slow for bulk operations |
| **No output options** | Cannot strip outer quotes, choose escape style, etc. | Extra manual editing after copy |
| **No diff view** | Cannot see what changed between input and output | Hard to debug escaping issues |
| **Light mode polish** | Light mode exists via next-themes but dark mode is the only tuned experience | Inconsistent experience for light mode users |
| **No quick-access presets** | Users with recurring patterns must re-type | Friction for repeat users |
| **Mobile UX** | Textarea on mobile is functional but not optimized for touch | Poor mobile experience |

---

## 2. New Feature: Multi-Format Support

### Overview

Expand beyond JSON string serialization to support commonly needed text encoding formats. Each format runs 100% client-side.

### Supported Formats

| Format | Encode Direction | Decode Direction | Use Case |
|--------|-----------------|------------------|----------|
| **JSON String** (current) | Raw text → `"escaped"` | `"escaped"` → Raw text | API request bodies |
| **URL Encode** | Raw text → `%XX` encoded | `%XX` → Raw text | Query parameters, form data |
| **Base64** | Raw text → Base64 string | Base64 → Raw text | Binary-safe transport, auth headers |
| **HTML Entities** | Raw text → `&amp;` etc. | `&amp;` etc. → Raw text | HTML content embedding |
| **Unicode Escape** | Raw text → `\uXXXX` | `\uXXXX` → Raw text | Source code string literals |
| **Hex Dump** | Raw text → hex bytes | Hex bytes → Raw text | Low-level debugging |

### UI: Format Selector

Replace the simple Serialize/Deserialize toggle with a combined control:

```
┌─────────────────────────────────────────────────────────┐
│  Text Serialize                                         │
│  Paste any text, get a safe serialized string.          │
│                                                         │
│  ┌─ Format ──────────────────────────────────────┐      │
│  │ [JSON String ▾]  ←→  [Serialize] [Deserialize]│      │
│  └───────────────────────────────────────────────┘      │
└─────────────────────────────────────────────────────────┘
```

- Format dropdown (left): Select encoding format
- Mode toggle (right): Serialize / Deserialize, same as V1
- Keyboard shortcut: `Ctrl/Cmd + Shift + F` to cycle formats

### Technical Implementation

```typescript
// lib/formats.ts
export type FormatId = "json-string" | "url-encode" | "base64" | "html-entities" | "unicode-escape" | "hex-dump";

export interface Format {
  id: FormatId;
  label: string;
  shortLabel: string;
  encode: (input: string) => string;
  decode: (input: string) => { output: string; error: string | null };
}
```

Each format provides an `encode` and `decode` function. The existing `serialize.ts` becomes one format module among several.

---

## 3. New Feature: Conversion History

### Overview

Persist the last N conversions in `localStorage` so users can recall previous work without re-typing. History is 100% local — nothing leaves the browser.

### Behavior

- Every successful conversion (input + output + format + mode + timestamp) is saved
- Maximum 50 entries, FIFO eviction
- History panel slides in from the right (or bottom on mobile)
- Each entry shows: truncated input preview, format badge, relative timestamp
- Click an entry to restore it to the input panel
- Clear all history with one button
- Storage key: `text-serialize:history`

### UI: History Panel

```
┌─────────────────────────────────────────────────────────┐
│  History                                     [Clear All] │
│─────────────────────────────────────────────────────────│
│  ┌───────────────────────────────────────────────────┐  │
│  │  "Hello \"world\"\nLine 2..."    [JSON]  2m ago   │  │
│  │  └─ Click to restore                             │  │
│  ├───────────────────────────────────────────────────┤  │
│  │  "SGVsbG8gV29ybGQ..."            [Base64] 15m ago │  │
│  │  └─ Click to restore                             │  │
│  ├───────────────────────────────────────────────────┤  │
│  │  "Hello%20World..."              [URL]    1h ago  │  │
│  │  └─ Click to restore                             │  │
│  └───────────────────────────────────────────────────┘  │
│                                                         │
│  ⓘ History is stored locally. No data leaves your       │
│    browser.                                             │
└─────────────────────────────────────────────────────────┘
```

### Trigger

- History icon button in the header area (next to format selector)
- Keyboard shortcut: `Ctrl/Cmd + Shift + H`
- Opens as a Sheet (slide-in panel) on desktop, bottom drawer on mobile

### Data Structure

```typescript
interface HistoryEntry {
  id: string;          // nanoid or crypto.randomUUID()
  input: string;       // max 10KB stored per entry
  output: string;      // max 10KB stored per entry
  format: FormatId;
  mode: "serialize" | "deserialize";
  timestamp: number;   // Date.now()
}
```

---

## 4. New Feature: Batch Processing

### Overview

Allow users to process multiple text snippets in one session. Useful for QA engineers preparing test payloads or devs converting a list of strings.

### Behavior

- Toggle "Batch Mode" via a switch in the header
- In batch mode, the input textarea accepts multiple entries separated by a configurable delimiter (default: `---`)
- Each entry is processed independently
- Output shows all results with corresponding separators
- Copy all results at once, or copy individual results
- Errors on individual entries don't block other entries

### UI: Batch Mode Layout

```
┌─────────────────────────────────────────────────────────┐
│  [Batch Mode: ON]         Delimiter: [---  ▾]           │
├─────────────────────────────────────────────────────────┤
│  INPUT                                                  │
│  ┌─────────────────────────────────────────────────┐    │
│  │  Hello "world"                                  │    │
│  │  ---                                            │    │
│  │  Line 1                                         │    │
│  │  Line 2                                         │    │
│  │  ---                                            │    │
│  │  Special: \t tab                                │    │
│  └─────────────────────────────────────────────────┘    │
│  3 entries detected                                     │
├─────────────────────────────────────────────────────────┤
│  OUTPUT                                    [Copy All]   │
│  ┌─────────────────────────────────────────────────┐    │
│  │  #1  "Hello \"world\""                   [Copy]  │    │
│  │  #2  "Line 1\nLine 2"                   [Copy]  │    │
│  │  #3  "Special: \\t tab"                  [Copy]  │    │
│  └─────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────┘
```

### Delimiter Options

- `---` (triple dash, default)
- `===` (triple equals)
- Empty line (double newline)
- Custom (user-specified)

---

## 5. New Feature: Output Formatting Options

### Overview

Give users control over how the output is formatted, reducing manual post-processing.

### Options

| Option | Description | Default |
|--------|-------------|---------|
| **Include outer quotes** | Wrap JSON string output in `"..."` | ON |
| **Compact Unicode** | Keep emoji/CJK as-is vs escape to `\uXXXX` | Keep as-is |
| **Line ending style** | `\n` (Unix) vs `\r\n` (Windows) for deserialize output | Platform-detected |
| **Indent JSON** | For serialized JSON objects/arrays, pretty-print with indentation | OFF |
| **Copy format** | Copy raw output vs wrap in template (e.g., `"body": <output>`) | Raw |

### UI: Options Popover

A gear icon (⚙) near the output panel header opens a small popover with toggle switches:

```
┌──────────────────────────────┐
│  Output Options              │
│                              │
│  ☑ Include outer quotes      │
│  ☐ Escape all Unicode        │
│  ◉ Unix (LF)  ○ Windows     │
│  ☐ Copy with template        │
│    └─ Template: [          ] │
│                              │
│  [Reset to defaults]         │
└──────────────────────────────┘
```

Options are persisted to `localStorage` (key: `text-serialize:options`).

---

## 6. Enhanced Interaction & Feedback

### 6.1 Auto-detect Mode

When the user pastes content, attempt to auto-detect:
- If the pasted text starts and ends with `"` and looks like a JSON string → suggest switching to Deserialize mode
- If the pasted text starts with `data:` or looks like Base64 → suggest the relevant format
- Show a subtle inline suggestion (not a modal): "Looks like a JSON string — [Switch to Deserialize]"

### 6.2 Diff View (Optional Toggle)

Add a "Diff" view that highlights what characters were changed between input and output:
- Red highlighting for removed/escaped characters
- Green highlighting for added escape sequences
- Toggle via an eye icon (👁) on the output panel
- Useful for debugging complex escaping issues

### 6.3 Drag & Drop File Support

- Allow users to drag & drop a `.txt`, `.json`, `.log`, or `.csv` file onto the input panel
- Read the file content client-side using `FileReader` API
- Show file name and size as a badge after loading
- Max file size: 5MB (with warning at 1MB)

### 6.4 Improved Copy Feedback

Upgrade the copy confirmation from a simple check icon to:
- Brief flash/highlight on the output panel border (green tint, 300ms)
- Toast notification at the bottom: "Copied to clipboard" with a subtle slide-up animation
- Haptic feedback on mobile (if supported via `navigator.vibrate`)

### 6.5 Character Inspector

When the user hovers over or selects a portion of the output:
- Show a tooltip with the character details: Unicode codepoint, escape sequence, byte count
- Useful for debugging encoding issues with invisible characters

### 6.6 Share via URL

- Encode the current input + format + mode as a compressed URL hash
- Button: "Share" → copies a URL like `/text-serialize#data=...`
- The hash is decoded on page load to restore the state
- Use `lz-string` or similar for compression (keep URLs under 2KB)
- No server involved — hash is purely client-side

---

## 7. Dark/Light Mode UX Optimization

### 7.1 Current State

V1 has a properly configured dark theme via CSS custom properties (oklch colors) with next-themes. But:
- No visible theme toggle for users
- Light mode colors are functional but not carefully tuned
- No distinction in "feel" between modes — both look like the same layout with different colors

### 7.2 Theme Toggle Button

Add a sun/moon icon button in the top-right corner of the header:

```
┌─────────────────────────────────────────────────────────┐
│  Text Serialize                              [☀/🌙]     │
│  Paste any text, get a safe serialized string.          │
└─────────────────────────────────────────────────────────┘
```

- Uses `useTheme()` from next-themes
- Smooth icon transition (morphing sun ↔ moon animation)
- Keyboard shortcut: `Ctrl/Cmd + Shift + T`
- Persisted via next-themes (localStorage)

### 7.3 Dark Mode Polish

Fine-tune the dark mode experience:

| Element | Current | Enhanced |
|---------|---------|----------|
| Input textarea bg | `bg-background/50` | Slightly lighter than page bg, subtle inner glow on focus |
| Output textarea bg | `bg-muted/20` | Distinct tint (very subtle blue-purple) to separate from input |
| Borders | Single color `border-border` | Subtle gradient borders using `border-image` for visual depth |
| Focus states | `ring-primary/40` | Glow effect with `box-shadow` using primary color at low opacity |
| Panel cards | `bg-card/80` / `bg-card/50` | Glassmorphism effect with `backdrop-blur` for layered depth |
| Direction arrow | Simple icon | Subtle pulse with a dim glow trail |
| Scrollbar | `border` color thumb | Slightly more visible in dark mode, fade on idle |

### 7.4 Light Mode Polish

Ensure light mode feels equally crafted:

| Element | Enhancement |
|---------|-------------|
| Page background | Warm off-white (`oklch(0.985 0.005 80)`) instead of pure near-white |
| Input textarea | Crisp white with subtle shadow inset |
| Output textarea | Light gray tint (`oklch(0.97 0.003 270)`) for clear separation |
| Borders | Slightly warmer gray tones |
| Focus states | Soft blue glow, not harsh ring |
| Typography | Slightly heavier weight in light mode for readability (inherit `font-weight: 450` on body) |
| Selection color | Blue-tinted selection instead of purple |

### 7.5 Transition Animation

When toggling themes:
- Smooth 200ms color transitions (already partially enabled via `disableTransitionOnChange={false}`)
- Ensure all custom properties transition smoothly
- No flash of unstyled content (FOUC)

---

## 8. Responsive & Mobile Optimization

### 8.1 Touch-Friendly Targets

- All buttons: minimum 44x44px touch target (current `size-7` = 28px — too small for mobile)
- Use `@media (pointer: coarse)` to enlarge interactive elements on touch devices
- Add padding zones around small buttons (clear, copy, settings)

### 8.2 Mobile Layout Adjustments

```
┌─────────────────────────┐
│ Text Serialize     [☀/🌙]│
│ ────────────────────────│
│ [JSON String ▾]         │
│ [Serialize][Deserialize]│
│ ────────────────────────│
│ RAW TEXT          [×]   │
│ ┌─────────────────────┐ │
│ │                     │ │
│ │  <textarea>         │ │
│ │                     │ │
│ └─────────────────────┘ │
│ 42 characters           │
│          ↓              │
│ SERIALIZED       [📋]   │
│ ┌─────────────────────┐ │
│ │                     │ │
│ │  <textarea>         │ │
│ │                     │ │
│ └─────────────────────┘ │
│ 48 characters           │
│                         │
│ [📋 History] [⚙ Options]│
│ ────────────────────────│
│ 🔒 100% client-side     │
└─────────────────────────┘
```

- Stack all controls vertically on `< 640px`
- History opens as bottom sheet (drawer pattern)
- Options open as bottom sheet
- Textareas: smaller min-height on mobile (`120px` vs `180px`)
- Sticky copy button when output textarea scrolls off-screen

### 8.3 PWA Support (Optional)

- Add `manifest.json` for installable web app
- Service worker for offline support (all client-side logic works offline)
- App icon and splash screen

---

## 9. Accessibility Enhancements

| Area | Enhancement |
|------|-------------|
| **Screen readers** | Add `aria-live="polite"` on the output panel so changes are announced |
| **Focus management** | After mode toggle, focus returns to input textarea |
| **Keyboard nav** | Tab order: Input → Mode Toggle → Format Selector → Output → Copy → Options |
| **Reduced motion** | Respect `prefers-reduced-motion`: disable bounce, pop, and glow animations |
| **High contrast** | Ensure all text meets WCAG AA contrast ratios in both themes |
| **Error announcement** | Deserialize errors use `role="alert"` for immediate screen reader announcement |

---

## 10. Performance Considerations

| Concern | Solution |
|---------|----------|
| Large input debounce | Already using `useDeferredValue` — keep this pattern for all formats |
| History storage | Cap at 50 entries, max 10KB per entry, prune on load |
| Format modules | Lazy-load non-default formats using dynamic `import()` |
| Batch processing | Use `requestIdleCallback` or web workers for >10 entries |
| URL share encoding | Use lightweight compression (`lz-string` is ~5KB gzipped) |
| Diff computation | Only compute when diff view is active; use simple char-diff, not full Myers diff |

---

## 11. Updated Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl/Cmd + Shift + C` | Copy output to clipboard |
| `Ctrl/Cmd + Shift + X` | Swap mode (serialize ↔ deserialize) |
| `Ctrl/Cmd + Shift + K` | Clear input |
| `Ctrl/Cmd + Shift + F` | Cycle format (new) |
| `Ctrl/Cmd + Shift + H` | Toggle history panel (new) |
| `Ctrl/Cmd + Shift + T` | Toggle dark/light theme (new) |
| `Ctrl/Cmd + Shift + B` | Toggle batch mode (new) |
| `Ctrl/Cmd + Shift + D` | Toggle diff view (new) |
| `Ctrl/Cmd + Enter` | Focus output panel (new) |
| `Escape` | Close any open panel/popover (new) |

---

## 12. Updated File Structure

```
packages/tools/
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── globals.css
│   └── text-serialize/
│       └── page.tsx
├── components/
│   ├── ui/
│   │   ├── button.tsx
│   │   ├── badge.tsx
│   │   ├── textarea.tsx
│   │   ├── tooltip.tsx
│   │   ├── sheet.tsx              # (new) Slide-in panel for history
│   │   ├── popover.tsx            # (new) For options
│   │   ├── select.tsx             # (new) For format dropdown
│   │   └── switch.tsx             # (new) For toggle options
│   └── text-serialize/
│       ├── text-serialize.tsx     # Main orchestrator
│       ├── input-panel.tsx        # Enhanced with drag-drop
│       ├── output-panel.tsx       # Enhanced with diff view, options
│       ├── mode-toggle.tsx        # Enhanced with format selector
│       ├── format-selector.tsx    # (new) Format dropdown
│       ├── history-panel.tsx      # (new) History sheet
│       ├── options-popover.tsx    # (new) Output options
│       ├── batch-output.tsx       # (new) Batch results display
│       ├── theme-toggle.tsx       # (new) Dark/light toggle
│       ├── diff-view.tsx          # (new) Diff highlighting
│       └── char-inspector.tsx     # (new) Character detail tooltip
├── lib/
│   ├── utils.ts
│   ├── serialize.ts               # Existing (becomes one format)
│   ├── formats/                   # (new) Format modules
│   │   ├── index.ts               # Format registry
│   │   ├── json-string.ts         # Extracted from serialize.ts
│   │   ├── url-encode.ts
│   │   ├── base64.ts
│   │   ├── html-entities.ts
│   │   ├── unicode-escape.ts
│   │   └── hex-dump.ts
│   ├── history.ts                 # (new) localStorage history manager
│   ├── diff.ts                    # (new) Simple char-diff utility
│   └── share.ts                   # (new) URL hash encoding/decoding
├── hooks/                         # (new) Custom hooks
│   ├── use-history.ts             # History state management
│   ├── use-format.ts              # Format selection state
│   └── use-persisted-options.ts   # Persisted output options
├── DESIGN.md
├── DESIGN_V2.md                   # This document
├── package.json
└── tsconfig.json
```

---

## 13. Implementation Priority

### Phase 1 — Core Enhancements (Ship First)

| Feature | Effort | Impact |
|---------|--------|--------|
| Theme toggle (dark/light) | Small | High — visible improvement, basic expectation |
| Dark/light mode polish | Medium | High — visual quality differentiator |
| Output formatting options (strip quotes) | Small | Medium — reduces manual steps |
| Improved copy feedback (toast) | Small | Medium — satisfying micro-interaction |
| Auto-detect mode suggestion | Small | Medium — reduces mode-switching friction |

### Phase 2 — Power Features

| Feature | Effort | Impact |
|---------|--------|--------|
| Multi-format support (URL, Base64, HTML) | Medium | High — expands use cases significantly |
| Conversion history | Medium | High — retention and repeat-use value |
| Drag & drop file input | Small | Medium — convenience for file-based workflows |
| Mobile touch optimization | Small | Medium — better experience on phones/tablets |
| Accessibility enhancements | Small | Medium — inclusive design |

### Phase 3 — Advanced Features

| Feature | Effort | Impact |
|---------|--------|--------|
| Batch processing | Large | Medium — niche but powerful for QA workflows |
| Diff view | Medium | Medium — debugging aid |
| Share via URL | Medium | Low-Medium — nice to have for collaboration |
| Character inspector | Medium | Low — power-user feature |
| PWA support | Small | Low — marginal benefit for a utility tool |

---

## 14. Success Metrics (V2)

| Metric | V1 Target | V2 Target |
|--------|-----------|-----------|
| Task completion time (paste → copy) | < 3s | < 2s (with auto-detect + smart defaults) |
| Formats supported | 1 | 6 |
| Return user friction | High (no history) | Low (history + persisted options) |
| Mobile usability score | Functional | Optimized (44px touch targets, responsive layout) |
| Accessibility compliance | Partial | WCAG AA |
| Theme experience | Dark only (tuned) | Both dark and light (polished) |

---

## 15. Dependencies (New Packages)

| Package | Purpose | Size |
|---------|---------|------|
| `lz-string` | URL share compression | ~5KB gzipped |

All other features use browser-native APIs (`btoa`/`atob` for Base64, `encodeURIComponent` for URL encoding, `FileReader` for drag-drop, `localStorage` for persistence). No additional dependencies required for the core enhancements.
