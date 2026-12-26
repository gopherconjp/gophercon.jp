---
description: "Penpot MCP mechanics shared by all design files. Use when editing any Penpot design via the MCP plugin (boards, components, variants, tokens, layout, verification)."
---

# Penpot design (shared)

Run only when the user explicitly asks for a design change.

## Preconditions

1. Read overview first.
2. Use `execute_code` with ids in `storage`; prefer `penpotUtils`.
3. Call `openPage` before edits.
4. Do not use cross-page `clone` / `appendChild` / `remove`; ask a human instead.
5. Use `gopherconjp` for shared components (`Common Components`, `404`); use `gopherconjp-{year}` for year-specific designs.
6. Confirm that `penpot.currentFile.name` matches the expected design file name before proceeding with edits.
7. See `penpot-api` instruction for API facts (verified), `penpot-layout` for layout invariants, `penpot-headings` for heading variants, and `penpot-audit` for audit.

## Limits (explain, don't retry)

- Layer panel toggle, instance text relayout (use per-line-count variants), export darkening under translucent bands (geometry is truth).
