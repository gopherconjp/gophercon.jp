---
description: "Penpot page assembly for the shared gopherconjp file (Core Components, 404). Use when editing shared page designs, section spacing, or Desktop/Mobile composition in that file."
---

# Penpot page assembly (shared)

File: `gopherconjp`. Code inherits via sync with no strict constraints.

## Boards

- See `penpot-layout` for board positions, container sizes, and the 2x2 `Language` x `Viewport` grid.
- Reference pages are the existing shared pages; new pages copy their structure exactly before replacing content.

## Sections

- See `penpot-layout` for the section checklist.

## Assembly

- All edits are contained in the Components board (right side): variant choice, resize, and text content live on the section mains there (text-element height rule: see `penpot-api`).
- `Desktop` / `Mobile` boards only compose those component instances in order; never edit, resize, or override instance internals on the Desktop / Mobile boards — fix the main and let propagation reflect it with no overrides.
- Anything else needs a new variant; report and ask a human. Unsupported variant request → error listing valid variants, no guessing.
- `Desktop` / `Mobile`: instances in order; variant selection only.
- Sole override exception: Page Banner text is per-page, so instances override its two text elements; the mains keep the About defaults (`GopherCon Japanとは` / `About`) and every other page overrides.
- Before export, run `bun run penpot:audit` (see `penpot-audit`) and fix every reported deviation; a PNG check alone never passes a page.
