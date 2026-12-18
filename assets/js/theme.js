/* ============================================
   Mark'd Website - Theme Management
   ============================================ */

(function () {
    'use strict';

    /* The footer button cycles three modes and shows the current one:
       'system' (default) follows prefers-color-scheme; 'light' and 'dark' override it.
       A manual mode is stored as theme_manual=true + theme (the keys boot.js reads before
       first paint); 'system' removes both. */
    const ICONS = {
        system: 'M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
        light: 'M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z',
        dark: 'M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z'
    };
    const MODE_NAMES = { system: 'System', light: 'Light', dark: 'Dark' };

    const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

    function storageGet(key) {
        try {
            return localStorage.getItem(key);
        } catch (e) {
            return null;
        }
    }

    function storageSet(key, value) {
        try {
            localStorage.setItem(key, value);
        } catch (e) {}
    }

    function storageRemove(key) {
        try {
            localStorage.removeItem(key);
        } catch (e) {}
    }

    function storedMode() {
        if (storageGet('theme_manual') !== 'true') return 'system';
        const theme = storageGet('theme');
        return theme === 'light' || theme === 'dark' ? theme : 'system';
    }

    let mode = storedMode();

    function systemTheme() {
        return darkQuery.matches ? 'dark' : 'light';
    }

    function resolvedTheme() {
        return mode === 'system' ? systemTheme() : mode;
    }

    /* From 'system' the first click always flips what is on screen; the next click picks the
       system's own theme explicitly, and the one after returns to following the system. */
    function nextMode() {
        const system = systemTheme();
        if (mode === 'system') return system === 'dark' ? 'light' : 'dark';
        if (mode !== system) return system;
        return 'system';
    }

    function initTheme() {
        mode = storedMode();
        darkQuery.addEventListener('change', () => {
            if (mode === 'system') applyTheme();
        });
        applyTheme();
    }

    function syncThemeMedia() {
        if (window.MarkdBoot && typeof window.MarkdBoot.applyThemedImages === 'function') {
            window.MarkdBoot.applyThemedImages(resolvedTheme());
        }
    }

    function applyTheme() {
        document.documentElement.setAttribute('data-theme', resolvedTheme());
        syncThemeMedia();
        updateThemeButton();
    }

    function setMode(next) {
        mode = next === 'light' || next === 'dark' ? next : 'system';
        if (mode === 'system') {
            storageRemove('theme');
            storageRemove('theme_manual');
        } else {
            storageSet('theme', mode);
            storageSet('theme_manual', 'true');
        }
        applyTheme();
    }

    function cycleMode() {
        setMode(nextMode());
    }

    function modeName(value) {
        return translateLabel('a11y.themeModes.' + value, MODE_NAMES[value]);
    }

    function updateThemeButton() {
        const label = translateLabel('a11y.themeLabel', 'Theme: {current}. Switch to {next}.')
            .replace('{current}', modeName(mode))
            .replace('{next}', modeName(nextMode()));
        const markup = `<path d="${ICONS[mode]}"/>`;

        document.querySelectorAll('.theme-toggle').forEach((btn) => {
            btn.setAttribute('aria-label', label);
            btn.setAttribute('title', label);
            const icon = btn.querySelector('svg');
            if (icon) icon.innerHTML = markup;
        });
    }

    function translateLabel(key, fallback) {
        if (window.MarkdI18n && typeof window.MarkdI18n.getTranslation === 'function') {
            const value = window.MarkdI18n.getTranslation(key);
            if (typeof value === 'string' && value !== key) return value;
        }
        return fallback;
    }

    if (typeof window !== 'undefined') {
        window.MarkdTheme = {
            init: initTheme,
            toggle: cycleMode,
            getMode: () => mode,
            setMode: setMode,
            getCurrentTheme: resolvedTheme,
            apply: applyTheme,
            syncMedia: syncThemeMedia,
            refreshLabels: updateThemeButton,
            iconPathData: () => ICONS[mode]
        };
    }
})();
