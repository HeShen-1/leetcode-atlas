---
analyzedBy: getdesign.md
license: https://getdesign.md/license
reference: VoltAgent/awesome-design-md/design-md/tailwindcss/DESIGN.md
project: LeetCode Atlas v2
---

# LeetCode Atlas v2 — Design System (`DESIGN.md`)

> Adapted from the Tailwind CSS v4 visual design language (`VoltAgent/awesome-design-md/design-md/tailwindcss/DESIGN.md`), analyzed by [getdesign.md](https://getdesign.md) under [getdesign.md/license](https://getdesign.md/license). Tailored for an editorial algorithm learning atlas with surgical semantic color and an embedded JetBrains One Dark Pro full-lifecycle debugger.

---

## 1. Visual Philosophy: The White Drafting Sheet

LeetCode Atlas v2 treats algorithm pedagogy as a **precision technical drafting sheet**, not a noisy gamified dashboard.

- **Radical Subtraction**: No dashboard stat walls, no 3-column badge-soup card grids, no double scrollbars, no duplicate TOCs, and no neon glow effects.
- **Architectural Framing**: Full-bleed `1px` horizontal section hairlines divide every band of content. Outer vertical margin rails carry a crisp `45°` diagonal-hatch drafting pattern (`10px` repeating pitch) that frames the centered editorial column.
- **Typographic Hierarchy**: Dense, scannable typographic directories and progressive scroll-revealed explanations (`01 → 04`) replace heavy box shadows and rounded card walls.
- **Surgical Color Discipline**: The UI chrome stays pure monochrome (`#030712` ink on `#ffffff` canvas in Light; `#f3f4f6` ink on `#0b0e14` graphite in Dark). Color is reserved strictly for **algorithmic semantics** and **IDE syntax highlighting**.

---

## 2. Color Tokens

### 2.1 Light Mode — Tailwind v4 Drafting Sheet

| Token | Value | Role |
| :--- | :--- | :--- |
| `--canvas` | `#ffffff` | Primary drafting sheet surface |
| `--canvas-soft` | `#fafafa` | Recessed bands, secondary rows, subtle panels |
| `--grid-line` | `#f2f3f5` | Subtle drafting grid background & hatch stroke |
| `--hairline` | `#e5e7eb` | Full-bleed `1px` section dividers, rail borders, table rules |
| `--hairline-strong` | `#d1d5db` | Interactive inputs, hover borders |
| `--ink` | `#030712` | Primary headings, problem titles, pure black pill actions |
| `--ink-inverse` | `#ffffff` | Text on pure black pill buttons |
| `--body` | `#364153` | Long-form explanation prose |
| `--muted` | `#6a7282` | Metadata, secondary labels, difficulty text |
| `--ghost` | `#99a1af` | Index numbers, line hints, keyboard shortcuts |

### 2.2 Dark Mode — Restrained Graphite (Zero Neon Slop)

| Token | Value | Role |
| :--- | :--- | :--- |
| `--canvas` | `#0b0e14` | Primary graphite surface |
| `--canvas-soft` | `#10141d` | Recessed bands, stage frames, table headers |
| `--grid-line` | `#161b26` | Subtle drafting grid & diagonal rail hatch |
| `--hairline` | `#1f2533` | Full-bleed `1px` structural hairlines |
| `--hairline-strong` | `#2e374a` | Interactive controls and focus rings |
| `--ink` | `#f3f4f6` | Primary headings, active pill invert |
| `--ink-inverse` | `#030712` | Text on inverted white pill buttons |
| `--body` | `#c0c7d4` | Long-form prose |
| `--muted` | `#858fa3` | Secondary metadata |
| `--ghost` | `#5a6478` | Hairline labels, shortcuts |

### 2.3 Surgical Semantic Color (Algorithm Meaning ONLY)

| Semantic Channel | Light Surface / Stroke / Ink | Dark Surface / Stroke / Ink | Algorithmic Meaning |
| :--- | :--- | :--- | :--- |
| **Sky (Active / Gain)** | `#e6f8ff` / `#00a6f4` / `#0284c7` | `rgba(0,166,244,0.14)` / `#00a6f4` / `#38bdf8` | Active pointer (`r`, `i`, `(r,c)`), gained contribution range `(p..r]`, current wavefront, active DP state / chosen take `x` |
| **Pink (Excluded / Opponent)** | `#fdf2f8` / `#db2777` / `#be185d` | `rgba(219,39,119,0.14)` / `#f472b6` / `#f472b6` | Excluded stale zone `[0..p]`, collision Bézier arc `p → r`, border-touching flooded land, opponent optimal sub-problem |
| **Emerald (Return / Confirmed)** | `#ecfdf5` / `#059669` / `#047857` | `rgba(5,150,105,0.16)` / `#10b981` / `#34d399` | Final `Return` value, confirmed closed island, optimal DP result, mastered indicator |

### 2.4 Embedded IDE Surface — JetBrains One Dark Pro

Always rendered in authentic One Dark Pro regardless of page light/dark mode, anchored cleanly inside a hairline frame:

| Token | Value | Role |
| :--- | :--- | :--- |
| `--ide-editor` | `#282c34` | Code editor canvas |
| `--ide-chrome` | `#21252b` | Tab bar, toolbar, and Variables & Watch drawer |
| `--ide-line-active` | `#2c313c` | Active executing line highlight |
| `--ide-line-return` | `rgba(16, 185, 129, 0.14)` | Final `return` line highlight |
| `--ide-border` | `#181a1f` | Crisp internal IDE dividers |
| `--ide-gutter` | `#4b5263` | Line numbers |
| `--ide-breakpoint` | `#e06c75` | Key-line breakpoint dot |
| `--ide-tab-accent` | `#00a6f4` | Active file tab underline |

---

## 3. Typography & Local Font Bundling

Zero external CDN font requests. All font faces are bundled locally via `@fontsource` and `katex`:

- **Sans UI & Editorial**: `"Inter", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif`.
- **Monospace / Code / Indices**: `"JetBrains Mono"`, ui-monospace, SFMono-Regular, Menlo, monospace (`font-variant-ligatures: contextual`).
- **Math**: Local `katex` CSS + bundled `.woff2` fonts via `<Math />` and `<MathText />` everywhere.
- **Strict 4-Step Typographic Scale**:
  - Page `h1`: `32px` (`26px` mobile), weight `600`, line-height `1.25`, tracking `-0.025em`.
  - Section `h2` / Ladder headings: `18px`, weight `600`, line-height `1.4`.
  - Body prose: `15.5px`–`16px`, line-height `1.8`.
  - Meta / buttons / labels: unified `13px` (zero cramped sub-12px micro text).
  - Code (`JetBrains Mono`): `13.5px`, line-height `1.8`.
- **Numeric Tabular Alignment**: `font-variant-numeric: tabular-nums` on all problem IDs, indices, DP cells, step counters, and complexity readouts.

---

## 4. Layout & Structural Primitives

1. **Drafting Margin Rails (`DraftingLayout.astro`)**:
   - Wide container (`max-w-[1384px]`) flanked on `xl+` viewports by `32px` diagonal-hatched vertical margin rails (`repeating-linear-gradient(315deg, ...)`), giving `1320px` inner width.
   - Editorial headers, `01 → 03` thinking ladder, and post-workbench notes stay in a calm centered `max-w-3xl` reading column.
2. **Stage 04 Left-Right Split-Screen Breakout**:
   - Scrolling down into Stage 04 expands smoothly from `max-w-3xl` to `max-w-[1320px]` (`lg:grid-cols-12`): Left 6 cols = interactive animation stage + input controls + 1-line narration; Right 6 cols = JetBrains New UI + One Dark Pro debugger aligned side-by-side.
3. **JetBrains New UI + One Dark Pro Code Blocks**:
   - Single `40px` `#21252b` header bar with clean filename tabs (`2px solid #61afef` active underline) and monochrome Lucide icon controls, spacious `13.5px / 1.8` `#282c34` editor, active-line ghost inlay comment only, thin Radix Slider scrubber, and a single monospace variable row.
