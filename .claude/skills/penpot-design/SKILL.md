---
name: penpot-design
description: "Edit Penpot designs via the MCP plugin. Use when changing a Penpot design, creating variants, adjusting spacing, or syncing design tokens to code."
---

<!-- DO NOT EDIT: Generated from /.agents/skills/penpot-design. Edit /.agents/skills/penpot-design instead. -->

# Penpot Design

Run only when the user explicitly asks for a design change. Always confirm `penpot.currentFile.name` before proceeding. If the file is not confirmed, do not proceed with any edits.

## Procedure

1. Read the high-level overview (workflow mechanics per `penpot-design` Preconditions).
2. Follow `penpot-api` for verified API facts, `penpot-layout` for frames/spacing/sections, and `penpot-headings` for H2/H3 variant selection. If the confirmed file is `gopherconjp`, follow the steps in `penpot-page-shared`. If it is `gopherconjp-{year}`, follow the steps in `penpot-page-2027`.
3. Contain every edit in the Components board (right side) on the section mains; `Desktop` / `Mobile` boards only compose those instances in order — never edit or override instance internals there, fix the main and let propagation reflect it with no overrides.
4. Verify in order (see `penpot-audit`): `bun run penpot:audit` and fix every deviation; then `export_shape` PNG check; then verify propagation to instances; then `penpot:export`. Report code-design diffs before fixing.
