# Release 1.2.7

## Download

| File | Size |
|------|------|
| [cursor-rtl-1.2.7.vsix](https://github.com/Satan2049/cursor-rtl/releases/download/v1.2.7/cursor-rtl-1.2.7.vsix) | ~42 KB |

## Verify integrity

```powershell
Get-FileHash -Path cursor-rtl-1.2.7.vsix -Algorithm SHA256
```

Expected SHA256:

```
728560E522DBD8665753DBF28C5984F4A074259292713F7767A5FD5CEBAB7C2B
```

## What's new in 1.2.7

- **Wrap instead of clip** — long RTL lines in Chat and Markdown Preview wrap to the next line instead of being cut off at the edge
- Preview direction stays per paragraph; the editor chrome stays LTR so layout width is not flipped
- Tables in native Markdown Preview no longer force the editor wider than the pane

### Still in this line (from 1.2.6)

- **Modes** — Chat only (default), Chat and Markdown, or Disabled (temporary; patch stays installed)
- **Disable vs Remove** — Disable keeps the patch; Remove Patch restores `main.js`
- **Markdown Preview only** — RTL in native Preview and classic side preview; Monaco Markdown source stays LTR
- **`cursorRtl.rtlThreshold`** — default `1.5` (range `0.5`–`4`)
- **Runtime health** — status bar `RTL: NO RUNTIME` if the workbench script is missing after a Cursor update

## Security scan

VirusTotal page for this SHA256:

https://www.virustotal.com/gui/file/728560e522dbd8665753dbf28c5984f4a074259292713f7767a5fd5cebab7c2b

Upload the VSIX there after you publish the GitHub release if you want a fresh scan report.

## Install

```powershell
cursor --install-extension cursor-rtl-1.2.7.vsix
```

Then run **Cursor RTL: Enable RTL Support** and fully restart Cursor (File → Exit, then reopen). Reload Window is not enough.
