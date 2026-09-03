import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { MODE_FILENAME, HEALTH_FILENAME, OUTPUT_CHANNEL, RtlMode, normalizeRtlMode } from './constants';
import { normalizeRtlThreshold } from './direction';
import { getAppOutDir, getMainJsPath, isCursorApp, validatePaths } from './paths';
import {
    applyPatch,
    copyLoader,
    getDryRunSummary,
    getPatchState,
    handlePermissionError,
    isPatched,
    PatchState,
    removePatch,
} from './patcher';

let statusBarItem: vscode.StatusBarItem;
let outputChannel: vscode.OutputChannel;
let fileWatcher: fs.FSWatcher | undefined;
let healthTimer: ReturnType<typeof setInterval> | undefined;
let activatedAt = Date.now();
let lastStatusKey = '';
let blinkInterval: ReturnType<typeof setInterval> | undefined;
let blinkTimeout: ReturnType<typeof setTimeout> | undefined;
let extensionResourcesDir = path.join(__dirname, '..', 'resources');

function getOutputChannel(): vscode.OutputChannel {
    if (!outputChannel) {
        outputChannel = vscode.window.createOutputChannel(OUTPUT_CHANNEL);
    }
    return outputChannel;
}

function log(message: string): void {
    getOutputChannel().appendLine(message);
}

function getRtlMode(): RtlMode {
    return normalizeRtlMode(vscode.workspace.getConfiguration('cursorRtl').get('mode'));
}

function getRtlThreshold(): number {
    return normalizeRtlThreshold(vscode.workspace.getConfiguration('cursorRtl').get('rtlThreshold'));
}

function writeConfigFile(): void {
    const payload = JSON.stringify({
        mode: getRtlMode(),
        rtlThreshold: getRtlThreshold(),
    });
    const destinations = [
        path.join(getAppOutDir(), MODE_FILENAME),
        path.join(extensionResourcesDir, MODE_FILENAME),
    ];
    for (const destination of destinations) {
        try {
            const dir = path.dirname(destination);
            if (!fs.existsSync(dir)) {
                continue;
            }
            fs.writeFileSync(destination, payload, 'utf-8');
        } catch (error) {
            log(`Could not write RTL config to ${destination}: ${error}`);
        }
    }
}

function isOurMarkdownPreviewStyle(style: string): boolean {
    return style.replace(/\\/g, '/').includes('markdown-preview-rtl.css');
}

async function removeStaleMarkdownStyles(): Promise<void> {
    const config = vscode.workspace.getConfiguration('markdown');
    const inspect = config.inspect<string[]>('styles');
    const targets: Array<{ value: string[] | undefined; target: vscode.ConfigurationTarget }> = [
        { value: inspect?.globalValue, target: vscode.ConfigurationTarget.Global },
        { value: inspect?.workspaceValue, target: vscode.ConfigurationTarget.Workspace },
    ];
    for (const entry of targets) {
        if (!entry.value?.some(isOurMarkdownPreviewStyle)) {
            continue;
        }
        const next = entry.value.filter((style) => !isOurMarkdownPreviewStyle(style));
        await config.update('styles', next.length > 0 ? next : undefined, entry.target);
    }
}

async function applyRtlMode(): Promise<void> {
    writeConfigFile();
}

function readHealth(): { loaded?: boolean; mode?: string; appliedCount?: number; selectorHits?: number; ts?: number } | undefined {
    try {
        const healthPath = path.join(getAppOutDir(), HEALTH_FILENAME);
        if (!fs.existsSync(healthPath)) {
            return undefined;
        }
        return JSON.parse(fs.readFileSync(healthPath, 'utf-8')) as {
            loaded?: boolean;
            mode?: string;
            appliedCount?: number;
            selectorHits?: number;
            ts?: number;
        };
    } catch {
        return undefined;
    }
}

function healthIsStale(health: { ts?: number } | undefined): boolean {
    if (!health?.ts) {
        return true;
    }
    return Date.now() - health.ts > 25_000;
}

function stopBlink(): void {
    if (blinkInterval) {
        clearInterval(blinkInterval);
        blinkInterval = undefined;
    }
    if (blinkTimeout) {
        clearTimeout(blinkTimeout);
        blinkTimeout = undefined;
    }
}

function startBlink(themeColorId: string): void {
    const blinkDurationMs = 60_000;

    statusBarItem.backgroundColor = new vscode.ThemeColor(themeColorId);
    blinkInterval = setInterval(() => {
        statusBarItem.backgroundColor = statusBarItem.backgroundColor
            ? undefined
            : new vscode.ThemeColor(themeColorId);
    }, 800);
    blinkTimeout = setTimeout(() => {
        stopBlink();
        statusBarItem.backgroundColor = new vscode.ThemeColor(themeColorId);
    }, blinkDurationMs);
}

function updateStatusBar(state: PatchState): void {
    const config = vscode.workspace.getConfiguration('cursorRtl');
    if (!config.get<boolean>('showStatusBar', true)) {
        statusBarItem.hide();
        return;
    }

    let text = '';
    let tooltip = '';
    let blinkTheme: string | undefined;

    switch (state) {
        case 'on': {
            const mode = getRtlMode();
            const health = readHealth();
            const runtimeMissing = Date.now() - activatedAt > 15_000 && (health?.loaded !== true || healthIsStale(health));
            const stats = health
                ? `Runtime: ${health.loaded ? 'yes' : 'no'} · Matches: ${health.selectorHits ?? 0} · Applied: ${health.appliedCount ?? 0}`
                : 'Runtime: waiting';

            if (mode === 'disabled') {
                text = '$(debug-pause) RTL: DISABLED';
                tooltip = `RTL is temporarily disabled. The patch is still installed.\n${stats}`;
            } else if (runtimeMissing) {
                text = '$(warning) RTL: NO RUNTIME';
                tooltip =
                    `Patch is installed but the RTL runtime was not detected. Cursor DOM selectors may have changed after an update. Try Re-apply After Update, then fully restart.\n${stats}`;
                blinkTheme = 'statusBarItem.warningBackground';
            } else if (mode === 'chatAndMarkdown') {
                text = '$(check) RTL: CHAT+MD';
                tooltip = `RTL is on for chat and Markdown. Click to manage.\n${stats}`;
            } else {
                text = '$(check) RTL: CHAT';
                tooltip = `RTL is on for chat only. Click to manage.\n${stats}`;
            }
            break;
        }
        case 'off':
            text = '$(circle-slash) RTL: NOT INSTALLED';
            tooltip = 'RTL patch is not installed. Click to enable.';
            blinkTheme = 'statusBarItem.errorBackground';
            break;
        case 'update-needed':
            text = '$(warning) RTL: UPDATE NEEDED';
            tooltip =
                'Cursor was updated and the RTL patch needs to be re-applied. Click to fix.';
            blinkTheme = 'statusBarItem.warningBackground';
            break;
    }

    statusBarItem.text = text;
    statusBarItem.tooltip = tooltip;

    const statusKey = `${state}|${text}|${blinkTheme ?? ''}`;
    if (statusKey !== lastStatusKey) {
        lastStatusKey = statusKey;
        stopBlink();
        if (blinkTheme) {
            startBlink(blinkTheme);
        } else {
            statusBarItem.backgroundColor = undefined;
        }
    }

    statusBarItem.show();
}

async function promptRestart(message: string): Promise<void> {
    const restart = await vscode.window.showInformationMessage(
        message,
        'Quit Cursor',
        'Later'
    );

    if (restart === 'Quit Cursor') {
        await vscode.commands.executeCommand('workbench.action.quit');
    }
}

function ensureCursorApp(): boolean {
    if (!isCursorApp()) {
        vscode.window.showWarningMessage(
            'Cursor RTL: This extension is designed for Cursor IDE. It may not work in VS Code.'
        );
        return false;
    }
    return true;
}

async function showQuickPick(): Promise<void> {
    const mainJsPath = getMainJsPath();
    const state = getPatchState(mainJsPath);
    const items: vscode.QuickPickItem[] = [];

    if (state === 'on') {
        const mode = getRtlMode();
        items.push(
            {
                label: '$(comment-discussion) Chat only',
                description: mode === 'chat' ? 'Current' : 'Default. RTL in AI Chat only',
            },
            {
                label: '$(markdown) Chat and Markdown',
                description: mode === 'chatAndMarkdown' ? 'Current' : 'RTL in chat and Markdown editors',
            },
            {
                label: '$(debug-pause) Disable',
                description: mode === 'disabled' ? 'Current' : 'Temporarily stop RTL. Patch stays installed.',
            },
            { label: '$(trash) Remove patch', description: 'Uninstall the patch and restore original main.js' },
            { label: '$(info) Check Status', description: 'Show current RTL patch status' }
        );
    } else {
        items.push(
            { label: '$(check) Enable RTL', description: 'Apply RTL patch to Cursor' },
            { label: '$(info) Check Status', description: 'Show current RTL patch status' }
        );
    }

    if (state === 'update-needed' || state === 'off') {
        items.unshift({
            label: '$(refresh) Re-apply After Update',
            description: 'Re-apply patch after a Cursor update',
        });
    }

    const picked = await vscode.window.showQuickPick(items, {
        placeHolder: 'Cursor RTL Chat',
    });

    if (!picked) {
        return;
    }

    if (picked.label.includes('Chat only')) {
        await vscode.workspace.getConfiguration('cursorRtl').update('mode', 'chat', vscode.ConfigurationTarget.Global);
        return;
    }
    if (picked.label.includes('Chat and Markdown')) {
        await vscode.workspace.getConfiguration('cursorRtl').update('mode', 'chatAndMarkdown', vscode.ConfigurationTarget.Global);
        return;
    }
    if (picked.label.endsWith('Disable') || picked.label.includes('Disable')) {
        await vscode.commands.executeCommand('cursorRtl.disableTemporarily');
        return;
    }
    if (picked.label.includes('Remove patch')) {
        await vscode.commands.executeCommand('cursorRtl.disable');
        return;
    }
    if (picked.label.includes('Enable')) {
        await vscode.commands.executeCommand('cursorRtl.enable');
        return;
    }
    if (picked.label.includes('Re-apply')) {
        await vscode.commands.executeCommand('cursorRtl.reapply');
        return;
    }
    if (picked.label.includes('Status')) {
        await vscode.commands.executeCommand('cursorRtl.status');
    }
}

async function enableCommand(context: vscode.ExtensionContext): Promise<void> {
    if (!ensureCursorApp()) {
        return;
    }

    const validation = validatePaths();
    if (!validation.valid) {
        vscode.window.showErrorMessage(`Cursor RTL: ${validation.error}`);
        return;
    }

    const mainJsPath = validation.mainJsPath;
    const outDir = getAppOutDir();
    const dryRun = getDryRunSummary(mainJsPath);
    const detail = dryRun.map((action) => `• ${action}`).join('\n');

    const confirm = await vscode.window.showWarningMessage(
        'Enable RTL support for Cursor chat?\n\nThis will modify Cursor app files.',
        { modal: true, detail },
        'Enable'
    );

    if (confirm !== 'Enable') {
        return;
    }

    try {
        log('Enabling RTL support...');
        copyLoader(outDir, context.extensionPath);
        applyPatch(mainJsPath);
        if (getRtlMode() === 'disabled') {
            await setRtlMode('chat');
        }
        await applyRtlMode();
        updateStatusBar('on');
        setupFileWatcher(mainJsPath, context);
        dryRun.forEach((action) => log(`  ${action}`));
        log('RTL patch applied successfully.');

        await promptRestart(
            'RTL patch applied successfully! Please close and reopen all Cursor windows to activate.'
        );
    } catch (error) {
        log(`Error: ${handlePermissionError(error)}`);
        vscode.window.showErrorMessage(`Cursor RTL: ${handlePermissionError(error)}`);
    }
}

async function disableCommand(): Promise<void> {
    const validation = validatePaths();
    if (!validation.valid) {
        vscode.window.showErrorMessage(`Cursor RTL: ${validation.error}`);
        return;
    }

    const mainJsPath = validation.mainJsPath;
    const confirm = await vscode.window.showWarningMessage(
        'Remove the RTL patch?\n\nThis restores the original main.js from backup. The extension stays installed; you can enable the patch again later.',
        { modal: true },
        'Remove patch'
    );

    if (confirm !== 'Remove patch') {
        return;
    }

    try {
        log('Removing RTL patch...');
        removePatch(mainJsPath);
        updateStatusBar('off');
        log('RTL patch removed.');

        await promptRestart(
            'RTL patch removed. Please close and reopen all Cursor windows to apply changes.'
        );
    } catch (error) {
        log(`Error: ${handlePermissionError(error)}`);
        vscode.window.showErrorMessage(`Cursor RTL: ${handlePermissionError(error)}`);
    }
}

async function statusCommand(): Promise<void> {
    const validation = validatePaths();
    if (!validation.valid) {
        vscode.window.showErrorMessage(`Cursor RTL: ${validation.error}`);
        return;
    }

    const mainJsPath = validation.mainJsPath;
    const state = getPatchState(mainJsPath);
    const channel = getOutputChannel();
    channel.clear();
    channel.appendLine(`IDE: ${vscode.env.appName}`);
    channel.appendLine(`main.js: ${mainJsPath}`);
    channel.appendLine(`Patch state: ${state}`);
    channel.appendLine(`RTL threshold: ${getRtlThreshold()}`);
    const health = readHealth();
    if (health) {
        channel.appendLine(`Runtime loaded: ${health.loaded ? 'yes' : 'no'}`);
        channel.appendLine(`Selector matches: ${health.selectorHits ?? 0}`);
        channel.appendLine(`Dirs applied: ${health.appliedCount ?? 0}`);
        channel.appendLine(`Health age ms: ${health.ts ? Date.now() - health.ts : 'n/a'}`);
    } else {
        channel.appendLine('Runtime health: not reported yet');
    }
    channel.appendLine(`Patched: ${isPatched(mainJsPath) ? 'yes' : 'no'}`);
    channel.show(true);

    switch (state) {
        case 'on':
            if (getRtlMode() === 'disabled') {
                vscode.window.showInformationMessage(
                    'Cursor RTL: Patch is installed. RTL is temporarily disabled. Choose Chat only or Chat and Markdown to turn it back on.'
                );
            } else {
                vscode.window.showInformationMessage('Cursor RTL: Patch is ACTIVE. RTL support is enabled.');
            }
            break;
        case 'off':
            vscode.window.showInformationMessage(
                'Cursor RTL: Patch is NOT installed. Use "Cursor RTL: Enable RTL Support" to apply the patch.'
            );
            break;
        case 'update-needed': {
            const choice = await vscode.window.showWarningMessage(
                'Cursor RTL: Cursor was updated and the patch needs to be re-applied.',
                'Re-apply Now'
            );
            if (choice === 'Re-apply Now') {
                await vscode.commands.executeCommand('cursorRtl.reapply');
            }
            break;
        }
    }

    updateStatusBar(state);
}

async function reapplyCommand(context: vscode.ExtensionContext): Promise<void> {
    const validation = validatePaths();
    if (!validation.valid) {
        vscode.window.showErrorMessage(`Cursor RTL: ${validation.error}`);
        return;
    }

    const mainJsPath = validation.mainJsPath;
    const outDir = getAppOutDir();

    try {
        log('Re-applying RTL patch...');
        copyLoader(outDir, context.extensionPath);
        applyPatch(mainJsPath);
        await applyRtlMode();
        updateStatusBar('on');
        setupFileWatcher(mainJsPath, context);
        log('RTL patch re-applied successfully.');

        await promptRestart(
            'RTL patch re-applied successfully! Please close and reopen all Cursor windows to activate.'
        );
    } catch (error) {
        log(`Error: ${handlePermissionError(error)}`);
        vscode.window.showErrorMessage(`Cursor RTL: ${handlePermissionError(error)}`);
    }
}

async function setRtlMode(mode: RtlMode): Promise<void> {
    await vscode.workspace.getConfiguration('cursorRtl').update('mode', mode, vscode.ConfigurationTarget.Global);
}

async function disableTemporarilyCommand(): Promise<void> {
    await setRtlMode('disabled');
}

async function toggleCommand(context: vscode.ExtensionContext): Promise<void> {
    const state = getPatchState(getMainJsPath());
    if (state !== 'on') {
        await enableCommand(context);
        return;
    }

    if (getRtlMode() === 'disabled') {
        const last = normalizeRtlMode(context.globalState.get('cursorRtl.lastActiveMode'));
        await setRtlMode(last === 'disabled' ? 'chat' : last);
        return;
    }

    await context.globalState.update('cursorRtl.lastActiveMode', getRtlMode());
    await setRtlMode('disabled');
}

function refreshLoader(context: vscode.ExtensionContext): void {
    try {
        copyLoader(getAppOutDir(), context.extensionPath);
    } catch {
        // Non-critical — loader is self-discovering.
    }
}

function setupFileWatcher(mainJsPath: string, context: vscode.ExtensionContext): void {
    if (fileWatcher) {
        fileWatcher.close();
    }

    try {
        fileWatcher = fs.watch(mainJsPath, (eventType) => {
            if (eventType !== 'change') {
                return;
            }

            setTimeout(async () => {
                const state = getPatchState(mainJsPath);
                if (state !== 'update-needed' && state !== 'off') {
                    return;
                }

                log('Cursor update detected — RTL patch may need re-application.');
                updateStatusBar('update-needed');

                const config = vscode.workspace.getConfiguration('cursorRtl');
                if (config.get<boolean>('autoReapply', true)) {
                    await reapplyCommand(context);
                    return;
                }

                const choice = await vscode.window.showWarningMessage(
                    'Cursor was updated and the RTL patch was removed. Re-apply?',
                    'Re-apply',
                    'Dismiss'
                );
                if (choice === 'Re-apply') {
                    await vscode.commands.executeCommand('cursorRtl.reapply');
                }
            }, 1000);
        });
    } catch {
        // fs.watch may fail on some platforms — non-critical.
    }
}

async function autoReapplyOnStartup(context: vscode.ExtensionContext): Promise<void> {
    const mainJsPath = getMainJsPath();
    const state = getPatchState(mainJsPath);

    if (state === 'on') {
        refreshLoader(context);
        await applyRtlMode();
        return;
    }

    if (state === 'update-needed') {
        const config = vscode.workspace.getConfiguration('cursorRtl');
        if (config.get<boolean>('autoReapply', true)) {
            log('Auto-reapplying RTL patch after Cursor update...');
            await reapplyCommand(context);
        }
    }
}

export function activate(context: vscode.ExtensionContext): void {
    activatedAt = Date.now();
    extensionResourcesDir = path.join(context.extensionPath, 'resources');
    statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    statusBarItem.command = 'cursorRtl.quickPick';
    context.subscriptions.push(statusBarItem);

    context.subscriptions.push(
        vscode.commands.registerCommand('cursorRtl.quickPick', showQuickPick),
        vscode.commands.registerCommand('cursorRtl.enable', () => enableCommand(context)),
        vscode.commands.registerCommand('cursorRtl.disableTemporarily', disableTemporarilyCommand),
        vscode.commands.registerCommand('cursorRtl.disable', disableCommand),
        vscode.commands.registerCommand('cursorRtl.status', statusCommand),
        vscode.commands.registerCommand('cursorRtl.reapply', () => reapplyCommand(context)),
        vscode.commands.registerCommand('cursorRtl.toggle', () => toggleCommand(context))
    );

    const mainJsPath = getMainJsPath();
    const state = getPatchState(mainJsPath);
    updateStatusBar(state);
    void applyRtlMode();
    void removeStaleMarkdownStyles().catch((error) => {
        log(`Could not clean leftover markdown.styles entries: ${error}`);
    });

    healthTimer = setInterval(() => {
        updateStatusBar(getPatchState(mainJsPath));
    }, 4000);
    context.subscriptions.push({
        dispose: () => {
            if (healthTimer) {
                clearInterval(healthTimer);
                healthTimer = undefined;
            }
        },
    });

    if (state === 'on') {
        refreshLoader(context);
    }

    if (fs.existsSync(mainJsPath) && (state === 'on' || state === 'update-needed')) {
        setupFileWatcher(mainJsPath, context);
    }

    vscode.workspace.onDidChangeConfiguration((event) => {
        if (
            event.affectsConfiguration('cursorRtl.showStatusBar') ||
            event.affectsConfiguration('cursorRtl.mode') ||
            event.affectsConfiguration('cursorRtl.rtlThreshold')
        ) {
            updateStatusBar(getPatchState(mainJsPath));
        }
        if (event.affectsConfiguration('cursorRtl.mode') || event.affectsConfiguration('cursorRtl.rtlThreshold')) {
            void applyRtlMode();
        }
        if (event.affectsConfiguration('cursorRtl.mode')) {
            const mode = getRtlMode();
            if (mode !== 'disabled') {
                void context.globalState.update('cursorRtl.lastActiveMode', mode);
            }
        }
    }, null, context.subscriptions);

    const explained = context.globalState.get<boolean>('cursorRtl.usageExplained');
    if (!explained) {
        void context.globalState.update('cursorRtl.usageExplained', true);
        log('Cursor RTL Chat — getting started');
        log('1. Open Command Palette (Ctrl+Shift+P) → "Cursor RTL: Enable RTL Support"');
        log('2. Fully quit Cursor and reopen (Reload Window is not always enough)');
        log('3. Open chat — Hebrew, Arabic, and Persian text will auto-align right');
        log('');
    }

    autoReapplyOnStartup(context).catch((error) => {
        log(`Auto-reapply failed: ${error}`);
    });
}

export function deactivate(): void {
    stopBlink();
    if (healthTimer) {
        clearInterval(healthTimer);
        healthTimer = undefined;
    }
    if (fileWatcher) {
        fileWatcher.close();
        fileWatcher = undefined;
    }
    outputChannel?.dispose();
}
