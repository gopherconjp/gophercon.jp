---
description: "Penpot structural audit invariants and the deterministic audit script. Use before penpot:export, when verifying a page sync, or when a PNG looks correct but structure may drift."
---

# Penpot audit

Run only when the user explicitly asks for a design change.

## Deterministic audit (preferred)

1. Run `bun run penpot:audit` before every `penpot:export`.
2. The audit dumps every page's top boards, `Components` board, variant containers, and mains.
3. It checks the invariants below and exits non-zero on any deviation.
4. Fix all deviations reported in the current audit before exporting.
5. A PNG check alone never passes a page.

## Invariants

- `Desktop` board `1440` wide at `pX=0 pY=0`; `Mobile` board `390` wide at `pX=1600 pY=0`; `Components` board at `pX=2260 pY=0` with `#8715E2` inner stroke (width `2`, solid) and no fill.
- First variant container at `pX=60 pY=60`; later containers stack below at `pX=60` with `60px` gaps; element containers sit to the right at `pY=60` with `60px` gaps.
- Variant container size is `30px` padding plus the mains grid plus `30px` padding; `Components` board size is `60px` padding plus the containers plus `60px` padding.
- Mains sit at `pX=30 pY=30` (Desktop row) and `pX=1530 pY=30` (JA Desktop); Mobile row starts `60px` below the taller Desktop main.
- Variant containers carry `#BB97D8` inner stroke (width `2`, solid); group boards (`common/<category>`) carry `#8715E2` stroke.
- No overlaps and full containment (tolerance `0.01`).
- `Desktop` board composes EN instances only; `Mobile` board composes JA instances only; instance order is header, page banner, sections in order, footer.
- Language variant values are `EN` / `JA` (never `English` / `Japanese`) on every `Language` x `Viewport` container, including shared components such as the footer.
- All edits are contained in the Components board (right side) on the section mains; `Desktop` / `Mobile` boards only compose instances — never edit, resize, or override instance internals there. Sole exception: Page Banner text is per-page, so instances override its two text elements; the mains keep the About defaults (`GopherCon Japanとは` / `About`).

## Intentional overlaps (excluded)

- Heading band vs text, band bottom `+15px`, Root Frame, NavLink underline `1px`, svg `±2px`, popover/menu overflow.

## Verification order

1. `bun run penpot:audit` — fix every deviation.
2. `export_shape` PNG check on the changed mains.
3. Verify instance propagation (`variantProps` via `shape.component()`, `variantError` null).
4. `bun run penpot:export`.
5. Report verified and unverified claims separately; never claim compliance from a PNG alone.
