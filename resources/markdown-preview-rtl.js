(function() {
    var DIR_SELECTOR = 'p, li, h1, h2, h3, h4, h5, h6, blockquote, ul, ol, table, th, td';
    var CODE_EXCLUDE = 'code, pre, .hljs';
    var lastMode = '';
    var lastThreshold = 1.5;

    function getDirectionApi() {
        return window.__cursorRtlDirection;
    }

    function getTextDir(text) {
        var api = getDirectionApi();
        if (api && typeof api.getTextDir === 'function') {
            return api.getTextDir(text, lastThreshold);
        }
        return 'ltr';
    }

    function getMajorityDir(els) {
        var rtlCount = 0;
        var ltrCount = 0;
        for (var i = 0; i < els.length; i++) {
            if (getTextDir(els[i].textContent || '') === 'rtl') rtlCount++;
            else ltrCount++;
        }
        return rtlCount > ltrCount ? 'rtl' : 'ltr';
    }

    function getDesiredDir(el) {
        if (el.matches && el.matches('ol, ul')) {
            var items = el.querySelectorAll(':scope > li');
            return items.length > 0 ? getMajorityDir(items) : getTextDir(el.textContent || '');
        }
        if (el.matches && el.matches('table')) {
            var cells = el.querySelectorAll(':scope th, :scope td');
            return cells.length > 0 ? getMajorityDir(cells) : getTextDir(el.textContent || '');
        }
        return getTextDir(el.textContent || '');
    }

    function clearDir() {
        var els = document.querySelectorAll(DIR_SELECTOR + ', body');
        for (var i = 0; i < els.length; i++) {
            els[i].removeAttribute('dir');
        }
        if (document.documentElement) {
            document.documentElement.classList.remove('cursor-rtl-markdown-on');
        }
    }

    function applyDir() {
        if (document.documentElement) {
            document.documentElement.classList.add('cursor-rtl-markdown-on');
        }
        var els = document.querySelectorAll(DIR_SELECTOR);
        for (var i = 0; i < els.length; i++) {
            if (els[i].closest(CODE_EXCLUDE)) continue;
            els[i].setAttribute('dir', getDesiredDir(els[i]));
        }
        if (document.body) {
            document.body.setAttribute('dir', getDesiredDir(document.body));
        }
    }

    function resolveModeUrl() {
        var scripts = document.getElementsByTagName('script');
        for (var i = 0; i < scripts.length; i++) {
            var src = scripts[i].src || '';
            if (src.indexOf('markdown-preview-rtl.js') !== -1) {
                return src.replace(/markdown-preview-rtl\.js(\?.*)?$/, 'cursor-rtl-mode.json');
            }
            if (src.indexOf('direction.js') !== -1) {
                return src.replace(/direction\.js(\?.*)?$/, 'cursor-rtl-mode.json');
            }
        }
        return '';
    }

    function applyConfig(config) {
        var mode = config && config.mode;
        if (mode === 'off') mode = 'disabled';
        var threshold = Number(config && config.rtlThreshold);
        lastThreshold = isFinite(threshold) ? Math.min(4, Math.max(0.5, threshold)) : 1.5;
        lastMode = mode || 'chat';
        if (lastMode === 'chatAndMarkdown') {
            applyDir();
        } else {
            clearDir();
        }
    }

    function refreshConfig() {
        var url = resolveModeUrl();
        if (!url) {
            applyConfig({ mode: lastMode || 'chat', rtlThreshold: lastThreshold });
            return;
        }
        fetch(url, { cache: 'no-store' })
            .then(function(response) {
                if (!response.ok) {
                    throw new Error('mode file missing');
                }
                return response.json();
            })
            .then(applyConfig)
            .catch(function() {
                applyConfig({ mode: lastMode || 'chat', rtlThreshold: lastThreshold });
            });
    }

    refreshConfig();
    document.addEventListener('DOMContentLoaded', refreshConfig);
    setTimeout(refreshConfig, 50);
    setTimeout(refreshConfig, 200);
    setInterval(refreshConfig, 2000);
})();
