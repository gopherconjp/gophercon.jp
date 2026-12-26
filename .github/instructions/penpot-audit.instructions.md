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
6. `Brand` is a future placeholder page and stays an audit error until it is built; `penpot:export` excludes it from the export gate.
7. The audit splits into `design/scripts/audit/common.ts` (all files) and `design/scripts/audit/{year}.ts` (year-specific rules selected by design file name, e.g. `gopherconjp-2027`); `design/scripts/audit.ts` dispatches by file name.

## Invariants (checked by audit)

- `Desktop` board `1440` wide at `pX=0 pY=0`; `Mobile` board `390` wide at `pX=1600 pY=0`; `Components` board at `pX=2260 pY=0` with `#8715E2` inner stroke (width `2`, solid) and no fill.
- Variant containers stack in a single column at `pX=60` with `60px` gaps; the first container sits at `pY=60`.
- Variant container size is `30px` padding plus the mains grid plus `30px` padding; `Components` board size is `60px` padding plus the containers plus `60px` padding.
- Mains sit at `pX=30 pY=30` (Desktop row) and `pX=1530 pY=30` (JA Desktop); Mobile row starts `60px` below the taller Desktop main.
- Padding, gaps, and overlaps are measured on effective bounds: each main's bounds unioned with all descendants recursively (menu/popover overflow, heading bands, nested instances).
- Horizontal gaps are measured per alignment unit: rows sharing a right edge form one unit, and the unit's gap is measured on its widest row, so right-aligned variants with different effective widths need no exception.
- `checkGaps` applies to every sibling group: `Components` children, variant-container mains, `Common` group children, and `Common` tops.
- Paths carry null `x`/`y`/`width`/`height` in REST; `selrect` holds their bounds.
- Variant containers carry `#BB97D8` inner stroke (width `2`, solid); group boards (`common/<category>`) carry `#8715E2` stroke.
- No overlaps and full containment (tolerance `0.01`).
- `Desktop` board composes EN instances only; `Mobile` board composes JA instances only; instance order is header, page banner, sections in order, footer.
- `Desktop` / `Mobile` board children are component instances whose mains are on the same page or the `Common Components` page, with no name, size, position, fill, stroke, or child-structure overrides; text content overrides are allowed.
- Language variant values are `EN` / `JA` (never `English` / `Japanese`) on every `Language` x `Viewport` container, including shared components such as the footer.
- On normal pages, a four-main `Language` x `Viewport` container places EN left of JA and Desktop above Mobile; the `Common Components` page is exempt.
- Section mains: `content` frame is horizontally centered in the main, its top padding is `64px`, and gaps between its children are `32px` / `40px` / `48px`.
- Flex boards inside mains use `verticalSizing="auto"`; a fixed-height flex board with bottom padding over `8px` is reported as a stale height.
- Year-specific checks live in `audit/{year}.ts` and run only for that year's file (2027: H2/H3 `Length` from text width, `Lines` from text height, band width/height/bottom gap `16px`, H2 `Align=Center` requires `Length=Short`, H3 board width equals text width).

## Invariants (not checked by audit)

- All edits are contained in the Components board (right side) on the section mains; `Desktop` / `Mobile` boards only compose instances — never edit, resize, or override instance internals there, except text content. Page Banner text is per-page, so instances override its two text elements; the mains keep the About defaults (`GopherCon Japanとは` / `About`).

## Intentional overlaps (excluded)

- Heading band vs text, band bottom `+16px`, Root Frame, NavLink underline `1px`, svg `±2px`, popover/menu overflow.

## Verification order

1. `bun run penpot:audit` — fix every deviation.
2. `export_shape` PNG check on the changed mains.
3. Verify instance propagation (`variantProps` via `shape.component()`).
4. `bun run penpot:export`.
5. Report verified and unverified claims separately; never claim compliance from a PNG alone.
