import * as assert from 'assert';
import { BACKUP_PREFIX, DEFAULT_RTL_MODE, PATCH_MARKER, normalizeRtlMode } from '../constants';
import { DEFAULT_RTL_THRESHOLD, getTextDir, hasRtlChars, normalizeRtlThreshold } from '../direction';

suite('Cursor RTL Extension', () => {
    test('constants define patch marker', () => {
        assert.ok(PATCH_MARKER.includes('cursor-rtl-loader'));
        assert.ok(BACKUP_PREFIX.startsWith('main.js'));
    });

    test('patch marker is unique enough', () => {
        assert.notStrictEqual(PATCH_MARKER, 'rtl');
        assert.ok(PATCH_MARKER.length > 10);
    });

    test('normalizeRtlMode accepts known modes', () => {
        assert.strictEqual(normalizeRtlMode('off'), 'disabled');
        assert.strictEqual(normalizeRtlMode('disabled'), 'disabled');
        assert.strictEqual(normalizeRtlMode('chat'), 'chat');
        assert.strictEqual(normalizeRtlMode('chatAndMarkdown'), 'chatAndMarkdown');
        assert.strictEqual(normalizeRtlMode('nope'), DEFAULT_RTL_MODE);
    });

    test('normalizeRtlThreshold clamps to 0.5–4', () => {
        assert.strictEqual(normalizeRtlThreshold(undefined), DEFAULT_RTL_THRESHOLD);
        assert.strictEqual(normalizeRtlThreshold(1.5), 1.5);
        assert.strictEqual(normalizeRtlThreshold(0.1), 0.5);
        assert.strictEqual(normalizeRtlThreshold(9), 4);
    });

    test('getTextDir uses RTL runs times threshold versus Latin tokens', () => {
        assert.strictEqual(getTextDir('سلام'), 'rtl');
        assert.strictEqual(getTextDir('hello world'), 'ltr');
        assert.ok(hasRtlChars('سلام hello'));
        assert.strictEqual(getTextDir('سلام hello hello hello hello', 0.5), 'ltr');
        assert.strictEqual(getTextDir('سلام hello hello hello hello', 4), 'rtl');
    });
});
