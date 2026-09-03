export const DEFAULT_RTL_THRESHOLD = 1.5;

const RTL_TEXT =
    /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u0870-\u089F\u08A0-\u08FF\uFB1D-\uFB4F\uFB50-\uFDFF\uFE70-\uFEFE]/g;
const LTR_TOKEN = /[A-Za-z][A-Za-z0-9._/\\:-]*/g;

export function normalizeRtlThreshold(value: unknown): number {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) {
        return DEFAULT_RTL_THRESHOLD;
    }
    return Math.min(4, Math.max(0.5, parsed));
}

function getMatches(text: string, pattern: RegExp): string[] {
    return text.match(pattern) || [];
}

function getLtrTokenWeight(token: string): number {
    if (/[._/\\:]/.test(token)) {
        return 0.25;
    }
    if (/^[A-Z0-9-]{2,}$/.test(token)) {
        return 0.5;
    }
    if (/^[a-z]+[A-Z]/.test(token)) {
        return 0.5;
    }
    return 1;
}

export function hasRtlChars(text: string): boolean {
    RTL_TEXT.lastIndex = 0;
    return RTL_TEXT.test(text || '');
}

export function getTextDir(text: string, threshold = DEFAULT_RTL_THRESHOLD): 'rtl' | 'ltr' {
    const value = text || '';
    const weight = normalizeRtlThreshold(threshold);
    RTL_TEXT.lastIndex = 0;
    LTR_TOKEN.lastIndex = 0;
    const rtlRuns = getMatches(value, RTL_TEXT);
    const ltrTokens = getMatches(value, LTR_TOKEN);
    if (rtlRuns.length === 0) {
        return 'ltr';
    }
    if (ltrTokens.length === 0) {
        return 'rtl';
    }

    let ltrScore = 0;
    for (const token of ltrTokens) {
        ltrScore += getLtrTokenWeight(token);
    }
    return rtlRuns.length * weight >= ltrScore ? 'rtl' : 'ltr';
}
