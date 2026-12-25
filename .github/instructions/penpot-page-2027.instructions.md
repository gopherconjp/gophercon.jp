---
description: "Penpot page assembly for the gopherconjp-2027 file (Common Components, Home, About, Contact). Use when editing 2027 page designs, H2/Link styling, section spacing, or Desktop/Mobile composition in that file."
---

# Penpot page assembly (2027)

File: `gopherconjp-2027`. Code inherits via sync with no strict constraints.

## Boards

- See `penpot-layout` for board positions, container sizes, and the 2x2 `Language` x `Viewport` grid.
- Reference pages are Home, About, and CFP; new pages copy their layout and section structure exactly before replacing content.

## Sections

- See `penpot-layout` for the section checklist and `penpot-headings` for H2/H3 variant selection.

## Assembly

- All edits are contained in the Components board (right side): variant choice, resize, and text content live on the section mains there (text-element height rule: see `penpot-api`).
- `Desktop` / `Mobile` boards only compose those component instances in order; never edit, resize, or override the internal properties of component instances in the Desktop / Mobile boards.
  - First, fix the main component.
  - Then, allow propagation to reflect changes without overrides.
- Anything else needs a new variant; report and ask a human. Unsupported variant request → error listing valid variants, no guessing.
- `Desktop` / `Mobile`: instances in order; variant selection only.
- Sole override exception: Page Banner text is per-page, so instances override its two text elements; the mains keep the About defaults (`GopherCon Japanとは` / `About`) and every other page overrides.
- Before export, run `bun run penpot:audit` (see `penpot-audit`) and fix every reported deviation; a PNG check alone never passes a page.
