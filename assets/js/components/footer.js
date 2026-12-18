/* ============================================
   Mark'd Website - Footer Component
   ============================================ */

(function () {
    'use strict';

    function initialLangLabel() {
        const lang = document.documentElement.getAttribute('data-lang') || 'en';
        if (window.MarkdBoot && typeof window.MarkdBoot.langLabel === 'function') {
            return window.MarkdBoot.langLabel(lang);
        }
        if (lang === 'zh') return '简';
        if (lang === 'zh-TW') return '繁';
        if (lang === 'ja') return '日';
        if (lang === 'ko') return '한';
        return 'En';
    }

    function initialThemePath() {
        if (window.MarkdTheme && typeof window.MarkdTheme.iconPathData === 'function') {
            return window.MarkdTheme.iconPathData();
        }
        return 'M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z';
    }

    function renderFooter() {
        const langLabel = initialLangLabel();
        const themePath = initialThemePath();

        return `
            <footer class="footer">
                <div class="footer-container">
                    <div class="footer-content">
                        <a href="./" class="footer-brand">Mark'd</a>

                        <div class="footer-links">
                            <a href="privacy.html" data-i18n="footer.privacy">Privacy Policy</a>
                            <a href="about.html" data-i18n="nav.about">About</a>
                            <a href="mailto:support@mark-d.com" data-i18n="footer.support">Support</a>
                        </div>

                        <div class="footer-controls">
                            <div class="footer-controls-group">
                                <button type="button" class="footer-btn lang-toggle" data-i18n-aria-label="a11y.langToggle" aria-label="Switch language" aria-haspopup="listbox" aria-expanded="false">
                                    <svg class="footer-btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                                        <circle cx="12" cy="12" r="10"/>
                                        <line x1="2" y1="12" x2="22" y2="12"/>
                                        <path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/>
                                    </svg>
                                    <span class="lang-text">${langLabel}</span>
                                </button>
                                <button type="button" class="footer-btn theme-toggle" aria-label="Theme">
                                    <svg class="footer-btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                                        <path d="${themePath}"/>
                                    </svg>
                                </button>
                            </div>
                            <div class="footer-copyright">© <span id="year"></span></div>
                        </div>
                    </div>
                </div>
            </footer>
        `;
    }

    function insertFooter(selector = 'body') {
        const target = document.querySelector(selector);
        if (!target) {
            console.error(`Footer: Target element "${selector}" not found`);
            return;
        }

        target.insertAdjacentHTML('beforeend', renderFooter());

        const yearEl = document.getElementById('year');
        if (yearEl) {
            yearEl.textContent = new Date().getFullYear();
        }
    }

    if (typeof window !== 'undefined') {
        window.MarkdComponents = window.MarkdComponents || {};
        window.MarkdComponents.Footer = {
            render: renderFooter,
            insert: insertFooter
        };
    }
})();
