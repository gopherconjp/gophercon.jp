---
description: "Penpot frames, spacing, text band geometry, and section layout rules shared by all design files. Use when creating boards, adjusting spacing, or composing sections."
---

# Penpot layout

Run only when the user explicitly asks for a design change.

## Frames and spacing

- Page margin `40px`.
- Pixels multiples of 4 (8 from 40 up); tokenize spacing/dimensions.
  - Exception: the Home key visual — its `1350x900` stage and layered artwork positions/sizes — keeps the code-matched values verbatim (including fractional offsets) and is exempt from the multiples rule.

## Boards

- Per page: `Desktop` / `Mobile` selections plus `Components` board.
- `Components` holds per-section variant containers (e.g. `home / Section1`, `Language` x `Viewport`); sections are variant components, not plain boards. `Desktop` / `Mobile` compose instances only (page-banner, sections, header, footer).
- Board positions, container stacking, padding, gaps, strokes, and EN/JA composition follow the `penpot-audit` invariants (single source of truth).
- Flex board sizing:
  1. If the board wraps content, use `verticalSizing="auto"` (Fit Content) so its height tracks its children.
  2. Use a fixed height only for controls with a designed height (header, nav links, buttons).
     A fixed board whose content shrinks keeps stale empty space at the bottom.
  3. If a section embeds a shared component such as Markdown, place a component instance instead of copying the main's boards, so the instance inherits the main's auto sizing.

## Text band

- Band: board is text `+16`, text bottom at board `-16`, bottom-anchored (`constraintsVertical: bottom`); center variant centers both. Heading band geometry is checked by `penpot:audit` (2027).
- Width via `leftright` / `left` / `center` per spec; board `auto` sizing, `clipContent: false` (flex children `layoutChild: fill`; `leftright` texts need `auto-height`); verify board equals children union with bottom gaps intact.
- No labels echoing shape names.
- Underlines use an inner stroke (`borderWidth-2`), not a fill.
- No variant-switch interactions; states in code.

## Sections

- Section layout checklist:
  1. ContentBox-based (`normal` / `text`), full-width `content` frame.
  2. `content` centering, top padding `64px`, and child gaps `32px` / `40px` / `48px` are checked by `penpot:audit`; H2-Body and H3-Body gaps are `40px`.
  3. Outer frame centered; inner content left-aligned except `body` centered.
- Exception to no-fill rule: white sections paint `#FFFFFF`; `content` frames never take fills (clear `createBoard` white default).
- Body centered (`align=center` on text element) unless specified otherwise.
- Body inline links use Link Default styling (`#68CCE7`, underline) via `TextRange`, not separate Link instances.

## Components

- Names: `common/<category>/<Name>` (shared) / `<page>/<Name>` (page-local, e.g. `home/<Name>`, `404/<Name>`). Variant components need `.path` set explicitly (name ignores slash).
