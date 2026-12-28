# Change Log

All notable changes to the "cursor-rtl" extension will be documented in this file.

## [Unreleased]

## [1.2.7] - 2026-12-28

### Fixed

- Chat and Markdown Preview no longer clips overflowing RTL text; long lines wrap instead of being cut off

## [1.2.6] - 2026-09-03

### Added

- `cursorRtl.mode` setting: Chat only (default), Chat and Markdown, or Disabled (temporary)
- Separate **Remove Patch** command; Disable no longer uninstalls the patch
- `cursorRtl.rtlThreshold` setting (default 1.5) to tune mixed-language direction scoring
- Status bar `RTL: NO RUNTIME` when the patch is installed but the workbench runtime is missing or stale
- Runtime health probe written to `cursor-rtl-health.json` (selector matches and applied-dir count)

### Changed

- Markdown RTL applies to the in-editor **Preview** toggle only; the **Markdown** source editor stays LTR so editing is not disrupted
- Classic Markdown preview is gated by `cursor-rtl-mode.json` instead of mutating user `markdown.styles`
- RTL CSS lives in `resources/rtl.css`; shared direction scoring lives in `src/direction.ts`

## [1.1.2] - 2026-08-13

### Added

- RTL for Cursor's native **Preview | Markdown** editor (TipTap/ProseMirror), using the same CSS-based direction as Plan files
- RTL for the classic Markdown side preview via `markdown.previewStyles` / `markdown.previewScripts`

### Fixed

- Markdown RTL lines update immediately while typing (no left-then-right flash)
- RTL markdown lines are inset from the right editor edge

## [1.0.2] - 2026-06-26

### Fixed

- Composer placeholder no longer clipped on the right when input is empty (LTR)
- Placeholder only moves to the right when typing RTL text

## [1.0.1] - 2026-06-26

### Fixed

- RTL now applies to Agent chat messages (not only Composer input)
- Added support for `.markdown-root > div` streaming containers and `.composer-human-message-content`
- Fixed Hebrew word order during streaming (`data-streamdown` spans)
- Clean icon without embedded letters

## [1.0.0] - 2026-06-26

### Added

- Smart per-element RTL detection for Cursor AI Chat (Hebrew, Arabic, Persian)
- Enable / disable / re-apply / status commands
- Status bar indicator with click-to-manage
- Auto-reapply after Cursor updates (`cursorRtl.autoReapply`)
- Output channel for diagnostics
- Uninstall cleanup script
- Plan editor and mixed-language support via rtl.js runtime
