(function() {
    var fs = require("fs");
    var path = require("path");
    var os = require("os");

    var LOG_PREFIX = "[Cursor RTL Loader]";
    var homeDir = os.homedir();
    var LOG_FILE = path.join(homeDir, "cursor-rtl.log");
    var HEALTH_FILE = path.join(__dirname, "cursor-rtl-health.json");
    var MODE_FILE = path.join(__dirname, "cursor-rtl-mode.json");

    function log() {
        var args = Array.prototype.slice.call(arguments);
        var line = new Date().toISOString() + " " + args.join(" ") + "\n";
        try { fs.appendFileSync(LOG_FILE, line); } catch (e) {}
        console.warn.apply(console, [LOG_PREFIX].concat(args));
    }

    try {
        fs.writeFileSync(LOG_FILE, "=== cursor-rtl-loader started at " + new Date().toISOString() + " ===\nhome=" + homeDir + "\n");
    } catch (initErr) {
        console.warn(LOG_PREFIX, "FATAL: cannot write log to", LOG_FILE, initErr.message);
    }

    log("pid=" + process.pid, "version=1.2.7");

    var electron;
    try {
        electron = require("electron");
        log("electron required ok. app=" + (electron.app ? "ok" : "undefined") + " BrowserWindow=" + (electron.BrowserWindow ? "ok" : "undefined"));
    } catch (e) {
        log("FATAL: require('electron') failed:", e.message);
        return;
    }

    function findRtlDir() {
        var args = process.argv;
        var extDir = "";
        for (var i = 0; i < args.length; i++) {
            if (args[i] === "--extensions-dir" && args[i + 1]) { extDir = args[i + 1]; break; }
            if (typeof args[i].startsWith === "function" && args[i].startsWith("--extensions-dir=")) {
                extDir = args[i].slice("--extensions-dir=".length);
                break;
            }
        }
        if (!extDir) extDir = path.join(os.homedir(), ".cursor", "extensions");
        log("extensions dir:", extDir);
        try {
            var entries = fs.readdirSync(extDir);
            var dirs = entries
                .filter(function(d) {
                    if (!/cursor-rtl/i.test(d)) return false;
                    var rtlPath = path.join(extDir, d, "resources", "rtl.js");
                    return fs.existsSync(rtlPath);
                })
                .sort();
            log("cursor-rtl dirs found:", JSON.stringify(dirs));
            if (dirs.length > 0) {
                return path.join(extDir, dirs[dirs.length - 1], "resources");
            }
        } catch (e) {
            log("findRtlDir error:", e.message);
        }
        return "";
    }

    function readConfig() {
        var allowed = { off: true, disabled: true, chat: true, chatAndMarkdown: true };
        var config = { mode: "chat", rtlThreshold: 1.5 };
        try {
            var parsed = JSON.parse(fs.readFileSync(MODE_FILE, "utf-8"));
            if (parsed && allowed[parsed.mode]) {
                config.mode = parsed.mode === "off" ? "disabled" : parsed.mode;
            }
            var threshold = Number(parsed && parsed.rtlThreshold);
            if (isFinite(threshold)) {
                config.rtlThreshold = Math.min(4, Math.max(0.5, threshold));
            }
        } catch (e) {}
        return config;
    }

    function isWorkbenchUrl(url) {
        return typeof url === "string" && url.indexOf("workbench.html") !== -1;
    }

    function isRtlRuntimeAlive(wc) {
        return wc.executeJavaScript('typeof window.__cursorRtlScanAll === "function"');
    }

    function buildPayload() {
        var rtlDir = findRtlDir();
        if (!rtlDir) return "";
        var rtlPath = path.join(rtlDir, "rtl.js");
        var cssPath = path.join(rtlDir, "rtl.css");
        var directionPath = path.join(rtlDir, "direction.js");
        if (!fs.existsSync(rtlPath)) {
            log("rtl.js NOT FOUND in", rtlDir);
            return "";
        }
        var config = readConfig();
        var css = fs.existsSync(cssPath) ? fs.readFileSync(cssPath, "utf-8") : "";
        var direction = fs.existsSync(directionPath) ? fs.readFileSync(directionPath, "utf-8") : "";
        var rtl = fs.readFileSync(rtlPath, "utf-8");
        return (
            "window.__cursorRtlMode=" + JSON.stringify(config.mode) + ";" +
            "window.__cursorRtlThreshold=" + JSON.stringify(config.rtlThreshold) + ";" +
            "window.__cursorRtlCss=" + JSON.stringify(css) + ";" +
            direction + "\n" + rtl
        );
    }

    function runRtlScript(wc, label, currentUrl) {
        var payload = buildPayload();
        if (!payload) {
            wc.__rtlInjecting = false;
            return;
        }
        log(label, "calling executeJavaScript, script length:", payload.length, "mode:", readConfig().mode);
        wc.executeJavaScript(payload)
            .then(function() { return isRtlRuntimeAlive(wc); })
            .then(function(alive) {
                wc.__rtlInjecting = false;
                if (alive) {
                    wc.__rtlInjectedUrl = currentUrl;
                    log(label, "executeJavaScript OK, runtime verified");
                } else {
                    wc.__rtlInjectedUrl = "";
                    log(label, "executeJavaScript finished but runtime not verified");
                }
            })
            .catch(function(err) {
                wc.__rtlInjecting = false;
                wc.__rtlInjectedUrl = "";
                log(label, "executeJavaScript ERROR:", err && err.message);
            });
    }

    function injectIntoWebContents(wc, label) {
        if (!wc || wc.isDestroyed()) { log(label, "wc destroyed, skip"); return; }
        if (wc.__rtlInjecting) { log(label, "injection in flight, skip"); return; }
        var currentUrl = "";
        try { currentUrl = wc.getURL ? wc.getURL() : ""; } catch (e) { currentUrl = ""; }
        if (!isWorkbenchUrl(currentUrl)) {
            log(label, "not workbench yet, skip url=" + currentUrl);
            return;
        }
        if (wc.__rtlInjectedUrl === currentUrl) {
            isRtlRuntimeAlive(wc)
                .then(function(alive) {
                    if (alive) {
                        log(label, "runtime already active for url, skip");
                        return;
                    }
                    log(label, "injection flag set but runtime missing, re-injecting");
                    wc.__rtlInjectedUrl = "";
                    injectIntoWebContents(wc, label + "-revive");
                })
                .catch(function() {
                    wc.__rtlInjectedUrl = "";
                    injectIntoWebContents(wc, label + "-revive");
                });
            return;
        }
        wc.__rtlInjecting = true;
        try {
            runRtlScript(wc, label, currentUrl);
        } catch (e) {
            wc.__rtlInjecting = false;
            wc.__rtlInjectedUrl = "";
            log(label, "inject error:", e.message);
        }
    }

    function forEachWorkbench(fn) {
        try {
            var windows = electron.BrowserWindow.getAllWindows();
            for (var i = 0; i < windows.length; i++) {
                var wc = windows[i] && windows[i].webContents;
                if (!wc || wc.isDestroyed()) continue;
                var url = "";
                try { url = wc.getURL ? wc.getURL() : ""; } catch (e) { url = ""; }
                if (!isWorkbenchUrl(url)) continue;
                fn(wc);
            }
        } catch (e) {
            log("forEachWorkbench error:", e.message);
        }
    }

    function pushConfigToWorkbenches() {
        var config = readConfig();
        var script =
            "window.__cursorRtlThreshold=" + JSON.stringify(config.rtlThreshold) + ";" +
            "if (typeof window.__cursorRtlSetThreshold === 'function') window.__cursorRtlSetThreshold(" + JSON.stringify(config.rtlThreshold) + ");" +
            "if (typeof window.__cursorRtlSetMode === 'function') window.__cursorRtlSetMode(" + JSON.stringify(config.mode) + ");";
        forEachWorkbench(function(wc) {
            wc.executeJavaScript(script).catch(function() {});
        });
    }

    function writeHealth(payload) {
        try {
            fs.writeFileSync(HEALTH_FILE, JSON.stringify(payload));
        } catch (e) {}
    }

    function pollHealth() {
        var probed = false;
        forEachWorkbench(function(wc) {
            probed = true;
            wc.executeJavaScript("typeof window.__cursorRtlGetHealth === 'function' ? window.__cursorRtlGetHealth() : null")
                .then(function(health) {
                    if (health && typeof health === "object") {
                        health.loaderSeen = true;
                        writeHealth(health);
                    } else {
                        writeHealth({ loaded: false, ts: Date.now(), loaderSeen: true });
                    }
                })
                .catch(function() {
                    writeHealth({ loaded: false, ts: Date.now(), loaderSeen: true });
                });
        });
        if (!probed) {
            writeHealth({ loaded: false, ts: Date.now(), loaderSeen: false });
        }
    }

    function watchConfig() {
        try {
            fs.watch(__dirname, function(eventType, filename) {
                if (!filename || String(filename).indexOf("cursor-rtl-mode.json") === -1) return;
                log("mode file changed:", eventType, filename);
                pushConfigToWorkbenches();
            });
        } catch (e) {
            log("watch config failed:", e.message);
        }
    }

    function scheduleInjectFallback(wc, winId) {
        var delays = [250, 1000];
        for (var i = 0; i < delays.length; i++) {
            (function(delay) {
                setTimeout(function() {
                    if (!wc || wc.isDestroyed()) return;
                    var url = "";
                    try { url = wc.getURL ? wc.getURL() : ""; } catch (e) { url = ""; }
                    if (!isWorkbenchUrl(url)) return;
                    isRtlRuntimeAlive(wc)
                        .then(function(alive) {
                            if (!alive) {
                                injectIntoWebContents(wc, "inject-fallback[" + winId + "@" + delay + "ms]");
                            }
                        })
                        .catch(function() {
                            injectIntoWebContents(wc, "inject-fallback[" + winId + "@" + delay + "ms]");
                        });
                }, delay);
            })(delays[i]);
        }
    }

    function setupWindow(win, label) {
        if (!win || !win.webContents) { log(label, "no webContents"); return; }
        var wc = win.webContents;
        var winId = win.id;
        var url = "";
        try { url = wc.getURL ? wc.getURL() : "?"; } catch (e) { url = "err"; }
        log(label, "id=" + winId, "url=" + url, "loading=" + wc.isLoading());
        wc.on("did-start-loading", function() {
            wc.__rtlInjectedUrl = "";
            log("did-start-loading win=" + winId, "cleared injection flag");
        });
        wc.on("did-finish-load", function() {
            var u = "";
            try { u = wc.getURL ? wc.getURL() : "?"; } catch (e) { u = "err"; }
            log("did-finish-load win=" + winId, "url=" + u);
            injectIntoWebContents(wc, "inject[" + winId + "]");
        });
        scheduleInjectFallback(wc, winId);
        if (!wc.isLoading() && !wc.isDestroyed()) {
            injectIntoWebContents(wc, "inject-now[" + winId + "]");
        }
    }

    try {
        electron.app.on("browser-window-created", function(ev, win) {
            log("browser-window-created id=" + win.id);
            setupWindow(win, "setup[" + win.id + "]");
        });
        log("browser-window-created listener registered");
    } catch (e) {
        log("FATAL: app.on failed:", e.message);
        return;
    }

    try {
        var existing = electron.BrowserWindow.getAllWindows();
        log("existing windows at loader start:", existing.length);
        for (var i = 0; i < existing.length; i++) {
            setupWindow(existing[i], "existing[" + existing[i].id + "]");
        }
    } catch (e) {
        log("getAllWindows error:", e.message);
    }

    watchConfig();
    setInterval(pollHealth, 4000);
    setTimeout(pollHealth, 1500);
    log("loader setup complete.");
})();
