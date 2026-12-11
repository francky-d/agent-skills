import { SITE, siteUrl } from './site-config.js';
import { storage } from './storage.js';
/**
 * Chrome shared by every catalogue-side page (home + course list):
 * language resolution, declarative translation, language switch, theme toggle.
 *
 * Page controllers call initSite() first, then render their own content with
 * the returned language.
 */

import { setLanguage, t } from './i18n.js';
import { getLang, setLang } from './lang.js';

export function initSite() {
  const lang = getLang();
  setLanguage(lang);
  document.documentElement.lang = lang;

  translate(document);
  applySiteConfig(document);
  wireLangSwitch(lang);
  wireThemeToggle();

  return lang;
}

/** Applies data-i18n (text) and data-i18n-attr="attr:key,attr:key" passes. */
export function translate(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (key) el.textContent = t(key);
  });

  root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    el.dataset.i18nAttr.split(',').forEach((pair) => {
      const [attr, key] = pair.split(':').map((s) => s.trim());
      if (attr && key) el.setAttribute(attr, t(key));
    });
  });
}

function wireLangSwitch(lang) {
  document.querySelectorAll('[data-lang-switch]').forEach((el) => {
    const target = el.dataset.langSwitch;
    if (target === lang) el.setAttribute('aria-current', 'true');
    el.addEventListener('click', () => setLang(target));
  });
}

function wireThemeToggle() {
  const toggle = document.getElementById('themeToggle');
  if (!toggle) return;
  const body = document.body;

  const saved = storage.getItem('courses-theme');
  if (saved) {
    body.dataset.theme = saved;
    toggle.textContent = saved === 'dark' ? '🌙' : '☀️';
  }

  toggle.addEventListener('click', () => {
    const next = body.dataset.theme === 'dark' ? 'light' : 'dark';
    body.dataset.theme = next;
    toggle.textContent = next === 'dark' ? '🌙' : '☀️';
    storage.setItem('courses-theme', next);
  });
}

/** Site links and fonts are shared by course and catalogue pages. */
export function applySiteConfig(root = document) {
  if (SITE.fontStylesheet && !document.querySelector('[data-site-fonts]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = SITE.fontStylesheet;
    link.dataset.siteFonts = '';
    document.head.appendChild(link);
  }
  const project = SITE.projects?.[SITE.featuredProject];
  root.querySelectorAll('[data-project-link]').forEach((el) => {
    el.hidden = !project;
    if (project) el.href = siteUrl(project.href);
  });
  root.querySelectorAll('[data-project-feature]').forEach((el) => {
    el.hidden = !project;
    const facts = el.querySelector('.project-facts');
    if (facts) facts.hidden = !project?.facts?.length;
    el.querySelectorAll('[data-project-fact]').forEach((fact, i) => {
      fact.textContent = project?.facts?.[i] ?? '';
    });
  });
}
