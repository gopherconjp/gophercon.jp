---
description: "Penpot H2/H3 variant selection mirroring code (elements.css). Use when choosing Length/Align/Lines variants, measuring heading widths, or fixing band alignment."
---

# Penpot headings

Run only when the user explicitly asks for a design change.

## H2

- Variant selection mirrors code (`src/components/2027/_styles/elements.css`): board shrink-wraps text (`inline-block`, `max-width: 100%`); band `clamp(board, 168, 372)`.
- Measure single-line width (join wraps temporarily; re-read after settle). Fits content → 1-line variant, else 2-line.
- `Length`: `<168px` Short, `>372px` Long, else Medium (cf. About Section1).
- Text Alignment (CSS `text-align` in code, Penpot variant property `Align`): Center only when the element carries `h2.center` in code (card labels), else Left.
- `h2.center` is Short-only.
  1. Measure text width.
  2. If width ≤ 134px, set `Align=Center`.
  3. If width > 134px, set `Align=Left`.
- Never resize height — from `Lines` variant.

## H3

- Same pattern: board shrink-wraps text (`block`, band `min(100%, 544px)`).
- `Length`: single-line width `<684px` Short, else Long.
- Center variant (`Align=Center`) with board width = text width (capped at content width); content flex centers board.
- Center via `align` (not `textAlign` — phantom, ignored); Center mains already `align=center`, instances inherit it.

## Alignment mapping

- Code `text-align` maps to Penpot text `align`; code `justify-self` / `align-self` / flex centering maps to the parent flex `alignItems`; never use the phantom `textAlign` property.
- When alignment is disputed, measure the rendered spans in the browser (computed `textAlign`, `justifySelf`, and span rects at Desktop and Mobile widths) before touching Penpot.
