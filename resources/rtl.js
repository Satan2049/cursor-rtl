(function() {
    var RTL_LOG = "[Cursor RTL]";
    function normalizeMode(value) {
        if (value === 'off' || value === 'disabled') return 'disabled';
        if (value === 'chat' || value === 'chatAndMarkdown') return value;
        return 'chat';
    }
    window.__cursorRtlMode = normalizeMode(window.__cursorRtlMode);
    if (typeof window.__cursorRtlSetMode === 'function') {
        if (typeof window.__cursorRtlSetThreshold === 'function') {
            window.__cursorRtlSetThreshold(window.__cursorRtlThreshold);
        }
        window.__cursorRtlSetMode(window.__cursorRtlMode);
        console.log(RTL_LOG, "re-inject: mode", window.__cursorRtlMode);
        return;
    }
    console.log(RTL_LOG, "rtl.js started at", new Date().toISOString(), "mode", window.__cursorRtlMode);

    function removeExistingCursorRtlStyles() {
        var styles = document.querySelectorAll('style');
        for (var i = 0; i < styles.length; i++) {
            var text = styles[i].textContent || '';
            var isCurrentStyle = styles[i].getAttribute('data-cursor-rtl-style') === 'true';
            var isPlanStyle = styles[i].getAttribute('data-cursor-rtl-plan-style') === 'true';
            var isLegacyStyle =
                text.indexOf('.markdown-table-container') !== -1 &&
                text.indexOf('.composer-questionnaire-toolbar') !== -1;
            if (isCurrentStyle || isPlanStyle || isLegacyStyle) {
                styles[i].remove();
            }
        }
    }

    removeExistingCursorRtlStyles();

    const style = document.createElement('style');
    style.setAttribute('data-cursor-rtl-style', 'true');
    style.textContent = window.__cursorRtlCss || '';
    document.head.appendChild(style);
    const planStyle = document.createElement('style');
    planStyle.setAttribute('data-cursor-rtl-plan-style', 'true');
    document.head.appendChild(planStyle);

    var DIR_SELECTOR = [
        '.markdown-section',
        '.markdown-root ul',
        '.markdown-root ol',
        '.markdown-root table',
        '.markdown-root p',
        '.markdown-root li',
        '.markdown-root h1',
        '.markdown-root h2',
        '.markdown-root h3',
        '.markdown-root h4',
        '.markdown-root h5',
        '.markdown-root h6',
        '.markdown-root blockquote',
        '.markdown-root > div',
        '.composer-human-message-content',
        '.composer-human-message .justify-between',
        '.agent-panel .markdown-root > div',
        '.agent-panel .markdown-root p',
        '.agent-panel .markdown-root li',
        '.agent-panel .markdown-root h1',
        '.agent-panel .markdown-root h2',
        '.agent-panel .markdown-root h3',
        '.agent-panel .markdown-root h4',
        '.agent-panel .markdown-root h5',
        '.agent-panel .markdown-root h6',
        '.agent-panel .markdown-root blockquote',
        '.agent-panel .markdown-root ul',
        '.agent-panel .markdown-root ol',
        '.agent-panel .markdown-section',
        '.composer-rendered-message .markdown-root > div',
        '.markdown-root table th',
        '.markdown-root table td',
        '.markdown-section table th',
        '.markdown-section table td',
        '.markdown-lexical-editor-container ul',
        '.markdown-lexical-editor-container ol',
        '.markdown-lexical-editor-container table',
        '.markdown-lexical-editor-container table th',
        '.markdown-lexical-editor-container table td',
        '.composer-rendered-message table th',
        '.composer-rendered-message table td',
        '.markdown-table th',
        '.markdown-table td',
        '.composer-human-message p',
        '.composer-human-message div',
        '.aislash-editor-input p',
        '.aislash-editor-input-readonly p',
        '.ui-prompt-input-editor__input',
        '.ui-prompt-input-editor__input > p',
        '.ui-prompt-input-tiptap-readonly__content',
        '.ui-prompt-input-tiptap-readonly__content > p',
        '#composer-toolbar-section',
        '.composer-questionnaire-toolbar',
        '.composer-questionnaire-toolbar-title',
        '.composer-questionnaire-toolbar-header',
        '.composer-questionnaire-toolbar-question',
        '.composer-questionnaire-toolbar-question-label',
        '.composer-questionnaire-toolbar-question-number',
        '.composer-questionnaire-toolbar-options',
        '.composer-questionnaire-toolbar-option',
        '.composer-questionnaire-toolbar-option-label',
        '.composer-questionnaire-toolbar-freeform-input',
        '.user-questionnaire-question-text',
        '.user-questionnaire-answer-text',
        '.ui-tray',
        '.ui-tray-header',
        '.ui-tray-header__label',
        '.ui-tray-step',
        '.ui-tray-step__header',
        '.ui-tray-step__title',
        '.ui-tray-step__options',
        '.ui-tray-option',
        '.ui-tray-option__label',
        '.ui-tray-actions',
        '.agent-panel-followup-header-tray-stack',
        '.ui-prompt-input-header-tray__tray',
        '.plan-todos-section',
        '.plan-todos-section__phase',
        '.plan-todos-section__phase-list',
        '.plan-list-row',
        '.plan-list-row__text',
        '.composer-create-plan-todos',
        '.composer-create-plan-todos-list',
        '.composer-create-plan-todo-item',
        '.composer-create-plan-todo-content',
        '.human-message-with-todos-wrapper',
        '.composer-rendered-message [class*="todo" i][class*="row" i]',
        '.composer-rendered-message [class*="todo" i][class*="item" i]',
        '.composer-rendered-message [class*="todo" i][class*="text" i]',
        '.human-message-with-todos-wrapper [class*="todo" i][class*="row" i]',
        '.human-message-with-todos-wrapper [class*="todo" i][class*="item" i]',
        '.human-message-with-todos-wrapper [class*="todo" i][class*="text" i]',
        '.markdown-lexical-editor-container p',
        '.markdown-lexical-editor-container div',
        '.markdown-lexical-editor-container li',
        '.markdown-lexical-editor-container h1',
        '.markdown-lexical-editor-container h2',
        '.markdown-lexical-editor-container h3',
        '.markdown-lexical-editor-container h4',
        '.markdown-lexical-editor-container h5',
        '.markdown-lexical-editor-container h6',
        '.markdown-lexical-editor-container blockquote',
        /* Plan editor (TipTap/ProseMirror - .plan.md files) */
        '.plan-editor h1',
        '.plan-editor ul',
        '.plan-editor ol',
        '.plan-editor table',
        '.plan-editor table th',
        '.plan-editor table td',
        '.plan-editor table th > p',
        '.plan-editor table td > p',
        '.plan-editor h2',
        '.plan-editor h3',
        '.plan-editor h4',
        '.plan-editor h5',
        '.plan-editor h6',
        '.plan-editor p',
        '.plan-editor li',
        '.plan-editor blockquote',
        '.plan-editor .ProseMirror',
        '.ui-plan-editor h1',
        '.ui-plan-editor h2',
        '.ui-plan-editor h3',
        '.ui-plan-editor h4',
        '.ui-plan-editor h5',
        '.ui-plan-editor h6',
        '.ui-plan-editor p',
        '.ui-plan-editor li',
        '.ui-plan-editor blockquote',
        '.ui-plan-editor table',
        '.ui-plan-editor table th',
        '.ui-plan-editor table td',
        '.ui-plan-editor table th > p',
        '.ui-plan-editor table td > p',
        '.ui-plan-editor .ProseMirror',
        '.ui-rich-text-editor.plan-editor__richtext h1',
        '.ui-rich-text-editor.plan-editor__richtext h2',
        '.ui-rich-text-editor.plan-editor__richtext h3',
        '.ui-rich-text-editor.plan-editor__richtext h4',
        '.ui-rich-text-editor.plan-editor__richtext h5',
        '.ui-rich-text-editor.plan-editor__richtext h6',
        '.ui-rich-text-editor.plan-editor__richtext p',
        '.ui-rich-text-editor.plan-editor__richtext li',
        '.ui-rich-text-editor.plan-editor__richtext blockquote',
        '.ui-rich-text-editor.plan-editor__richtext table',
        '.ui-rich-text-editor.plan-editor__richtext table th',
        '.ui-rich-text-editor.plan-editor__richtext table td',
        '.ui-rich-text-editor.plan-editor__richtext table th > p',
        '.ui-rich-text-editor.plan-editor__richtext table td > p',
        /* TipTap/ProseMirror direct children (broader selectors) */
        '.tiptap.ProseMirror > h1',
        '.tiptap.ProseMirror > ul',
        '.tiptap.ProseMirror > ol',
        '.tiptap.ProseMirror table',
        '.tiptap.ProseMirror table th',
        '.tiptap.ProseMirror table td',
        '.tiptap.ProseMirror table th > p',
        '.tiptap.ProseMirror table td > p',
        '.tiptap.ProseMirror > h2',
        '.tiptap.ProseMirror > h3',
        '.tiptap.ProseMirror > h4',
        '.tiptap.ProseMirror > h5',
        '.tiptap.ProseMirror > h6',
        '.tiptap.ProseMirror > p',
        '.tiptap.ProseMirror > blockquote',
        '.tiptap.ProseMirror li',
        '.tiptap.ProseMirror li > p',
        /* Cursor native Preview | Markdown editor */
        '.markdown-editor-react h1',
        '.markdown-editor-react h2',
        '.markdown-editor-react h3',
        '.markdown-editor-react h4',
        '.markdown-editor-react h5',
        '.markdown-editor-react h6',
        '.markdown-editor-react p',
        '.markdown-editor-react li',
        '.markdown-editor-react blockquote',
        '.markdown-editor-react ul',
        '.markdown-editor-react ol',
        '.markdown-editor-react table',
        '.markdown-editor-react table th',
        '.markdown-editor-react table td',
        '.markdown-editor-react table th > p',
        '.markdown-editor-react table td > p',
        '.markdown-editor-react .ProseMirror',
        '.markdown-editor-react__richtext-content h1',
        '.markdown-editor-react__richtext-content h2',
        '.markdown-editor-react__richtext-content h3',
        '.markdown-editor-react__richtext-content h4',
        '.markdown-editor-react__richtext-content h5',
        '.markdown-editor-react__richtext-content h6',
        '.markdown-editor-react__richtext-content p',
        '.markdown-editor-react__richtext-content li',
        '.markdown-editor-react__richtext-content blockquote',
        '.markdown-editor-react__richtext-content ul',
        '.markdown-editor-react__richtext-content ol',
        '.markdown-editor-react__richtext-content table',
        '.markdown-editor-react__richtext-content table th',
        '.markdown-editor-react__richtext-content table td'
    ].join(', ');

    /* Containers whose children manage their own DOM (mermaid diagrams and most
       TipTap editors). Plan-rendered TipTap, native Markdown preview, and Agent
       Window prompt input are allowed below because they need per-element
       direction while editing. */
    var TIPTAP_PLAN_ALLOW = [
        '.plan-editor .tiptap.ProseMirror',
        '.ui-plan-editor .tiptap.ProseMirror',
        '.ui-rich-text-editor.plan-editor__richtext .tiptap.ProseMirror'
    ].join(', ');
    var TIPTAP_MARKDOWN_ALLOW = [
        '.markdown-editor-react .tiptap.ProseMirror',
        '.markdown-editor-react__richtext-content.tiptap.ProseMirror',
        '.markdown-editor-react__richtext-content .tiptap.ProseMirror'
    ].join(', ');
    var TIPTAP_PROMPT_ALLOW = '.ui-prompt-input .tiptap.ProseMirror, .agent-prompt-input-root .tiptap.ProseMirror, .composer-questionnaire-toolbar .tiptap.ProseMirror';
    var CODE_EXCLUDE = 'code, pre, .markdown-code-outer-container, .cursor-code-block-content, .markdown-lexical-editor-code-block';
    var PLAN_CONTEXT = '.plan-editor, .ui-plan-editor, .ui-rich-text-editor.plan-editor__richtext';
    var MARKDOWN_EDITOR_CONTEXT = '.markdown-editor-react, .markdown-editor-react__richtext, .markdown-editor-react__richtext-content';

    var MODE = normalizeMode(window.__cursorRtlMode);
    function isChatEnabled() {
        return MODE === 'chat' || MODE === 'chatAndMarkdown';
    }
    function isMarkdownEnabled() {
        return MODE === 'chatAndMarkdown';
    }

    function isExcludedElement(el) {
        if (!el) return false;
        if (el.closest(CODE_EXCLUDE)) return true;
        var monaco = el.closest('.monaco-editor');
        if (monaco && !el.closest(PLAN_CONTEXT) && !el.closest(MARKDOWN_EDITOR_CONTEXT)) {
            return true;
        }
        if (el.closest('.node-mermaid')) return true;
        var tiptap = el.closest('.tiptap.ProseMirror');
        if (!tiptap) return false;
        if (tiptap.closest(TIPTAP_PROMPT_ALLOW)) return false;
        if (isChatEnabled() && tiptap.closest(TIPTAP_PLAN_ALLOW)) return false;
        if (isMarkdownEnabled() && tiptap.closest(TIPTAP_MARKDOWN_ALLOW)) return false;
        return true;
    }

    /* Plan and Markdown ProseMirror content is direction-managed exclusively
       through generated CSS (see applyPlanDir). Writing a `dir` attribute into
       ProseMirror-owned DOM makes ProseMirror revert the change and re-render
       its node views (e.g. the mermaid diagram), which produces a scan -> dir
       write -> ProseMirror reset loop that flickers the diagram. Never set `dir`
       directly inside it. */
    function isInsidePlanEditorContent(el) {
        if (!el || !el.closest) return false;
        var proseMirror = el.closest('.ProseMirror');
        if (!proseMirror) return false;
        if (isChatEnabled() && proseMirror.closest(PLAN_CONTEXT)) return true;
        if (isMarkdownEnabled() && proseMirror.closest(MARKDOWN_EDITOR_CONTEXT)) return true;
        return false;
    }

    var scanTimer = null;
    var observedRoots = new WeakSet();
    var planRootCounter = 0;
    var lastPlanStyleText = null;
    var HEALTH_SELECTOR = '.markdown-root, .aislash-editor-input, .composer-human-message, .agent-panel, .markdown-editor-react, .plan-editor, .ui-prompt-input-editor__input';

    function isExcludedMutation(mutation) {
        if (mutation.type === 'childList') {
            for (var i = 0; i < mutation.addedNodes.length; i++) {
                var added = mutation.addedNodes[i];
                if (!added || added.nodeType !== 1) continue;
                if (!isExcludedElement(added)) return false;
                if (added.querySelectorAll) {
                    var nested = added.querySelectorAll(DIR_SELECTOR);
                    for (var j = 0; j < nested.length; j++) {
                        if (!isExcludedElement(nested[j])) return false;
                    }
                }
            }
        }
        var target = mutation.target;
        if (!target) return false;
        var el = target.nodeType === 1 ? target : target.parentElement;
        return isExcludedElement(el);
    }

    function discoverShadowRoots(mutations) {
        for (var i = 0; i < mutations.length; i++) {
            var m = mutations[i];
            if (m.type !== 'childList') continue;
            for (var j = 0; j < m.addedNodes.length; j++) {
                var added = m.addedNodes[j];
                if (!added || added.nodeType !== 1) continue;
                if (added.shadowRoot && !observedRoots.has(added.shadowRoot)) {
                    attachObserver(added.shadowRoot);
                }
                if (added.querySelectorAll) {
                    var nested = added.querySelectorAll('*');
                    for (var k = 0; k < nested.length; k++) {
                        if (nested[k].shadowRoot && !observedRoots.has(nested[k].shadowRoot)) {
                            attachObserver(nested[k].shadowRoot);
                        }
                    }
                }
            }
        }
    }

    function attachObserver(root) {
        if (!root || observedRoots.has(root)) return;
        observedRoots.add(root);
        var mo = new MutationObserver(function(mutations) {
            var dominated = true;
            for (var i = 0; i < mutations.length; i++) {
                if (!isExcludedMutation(mutations[i])) {
                    dominated = false;
                    break;
                }
            }
            discoverShadowRoots(mutations);
            if (!dominated) scheduleScan();
        });
        mo.observe(root, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeFilter: ['class', 'style', 'hidden', 'aria-hidden', 'data-state']
        });
    }

    function attachAllCurrentShadowObservers() {
        var all = document.querySelectorAll('*');
        for (var i = 0; i < all.length; i++) {
            var sr = all[i].shadowRoot;
            if (sr && !observedRoots.has(sr)) {
                attachObserver(sr);
            }
        }
    }

    var appliedCount = 0;
    function getTextDir(text) {
        var api = window.__cursorRtlDirection;
        if (api && typeof api.getTextDir === 'function') {
            return api.getTextDir(text, window.__cursorRtlThreshold);
        }
        return 'ltr';
    }

    function getMajorityDir(els) {
        var rtlCount = 0;
        var ltrCount = 0;
        for (var i = 0; i < els.length; i++) {
            var dir = getTextDir(els[i].textContent || '');
            if (dir === 'rtl') rtlCount++;
            else ltrCount++;
        }
        return rtlCount > ltrCount ? 'rtl' : 'ltr';
    }

    function getListDir(el) {
        var items = el.querySelectorAll(':scope > li');
        return items.length > 0 ? getMajorityDir(items) : getTextDir(el.textContent || '');
    }

    function getTableDir(el) {
        var cells = el.querySelectorAll(':scope th, :scope td');
        return cells.length > 0 ? getMajorityDir(cells) : getTextDir(el.textContent || '');
    }

    function getElementText(el) {
        if (!el) return '';
        if (typeof el.value === 'string') return el.value;
        return el.textContent || '';
    }

    function isQuestionnaireContainer(el) {
        if (!el || !el.matches) return false;
        return el.matches(
            '#composer-toolbar-section, .composer-questionnaire-toolbar, ' +
            '.composer-questionnaire-toolbar-questions, .composer-questionnaire-toolbar-question, ' +
            '.user-questionnaire-question-text, .user-questionnaire-answer-text, ' +
            '.ui-tray, .ui-tray-header, .ui-tray-step, .ui-tray-step__title, ' +
            '.ui-tray-option, .ui-tray-option__label, .ui-tray-actions, ' +
            '.agent-panel-followup-header-tray-stack, .ui-prompt-input-header-tray__tray'
        );
    }

    function isQuestionnaireOptionLabel(el) {
        return el.matches && el.matches(
            '.ui-tray-option__label, .composer-questionnaire-toolbar-option-label'
        );
    }

    function isQuestionnaireOption(el) {
        return el.matches && el.matches(
            '.ui-tray-option, .composer-questionnaire-toolbar-option'
        );
    }

    function getQuestionnaireOptionDir(el) {
        if (isQuestionnaireOptionLabel(el)) {
            return getTextDir(getElementText(el));
        }
        if (isQuestionnaireOption(el)) {
            var label = el.querySelector(
                '.ui-tray-option__label, .composer-questionnaire-toolbar-option-label'
            );
            if (label) return getTextDir(getElementText(label));
        }
        return null;
    }

    function getQuestionnaireDir(el) {
        var questions = el.querySelectorAll(
            '.composer-questionnaire-toolbar-question-label, ' +
            '.user-questionnaire-question-text, .ui-tray-step__title'
        );
        if (questions.length > 0) return getMajorityDir(questions);

        var answers = el.querySelectorAll('.user-questionnaire-answer-text');
        if (answers.length > 0) return getMajorityDir(answers);

        var ps = el.querySelectorAll('p');
        if (ps.length > 0) return getMajorityDir(ps);

        return getTextDir(getElementText(el));
    }

    function getDesiredDir(el) {
        if (el.matches && el.matches('ol, ul')) return getListDir(el);
        if (el.matches && el.matches('table')) return getTableDir(el);
        var optionDir = getQuestionnaireOptionDir(el);
        if (optionDir) return optionDir;
        if (isQuestionnaireContainer(el)) return getQuestionnaireDir(el);
        return getTextDir(getElementText(el));
    }

    function setManagedDirection(el, desiredDir) {
        el.setAttribute('dir', desiredDir);
    }

    function shouldKeepQuestionnaireDir(el, currentDir, desiredDir) {
        if (!el.matches || currentDir !== 'rtl' || desiredDir !== 'ltr') return false;
        if (el.matches('.user-questionnaire-question-text')) {
            var api = window.__cursorRtlDirection;
            return Boolean(api && api.hasRtlChars && api.hasRtlChars(getElementText(el)));
        }
        return false;
    }

    function applyManagedDir(el) {
        if (isExcludedElement(el)) return false;
        if (isInsidePlanEditorContent(el)) return false;
        var desiredDir = getDesiredDir(el);
        var currentDir = el.getAttribute('dir');
        if (currentDir === desiredDir) {
            return false;
        }
        if (shouldKeepQuestionnaireDir(el, currentDir, desiredDir)) {
            return false;
        }
        setManagedDirection(el, desiredDir);
        appliedCount++;
        return true;
    }

    function applyDir(els) {
        for (var i = 0; i < els.length; i++) {
            try {
                applyManagedDir(els[i]);
            } catch (e) {}
        }
    }

    function getRichTextStyleHost(root) {
        if (root.classList && root.classList.contains('ProseMirror') && root.parentElement) {
            return root.parentElement;
        }
        return root;
    }

    function ensurePlanRootId(root) {
        var host = getRichTextStyleHost(root);
        var id = host.getAttribute('data-cursor-rtl-richtext-root') ||
            host.getAttribute('data-cursor-rtl-plan-root');
        if (id) {
            host.setAttribute('data-cursor-rtl-richtext-root', id);
            return id;
        }
        id = String(++planRootCounter);
        host.setAttribute('data-cursor-rtl-richtext-root', id);
        return id;
    }

    function getElementIndex(el) {
        var index = 1;
        var sibling = el.previousElementSibling;
        while (sibling) {
            index++;
            sibling = sibling.previousElementSibling;
        }
        return index;
    }

    function getPlanRelativeSelector(el, boundary) {
        var parts = [];
        var current = el;
        while (current && current !== boundary) {
            if (current.nodeType !== 1) return '';
            parts.unshift(current.tagName.toLowerCase() + ':nth-child(' + getElementIndex(current) + ')');
            current = current.parentElement;
        }
        return current === boundary ? parts.join(' > ') : '';
    }

    function appendPlanDirectionRule(rules, rootId, editor, el) {
        if (isExcludedElement(el)) return;
        var desiredDir = getDesiredDir(el);
        var relativeSelector = getPlanRelativeSelector(el, editor);
        if (!relativeSelector) return;
        rules.push(
            '[data-cursor-rtl-richtext-root="' + rootId + '"] .tiptap.ProseMirror > ' +
            relativeSelector +
            ' { direction: ' + desiredDir +
            ' !important; unicode-bidi: isolate !important; text-align: start !important;' +
            ' max-width: 100% !important; min-width: 0 !important;' +
            ' overflow-wrap: anywhere !important; word-break: break-word !important; }'
        );
    }

    function getRichTextRoots(selector) {
        if (!selector) return [];
        var nodes = document.querySelectorAll(selector);
        var roots = [];
        for (var i = 0; i < nodes.length; i++) {
            var node = nodes[i];
            var skip = false;
            for (var r = 0; r < roots.length; r++) {
                if (roots[r].contains(node)) {
                    skip = true;
                    break;
                }
                if (node.contains(roots[r])) {
                    roots[r] = node;
                    skip = true;
                    break;
                }
            }
            if (!skip) {
                roots.push(node);
            }
        }
        return roots;
    }

    function applyPlanDir() {
        var parts = [];
        if (isChatEnabled()) parts.push(PLAN_CONTEXT);
        if (isMarkdownEnabled()) parts.push(MARKDOWN_EDITOR_CONTEXT);
        if (parts.length === 0) {
            lastPlanStyleText = '';
            planStyle.textContent = '';
            return;
        }
        var roots = getRichTextRoots(parts.join(', '));
        var selector = [
            'h1',
            'h2',
            'h3',
            'h4',
            'h5',
            'h6',
            'p',
            'blockquote',
            'ol',
            'ul',
            'li',
            'table',
            'th',
            'td'
        ].join(', ');
        var rules = [];
        for (var i = 0; i < roots.length; i++) {
            var rootId = ensurePlanRootId(roots[i]);
            var editors = [];
            if (roots[i].matches && roots[i].matches('.tiptap.ProseMirror, .ProseMirror')) {
                editors.push(roots[i]);
            }
            var nestedEditors = roots[i].querySelectorAll('.tiptap.ProseMirror, .ProseMirror');
            for (var n = 0; n < nestedEditors.length; n++) {
                editors.push(nestedEditors[n]);
            }
            if (editors.length > 0) {
                rules.push(
                    '[data-cursor-rtl-richtext-root="' + rootId + '"] .tiptap.ProseMirror {' +
                    ' max-width: 100% !important;' +
                    ' min-width: 0 !important;' +
                    ' overflow-wrap: anywhere !important;' +
                    ' word-break: break-word !important;' +
                    ' box-sizing: border-box !important;' +
                    ' }'
                );
            }
            for (var e = 0; e < editors.length; e++) {
                var editor = editors[e];
                if (isExcludedElement(editor)) continue;
                var planEls = editor.querySelectorAll(selector);
                for (var p = 0; p < planEls.length; p++) {
                    try {
                        appendPlanDirectionRule(rules, rootId, editor, planEls[p]);
                    } catch (e) {}
                }
            }
            var els = roots[i].querySelectorAll(selector);
            for (var j = 0; j < els.length; j++) {
                try {
                    if (!els[j].closest('.tiptap.ProseMirror')) {
                        applyManagedDir(els[j]);
                    }
                } catch (e) {}
            }
        }
        var nextPlanStyle = rules.join('\n');
        if (nextPlanStyle !== lastPlanStyleText) {
            lastPlanStyleText = nextPlanStyle;
            planStyle.textContent = nextPlanStyle;
        }
    }

    function clearAskQuestionChromeDir(root) {
        try {
            var chrome = root.querySelectorAll(
                '.composer-ask-question-tool-call-block, ' +
                '.composer-ask-question-tool-call-block .composer-tool-call-block-card, ' +
                '.composer-ask-question-tool-call-block .composer-tool-call-simple-layout-body, ' +
                '.composer-ask-question-tool-call-block .user-questionnaire-answers-body, ' +
                '.composer-ask-question-tool-call-block .user-questionnaire-answer-item'
            );
            for (var i = 0; i < chrome.length; i++) {
                if (chrome[i].hasAttribute('dir')) {
                    chrome[i].removeAttribute('dir');
                }
            }
        } catch (e) {}
    }

    function scanRoot(root) {
        try {
            clearAskQuestionChromeDir(root);
            var els = root.querySelectorAll(DIR_SELECTOR);
            applyDir(els);
        } catch (e) {}
    }

    function walkShadows(root, fn) {
        fn(root);
        var all = root.querySelectorAll('*');
        for (var i = 0; i < all.length; i++) {
            var sr = all[i].shadowRoot;
            if (sr) {
                walkShadows(sr, fn);
            }
        }
    }

    function scanAgentPanels() {
        try {
            var panelRoots = document.querySelectorAll('.agent-panel, [class*="agent-panel"]');
            for (var i = 0; i < panelRoots.length; i++) {
                scanRoot(panelRoots[i]);
            }

            var markdownRoots = document.querySelectorAll(
                '.composer-rendered-message .markdown-root, .agent-panel .markdown-root'
            );
            for (var j = 0; j < markdownRoots.length; j++) {
                var root = markdownRoots[j];
                applyDir(root.querySelectorAll(':scope > div'));
                applyDir(root.querySelectorAll('p, li, h1, h2, h3, h4, h5, h6, blockquote, ul, ol, table th, table td'));
            }

            applyDir(document.querySelectorAll('.composer-human-message-content, .composer-human-message .justify-between'));
        } catch (e) {}
    }

    function clearMonacoMarkdownDirs() {
        var lines = document.querySelectorAll('.monaco-editor .view-lines .view-line[dir]');
        for (var i = 0; i < lines.length; i++) {
            lines[i].removeAttribute('dir');
        }
    }

    function getHealth() {
        var hits = 0;
        try {
            hits = document.querySelectorAll(HEALTH_SELECTOR).length;
        } catch (e) {}
        return {
            loaded: true,
            mode: MODE,
            appliedCount: appliedCount,
            selectorHits: hits,
            ts: Date.now()
        };
    }

    function scanAll() {
        MODE = normalizeMode(window.__cursorRtlMode);
        if (MODE === 'disabled') {
            clearMonacoMarkdownDirs();
            lastPlanStyleText = '';
            planStyle.textContent = '';
            return;
        }
        if (isChatEnabled()) {
            scanRoot(document);
            scanAgentPanels();
            try {
                walkShadows(document.documentElement, scanRoot);
            } catch (e) {}
        }
        applyPlanDir();
        clearMonacoMarkdownDirs();
    }

    window.__cursorRtlScanAll = scanAll;
    window.__cursorRtlApplyPlanDir = applyPlanDir;
    window.__cursorRtlGetHealth = getHealth;
    window.__cursorRtlSetThreshold = function(next) {
        window.__cursorRtlThreshold = next;
    };
    window.__cursorRtlSetMode = function(next) {
        MODE = normalizeMode(next);
        window.__cursorRtlMode = MODE;
        scanAll();
    };

    function scheduleScan() {
        if (scanTimer) return;
        scanTimer = setTimeout(function() {
            scanTimer = null;
            scanAll();
        }, 150);
    }

    window.addEventListener('focus', scheduleScan);
    document.addEventListener('visibilitychange', scheduleScan);

    attachObserver(document.documentElement);
    attachAllCurrentShadowObservers();
    scanAll();
    scheduleScan();
    setTimeout(function() {
        scanAll();
        console.log(RTL_LOG, "First scan done, applied dir to", appliedCount, "elements");
    }, 500);
    setTimeout(scanAll, 2000);
    setTimeout(scanAll, 5000);
    setTimeout(function() {
        attachAllCurrentShadowObservers();
        scheduleScan();
        console.log(RTL_LOG, "Total dir attributes applied so far:", appliedCount);
    }, 3000);

    console.log("%c RTL Auto-Detection Active! ", "background: #e91e63; color: #fff; font-size: 14px; padding: 4px; border-radius: 4px;");
})();
