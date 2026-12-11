import { storage } from './storage.js';
import { getStatus, toggleFinished } from './progress.js';
import { t } from './i18n.js';

const SIDEBAR_WIDTH_KEY = 'course-sidebar-width';
const SIDEBAR_COLLAPSED_KEY = 'course-sidebar-collapsed';
const SIDEBAR_DEFAULT_WIDTH = 280;
const SIDEBAR_MIN_WIDTH = 240;
const SIDEBAR_MAX_WIDTH = 480;
const DESKTOP_MEDIA = '(min-width: 769px)';

/**
 * Builds the sidebar nav from a list of items that can be either flat
 * chapters or groups of the form { group, icon?, chapters: [...] }.
 * Groups render as collapsible sections (default open). Chapter numbering
 * stays continuous across groups.
 */
export function buildSidebarNav(items, navContainer) {
  navContainer.innerHTML = '';
  let chapterIndex = 0;

  items.forEach((item) => {
    if (item && Array.isArray(item.chapters)) {
      const groupEl = renderGroup(item, chapterIndex);
      navContainer.appendChild(groupEl);
      chapterIndex += item.chapters.length;
    } else {
      navContainer.appendChild(renderChapterLink(item, chapterIndex));
      chapterIndex += 1;
    }
  });
}

function renderGroup(group, startIndex) {
  const wrapper = document.createElement('div');
  wrapper.className = 'nav-group';

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'nav-group-toggle';
  toggle.setAttribute('aria-expanded', 'true');

  const icon = document.createElement('span');
  icon.className = 'nav-group-icon';
  icon.textContent = group.icon || '';
  if (icon.textContent) toggle.appendChild(icon);

  const label = document.createElement('span');
  label.className = 'nav-group-label';
  label.textContent = group.group;
  toggle.appendChild(label);

  const chevron = document.createElement('span');
  chevron.className = 'nav-group-chevron';
  chevron.setAttribute('aria-hidden', 'true');
  chevron.innerHTML = '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 6 8 10 12 6"/></svg>';
  toggle.appendChild(chevron);

  const list = document.createElement('div');
  list.className = 'nav-group-chapters';

  group.chapters.forEach((chapter, i) => {
    list.appendChild(renderChapterLink(chapter, startIndex + i));
  });

  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!expanded));
  });

  wrapper.appendChild(toggle);
  wrapper.appendChild(list);
  return wrapper;
}

function renderChapterLink(chapter, index) {
  // Row wrapper (not a button) so it can hold two independent controls:
  // the status dot toggles completion, the trigger navigates. Nesting a
  // <button> inside a <button> would be invalid HTML, hence the split.
  const row = document.createElement('div');
  row.className = 'nav-link';
  row.dataset.section = chapter.id;

  const num = document.createElement('span');
  num.className = 'nav-num';
  // `index`, not `index + 1`: the intro chapter sits at index 0 and carries
  // the number 00, like its file. Course prose cites chapters by file number,
  // so numbering by position shifted the display by one and contradicted every
  // numbered link in the course.
  num.textContent = String(index).padStart(2, '0');
  row.appendChild(num);

  const status = document.createElement('button');
  status.type = 'button';
  status.className = 'nav-status';
  applyDotStatus(status, chapter.id);
  status.addEventListener('click', (e) => {
    // Standalone control — must not bubble into row hover/active logic.
    e.stopPropagation();
    toggleFinished(chapter.id);
  });
  row.appendChild(status);

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'nav-link-trigger';
  const label = document.createElement('span');
  label.className = 'nav-link-label';
  label.textContent = chapter.title;
  trigger.appendChild(label);
  trigger.addEventListener('click', () => scrollToSection(chapter.id));
  row.appendChild(trigger);

  return row;
}

function applyDotStatus(dot, id) {
  const finished = getStatus(id) === 'finished';
  dot.dataset.status = getStatus(id);
  dot.setAttribute('aria-pressed', String(finished));
  dot.setAttribute('aria-label', t('nav_mark_finished'));
  dot.setAttribute('title', finished ? t('mark_finished_undo') : t('mark_finished'));
}

export function refreshNavStatus() {
  document.querySelectorAll('.nav-link').forEach((link) => {
    const id = link.dataset.section;
    const dot = link.querySelector('.nav-status');
    if (id && dot) applyDotStatus(dot, id);
  });
}

export function scrollToSection(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });

  // Close sidebar on mobile after navigation
  const sidebar = document.querySelector('.sidebar');
  const backdrop = document.querySelector('.sidebar-backdrop');
  const menuBtn = document.querySelector('.menu-btn');
  sidebar?.classList.remove('open');
  backdrop?.classList.remove('open');
  menuBtn?.setAttribute('aria-expanded', 'false');
  menuBtn?.setAttribute('aria-label', t('open_menu'));
}

export function attachScrollSpy(chapters) {
  const sections = chapters
    .map((c) => document.getElementById(c.id))
    .filter(Boolean);
  const links = document.querySelectorAll('.nav-link');

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          links.forEach((l) => {
            const isActive = l.dataset.section === entry.target.id;
            l.classList.toggle('active', isActive);
            if (isActive) {
              const group = l.closest('.nav-group');
              const toggle = group?.querySelector('.nav-group-toggle');
              if (toggle && toggle.getAttribute('aria-expanded') !== 'true') {
                toggle.setAttribute('aria-expanded', 'true');
              }
            }
          });
        }
      });
    },
    { rootMargin: '-30% 0px -60% 0px', threshold: 0 },
  );

  sections.forEach((s) => observer.observe(s));
}

export function attachMobileMenu() {
  const app = document.querySelector('.app');
  const menuBtn = document.querySelector('.menu-btn');
  const sidebar = document.querySelector('.sidebar');
  const backdrop = document.querySelector('.sidebar-backdrop');
  const collapseBtn = document.querySelector('.sidebar-collapse-btn');
  const resizer = document.querySelector('.sidebar-resizer');
  const desktopMedia = window.matchMedia(DESKTOP_MEDIA);

  if (!app || !menuBtn || !sidebar) return;

  let desktopCollapsed = readStoredValue(SIDEBAR_COLLAPSED_KEY) === 'true';
  let sidebarWidth = clampSidebarWidth(
    Number(readStoredValue(SIDEBAR_WIDTH_KEY)) || SIDEBAR_DEFAULT_WIDTH,
  );

  const applyWidth = (width, persist = false) => {
    sidebarWidth = clampSidebarWidth(width);
    app.style.setProperty('--sidebar-width', `${sidebarWidth}px`);
    resizer?.setAttribute('aria-valuenow', String(sidebarWidth));
    if (persist) writeStoredValue(SIDEBAR_WIDTH_KEY, String(sidebarWidth));
  };

  const setMobileOpen = (open) => {
    sidebar.classList.toggle('open', open);
    backdrop?.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', t(open ? 'close_menu' : 'open_menu'));
  };

  const applyDesktopState = (persist = false) => {
    if (!desktopMedia.matches) {
      app.classList.remove('sidebar-collapsed');
      menuBtn.dataset.sidebarCollapsed = 'false';
      menuBtn.setAttribute('aria-expanded', String(sidebar.classList.contains('open')));
      menuBtn.setAttribute(
        'aria-label',
        t(sidebar.classList.contains('open') ? 'close_menu' : 'open_menu'),
      );
      collapseBtn?.setAttribute('aria-expanded', 'true');
      return;
    }

    const collapsed = desktopMedia.matches && desktopCollapsed;
    app.classList.toggle('sidebar-collapsed', collapsed);
    menuBtn.dataset.sidebarCollapsed = String(collapsed);
    menuBtn.setAttribute('aria-expanded', String(!collapsed));
    menuBtn.setAttribute('aria-label', t(collapsed ? 'expand_sidebar' : 'collapse_sidebar'));
    collapseBtn?.setAttribute('aria-expanded', String(!collapsed));
    if (persist) {
      writeStoredValue(SIDEBAR_COLLAPSED_KEY, String(desktopCollapsed));
    }
  };

  applyWidth(sidebarWidth);
  applyDesktopState();

  menuBtn.addEventListener('click', () => {
    if (desktopMedia.matches) {
      desktopCollapsed = false;
      applyDesktopState(true);
      window.requestAnimationFrame(() => collapseBtn?.focus());
      return;
    }
    setMobileOpen(!sidebar.classList.contains('open'));
  });

  collapseBtn?.addEventListener('click', () => {
    if (desktopMedia.matches) {
      desktopCollapsed = true;
      applyDesktopState(true);
      menuBtn.focus();
      return;
    }
    setMobileOpen(false);
    menuBtn.focus();
  });

  backdrop?.addEventListener('click', () => {
    setMobileOpen(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !desktopMedia.matches && sidebar.classList.contains('open')) {
      setMobileOpen(false);
      menuBtn.focus();
    }
  });

  desktopMedia.addEventListener('change', () => {
    setMobileOpen(false);
    applyWidth(sidebarWidth);
    applyDesktopState();
  });

  attachSidebarResizer(resizer, {
    enabled: () => desktopMedia.matches && !desktopCollapsed,
    getWidth: () => sidebarWidth,
    applyWidth,
  });
}

function attachSidebarResizer(resizer, controls) {
  if (!resizer) return;
  let startX = 0;
  let startWidth = 0;

  resizer.addEventListener('pointerdown', (event) => {
    if (!controls.enabled() || event.button !== 0) return;
    startX = event.clientX;
    startWidth = controls.getWidth();
    resizer.setPointerCapture(event.pointerId);
    resizer.classList.add('is-resizing');
    document.documentElement.classList.add('sidebar-is-resizing');
    event.preventDefault();
  });

  resizer.addEventListener('pointermove', (event) => {
    if (!resizer.hasPointerCapture(event.pointerId)) return;
    controls.applyWidth(startWidth + event.clientX - startX);
  });

  const finishResize = (event) => {
    if (!resizer.classList.contains('is-resizing')) return;
    if (resizer.hasPointerCapture(event.pointerId)) {
      resizer.releasePointerCapture(event.pointerId);
    }
    resizer.classList.remove('is-resizing');
    document.documentElement.classList.remove('sidebar-is-resizing');
    controls.applyWidth(controls.getWidth(), true);
  };

  resizer.addEventListener('pointerup', finishResize);
  resizer.addEventListener('pointercancel', finishResize);

  resizer.addEventListener('keydown', (event) => {
    if (!controls.enabled()) return;
    let nextWidth = controls.getWidth();
    if (event.key === 'ArrowLeft') nextWidth -= 16;
    else if (event.key === 'ArrowRight') nextWidth += 16;
    else if (event.key === 'Home') nextWidth = SIDEBAR_MIN_WIDTH;
    else if (event.key === 'End') nextWidth = getSidebarMaxWidth();
    else return;

    event.preventDefault();
    controls.applyWidth(nextWidth, true);
  });

  resizer.addEventListener('dblclick', () => {
    if (controls.enabled()) controls.applyWidth(SIDEBAR_DEFAULT_WIDTH, true);
  });
}

function clampSidebarWidth(width) {
  return Math.round(Math.min(getSidebarMaxWidth(), Math.max(SIDEBAR_MIN_WIDTH, width)));
}

function getSidebarMaxWidth() {
  return SIDEBAR_MAX_WIDTH;
}

function readStoredValue(key) {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function writeStoredValue(key, value) {
  try {
    storage.setItem(key, value);
  } catch {
    // Storage may be unavailable in private or embedded browsing contexts.
  }
}
