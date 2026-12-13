#!/usr/bin/env node
/*
 * Build the static localized pages from the English pages and assets/js/translations.js.
 *
 *   index.html, about.html, privacy.html   (English source, edit these)
 *   -> zh/*.html     Simplified Chinese  (generated, do not edit)
 *   -> zh-tw/*.html  Traditional Chinese (generated, do not edit)
 *   -> ja/*.html     Japanese            (generated, do not edit)
 *   -> ko/*.html     Korean              (generated, do not edit)
 *
 * Text comes from the same translation keys the browser uses ([data-i18n],
 * [data-i18n-aria-label], [data-i18n-alt]); head metadata comes from
 * translations[lang].meta. Search engines then see localized HTML without running JS.
 * The hreflang links are copied from the English pages, so every language must be listed there.
 *
 * Run after changing an English page or translations.js:  node scripts/build-locales.mjs
 * Check only (exit 1 if a generated page is out of date): node scripts/build-locales.mjs --check
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://mark-d.com/';
const PAGES = { home: 'index.html', about: 'about.html', privacy: 'privacy.html' };
const PAGE_PATHS = { home: '', about: 'about.html', privacy: 'privacy.html' };
const LOCALES = {
    zh: { dir: 'zh', htmlLang: 'zh-Hans', ogLocale: 'zh_CN', image: 'og-image-zh.jpg' },
    'zh-TW': { dir: 'zh-tw', htmlLang: 'zh-Hant', ogLocale: 'zh_TW', image: 'og-image-zh-tw.jpg' },
    ja: { dir: 'ja', htmlLang: 'ja', ogLocale: 'ja_JP', image: 'og-image-ja.jpg' },
    ko: { dir: 'ko', htmlLang: 'ko', ogLocale: 'ko_KR', image: 'og-image-ko.jpg' },
};
const OG_LOCALES = ['en_US', ...Object.values(LOCALES).map((l) => l.ogLocale)];
const URL_ATTRS = ['src', 'href', 'data-src-light', 'data-src-dark', 'data-fallback-light', 'data-fallback-dark'];

function loadTranslations() {
    const context = { window: {} };
    vm.createContext(context);
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets/js/translations.js'), 'utf8'), context);
    return context.window.translations;
}

function lookup(obj, key) {
    return key.split('.').reduce((cur, part) => (cur == null ? undefined : cur[part]), obj);
}

function required(obj, key, where) {
    const value = lookup(obj, key);
    if (typeof value !== 'string' || !value) throw new Error(`Missing translation "${key}" (${where})`);
    return value;
}

const escapeText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeAttr = (s) => escapeText(s).replace(/"/g, '&quot;');

/* Same output as setTranslatedContent() in assets/js/i18n.js. */
function renderValue(tag, value) {
    if (!Array.isArray(value)) return escapeText(value);
    if (tag.toLowerCase() === 'ul') return value.map((item) => `<li>${escapeText(item)}</li>`).join('');
    return value
        .flatMap((item) => String(item).split('\n\n'))
        .map((para) => `<p>${para.split('\n').map(escapeText).join('<br>')}</p>`)
        .join('');
}

/* Index of the "</tag>" that closes an element whose content starts at `from`. */
function findClose(html, tag, from) {
    const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
    re.lastIndex = from;
    let depth = 1;
    let m;
    while ((m = re.exec(html))) {
        if (m[1]) depth -= 1;
        else if (!m[0].endsWith('/>')) depth += 1;
        if (depth === 0) return m.index;
    }
    throw new Error(`No closing </${tag}> after offset ${from}`);
}

function translateContent(html, t, where) {
    const re = /<([a-zA-Z][\w-]*)\b[^>]*\sdata-i18n="([^"]+)"[^>]*>/g;
    let out = '';
    let last = 0;
    let m;
    while ((m = re.exec(html))) {
        const [startTag, tag, key] = m;
        const value = lookup(t, key);
        if (value === undefined) throw new Error(`Missing translation "${key}" (${where})`);
        const contentStart = m.index + startTag.length;
        const end = findClose(html, tag, contentStart);
        out += html.slice(last, contentStart) + renderValue(tag, value);
        last = end;
        re.lastIndex = end;
    }
    return out + html.slice(last);
}

function translateAttribute(html, t, i18nAttr, targetAttr, where) {
    return html.replace(new RegExp(`<[^>]*\\s${i18nAttr}="([^"]+)"[^>]*>`, 'g'), (tagHtml, key) => {
        if (/class="[^"]*\btheme-toggle\b/.test(tagHtml)) return tagHtml; // theme.js owns this label
        const value = required(t, key, where);
        const attrRe = new RegExp(`(\\s${targetAttr}=")[^"]*(")`);
        if (!attrRe.test(tagHtml)) throw new Error(`${i18nAttr}="${key}" has no ${targetAttr} (${where})`);
        return tagHtml.replace(attrRe, `$1${escapeAttr(value)}$2`);
    });
}

function replaceOnce(html, re, replacement, where) {
    const flags = re.flags.replace('g', '');
    const count = (html.match(new RegExp(re.source, `${flags}g`)) || []).length;
    if (count !== 1) throw new Error(`Expected one match for ${re} in ${where}, found ${count}`);
    return html.replace(new RegExp(re.source, flags), replacement);
}

function setMeta(html, attr, name, value, where) {
    const re = new RegExp(`(<meta ${attr}="${name.replace(/[:]/g, '\\$&')}" content=")[^"]*(">)`, 'g');
    return replaceOnce(html, re, (_, a, b) => `${a}${escapeAttr(value)}${b}`, where);
}

function localizeJsonLd(html, { url, name, description, htmlLang }) {
    return html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g, (all, open, body, close) => {
        const data = JSON.parse(body);
        const nodes = Array.isArray(data['@graph']) ? data['@graph'] : [data];
        let changed = false;
        for (const node of nodes) {
            if (typeof node['@id'] === 'string' && node['@id'].endsWith('#page')) {
                Object.assign(node, { '@id': `${url}#page`, url, name, description, inLanguage: htmlLang });
                changed = true;
            }
        }
        if (!changed) return all;
        const indented = JSON.stringify(data, null, 2).split('\n').map((line) => `    ${line}`).join('\n');
        return `${open}\n${indented}\n    ${close}`;
    });
}

function buildPage(page, lang, translations) {
    const locale = LOCALES[lang];
    const t = translations[lang];
    const source = PAGES[page];
    const where = `${locale.dir}/${source}`;
    const url = `${SITE}${locale.dir}/${PAGE_PATHS[page]}`;
    const title = required(t, `meta.title.${page}`, where);
    const shareTitle = required(t, `meta.share.${page}.title`, where);
    const shareDescription = required(t, `meta.share.${page}.description`, where);
    const imageAlt = required(t, 'meta.imageAlt', where);
    const imageUrl = `${SITE}assets/images/${locale.image}`;

    let html = fs.readFileSync(path.join(ROOT, source), 'utf8');
    if (!html.includes(`<link rel="alternate" hreflang="${locale.htmlLang}" href="${url}">`)) {
        throw new Error(`../${source} has no hreflang="${locale.htmlLang}" link to ${url}`);
    }

    html = replaceOnce(html, /<!DOCTYPE html>\n/i,
        `<!DOCTYPE html>\n<!-- Generated by scripts/build-locales.mjs from ../${source} and assets/js/translations.js. Do not edit. -->\n`, where);
    html = replaceOnce(html, /<html lang="en"([^>]*) data-locale="en">/,
        `<html lang="${locale.htmlLang}"$1 data-locale="${lang}" data-root="../">`, where);

    // Head metadata
    html = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${escapeText(title)}</title>`, where);
    html = setMeta(html, 'name', 'description', required(t, `meta.description.${page}`, where), where);
    html = replaceOnce(html, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`, where);
    html = setMeta(html, 'property', 'og:url', url, where);
    html = setMeta(html, 'property', 'og:title', shareTitle, where);
    html = setMeta(html, 'property', 'og:description', shareDescription, where);
    html = setMeta(html, 'property', 'og:image', imageUrl, where);
    html = setMeta(html, 'property', 'og:image:alt', imageAlt, where);
    html = setMeta(html, 'name', 'twitter:title', shareTitle, where);
    html = setMeta(html, 'name', 'twitter:description', shareDescription, where);
    html = setMeta(html, 'name', 'twitter:image', imageUrl, where);
    html = setMeta(html, 'name', 'twitter:image:alt', imageAlt, where);
    html = replaceOnce(html,
        /    <meta property="og:locale" content="[^"]*">\n(?:    <meta property="og:locale:alternate" content="[^"]*">\n)*/,
        [`    <meta property="og:locale" content="${locale.ogLocale}">\n`,
            ...OG_LOCALES.filter((l) => l !== locale.ogLocale)
                .map((l) => `    <meta property="og:locale:alternate" content="${l}">\n`)].join(''), where);
    html = localizeJsonLd(html, { url, name: shareTitle, description: shareDescription, htmlLang: locale.htmlLang });

    // Body text
    html = translateContent(html, t, where);
    html = translateAttribute(html, t, 'data-i18n-aria-label', 'aria-label', where);
    html = translateAttribute(html, t, 'data-i18n-alt', 'alt', where);

    // Shared assets live one level up
    for (const attr of URL_ATTRS) {
        html = html.replace(new RegExp(`(\\s${attr}=")assets/`, 'g'), '$1../assets/');
    }
    return { file: path.join(ROOT, locale.dir, source), html };
}

function main() {
    const check = process.argv.includes('--check');
    const translations = loadTranslations();
    let stale = 0;
    for (const lang of Object.keys(LOCALES)) {
        for (const page of Object.keys(PAGES)) {
            const { file, html } = buildPage(page, lang, translations);
            const rel = path.relative(ROOT, file);
            const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
            if (current === html) {
                console.log(`unchanged ${rel}`);
            } else if (check) {
                console.log(`out of date ${rel}`);
                stale += 1;
            } else {
                fs.mkdirSync(path.dirname(file), { recursive: true });
                fs.writeFileSync(file, html);
                console.log(`wrote ${rel}`);
            }
        }
    }
    if (stale) {
        console.error(`${stale} generated page(s) out of date: run node scripts/build-locales.mjs`);
        process.exit(1);
    }
}

main();
