/* ============================================
   Mark'd Website - Synchronous first paint
   Runs from <head> before CSS. Not part of the deferred bundle.
   ============================================ */
(function () {
    'use strict';

    var SUPPORTED_LANGS = ['en', 'zh', 'zh-TW', 'ja', 'ko'];
    var HTML_LANG = { en: 'en', zh: 'zh-Hans', 'zh-TW': 'zh-Hant', ja: 'ja', ko: 'ko' };
    var LANG_LABELS = { en: 'En', zh: '简', 'zh-TW': '繁', ja: '日', ko: '한' };
    /* Each language has its own static pages: / (en), /zh/, /zh-tw/, /ja/, /ko/.
       <html data-locale> names the page's language; data-root points back to the site root. */
    var LANG_DIRS = { en: '', zh: 'zh/', 'zh-TW': 'zh-tw/', ja: 'ja/', ko: 'ko/' };
    /* Web font for CJK text on systems without a good built-in one (Apple devices use the system font). */
    var CJK_FONTS = { zh: 'Noto+Sans+SC', 'zh-TW': 'Noto+Sans+TC', ja: 'Noto+Sans+JP', ko: 'Noto+Sans+KR' };
    var PAGE_FILES = { home: '', about: 'about.html', privacy: 'privacy.html' };

    function storageGet(key) {
        try {
            return localStorage.getItem(key);
        } catch (e) {
            return null;
        }
    }

    function systemTheme() {
        try {
            return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        } catch (e) {
            return 'light';
        }
    }

    function detectTheme() {
        var manual = storageGet('theme_manual') === 'true';
        var theme = manual ? storageGet('theme') : null;
        if (theme !== 'light' && theme !== 'dark') {
            theme = systemTheme();
        }
        return theme;
    }

    function detectLang() {
        var browserLang = (navigator.language || '').toLowerCase();
        if (
            browserLang === 'zh-tw' ||
            browserLang === 'zh-hk' ||
            browserLang === 'zh-mo' ||
            browserLang.indexOf('zh-hant') === 0
        ) {
            return 'zh-TW';
        }
        if (browserLang.indexOf('zh') === 0) return 'zh';
        if (browserLang.indexOf('ja') === 0) return 'ja';
        if (browserLang.indexOf('ko') === 0) return 'ko';
        return 'en';
    }

    function resolveLang() {
        var manual = storageGet('lang_manual') === 'true';
        var lang = manual ? storageGet('lang') : null;
        if (SUPPORTED_LANGS.indexOf(lang) === -1) {
            lang = detectLang();
        }
        return lang;
    }

    function cjkFontHref(lang) {
        return 'https://fonts.googleapis.com/css2?family=' + CJK_FONTS[lang] + ':wght@400;500;700&display=swap';
    }

    function ensureCjkFont(lang) {
        if (!CJK_FONTS.hasOwnProperty(lang)) return;
        var href = cjkFontHref(lang);
        var existing = document.getElementById('font-noto-cjk') || document.getElementById('font-noto-sc');
        if (!existing) {
            var link = document.createElement('link');
            link.id = 'font-noto-cjk';
            link.rel = 'stylesheet';
            link.href = href;
            document.head.appendChild(link);
            return;
        }
        existing.id = 'font-noto-cjk';
        if (existing.getAttribute('href') !== href) existing.setAttribute('href', href);
    }

    function applyDocumentLang(lang) {
        if (SUPPORTED_LANGS.indexOf(lang) === -1) lang = 'en';
        document.documentElement.lang = HTML_LANG[lang] || 'en';
        document.documentElement.setAttribute('data-lang', lang);
        ensureCjkFont(lang);
    }

    function themedImageSrc(el, theme) {
        var primary = theme === 'dark' ? el.getAttribute('data-src-dark') : el.getAttribute('data-src-light');
        var fallback = theme === 'dark' ? el.getAttribute('data-fallback-dark') : el.getAttribute('data-fallback-light');
        if (!primary) return;
        el.onerror = function () {
            if (fallback && el.getAttribute('src') !== fallback) {
                el.onerror = null;
                el.src = fallback;
            }
        };
        el.src = primary;
    }

    function applyThemedImages(theme) {
        var active = theme === 'dark' || theme === 'light'
            ? theme
            : (document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
        var nodes = document.querySelectorAll('[data-src-light][data-src-dark]');
        for (var i = 0; i < nodes.length; i++) {
            themedImageSrc(nodes[i], active);
        }
    }

    function langLabel(lang) {
        return LANG_LABELS[lang] || LANG_LABELS.en;
    }

    function pageLocale() {
        var lang = document.documentElement.getAttribute('data-locale');
        return SUPPORTED_LANGS.indexOf(lang) === -1 ? null : lang;
    }

    function siteRoot() {
        return document.documentElement.getAttribute('data-root') || '';
    }

    function currentPage() {
        var file = (window.location.pathname.split('/').pop() || '').replace(/\.html$/, '');
        return PAGE_FILES.hasOwnProperty(file) && file !== 'home' ? file : 'home';
    }

    /* Relative URL of this page in another language, e.g. "../about.html" or "zh/". */
    function localeUrl(lang) {
        if (!LANG_DIRS.hasOwnProperty(lang)) lang = 'en';
        return (siteRoot() + LANG_DIRS[lang] + PAGE_FILES[currentPage()]) || './';
    }

    try {
        document.documentElement.setAttribute('data-theme', detectTheme());
        var fixedLang = pageLocale();
        if (fixedLang) {
            /* English pages are the default entry: send a first-time Chinese, Japanese or
               Korean browser (or a saved manual choice) to its own pages. Localized pages never redirect. */
            var preferred = resolveLang();
            if (fixedLang === 'en' && preferred !== 'en') {
                document.documentElement.style.visibility = 'hidden';
                window.location.replace(localeUrl(preferred) + window.location.search + window.location.hash);
            }
            applyDocumentLang(fixedLang);
        } else {
            applyDocumentLang(resolveLang());
        }
    } catch (e) {}

    window.MarkdBoot = {
        supportedLangs: SUPPORTED_LANGS,
        detectLang: detectLang,
        langLabel: langLabel,
        pageLocale: pageLocale,
        siteRoot: siteRoot,
        localeUrl: localeUrl,
        applyDocumentLang: applyDocumentLang,
        ensureCjkFont: ensureCjkFont,
        applyThemedImages: applyThemedImages
    };
})();
