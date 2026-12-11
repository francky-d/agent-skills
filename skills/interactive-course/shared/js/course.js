import { renderBlock } from './renderers/index.js';
import { setInline } from './renderers/inline.js';
import { enhanceGlossary } from './glossary.js';
import { t } from './i18n.js';
import { scrollToSection } from './nav.js';
import { getStatus, toggleFinished, markFinished, subscribe, resetProgress, getProgress } from './progress.js';
import { percent } from './course-progress.js';
import { attachSaveButton, BOOKMARK_SVG } from './add-to-list.js';

import { SITE, siteUrl, courseProject } from './site-config.js';

export function renderCourse(config, root) {
  const title = config._title || config.title;
  const duration = config._duration || config.duration;
  const lastUpdated = config._lastUpdated || config.lastUpdated;
  const updatedMeta = buildUpdatedMeta(lastUpdated, config._activeLang);
  document.title = title;
  // A reference page borrows the course layout but is not a
  // course: no progress, no "finished" buttons, nothing to save to a list.
  const reference = Boolean(config.reference);
  const project = courseProject(config);
  const catalogue = siteUrl(SITE.catalogue);
  const projectLink = project && !reference
    ? `<a class="sidebar-project" href="${escapeHtml(siteUrl(project.href))}">🧩 ${escapeHtml(t('project_link').replace('{project}', project.title))}</a>`
    : '';

  const html = `
    <button class="menu-btn" aria-label="${t('open_menu')}" aria-controls="course-sidebar"
            aria-expanded="false" type="button">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
           stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <line x1="3" y1="6"  x2="21" y2="6"/>
        <line x1="3" y1="12" x2="21" y2="12"/>
        <line x1="3" y1="18" x2="21" y2="18"/>
      </svg>
    </button>
    <div class="sidebar-backdrop"></div>

    <div class="app${reference ? ' is-reference' : ''}">
      <aside class="sidebar" id="course-sidebar" aria-label="Course chapters">
        <div class="sidebar-header">
          <div>
            <div class="sidebar-title">${escapeHtml(title)}</div>
            ${catalogue ? `<a class="sidebar-back" href="${escapeHtml(catalogue)}">${t('back_to_catalog')}</a>` : ''}
            ${projectLink}
          </div>
          <div class="sidebar-tools">
            <div class="sidebar-actions">
              <button class="sidebar-collapse-btn" aria-label="${t('collapse_sidebar')}"
                      aria-controls="course-sidebar" aria-expanded="true"
                      title="${t('collapse_sidebar')}" type="button">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor"
                     stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
                     aria-hidden="true">
                  <path d="m12 5-5 5 5 5"/>
                </svg>
              </button>
              ${reference || !SITE.lists ? '' : `<button class="save-btn sidebar-save" data-slug="${escapeHtml(config.slug)}" type="button">
                ${BOOKMARK_SVG}
              </button>`}
              ${config.lang ? '' : `<div class="lang-switch" role="group" aria-label="${t('toggle_lang')}">
                <button type="button" data-lang-switch="en">EN</button>
                <button type="button" data-lang-switch="fr">FR</button>
              </div>`}
              <button class="theme-toggle" data-theme-toggle aria-label="${t('toggle_theme')}" type="button">🌙</button>
            </div>
            ${updatedMeta}
          </div>
        </div>
        <nav class="sidebar-nav" id="sidebar-nav"></nav>
        ${reference ? '' : `
        <div class="sidebar-progress">
          <div class="sidebar-progress-line">
            <span class="sidebar-progress-text" id="sidebar-progress-text"></span>
            <span class="sidebar-progress-pct" id="sidebar-progress-pct"></span>
          </div>
          <div class="sidebar-progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100"
               aria-valuenow="0" aria-label="${t('course_progress_label')}">
            <i id="sidebar-progress-fill"></i>
          </div>
        </div>
        <div class="sidebar-footer">
          <span style="font-size: 0.78rem; color: var(--text-muted);">${escapeHtml(duration || '')}</span>
          <button class="sidebar-reset" data-reset-progress type="button" title="${t('reset_progress')}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                 stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8"/>
              <path d="M3 3v5h5"/>
            </svg>
            <span>${t('reset_progress')}</span>
          </button>
        </div>
        `}
        <div class="sidebar-resizer" role="separator" aria-orientation="vertical"
             aria-label="${t('resize_sidebar')}" aria-valuemin="240" aria-valuemax="480"
             aria-valuenow="280" tabindex="0" title="${t('resize_sidebar_hint')}"></div>
      </aside>

      <main class="main">
        <div class="progress-bar"><div class="progress-bar-fill" id="progress-fill"></div></div>
        <article class="content" id="content"></article>
      </main>
    </div>
  `;

  root.innerHTML = html;

  root.querySelector('[data-reset-progress]')?.addEventListener('click', () => {
    if (window.confirm(t('reset_progress_confirm'))) resetProgress();
  });

  attachSidebarProgress(root);

  // Same control, same storage as the catalogue's card button — the reader can
  // file a course into one of their lists without going back to the catalogue.
  const saveBtn = root.querySelector('.sidebar-save');
  if (saveBtn) attachSaveButton(saveBtn, config.slug, title);

  const content = root.querySelector('#content');

  const chapters = config._flatChapters || config.chapters;
  chapters.forEach((chapter, i) => {
    const section = document.createElement('section');
    section.id = chapter.id;
    section.className = 'chapter';

    const eyebrow = document.createElement('div');
    eyebrow.className = 'chapter-eyebrow';
    // `i`, not `i + 1`: same numbering as the sidebar (see nav.js), aligned on
    // the file number that course prose cites.
    eyebrow.textContent = `${String(i).padStart(2, '0')} · ${chapter.eyebrow || ''}`.replace(/ · $/, '');
    section.appendChild(eyebrow);

    const h1 = document.createElement('h1');
    h1.textContent = chapter.title;
    section.appendChild(h1);

    if (chapter.intro) {
      const p = document.createElement('p');
      if (typeof chapter.intro === 'string') setInline(p, chapter.intro);
      else p.innerHTML = chapter.intro.html;
      section.appendChild(p);
    }

    (chapter.blocks || []).forEach((block) => {
      section.appendChild(renderBlock(block));
    });

    if (project) linkMilestoneBadges(section, project);
    if (!reference) section.appendChild(buildFinishButton(chapter.id));
    section.appendChild(buildChapterNav(chapters, i, reference));
    enhanceGlossary(section, config);
    content.appendChild(section);
  });
}

/**
 * Chapter tally and percentage under the sidebar nav — the same reading the
 * catalogue card gives, so a course looks the same from outside and inside.
 *
 * `initProgress()` runs after this in boot.js, so the first paint would see a
 * total of 0; the `refreshProgress()` call that follows it fans out through
 * `subscribe` and fills in the real numbers.
 */
function attachSidebarProgress(root) {
  const wrap = root.querySelector('.sidebar-progress');
  const text = root.querySelector('#sidebar-progress-text');
  const pctEl = root.querySelector('#sidebar-progress-pct');
  const fill = root.querySelector('#sidebar-progress-fill');
  const bar = wrap?.querySelector('.sidebar-progress-bar');
  if (!wrap || !text || !pctEl || !fill || !bar) return;

  const paint = () => {
    const { done, total } = getProgress();
    wrap.hidden = total === 0;
    if (!total) return;
    const pct = percent(done, total);
    text.textContent = t('cat_card_progress').replace('{done}', done).replace('{total}', total);
    pctEl.textContent = t('cat_percent').replace('{n}', pct);
    fill.style.width = `${pct}%`;
    bar.setAttribute('aria-valuenow', String(pct));
    wrap.classList.toggle('is-complete', done >= total);
  };

  subscribe(paint);
  paint();
}

function buildUpdatedMeta(value, lang) {
  if (!value) return '';

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const locale = lang === 'fr' ? 'fr-FR' : 'en-US';
  const formatted = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);

  return `
    <p class="sidebar-updated">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
           stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="3" y="5" width="18" height="16" rx="2"/>
        <path d="M16 3v4M8 3v4M3 10h18"/>
      </svg>
      <span>${t('last_updated')} <time datetime="${escapeHtml(value)}">${escapeHtml(formatted)}</time></span>
    </p>
  `;
}

function buildFinishButton(chapterId) {
  const wrap = document.createElement('div');
  wrap.className = 'chapter-finish';

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'chapter-finish-btn';

  const paint = () => {
    const finished = getStatus(chapterId) === 'finished';
    btn.dataset.finished = String(finished);
    btn.textContent = finished ? t('mark_finished_undo') : t('mark_finished');
    btn.setAttribute('aria-pressed', String(finished));
  };

  btn.addEventListener('click', () => toggleFinished(chapterId));
  subscribe(paint);
  paint();

  wrap.appendChild(btn);
  return wrap;
}

function buildChapterNav(chapters, index, reference = false) {
  const nav = document.createElement('div');
  nav.className = 'chapter-nav';

  const prev = document.createElement('button');
  prev.type = 'button';
  prev.className = 'nav-btn prev';
  if (index > 0) {
    const target = chapters[index - 1];
    prev.innerHTML = `<span class="nav-btn-label">← ${t('prev')}</span><span class="nav-btn-title">${escapeHtml(target.title)}</span>`;
    prev.addEventListener('click', () => scrollToSection(target.id));
  } else {
    prev.disabled = true;
    prev.innerHTML = `<span class="nav-btn-label">${t('prev')}</span><span class="nav-btn-title">—</span>`;
  }

  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'nav-btn next';
  if (index < chapters.length - 1) {
    const target = chapters[index + 1];
    next.innerHTML = `<span class="nav-btn-label">${t('next')} →</span><span class="nav-btn-title">${escapeHtml(target.title)}</span>`;
    next.addEventListener('click', () => {
      if (!reference) markFinished(chapters[index].id);
      scrollToSection(target.id);
    });
  } else {
    next.disabled = true;
    next.innerHTML = `<span class="nav-btn-label">${t('next')}</span><span class="nav-btn-title">—</span>`;
  }

  nav.appendChild(prev);
  nav.appendChild(next);
  return nav;
}

// Resolve milestone links only through the site's configured project.
function linkMilestoneBadges(section, project) {
  const milestoneAnchor = project.milestoneAnchor;
  if (!milestoneAnchor) return;
  section.querySelectorAll('.wall-milestone, .project-step-milestone').forEach((badge) => {
    const tokens = badge.textContent.split('·').map((s) => s.trim()).filter(Boolean);
    if (!tokens.length || !tokens.every((tok) => milestoneAnchor(tok))) return;
    badge.textContent = '';
    tokens.forEach((tok, i) => {
      if (i) badge.append(' · ');
      const a = document.createElement('a');
      a.className = 'milestone-link';
      a.href = `${siteUrl(project.href)}#${milestoneAnchor(tok)}`;
      a.textContent = tok;
      a.title = t('project_milestone_link').replace('{m}', tok).replace('{project}', project.title);
      a.setAttribute('aria-label', a.title);
      badge.appendChild(a);
    });
  });
}


function escapeHtml(s = '') {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
