---
description: "Penpot MCP plugin API facts verified against the live API. Use when calling execute_code, penpot_api_info, or export_shape, or when an API call fails unexpectedly."
---

# Penpot API facts

Verify with `penpot_api_info` before guessing; this file records only verified behavior.

## Session and connection

- `execute_code` without `sessionId` uses the single connected session; with several sessions, pass the chosen `sessionId` or ask the user to pick one.
- A session dies on tab close or navigation (`plugin connection closed`, `No Penpot sessions are connected`). Reconnect from the Penpot MCP menu; do not retry the same failing call.
- Confirm `penpot.currentFile.name` before any edit; never assume the file.

## Shapes

- `width` / `height` are read-only: use `resize(w, h)` with `proportionLock = false` first.
- `parentX` / `parentY` are writable directly (`shape.parentY = 157`); there is no `setParentXY` method.
- `fills` / `strokes` are replaced whole, never mutated in place.
- `resize()` sets text `growType` to `fixed`; restore it after resizing text.
- `createText` needs a string argument; set `growType` after `resize`.
- `textBounds` can be stale; re-read after `waitForLayoutUpdate()` (on the shape, not `penpotUtils`).

## Components and variants

- `shape.component()` is a function returning `{ variantProps, variantError, mainInstance(), setVariantProperty, ... }`; treating it as a property silently yields null.
- `switchVariant(pos, value)` works on instances only; on mains it throws. To rename variant values on mains, use `component().setVariantProperty(pos, value)`.
- `variantProps` is getter-only: mutation is a silent no-op and whole assignment throws.
- `vc.variants.renameProperty(pos, name)` renames the property name only.
- Adding a variant main: `comp.duplicate()` → `.mainInstance()` → `vc.appendChild()`; `clone` + `appendChild` fails.
- `createVariantContainer` rejects plain boards: `createBoard` → `createComponent` one board per call → `createVariantContainer([{shape, properties}])`.
- `createVariantFromComponents` accepts mains only; bundling boards in one `createComponent` yields copy children (rejected). On `:shapes`, check input kind — plain → main-ify, copy → rebuild plain and retry once, then ask a human.
- Variant-main resize propagates to instances.
- `switchVariant` on instances resets nested text to the new main defaults; restore text, re-measure `growType='auto-width'` + `waitForLayoutUpdate()`, restore `auto-height`, then resize text and board.
- Instance text (`auto-width` follows content): never `resize` height (it comes from the variant, e.g. `Lines`); to change height, switch the variant first; if switching is impossible, replace with a fresh instance.
- After changing nested-instance text, re-anchor the label (`label.parentX = 0; label.parentY = 0`).

## Text

- `growType`: `auto-width` follows content, `auto-height` grows down, `fixed` never reflows; a `characters` change may need `resize`.
- Text `align` is CSS `text-align`; parent flex `alignItems` is block placement; `textAlign` on shapes is a phantom property and is ignored.
- `text.getRange(start, end)` returns a settable `TextRange` (`characters`, `fontWeight`, `fontVariantId`, ...); bold needs a real Bold font file (no faux bold).
- Column flex margins are additive (`bottomMargin` + next `topMargin`); write `topMargin` / `bottomMargin` individually, never `verticalMargin` (linked). If a write looks ignored, rewrite both sides individually, then re-verify `parentY` / `height` and `tokens`.

## Tokens

- Library: `penpot.library.local.tokens` — `addSet({name})` → `set.addToken({type,name,value})` → `set.toggleActive()`.
- Values: color `"#RRGGBB"`, fontSizes string number, fontFamilies string[] of family names.
- `fontFamilies` apply uses the FIRST matching installed font.
- Color-token on text nested in variant mains: `shape.fills = []` first, then apply, then read.
- `tokens` is read-only (silent ignore); renames orphan references, relink manually.
- Sync tokens to `token.css` (`--_*`).

## Images

- Image stretch: spread-copy `fillImage` with `keepAspectRatio: false`.
- Uploads are human-only.

## Failure handling

- After one failure, change approach or API; never loop the identical failing call.
- Report the error and the valid alternatives instead of guessing (e.g. unsupported variant request → list valid variants).
