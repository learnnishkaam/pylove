# PyLove — Brand & Logo Guidelines

**Mark:** Storybook Right-Gaze (Heart-Coiled Python)
**Product:** PyLove (part of *learnnishkaam*) — 100% client-side interactive Python learning studio

---

## 1. Logo System

| Variant | Master File | Best For |
|---|---|---|
| **Primary Symbol** | `masters/pylove-symbol-color.svg` | App icons, avatars, badges, watermarks |
| **Small-Size Cut (16–32 px)** | `masters/pylove-symbol-small.svg` | Browser favicons, toolbar icons, micro badges |
| **Reversed White (Thinned)** | `masters/pylove-symbol-white.svg` | Dark backgrounds (`#171513`, `#222222`, `#2B6CB0`) |
| **Horizontal Lockup** | `masters/pylove-horizontal-color.svg` | App header, website nav, GitHub README, slides |
| **Horizontal Lockup (Dark)** | `masters/pylove-horizontal-dark.svg` | Storybook Night Mode (`#171513` / `#222222`) |
| **Stacked Lockup** | `masters/pylove-stacked-color.svg` | Social cards, splash screens, merch, stickers |
| **Wordmark Only** | `masters/pylove-wordmark-color.svg` | Compact horizontal spaces where the symbol already appears |

All master SVGs are pure filled vector paths (`fill-rule="evenodd"`, zero strokes, zero `<text>` nodes).

---

## 2. Clear Space & Minimum Size

- **Clear space:** Maintain a minimum buffer of **`1×`** the height of the python's eye diameter (`≈ 20%` of the symbol's height) on all four sides of the symbol or lockup. Keep text, borders, and UI chrome outside this zone.
- **Minimum digital sizes:**
  - Symbol (standard master): **24 px** height
  - Symbol (small-size cut / `favicon.svg`): **16 px** height
  - Horizontal lockup: **120 px** width (28 px height)
  - Stacked lockup: **72 px** width
- **Minimum print sizes:** Symbol **8 mm**; Horizontal lockup **28 mm** wide.

---

## 3. Colour Palette

Aligned directly with PyLove's *Fiction* design tokens (`design.md`):

| Role | Name | HEX | RGB | Approx. CMYK | Usage |
|---|---|---|---|---|---|
| **Primary Brand** | Python Blue | `#2B6CB0` | `43, 108, 176` | `76, 39, 0, 31` | Primary symbol, `Py` wordmark, app icon tile |
| **Primary Ink** | Storybook Ink | `#222222` | `34, 34, 34` | `0, 0, 0, 87` | `Love` wordmark, one-colour dark mark, outlines |
| **Light Canvas** | Storybook Cream | `#FFE9CE` | `255, 233, 206` | `0, 9, 19, 0` | Primary light background (4.56:1 contrast w/ Blue) |
| **Dark Accent** | Python Gold | `#FFD43B` | `255, 212, 59` | `0, 17, 77, 0` | Dark-mode symbol & `Py` accent (`#171513` canvas) |
| **Reversed** | Pure White | `#FFFFFF` | `255, 255, 255` | `0, 0, 0, 0` | Reversed mark on Python Blue or dark surfaces |

### Approved Backgrounds
- **Light (`#FFFFFF`, `#FFF5E6`, `#FFE9CE`):** Use `color` (`#2B6CB0` + `#222222`) or `black` (`#111111` / `#222222`).
- **Dark (`#171513`, `#222222`):** Use `horizontal-dark` (`#FFD43B` + `#FFFFFF`) or thinned `white` (`#FFFFFF`).
- **Brand Blue (`#2B6CB0`):** Use thinned `white` (`#FFFFFF`).

---

## 4. Typography

- **Wordmark:** Outlined custom-tracked **Montserrat ExtraBold** (SIL Open Font License 1.1 — free for commercial logo use). All final SVGs use outlined `<path>` geometry so no font installation is required.
- **UI & Display Pairings (`design.md`):** `Cossette Texte` / `Nunito` for headings & prose; `JetBrains Mono` for Python code, terminal output, and `<kbd>` shortcuts.

---

## 5. Misuse — Do Not

1. **Do not stretch, skew, or rotate** the symbol or lockups.
2. **Do not add drop shadows, outer glows, gradients, or outlines** to the flat mark.
3. **Do not recolour** the symbol in low-contrast combinations (e.g. Python Gold `#FFD43B` on Cream `#FFE9CE` or White `#FFFFFF`).
4. **Do not re-type the wordmark** in another font or alter the spacing between symbol and wordmark.
5. **Do not use the standard master at 16 px** — always use `pylove-symbol-small.svg` or the exported `favicon.ico` / `favicon-16.png`.

---

## 6. Handover Notes & Checks

- **SVG Audit:** All symbol masters score **100/100**; all outlined lockups score **99/100** (pure paths, zero `<text>`, zero filters/rasters).
- **Web & Desktop Ready:** `exports/symbol/` includes `favicon.ico`, `favicon.svg`, `favicon-{16,32,48}.png`, `apple-touch-icon.png`, `icon-{192,512}.png`, `maskable-512.png`, `site.webmanifest`, and `head-snippet.html`.
- **Trademark Notice:** Automated design checks cannot guarantee trademark clearance. Run a formal trademark & reverse-image search before commercial registration.
