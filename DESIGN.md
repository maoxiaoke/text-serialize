# Text Serialize — Product Design Document

## Product Overview

**Name:** Text Serialize
**Tagline:** Paste any text, get a safe serialized string — ready for HTTP request bodies.
**URL Path:** `/text-serialize` (within the tools app)

### Problem

Developers frequently need to embed arbitrary raw text (multi-line strings, code snippets, log output, user content) into HTTP request bodies — typically as JSON string values. Manually escaping newlines, quotes, backslashes, and special characters is tedious and error-prone. Existing online tools are cluttered with ads, send data to servers, or don't handle edge cases well.

### Solution

A fast, client-side tool that takes any raw text input and produces a properly serialized JSON string value. Zero server interaction, zero friction — paste, convert, copy.

---

## Target Users

- Backend/frontend developers constructing API requests manually (curl, Postman, fetch)
- QA engineers preparing test payloads with special characters
- DevOps engineers embedding multi-line configs into JSON payloads
- Anyone who needs to safely encode text for JSON/HTTP transmission

---

## Design Principles

1. **Zero friction** — paste text, get result instantly (no button click required)
2. **Privacy first** — 100% client-side, no data leaves the browser
3. **Instant feedback** — real-time conversion as user types or pastes
4. **Copy-ready output** — one-click copy to clipboard
5. **Bidirectional** — support both serialize (text → string) and deserialize (string → text)
6. **Edge-case aware** — handle all Unicode, control characters, and extreme inputs gracefully

---

## Core Feature: Text Serialization

### What It Does

Converts arbitrary raw text into a valid JSON string literal, properly escaping:

| Character | Escaped Form |
|-----------|-------------|
| `"` (double quote) | `\"` |
| `\` (backslash) | `\\` |
| Newline (`\n`) | `\\n` |
| Carriage return (`\r`) | `\\r` |
| Tab (`\t`) | `\\t` |
| Backspace | `\\b` |
| Form feed | `\\f` |
| Unicode control chars | `\\uXXXX` |

The output is wrapped in double quotes, making it directly pasteable as a JSON string value.

### Technical Approach

Use `JSON.stringify(text)` as the core serialization engine — it handles all edge cases per the JSON spec (RFC 8259). For deserialization, use `JSON.parse(text)`.

---

## User Interface Layout

### Page Structure

```
┌─────────────────────────────────────────────────────┐
│  Header: "Text Serialize"          [Swap ⇄ button]  │
├─────────────────────────────────────────────────────┤
│                                                     │
│  ┌─────────────────────────────────────────────┐    │
│  │  INPUT                                      │    │
│  │  Label: "Raw Text" / "Serialized String"    │    │
│  │  ┌─────────────────────────────────────┐    │    │
│  │  │                                     │    │    │
│  │  │  <textarea>                         │    │    │
│  │  │  Placeholder: "Paste your text..."  │    │    │
│  │  │                                     │    │    │
│  │  └─────────────────────────────────────┘    │    │
│  │  Character count: 0                         │    │
│  └─────────────────────────────────────────────┘    │
│                                                     │
│                    ↓ (arrow indicator)               │
│                                                     │
│  ┌─────────────────────────────────────────────┐    │
│  │  OUTPUT                          [Copy 📋]  │    │
│  │  Label: "Serialized String" / "Raw Text"    │    │
│  │  ┌─────────────────────────────────────┐    │    │
│  │  │                                     │    │    │
│  │  │  <readonly textarea / code block>   │    │    │
│  │  │  Shows serialized result            │    │    │
│  │  │                                     │    │    │
│  │  └─────────────────────────────────────┘    │    │
│  │  Character count: 0                         │    │
│  └─────────────────────────────────────────────┘    │
│                                                     │
│  ┌─────────────────────────────────────────────┐    │
│  │  Info: "Runs entirely in your browser.      │    │
│  │         No data is sent to any server."     │    │
│  └─────────────────────────────────────────────┘    │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### Component Breakdown

1. **Header Section**
   - Tool name: "Text Serialize"
   - Swap button (⇄): toggles between Serialize mode and Deserialize mode

2. **Input Panel**
   - Label dynamically changes based on mode:
     - Serialize mode: "Raw Text"
     - Deserialize mode: "Serialized String"
   - Large textarea with monospace font
   - Placeholder text guides the user
   - Character count displayed below
   - Clear button (×) appears when content exists

3. **Direction Indicator**
   - Visual arrow (↓) between input and output
   - Indicates flow direction

4. **Output Panel**
   - Label dynamically changes based on mode:
     - Serialize mode: "Serialized String"
     - Deserialize mode: "Raw Text"
   - Readonly textarea/code display with monospace font
   - Copy button — copies output to clipboard
   - Character count displayed below
   - Visual feedback on successful copy ("Copied!")

5. **Privacy Notice**
   - Subtle footer text: "Runs entirely in your browser. No data is sent to any server."

---

## Interaction Flow

### Primary Flow (Serialize)

1. User lands on the page — empty input, empty output
2. User pastes or types raw text into the input textarea
3. Output updates in **real-time** with the serialized JSON string
4. User clicks "Copy" button on the output panel
5. Clipboard receives the serialized string
6. "Copied!" toast/indicator confirms the action

### Reverse Flow (Deserialize)

1. User clicks the Swap (⇄) button
2. Labels swap: input becomes "Serialized String", output becomes "Raw Text"
3. User pastes a JSON string (with quotes and escapes)
4. Output shows the deserialized raw text
5. If input is not valid JSON string, show inline error: "Invalid serialized string"

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl/Cmd + Shift + C` | Copy output to clipboard |
| `Ctrl/Cmd + Shift + X` | Swap mode (serialize ↔ deserialize) |
| `Ctrl/Cmd + Shift + K` | Clear input |

---

## Edge Cases & Error Handling

| Scenario | Behavior |
|----------|----------|
| Empty input | Output is empty (no quotes shown) |
| Single character | Serializes normally, e.g., `"a"` |
| Multi-line text (LF) | `\n` properly escaped |
| Multi-line text (CRLF) | `\r\n` properly escaped |
| Text with quotes | `\"` properly escaped |
| Text with backslashes | `\\` properly escaped |
| Tab characters | `\t` properly escaped |
| Unicode characters (emoji, CJK) | Preserved as-is (JSON allows UTF-8) |
| Unicode control characters (U+0000–U+001F) | Escaped as `\uXXXX` |
| Very large text (>1MB) | Debounce conversion (100ms), show character count warning |
| Invalid JSON string (deserialize mode) | Inline error message below output |
| Pasting serialized string in serialize mode | Works — double-serializes (this is correct behavior) |

---

## Visual Design Direction

- **Theme:** Dark mode default (matches the beauties sibling app)
- **Typography:** Geist Mono for textareas, Geist Sans for labels/UI
- **Colors:** Neutral/zinc palette with subtle accent for interactive elements
- **Layout:** Centered single-column, max-width ~720px, comfortable padding
- **Textarea style:** Bordered, rounded corners, subtle background differentiation between input/output
- **Output styling:** Slightly different background tint to visually distinguish from input
- **Animations:** Subtle fade on mode swap, smooth copy confirmation

---

## Input/Output Format Specification

### Serialize Mode

**Input:** Raw text (any string, including multi-line)
```
Hello "world"
This has a	tab
And a newline
```

**Output:** JSON string literal (with surrounding quotes)
```
"Hello \"world\"\nThis has a\ttab\nAnd a newline"
```

### Deserialize Mode

**Input:** JSON string literal (with surrounding quotes)
```
"Hello \"world\"\nThis has a\ttab"
```

**Output:** Raw text
```
Hello "world"
This has a	tab
```

### Deserialize Error

**Input:** Invalid JSON string
```
Hello "world"
```

**Output:** Error message
```
Invalid serialized string — input must be a valid JSON string (wrapped in double quotes with proper escaping)
```

---

## Success Metrics

- **Task completion time:** User should be able to paste → copy result in under 3 seconds
- **Zero errors:** All JSON spec edge cases handled correctly
- **Zero data leaks:** Verified no network requests made during usage

---

## Tech Stack (inherited from mono-repo)

- Next.js (latest)
- Tailwind CSS v4
- Hexta UI (shadcn-based components)
- Biome (linting)
- Geist fonts (Sans + Mono)
- next-themes (dark/light mode)

## File Structure (proposed)

```
packages/tools/
├── app/
│   ├── layout.tsx           # Root layout with theme provider
│   ├── page.tsx             # Home/index (may redirect or list tools)
│   └── text-serialize/
│       └── page.tsx         # Text Serialize tool page
├── components/
│   └── text-serialize/
│       ├── text-serialize.tsx      # Main component
│       ├── input-panel.tsx         # Input textarea panel
│       ├── output-panel.tsx        # Output display panel
│       └── mode-toggle.tsx         # Serialize/Deserialize toggle
├── lib/
│   └── serialize.ts         # Core serialize/deserialize logic
├── AGENTS.json
├── DESIGN.md                # This document
├── package.json
└── tsconfig.json
```
