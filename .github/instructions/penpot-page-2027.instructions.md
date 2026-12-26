---
description: "Penpot page assembly for the gopherconjp-{year} file (Common Components, Home, About, Contact). Use when editing year-specific page designs, H2/Link styling, section spacing, or Desktop/Mobile composition in that file."
---

# Penpot page assembly (2027)

File: `gopherconjp-{year}`. Code inherits via sync with no strict constraints.

## Boards

- Board positions, container stacking, padding, gaps, strokes, and EN/JA composition follow the `penpot-audit` invariants.
- Reference pages are Home, About, and CFP; new pages copy their layout and section structure exactly before replacing content.

## Sections

- See `penpot-layout` for the section checklist and `penpot-headings` for H2/H3 variant selection.
- The Common Components Markdown component holds generic Japanese sample text for the design stage, because the actual content does not matter yet.
- Do not put real CFP or bylaws copy in the design.
- Sections that use Markdown embed the sample text verbatim and unchanged.

## Assembly

- See `penpot-audit` for the main-only edit rule and the text-content override exception.
- Anything else needs a new variant; report and ask a human. Unsupported variant request → error listing valid variants, no guessing.
