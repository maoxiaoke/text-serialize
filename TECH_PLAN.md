# Text Serialize — Technical Plan

## 1. Serialization Technique Evaluation

### 1.1 Candidates Compared

| Technique | Description | Pros | Cons | Verdict |
|-----------|-------------|------|------|---------|
| **`JSON.stringify()`** | Native JS — converts any value to a JSON string literal | Zero dependencies; handles ALL JSON spec edge cases (RFC 8259); perfectly round-trips with `JSON.parse()`; browser-native, extremely fast | Output includes surrounding `"` quotes (which is the desired behavior per design) | **Recommended** |
| `encodeURIComponent()` | Percent-encodes characters unsafe for URLs | Built-in; works for URL query strings | Not designed for JSON string embedding; output is URL-encoded, not JSON-escaped; not what devs need for request bodies | Rejected |
| Base64 (`btoa`/`atob`) | Encodes binary data as ASCII | Compact for binary; built-in | Output is opaque/unreadable; cannot be pasted as a JSON value; requires decode step on the other end; breaks with non-Latin1 without `TextEncoder` | Rejected |
| Manual regex replacement | Hand-rolled `replace()` chains for `\n`, `\"`, `\\`, etc. | Full control | Error-prone; easy to miss edge cases (Unicode control chars, lone surrogates); reinventing `JSON.stringify` poorly | Rejected |
| Template literal escaping | ES6 tagged templates | Flexible | Not standard; not JSON-compatible; no ecosystem support | Rejected |

### 1.2 Recommendation

**Use `JSON.stringify(text)` for serialization and `JSON.parse(text)` for deserialization.**

This aligns with the DESIGN.md specification. `JSON.stringify` is the gold standard for producing valid JSON string literals — it is the JSON spec itself, implemented natively by every JS engine. There is no reason to use anything else for this use case.

Key behaviors of `JSON.stringify(string)`:
- Wraps output in `"..."` quotes
- Escapes `"` → `\"`
- Escapes `\` → `\\`
- Escapes newline → `\n`, carriage return → `\r`, tab → `\t`
- Escapes backspace → `\b`, form feed → `\f`
- Escapes control characters (U+0000–U+001F) → `\uXXXX`
- Preserves valid UTF-8 (emoji, CJK, etc.) as-is

---

## 2. Architecture

### 2.1 Component Tree

```
app/text-serialize/page.tsx          (Server Component — metadata + layout)
  └─ TextSerialize                   (Client Component — "use client")
       ├─ ModeToggle                 (Swap button ⇄)
       ├─ InputPanel                 (Textarea + label + char count + clear)
       ├─ DirectionIndicator         (↓ arrow)
       └─ OutputPanel                (Readonly output + copy button + char count)
```

### 2.2 State Model

All state lives in the top-level `TextSerialize` component via `useState`:

```typescript
interface State {
  input: string;           // User's raw input text
  mode: "serialize" | "deserialize";  // Current direction
}
```

The output is **derived** (not stored in state):

```typescript
// Serialize mode
const output = input === "" ? "" : JSON.stringify(input);

// Deserialize mode
let output: string;
let error: string | null = null;
try {
  const parsed = JSON.parse(input);
  if (typeof parsed !== "string") throw new Error();
  output = parsed;
} catch {
  output = "";
  error = "Invalid serialized string — input must be a valid JSON string (wrapped in double quotes with proper escaping)";
}
```

### 2.3 File Structure

```
packages/tools/
├── app/
│   ├── layout.tsx                    # Root layout (ThemeProvider, Geist fonts)
│   ├── globals.css                   # Theme variables (copy from beauties, remove syntax-specific vars)
│   ├── page.tsx                      # Home — redirect to /text-serialize
│   └── text-serialize/
│       └── page.tsx                  # Page wrapper (metadata + <TextSerialize />)
├── components/
│   ├── ui/                           # Hexta UI components (auto-installed via shadcn CLI)
│   │   └── button.tsx                # (installed via: pnpm dlx shadcn@latest add @hextaui/button)
│   └── text-serialize/
│       ├── text-serialize.tsx        # Main "use client" component — owns state
│       ├── input-panel.tsx           # Input textarea panel
│       ├── output-panel.tsx          # Output display + copy button
│       └── mode-toggle.tsx           # Serialize ↔ Deserialize swap button
├── lib/
│   ├── utils.ts                      # cn() helper (same as beauties)
│   └── serialize.ts                  # Pure functions: serialize(), deserialize()
├── AGENTS.json
├── DESIGN.md
├── TECH_PLAN.md                      # This document
├── components.json                   # shadcn/Hexta UI config
├── package.json
├── tsconfig.json
├── next.config.ts
├── postcss.config.mjs
└── biome.json (or inherit from root)
```

---

## 3. Core Logic (`lib/serialize.ts`)

```typescript
export function serialize(input: string): string {
  if (input === "") return "";
  return JSON.stringify(input);
}

export interface DeserializeResult {
  output: string;
  error: string | null;
}

export function deserialize(input: string): DeserializeResult {
  if (input === "") return { output: "", error: null };
  try {
    const parsed = JSON.parse(input);
    if (typeof parsed !== "string") {
      return {
        output: "",
        error: "Invalid serialized string — input must be a valid JSON string (wrapped in double quotes with proper escaping)",
      };
    }
    return { output: parsed, error: null };
  } catch {
    return {
      output: "",
      error: "Invalid serialized string — input must be a valid JSON string (wrapped in double quotes with proper escaping)",
    };
  }
}
```

Keeping serialization logic in a separate module:
- Enables unit testing independently of React
- Clean separation of concerns
- Could be reused by other tools in the monorepo

---

## 4. Performance — Large Text Handling

### 4.1 Problem

`JSON.stringify` on a 1MB+ string is fast (~1–5ms), but re-rendering a large textarea on every keystroke can cause jank.

### 4.2 Solution: Debounced Conversion

```typescript
import { useState, useDeferredValue } from "react";

// In TextSerialize component:
const [input, setInput] = useState("");
const deferredInput = useDeferredValue(input);

// Compute output from deferredInput instead of input
const output = mode === "serialize"
  ? serialize(deferredInput)
  : deserialize(deferredInput);
```

**Why `useDeferredValue` over manual debounce:**
- React 18+ built-in — no extra dependency
- Keeps input responsive (immediate updates to textarea)
- Defers only the expensive derived computation
- Automatically adjusts to device capability
- No `setTimeout`/`clearTimeout` bookkeeping

For the character count warning (>1MB), check `input.length > 1_000_000` and show a subtle warning badge.

---

## 5. Clipboard API

```typescript
async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
```

- `navigator.clipboard.writeText` is supported in all modern browsers
- Requires secure context (HTTPS or localhost) — both satisfied in dev and production
- Fallback is unnecessary for our target audience (developers)

Visual feedback: Set a `copied` state to `true`, reset after 2 seconds via `setTimeout`.

---

## 6. Keyboard Shortcuts

Implemented via a single `useEffect` with `keydown` listener on `document`:

```typescript
useEffect(() => {
  function handleKeyDown(e: KeyboardEvent) {
    const mod = e.metaKey || e.ctrlKey;
    if (!mod || !e.shiftKey) return;

    switch (e.key.toUpperCase()) {
      case "C":
        e.preventDefault();
        copyToClipboard(output);
        break;
      case "X":
        e.preventDefault();
        toggleMode();
        break;
      case "K":
        e.preventDefault();
        clearInput();
        break;
    }
  }
  document.addEventListener("keydown", handleKeyDown);
  return () => document.removeEventListener("keydown", handleKeyDown);
}, [output, toggleMode, clearInput]);
```

Shortcuts per DESIGN.md:
| Shortcut | Action |
|----------|--------|
| `Ctrl/Cmd + Shift + C` | Copy output |
| `Ctrl/Cmd + Shift + X` | Swap mode |
| `Ctrl/Cmd + Shift + K` | Clear input |

---

## 7. Project Scaffolding

### 7.1 Dependencies (match beauties sibling)

**dependencies:**
- `next` (16.x)
- `react`, `react-dom` (19.x)
- `geist` (fonts)
- `next-themes` (dark/light mode)
- `class-variance-authority`, `clsx`, `tailwind-merge` (for cn() utility)
- `lucide-react` (icons — for copy, swap, clear, arrow icons)

**devDependencies:**
- `typescript` (^5)
- `@types/react`, `@types/react-dom` (^19)
- `tailwindcss` (^4)
- `@tailwindcss/postcss` (^4)
- `@biomejs/biome` (2.x)
- `@playwright/test` (^1.58)

### 7.2 Hexta UI Components to Install

```shell
pnpm dlx shadcn@latest add @hextaui/button
pnpm dlx shadcn@latest add @hextaui/textarea
pnpm dlx shadcn@latest add @hextaui/badge
pnpm dlx shadcn@latest add @hextaui/tooltip
```

- **Button**: Copy button, Clear button, Swap button
- **Textarea**: Input panel (may customize/extend for monospace styling)
- **Badge**: Character count, mode indicator
- **Tooltip**: Keyboard shortcut hints on buttons

### 7.3 Theme / CSS

Copy `globals.css` from beauties (same design system), remove syntax-highlighting variables that are specific to JSONL viewer. Add any text-serialize-specific animations if needed (e.g., copy confirmation fade).

### 7.4 Configuration Files

- **`components.json`**: Same as beauties — shadcn config with `@hextaui` registry
- **`tsconfig.json`**: Same as beauties — `@/*` path alias
- **`postcss.config.mjs`**: Same as beauties — Tailwind CSS v4 plugin
- **`next.config.ts`**: Minimal — empty config or matching beauties

---

## 8. Swap Mode Behavior

When user clicks ⇄ (swap):
1. Toggle `mode` between `"serialize"` and `"deserialize"`
2. **Preserve existing input content** (do NOT swap input/output values)
3. Labels update: "Raw Text" ↔ "Serialized String"
4. Output re-computes based on new mode
5. Subtle CSS transition on label change

This matches the DESIGN.md spec: "Existing input content is preserved on swap."

---

## 9. Edge Cases Summary

| Scenario | Implementation |
|----------|---------------|
| Empty input | Return empty string (no quotes) |
| Unicode (emoji, CJK) | `JSON.stringify` preserves as-is |
| Control characters (U+0000–U+001F) | `JSON.stringify` escapes to `\uXXXX` |
| CRLF line endings | `JSON.stringify` produces `\r\n` |
| Very large text (>1MB) | `useDeferredValue` keeps UI responsive; show warning badge |
| Invalid JSON in deserialize mode | Show inline error message; output stays empty |
| Non-string JSON in deserialize mode (e.g., `123`, `true`, `{}`) | Show error — only JSON strings are valid |
| Double-serialization | Correct behavior — serialize mode serializes whatever is in input |

---

## 10. Testing Strategy (for Task #5)

### 10.1 Unit Tests (lib/serialize.ts)
- Empty string → empty string
- Basic text → correctly quoted/escaped
- All escape characters: `"`, `\`, `\n`, `\r`, `\t`, `\b`, `\f`
- Unicode and emoji preservation
- Control character escaping
- Round-trip: `deserialize(serialize(text)).output === text`
- Invalid deserialize inputs

### 10.2 E2E Tests (Playwright)
- Page loads with correct title and empty state
- Type text → output appears in real-time
- Copy button works (clipboard API)
- Mode swap toggles labels and re-computes output
- Clear button resets input
- Keyboard shortcuts work
- Invalid deserialize input shows error
- Large text input doesn't freeze UI
- No network requests made (privacy verification)

---

## 11. Implementation Order (for Task #3)

1. **F001 — Project scaffolding**: Initialize Next.js app, install deps, set up layout, globals.css, theme
2. **F002 — Core serialization**: Implement `lib/serialize.ts`, build `TextSerialize` component with input/output panels
3. **F003 — Mode toggle**: Add swap button, dynamic labels, deserialize error handling
4. **F004 — Copy to clipboard**: Add copy button with visual feedback, keyboard shortcuts
5. **F005 — Large text handling**: Add `useDeferredValue`, character count warning

This order ensures each step builds on the previous, with a working tool available after step 2.
