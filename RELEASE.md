# Release 1.2.6

## Download

| File | Size |
|------|------|
| [cursor-rtl-1.2.6.vsix](https://github.com/Satan2049/cursor-rtl/releases/download/v1.2.6/cursor-rtl-1.2.6.vsix) | ~42 KB |

## Verify integrity

```powershell
Get-FileHash -Path cursor-rtl-1.2.6.vsix -Algorithm SHA256
```

Expected SHA256:

```
BFDC4F13B5CBE4AB1962F0861CE9891404B9F5C20EFCB9546E62C078A67B8921
```

## What's new in 1.2.6

- **Modes** — Chat only (default), Chat and Markdown, or Disabled (temporary; patch stays installed)
- **Disable vs Remove** — Disable keeps the patch; Remove Patch restores `main.js`
- **Markdown Preview only** — RTL in native Preview and classic side preview; Monaco Markdown source stays LTR
- **No `markdown.styles` mutation** — classic preview follows `cursor-rtl-mode.json`
- **`cursorRtl.rtlThreshold`** — default `1.5` (range `0.5`–`4`) for mixed-language scoring
- **Runtime health** — status bar `RTL: NO RUNTIME` if the workbench script is missing after a Cursor update
- **Slimmer runtime** — CSS in `rtl.css`, shared scoring in `direction.ts`

## Security scan

VirusTotal page for this SHA256:

https://www.virustotal.com/gui/file/bfdc4f13b5cbe4ab1962f0861ce9891404b9f5c20efcb9546e62c078a67b8921

Upload the VSIX there after you publish the GitHub release if you want a fresh scan report.

## Install

```powershell
cursor --install-extension cursor-rtl-1.2.6.vsix
```

Then run **Cursor RTL: Enable RTL Support** and fully restart Cursor (File → Exit, then reopen). Reload Window is not enough.
