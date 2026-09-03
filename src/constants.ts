export const PATCH_LINE =
    'import{createRequire}from"module";try{createRequire(import.meta.url)("./cursor-rtl-loader.cjs")}catch(e){console.error("[Cursor RTL] error loading ./cursor-rtl-loader.cjs: ", e)}';

export const PATCH_MARKER = 'cursor-rtl-loader.cjs';

export const LOADER_FILENAME = 'cursor-rtl-loader.cjs';

export const BACKUP_PREFIX = 'main.js.rtl-backup-';

export const OUTPUT_CHANNEL = 'Cursor RTL';

export const MODE_FILENAME = 'cursor-rtl-mode.json';

export const HEALTH_FILENAME = 'cursor-rtl-health.json';

export const HEALTH_SELECTOR =
    '.markdown-root, .aislash-editor-input, .composer-human-message, .agent-panel, .markdown-editor-react, .plan-editor, .ui-prompt-input-editor__input';

export const RTL_MODES = ['disabled', 'chat', 'chatAndMarkdown'] as const;

export type RtlMode = (typeof RTL_MODES)[number];

export const DEFAULT_RTL_MODE: RtlMode = 'chat';

export function normalizeRtlMode(value: unknown): RtlMode {
    if (value === 'off' || value === 'disabled') {
        return 'disabled';
    }
    if (value === 'chat' || value === 'chatAndMarkdown') {
        return value;
    }
    return DEFAULT_RTL_MODE;
}
