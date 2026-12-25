---
description: "Penpot frames, spacing, text band geometry, and section layout rules shared by all design files. Use when creating boards, adjusting spacing, or composing sections."
---

# Penpot layout

Run only when the user explicitly asks for a design change.

## Frames and spacing

- Page margin `40px`; group boards padding `60px`, gap `60px`; variant containers padding `30px`, gap `60px`.
- Frames: group boards (`common/<category>`) `#8715E2` stroke; variant containers (`common/<Name>`, `isVariantContainer()`) `#BB97D8` inner stroke, width `2`, solid. No fill/stroke unless specified.
- Pixels multiples of 4 (8 from 40 up); tokenize spacing/dimensions.
  - Exception: the Home key visual — its `1350x900` stage and layered artwork positions/sizes — keeps the code-matched values verbatim (including fractional offsets) and is exempt from the multiples rule.

## Boards

- Per page: `Desktop` / `Mobile` selections plus `Components` board.
- `Components` holds per-section variant containers (e.g. `home / Section1`, `Language` x `Viewport`); sections are variant components, not plain boards. `Desktop` / `Mobile` compose instances only (page-banner, sections, header, footer).
- `Language` x `Viewport` containers: 2x2 grid for EN and JA only (no other languages), Desktop row on top (EN left, JA right), Mobile row below (EN left, JA right); `60px` gaps.
- Reference pages are Home, About, and CFP; new pages copy their structure exactly before replacing content.
- `Desktop` board is `1440` wide at `pX=0 pY=0`; `Mobile` board is `390` wide at `pX=1600 pY=0`; `Components` board starts at `pX=2260 pY=0`.
- `Components` board carries the `#8715E2` inner stroke (width `2`, solid) and no fill; never leave it stroke-less.
- First variant container sits at `pX=60 pY=60`; later containers stack below at `pX=60` with `60px` gaps; element containers (e.g. `contact / SocialCard`) sit to the right at `pY=60` with `60px` gaps.
- Variant container size is `30px` padding plus the mains grid plus `30px` padding; `Components` board size is `60px` padding plus the containers plus `60px` padding.
- Mains sit at `pX=30 pY=30` (Desktop row) and `pX=1530 pY=30` (JA Desktop); Mobile row starts `60px` below the taller Desktop main.
- `Desktop` board composes EN instances only; `Mobile` board composes JA instances only; instance order is header, page banner, sections in order, footer.

## Text band

- Band: board is text `+15`, text bottom at board `-15`, bottom-anchored (`constraintsVertical: bottom`); center variant centers both.
- Width via `leftright` / `left` / `center` per spec; board `auto` sizing, `clipContent: false` (flex children `layoutChild: fill`; `leftright` texts need `auto-height`); verify board equals children union with bottom gaps intact.
- No labels echoing shape names.
- Underlines use an inner stroke (`borderWidth-2`), not a fill.
- No variant-switch interactions; states in code.

## Sections

- Section layout checklist:
  1. ContentBox-based (`normal` / `text`), full-width `content` frame, `64px` vertical padding.
  2. Gaps `32px` / `40px` / `48px`; H2-Body and H3-Body `40px`.
  3. Outer frame centered; inner content left-aligned except `body` centered.
- Exception to no-fill rule: white sections paint `#FFFFFF`; `content` frames never take fills (clear `createBoard` white default).
- Body centered (`align=center` on text element) unless specified otherwise.
- Body inline links use Link Default styling (`#68CCE7`, underline) via `TextRange`, not separate Link instances.

## Components

- Names: `common/<category>/<Name>` (shared) / `<page>/<Name>` (page-local, e.g. `home/<Name>`, `404/<Name>`). Variant components need `.path` set explicitly (name ignores slash).
